import React, { forwardRef, useImperativeHandle, useRef, useCallback } from 'react';
import { View } from 'react-native';

interface WebViewSource {
  uri?: string;
  html?: string;
}

interface WebViewProps {
  source?: WebViewSource;
  style?: any;
  onLoad?: (event: any) => void;
  onLoadStart?: (event: any) => void;
  onLoadEnd?: (event: any) => void;
  onError?: (event: any) => void;
  onMessage?: (event: any) => void;
  javaScriptEnabled?: boolean;
  domStorageEnabled?: boolean;
  startInLoadingState?: boolean;
  scalesPageToFit?: boolean;
  allowsInlineMediaPlayback?: boolean;
  mediaPlaybackRequiresUserAction?: boolean;
  originWhitelist?: string[];
  injectedJavaScript?: string;
  children?: React.ReactNode;
}

const WebView = forwardRef<any, WebViewProps>(function WebView(
  { source, style, onLoad, onLoadStart, onLoadEnd, onError, onMessage },
  ref
) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useImperativeHandle(ref, () => ({
    reload: () => {
      const iframe = iframeRef.current;
      if (iframe) {
        iframe.src = iframe.src;
      }
    },
    injectJavaScript: (js: string) => {
      try {
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'injectJavaScript', code: js },
          '*'
        );
      } catch {}
    },
    postMessage: (data: string) => {
      try {
        iframeRef.current?.contentWindow?.postMessage(data, '*');
      } catch {}
    },
    goBack: () => {},
    goForward: () => {},
    stopLoading: () => {},
  }));

  const handleLoad = useCallback(() => {
    const syntheticEvent = { nativeEvent: { url: source?.uri || '' } };
    onLoad?.(syntheticEvent);
    onLoadEnd?.(syntheticEvent);
  }, [source?.uri, onLoad, onLoadEnd]);

  const handleError = useCallback(() => {
    onError?.({ nativeEvent: { description: 'Failed to load page' } });
    onLoadEnd?.({ nativeEvent: { url: source?.uri || '' } });
  }, [source?.uri, onError, onLoadEnd]);

  React.useEffect(() => {
    onLoadStart?.({ nativeEvent: { url: source?.uri || '' } });
  }, [source?.uri]);

  React.useEffect(() => {
    if (!onMessage) return;
    const handler = (e: MessageEvent) => {
      onMessage({ nativeEvent: { data: typeof e.data === 'string' ? e.data : JSON.stringify(e.data) } });
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [onMessage]);

  if (source?.html) {
    return (
      <View style={[{ flex: 1 }, style]}>
        <iframe
          ref={iframeRef}
          srcDoc={source.html}
          style={{ width: '100%', height: '100%', border: 'none' }}
          title="webview"
          onLoad={handleLoad}
          onError={handleError}
        />
      </View>
    );
  }

  return (
    <View style={[{ flex: 1 }, style]}>
      <iframe
        ref={iframeRef}
        src={source?.uri || 'about:blank'}
        style={{ width: '100%', height: '100%', border: 'none' }}
        title="webview"
        allow="camera; microphone; fullscreen"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
        onLoad={handleLoad}
        onError={handleError}
      />
    </View>
  );
});

export default WebView;
