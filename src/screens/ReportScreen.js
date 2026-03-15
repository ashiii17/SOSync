import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, Alert, ScrollView, Switch, SafeAreaView } from 'react-native';
import { incidentAPI } from '../services/api';
import { useLocation } from '../hooks/useLocation';

const INCIDENT_TYPES = [
  { key: 'harassment', label: '😡 Harassment' },
  { key: 'suspicious_activity', label: '👁 Suspicious Activity' },
  { key: 'unsafe_zone', label: '⚠️ Unsafe Zone' },
  { key: 'theft', label: '🧳 Theft' },
  { key: 'assault', label: '🚨 Assault' },
  { key: 'other', label: '📋 Other' },
];

export default function ReportScreen({ navigation }) {
  const { location } = useLocation();
  const [type, setType] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState(3);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!type) return Alert.alert('Error', 'Please select incident type');
    if (!description.trim()) return Alert.alert('Error', 'Please describe the incident');
    if (!location) return Alert.alert('Error', 'Location not available');

    setLoading(true);
    try {
      await incidentAPI.report({
        type, description, severity, isAnonymous,
        lat: location.latitude,
        lng: location.longitude,
      });
      Alert.alert('✅ Reported', 'Thank you for helping keep the community safe!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err) {
      Alert.alert('Error', 'Failed to submit report. Please try again.');
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Report Incident</Text>
        <Text style={styles.subtitle}>Help keep your community safe</Text>

        <Text style={styles.label}>Incident Type</Text>
        <View style={styles.typeGrid}>
          {INCIDENT_TYPES.map(t => (
            <TouchableOpacity
              key={t.key}
              style={[styles.typeCard, type === t.key && styles.typeCardActive]}
              onPress={() => setType(t.key)}
            >
              <Text style={styles.typeText}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Severity (1–5)</Text>
        <View style={styles.severityRow}>
          {[1, 2, 3, 4, 5].map(n => (
            <TouchableOpacity
              key={n}
              style={[styles.severityBtn, severity === n && styles.severityBtnActive]}
              onPress={() => setSeverity(n)}
            >
              <Text style={[styles.severityText, severity === n && styles.severityTextActive]}>{n}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={styles.textarea}
          placeholder="Describe what happened..."
          placeholderTextColor="#666"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        <View style={styles.anonymousRow}>
          <Text style={styles.anonymousLabel}>Report Anonymously</Text>
          <Switch value={isAnonymous} onValueChange={setIsAnonymous} trackColor={{ true: '#e63946' }} />
        </View>

        <TouchableOpacity style={styles.submitButton} onPress={submit} disabled={loading}>
          <Text style={styles.submitText}>{loading ? 'Submitting...' : '🚨 Submit Report'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  content: { padding: 20, gap: 12 },
  title: { fontSize: 24, fontWeight: '800', color: '#fff' },
  subtitle: { fontSize: 13, color: '#666', marginBottom: 8 },
  label: { color: '#ccc', fontWeight: '600', fontSize: 14, marginTop: 8 },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeCard: { backgroundColor: '#1a1a2e', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#2a2a4a', minWidth: '47%' },
  typeCardActive: { borderColor: '#e63946', backgroundColor: 'rgba(230,57,70,0.15)' },
  typeText: { color: '#ccc', fontSize: 13 },
  severityRow: { flexDirection: 'row', gap: 10 },
  severityBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#1a1a2e', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#2a2a4a' },
  severityBtnActive: { backgroundColor: '#e63946', borderColor: '#e63946' },
  severityText: { color: '#888', fontWeight: '700' },
  severityTextActive: { color: '#fff' },
  textarea: { backgroundColor: '#1a1a2e', color: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#2a2a4a', minHeight: 100, fontSize: 15 },
  anonymousRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1a1a2e', padding: 14, borderRadius: 12 },
  anonymousLabel: { color: '#ccc', fontSize: 15 },
  submitButton: { backgroundColor: '#e63946', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
  submitText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
