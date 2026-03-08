import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';

interface Region {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

interface MapViewProps {
  style?: any;
  initialRegion?: Region;
  region?: Region;
  onRegionChange?: (region: any) => void;
  onRegionChangeComplete?: (region: any) => void;
  onPress?: (event: any) => void;
  onLongPress?: (event: any) => void;
  mapType?: string;
  showsUserLocation?: boolean;
  showsMyLocationButton?: boolean;
  provider?: string | null;
  children?: React.ReactNode;
}

interface MarkerProps {
  coordinate: { latitude: number; longitude: number };
  title?: string;
  description?: string;
  pinColor?: string;
  children?: React.ReactNode;
  style?: any;
}

function latDeltaToZoom(latDelta: number): number {
  return Math.round(Math.log2(360 / latDelta));
}

function MapView({ style, initialRegion, region, children }: MapViewProps) {
  const r = region || initialRegion;
  const lat = r?.latitude ?? 37.78825;
  const lng = r?.longitude ?? -122.4324;
  const zoom = r ? latDeltaToZoom(r.latitudeDelta) : 13;

  if (Platform.OS === 'web') {
    const src = `https://maps.google.com/maps?q=${lat},${lng}&z=${zoom}&output=embed`;
    return (
      <View style={[styles.container, style]}>
        <iframe
          src={src}
          style={{ width: '100%', height: '100%', border: 'none', borderRadius: 'inherit' } as any}
          title="Map"
          allowFullScreen
        />
      </View>
    );
  }

  return <View style={[styles.container, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
});

function Stub({ children, style }: { children?: React.ReactNode; style?: any }) {
  return <View style={style}>{children}</View>;
}

export const Marker = Stub;
export const Callout = Stub;
export const Polyline = Stub;
export const Polygon = Stub;
export const Circle = Stub;
export const Overlay = Stub;
export const Heatmap = Stub;

export const AnimatedRegion = class {
  latitude: number;
  longitude: number;
  constructor(coords: any = {}) {
    this.latitude = coords.latitude || 0;
    this.longitude = coords.longitude || 0;
  }
  timing() { return { start: () => {} }; }
  spring() { return { start: () => {} }; }
};

export const PROVIDER_GOOGLE = 'google';
export const PROVIDER_DEFAULT = null;
export const MAP_TYPES = {
  STANDARD: 'standard',
  SATELLITE: 'satellite',
  HYBRID: 'hybrid',
  TERRAIN: 'terrain',
  NONE: 'none',
};

export default MapView;
