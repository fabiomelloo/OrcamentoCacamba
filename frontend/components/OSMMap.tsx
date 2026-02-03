import React, { useRef, useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';

export interface OSMMarker {
    id: string;
    latitude: number;
    longitude: number;
    title?: string;
    description?: string;
    color?: string; // Hex color code
}

interface OSMMapProps {
    center: { latitude: number; longitude: number };
    zoom?: number;
    markers?: OSMMarker[];
    onMapPress?: (lat: number, lng: number) => void;
    showUserLocation?: boolean;
    style?: any;
}

export default function OSMMap({
    center,
    zoom = 15,
    markers = [],
    onMapPress,
    showUserLocation = false,
    style
}: OSMMapProps) {
    const webViewRef = useRef<WebView>(null);
    const hasLoaded = useRef(false);
    const lastMarkers = useRef('');

    // Static HTML - Never changes to avoid WebView reloads
    const htmlSource = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          body { margin: 0; padding: 0; background: #f0f0f0; }
          #map { height: 100vh; width: 100vw; background: #e0e0e0; }
          .custom-div-icon { background: none; border: none; }
          .marker-pin {
            width: 30px; height: 30px; border-radius: 50% 50% 50% 0;
            background: #2c5530; position: absolute; transform: rotate(-45deg);
            left: 50%; top: 50%; margin: -15px 0 0 -15px; border: 2px solid white;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
          }
          .marker-pin::after {
            content: ''; width: 14px; height: 14px; margin: 8px 0 0 8px;
            background: white; position: absolute; border-radius: 50%;
          }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          var map;
          var markerObjects = {};

          function initMap(lat, lng, zoomLevel) {
            if (map) return;
            map = L.map('map', { zoomControl: false, attributionControl: false })
              .setView([lat, lng], zoomLevel);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
            
            map.on('click', function(e) {
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'onMapPress',
                latitude: e.latlng.lat,
                longitude: e.latlng.lng
              }));
            });
          }

          window.updateMarkers = function(markersJson) {
            const newMarkers = JSON.parse(markersJson);
            for (let id in markerObjects) { map.removeLayer(markerObjects[id]); }
            markerObjects = {};

            newMarkers.forEach(m => {
              const icon = L.divIcon({
                className: 'custom-div-icon',
                html: '<div class="marker-pin" style="background: ' + (m.color || '#2c5530') + '"></div>',
                iconSize: [30, 42],
                iconAnchor: [15, 42],
                popupAnchor: [0, -42]
              });
              const marker = L.marker([m.latitude, m.longitude], { icon: icon }).addTo(map);
              if (m.title) {
                marker.bindPopup('<b>' + m.title + '</b>' + (m.description ? '<br>' + m.description : ''));
              }
              markerObjects[m.id] = marker;
            });
          };

          window.setCenter = function(lat, lng, zoomLevel) {
            if (map) map.setView([lat, lng], zoomLevel || map.getZoom());
          };
        </script>
      </body>
      </html>
    `;

    const injectInitial = () => {
        if (webViewRef.current) {
            const markersJson = JSON.stringify(markers);
            lastMarkers.current = markersJson;
            const js = `
                initMap(${center.latitude}, ${center.longitude}, ${zoom});
                updateMarkers('${markersJson}');
                true;
            `;
            webViewRef.current.injectJavaScript(js);
            hasLoaded.current = true;
        }
    };

    // Update markers when they change
    useEffect(() => {
        if (!hasLoaded.current) return;
        const markersJson = JSON.stringify(markers);
        if (markersJson !== lastMarkers.current) {
            lastMarkers.current = markersJson;
            webViewRef.current?.injectJavaScript(`updateMarkers('${markersJson}'); true;`);
        }
    }, [markers]);

    // Update center when it changes
    useEffect(() => {
        if (!hasLoaded.current) return;
        webViewRef.current?.injectJavaScript(`setCenter(${center.latitude}, ${center.longitude}, ${zoom}); true;`);
    }, [center.latitude, center.longitude, zoom]);

    const onMessage = (event: any) => {
        try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === 'onMapPress' && onMapPress) {
                onMapPress(data.latitude, data.longitude);
            }
        } catch (e) {
            // Silently fail parsing
        }
    };

    return (
        <View style={[styles.container, style]}>
            <WebView
                ref={webViewRef}
                originWhitelist={['*']}
                source={{ html: htmlSource }}
                onMessage={onMessage}
                onLoadEnd={injectInitial}
                style={styles.webview}
                scrollEnabled={false}
                renderLoading={() => (
                    <View style={styles.loading}>
                        <ActivityIndicator size="large" color="#2c5530" />
                    </View>
                )}
                startInLoadingState={true}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                // Use software layer for better stability on emulators
                androidLayerType="software"
                // Prevent crashes on some devices
                mixedContentMode="always"
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        overflow: 'hidden',
    },
    webview: {
        flex: 1,
        backgroundColor: '#f0f0f0',
    },
    loading: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
    }
});
