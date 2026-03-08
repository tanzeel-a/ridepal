import React, { forwardRef, useImperativeHandle, useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';

type CameraType = 'front' | 'back';
type PermissionStatus = 'granted' | 'denied' | 'undetermined';

interface CameraViewProps {
  style?: any;
  facing?: CameraType;
  children?: React.ReactNode;
  onCameraReady?: () => void;
}

interface PermissionResponse {
  status: PermissionStatus;
  granted: boolean;
  canAskAgain: boolean;
}

export const CameraView = forwardRef<any, CameraViewProps>(function CameraView(
  { style, facing = 'back', children, onCameraReady },
  ref
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      try {
        const constraints: MediaStreamConstraints = {
          video: { facingMode: facing === 'front' ? 'user' : 'environment' },
          audio: false,
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setActive(true);
          onCameraReady?.();
        }
      } catch (e: any) {
        if (!cancelled) setError(e.message || 'Camera not available');
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setActive(false);
    };
  }, [facing]);

  useImperativeHandle(ref, () => ({
    takePictureAsync: async (options?: { quality?: number }) => {
      const video = videoRef.current;
      if (!video) throw new Error('Camera not ready');
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(video, 0, 0);
      const quality = options?.quality ?? 0.85;
      const uri = canvas.toDataURL('image/jpeg', quality);
      return { uri, width: canvas.width, height: canvas.height, base64: uri.split(',')[1] };
    },
  }));

  if (error) {
    return (
      <View style={[styles.container, style]}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: facing === 'front' ? 'scaleX(-1)' : undefined,
        }}
      />
      {children}
    </View>
  );
});

export async function requestCameraPermissionsAsync(): Promise<PermissionResponse> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    stream.getTracks().forEach((t) => t.stop());
    return { status: 'granted', granted: true, canAskAgain: true };
  } catch {
    return { status: 'denied', granted: false, canAskAgain: true };
  }
}

export async function getCameraPermissionsAsync(): Promise<PermissionResponse> {
  try {
    const result = await navigator.permissions.query({ name: 'camera' as any });
    const granted = result.state === 'granted';
    return {
      status: granted ? 'granted' : result.state === 'denied' ? 'denied' : 'undetermined',
      granted,
      canAskAgain: result.state !== 'denied',
    };
  } catch {
    return { status: 'undetermined', granted: false, canAskAgain: true };
  }
}

export function useCameraPermissions(): [PermissionResponse | null, () => Promise<PermissionResponse>] {
  const [permission, setPermission] = React.useState<PermissionResponse | null>(null);
  const request = async () => {
    const result = await requestCameraPermissionsAsync();
    setPermission(result);
    return result;
  };
  return [permission, request];
}

// Legacy Camera class for backward compat
export const Camera = {
  requestCameraPermissionsAsync,
  getCameraPermissionsAsync,
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  errorText: {
    color: '#ff6b6b',
    textAlign: 'center',
    padding: 20,
    fontSize: 14,
  },
});
