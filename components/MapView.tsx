import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { WebView } from 'react-native-webview';

interface MapRider {
  name: string;
  initial: string;
  color: string;
  lat: number;
  lng: number;
  going: string;
}

interface MapViewProps {
  centerLat: number;
  centerLng: number;
  riders?: MapRider[];
  fromLat?: number;
  fromLng?: number;
  toLat?: number;
  toLng?: number;
  showRoute?: boolean;
  height?: number;
  zoom?: number;
  interactive?: boolean;
}

export default function MapView({
  centerLat,
  centerLng,
  riders = [],
  fromLat,
  fromLng,
  toLat,
  toLng,
  showRoute = false,
  height = 220,
  zoom = 13,
  interactive = false,
}: MapViewProps) {
  const mapHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #F9FAFB; }
    #map { width: 100%; height: 100%; }
    .rider-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border-radius: 50%;
      font-size: 14px;
      font-weight: 700;
      color: white;
      border: 3px solid white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.25);
      font-family: -apple-system, sans-serif;
    }
    .current-icon {
      width: 16px;
      height: 16px;
      background: #4F46E5;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 0 0 6px rgba(79,70,229,0.2);
    }
    .from-icon {
      width: 14px;
      height: 14px;
      background: #4F46E5;
      border-radius: 50%;
      border: 2px solid white;
      box-shadow: 0 2px 6px rgba(0,0,0,0.25);
    }
    .to-icon {
      width: 14px;
      height: 14px;
      background: #10B981;
      border-radius: 50%;
      border: 2px solid white;
      box-shadow: 0 2px 6px rgba(0,0,0,0.25);
    }
    .leaflet-popup-content-wrapper {
      border-radius: 10px;
      box-shadow: 0 4px 16px rgba(0,0,0,0.12);
      font-family: -apple-system, sans-serif;
    }
    .leaflet-popup-content {
      margin: 10px 14px;
      font-size: 13px;
      color: #1C1C1E;
      font-weight: 500;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map', {
      zoomControl: false,
      attributionControl: false,
      dragging: ${interactive},
      touchZoom: ${interactive},
      doubleClickZoom: false,
      scrollWheelZoom: false,
      boxZoom: false,
      keyboard: false,
    }).setView([${centerLat}, ${centerLng}], ${zoom});

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
    }).addTo(map);

    ${riders.length > 0 ? `
    var riders = ${JSON.stringify(riders)};
    riders.forEach(function(rider) {
      var icon = L.divIcon({
        html: '<div class="rider-icon" style="background:' + rider.color + '">' + rider.initial + '</div>',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        className: '',
      });
      L.marker([rider.lat, rider.lng], { icon: icon })
        .bindPopup('<b>' + rider.name + '</b><br/>' + rider.going)
        .addTo(map);
    });

    var currentIcon = L.divIcon({
      html: '<div class="current-icon"></div>',
      iconSize: [16, 16],
      iconAnchor: [8, 8],
      className: '',
    });
    L.marker([${centerLat}, ${centerLng}], { icon: currentIcon })
      .bindPopup('<b>You are here</b>')
      .addTo(map);
    ` : ''}

    ${showRoute && fromLat && fromLng && toLat && toLng ? `
    var fromIcon = L.divIcon({
      html: '<div class="from-icon"></div>',
      iconSize: [14, 14],
      iconAnchor: [7, 7],
      className: '',
    });
    var toIcon = L.divIcon({
      html: '<div class="to-icon"></div>',
      iconSize: [14, 14],
      iconAnchor: [7, 7],
      className: '',
    });

    L.marker([${fromLat}, ${fromLng}], { icon: fromIcon }).addTo(map);
    L.marker([${toLat}, ${toLng}], { icon: toIcon }).addTo(map);

    var latlngs = [[${fromLat}, ${fromLng}], [${toLat}, ${toLng}]];
    L.polyline(latlngs, {
      color: '#4F46E5',
      weight: 4,
      opacity: 0.8,
      dashArray: '8, 6',
    }).addTo(map);

    var bounds = L.latLngBounds(latlngs);
    map.fitBounds(bounds, { padding: [40, 40] });
    ` : ''}
  </script>
</body>
</html>
  `;

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, { height }]}>
        <View style={styles.webFallback} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { height }]}>
      <WebView
        source={{ html: mapHtml }}
        style={styles.webview}
        scrollEnabled={false}
        bounces={false}
        javaScriptEnabled
        originWhitelist={['*']}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    borderRadius: 0,
  },
  webview: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  webFallback: {
    flex: 1,
    backgroundColor: '#F0F0F0',
  },
});
