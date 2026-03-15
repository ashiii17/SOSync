import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert,
  Animated, Vibration, SafeAreaView, StatusBar
} from 'react-native';
import { useSOS } from '../context/SOSContext';
import { useAuth } from '../context/AuthContext';
import { useLocation } from '../hooks/useLocation';

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const { triggerSOS, resolveAlert, activeAlert, isTriggering } = useSOS();
  const { location } = useLocation();
  const [countdown, setCountdown] = useState(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const countdownRef = useRef(null);

  // Pulse animation for active SOS
  useEffect(() => {
    if (activeAlert) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.15, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [activeAlert]);

  const handleSOSPress = () => {
    if (activeAlert) return;
    // 3-second countdown before sending
    setCountdown(3);
    let count = 3;
    countdownRef.current = setInterval(() => {
      count -= 1;
      setCountdown(count);
      Vibration.vibrate(100);
      if (count === 0) {
        clearInterval(countdownRef.current);
        setCountdown(null);
        sendSOS();
      }
    }, 1000);
  };

  const cancelCountdown = () => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    setCountdown(null);
    Vibration.cancel();
  };

  const sendSOS = async () => {
    try {
      await triggerSOS('tap');
      Vibration.vibrate([0, 500, 200, 500]);
    } catch { Alert.alert('Error', 'Failed to send SOS. Please try again.'); }
  };

  const handleResolve = () => {
    Alert.alert('Resolve SOS', 'Are you safe?', [
      { text: 'I'm Safe', onPress: () => resolveAlert(activeAlert._id, 'resolved') },
      { text: 'False Alarm', onPress: () => resolveAlert(activeAlert._id, 'false_alarm') },
      { text: 'Cancel', style: 'cancel' }
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0a1a" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hi, {user?.name?.split(' ')[0]} 👋</Text>
          <Text style={styles.status}>
            {location ? '📍 Location active' : '📍 Getting location...'}
          </Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase()}</Text>
        </TouchableOpacity>
      </View>

      {/* Active Alert Banner */}
      {activeAlert && (
        <View style={styles.alertBanner}>
          <Text style={styles.alertBannerText}>🚨 SOS ACTIVE — Contacts Notified</Text>
          <Text style={styles.alertBannerSub}>Risk Score: {activeAlert.riskScore}/100</Text>
        </View>
      )}

      {/* Main SOS Button */}
      <View style={styles.sosSection}>
        {countdown !== null ? (
          <View style={styles.countdownContainer}>
            <Text style={styles.countdownText}>Sending in {countdown}...</Text>
            <TouchableOpacity style={styles.cancelButton} onPress={cancelCountdown}>
              <Text style={styles.cancelText}>CANCEL</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <TouchableOpacity
              style={[styles.sosButton, activeAlert && styles.sosButtonActive]}
              onPress={activeAlert ? handleResolve : handleSOSPress}
              activeOpacity={0.85}
              disabled={isTriggering}
            >
              <Text style={styles.sosIcon}>{activeAlert ? '✅' : '🆘'}</Text>
              <Text style={styles.sosText}>{activeAlert ? 'RESOLVE' : 'SOS'}</Text>
              <Text style={styles.sosSubtext}>
                {activeAlert ? 'Tap to mark safe' : 'Hold for help'}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </View>

      {/* Quick Action Grid */}
      <View style={styles.quickActions}>
        {[
          { icon: '🗺️', label: 'Safe Route', screen: 'Map' },
          { icon: '⚠️', label: 'Report', screen: 'Report' },
          { icon: '👥', label: 'Contacts', screen: 'Contacts' },
          { icon: '📊', label: 'Heatmap', screen: 'Map' },
        ].map(({ icon, label, screen }) => (
          <TouchableOpacity
            key={label}
            style={styles.actionCard}
            onPress={() => navigation.navigate(screen)}
          >
            <Text style={styles.actionIcon}>{icon}</Text>
            <Text style={styles.actionLabel}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Safety tip */}
      <View style={styles.tipCard}>
        <Text style={styles.tipTitle}>💡 Safety Tip</Text>
        <Text style={styles.tipText}>Share your live location with trusted contacts when traveling alone at night.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a', padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  greeting: { fontSize: 22, fontWeight: '800', color: '#fff' },
  status: { fontSize: 12, color: '#888', marginTop: 2 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#e63946', justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  alertBanner: { backgroundColor: '#e63946', borderRadius: 12, padding: 14, marginBottom: 16, alignItems: 'center' },
  alertBannerText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  alertBannerSub: { color: '#ffcdd2', fontSize: 12, marginTop: 2 },
  sosSection: { alignItems: 'center', justifyContent: 'center', marginVertical: 32 },
  sosButton: { width: 180, height: 180, borderRadius: 90, backgroundColor: '#e63946', justifyContent: 'center', alignItems: 'center', shadowColor: '#e63946', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 30, elevation: 20 },
  sosButtonActive: { backgroundColor: '#2d6a4f' },
  sosIcon: { fontSize: 48 },
  sosText: { color: '#fff', fontSize: 28, fontWeight: '900', letterSpacing: 3 },
  sosSubtext: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4 },
  countdownContainer: { alignItems: 'center', gap: 16 },
  countdownText: { fontSize: 28, fontWeight: '800', color: '#e63946' },
  cancelButton: { backgroundColor: '#2a2a4a', padding: 16, borderRadius: 12, paddingHorizontal: 32 },
  cancelText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  quickActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  actionCard: { flex: 1, minWidth: '45%', backgroundColor: '#1a1a2e', borderRadius: 16, padding: 18, alignItems: 'center', borderWidth: 1, borderColor: '#2a2a4a' },
  actionIcon: { fontSize: 28, marginBottom: 8 },
  actionLabel: { color: '#ccc', fontSize: 13, fontWeight: '600' },
  tipCard: { backgroundColor: '#1a1a2e', borderRadius: 16, padding: 16, borderLeftWidth: 3, borderLeftColor: '#e63946' },
  tipTitle: { color: '#fff', fontWeight: '700', marginBottom: 4 },
  tipText: { color: '#888', fontSize: 13, lineHeight: 20 },
});
