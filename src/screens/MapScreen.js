import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import MapView, { Marker, Circle, Heatmap } from 'react-native-maps';
import { useLocation } from '../hooks/useLocation';
import { incidentAPI } from '../services/api';

export default function MapScreen() {
  const { location } = useLocation();
  const [heatmapData, setHeatmapData] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [isTracking, setIsTracking] = useState(false);
  const { startTracking, stopTracking } = useLocation();

  useEffect(() => {
    if (location) fetchMapData();
  }, [location]);

  const fetchMapData = async () => {
    try {
      const [heatRes, incRes] = await Promise.all([
        incidentAPI.getHeatmap(location.latitude, location.longitude, 5),
        incidentAPI.getNearby(location.latitude, location.longitude, 3),
      ]);
      setHeatmapData(heatRes.data.heatmapPoints || []);
      setIncidents(incRes.data.incidents || []);
    } catch (err) { console.error(err); }
  };

  const toggleTracking = async () => {
    if (isTracking) {
      await stopTracking();
      setIsTracking(false);
    } else {
      await startTracking([]);
      setIsTracking(true);
    }
  };

  const INCIDENT_COLORS = {
    harassment: '#e63946', suspicious_activity: '#ff9f1c',
    unsafe_zone: '#e63946', theft: '#f4a261',
    assault: '#c1121f', other: '#888'
  };

  if (!location) return (
    <View style={styles.loading}>
      <Text style={styles.loadingText}>📍 Getting your location...</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        customMapStyle={darkMapStyle}
        showsUserLocation
        showsMyLocationButton
      >
        {/* Incident markers */}
        {incidents.map(inc => (
          <Marker
            key={inc._id}
            coordinate={{ latitude: inc.location.lat, longitude: inc.location.lng }}
            pinColor={INCIDENT_COLORS[inc.type] || '#888'}
            title={inc.type.replace('_', ' ').toUpperCase()}
            description={inc.description}
          />
        ))}

        {/* Heatmap overlay */}
        {showHeatmap && heatmapData.length > 0 && (
          <Heatmap
            points={heatmapData.map(p => ({ latitude: p.lat, longitude: p.lng, weight: p.weight }))}
            radius={40}
            opacity={0.7}
          />
        )}
      </MapView>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlBtn, showHeatmap && styles.controlBtnActive]}
          onPress={() => setShowHeatmap(!showHeatmap)}
        >
          <Text style={styles.controlText}>🔥 Heatmap</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.controlBtn, isTracking && styles.trackingBtn]}
          onPress={toggleTracking}
        >
          <Text style={styles.controlText}>{isTracking ? '⏹ Stop Track' : '📡 Share Live'}</Text>
        </TouchableOpacity>
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>Incidents: {incidents.length} nearby</Text>
      </View>
    </SafeAreaView>
  );
}

const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#1a1a2e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8ec3b9' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1a3646' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2a2a4a' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0a0a1a' }] },
];

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  map: { flex: 1 },
  loading: { flex: 1, backgroundColor: '#0a0a1a', justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#fff', fontSize: 16 },
  controls: { position: 'absolute', top: 60, right: 16, gap: 8 },
  controlBtn: { backgroundColor: 'rgba(26,26,46,0.9)', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#2a2a4a' },
  controlBtnActive: { borderColor: '#e63946', backgroundColor: 'rgba(230,57,70,0.2)' },
  trackingBtn: { borderColor: '#2d6a4f', backgroundColor: 'rgba(45,106,79,0.3)' },
  controlText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  legend: { position: 'absolute', bottom: 30, left: 16, backgroundColor: 'rgba(26,26,46,0.9)', padding: 10, borderRadius: 10 },
  legendTitle: { color: '#fff', fontSize: 13, fontWeight: '600' },
});
