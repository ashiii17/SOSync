import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet, Alert, SafeAreaView } from 'react-native';
import { contactAPI } from '../services/api';

export default function ContactsScreen() {
  const [contacts, setContacts] = useState([]);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetchContacts(); }, []);

  const fetchContacts = async () => {
    try {
      const res = await contactAPI.list();
      setContacts(res.data.contacts);
    } catch (err) { console.error(err); }
  };

  const addContact = async () => {
    if (!email.trim()) return;
    setLoading(true);
    try {
      const res = await contactAPI.add(email.trim());
      setContacts(prev => [...prev, res.data.contact]);
      setEmail('');
      Alert.alert('✅ Success', `${res.data.contact.name} added as trusted contact`);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to add contact');
    } finally { setLoading(false); }
  };

  const removeContact = (id, name) => {
    Alert.alert('Remove Contact', `Remove ${name} from trusted contacts?`, [
      { text: 'Remove', style: 'destructive', onPress: async () => {
        await contactAPI.remove(id);
        setContacts(prev => prev.filter(c => c._id !== id));
      }},
      { text: 'Cancel', style: 'cancel' }
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Trusted Contacts</Text>
      <Text style={styles.subtitle}>These people will be notified in an SOS emergency</Text>

      <View style={styles.addSection}>
        <TextInput
          style={styles.input}
          placeholder="Add by email address"
          placeholderTextColor="#666"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TouchableOpacity style={styles.addButton} onPress={addContact} disabled={loading}>
          <Text style={styles.addButtonText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={contacts}
        keyExtractor={item => item._id}
        renderItem={({ item }) => (
          <View style={styles.contactCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{item.name[0].toUpperCase()}</Text>
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactName}>{item.name}</Text>
              <Text style={styles.contactEmail}>{item.email}</Text>
              <Text style={styles.contactPhone}>{item.phone}</Text>
            </View>
            <TouchableOpacity onPress={() => removeContact(item._id, item.name)} style={styles.removeBtn}>
              <Text style={styles.removeText}>✕</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>👥</Text>
            <Text style={styles.emptyText}>No trusted contacts yet</Text>
            <Text style={styles.emptySubtext}>Add contacts who will be alerted in emergencies</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a', padding: 20 },
  title: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 4 },
  subtitle: { fontSize: 13, color: '#666', marginBottom: 24 },
  addSection: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  input: { flex: 1, backgroundColor: '#1a1a2e', color: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#2a2a4a' },
  addButton: { backgroundColor: '#e63946', borderRadius: 12, padding: 14, justifyContent: 'center' },
  addButtonText: { color: '#fff', fontWeight: '700' },
  contactCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1a1a2e', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#2a2a4a' },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#e63946', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  avatarText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  contactInfo: { flex: 1 },
  contactName: { color: '#fff', fontWeight: '700', fontSize: 15 },
  contactEmail: { color: '#888', fontSize: 12, marginTop: 2 },
  contactPhone: { color: '#888', fontSize: 12 },
  removeBtn: { padding: 8 },
  removeText: { color: '#e63946', fontSize: 18, fontWeight: '700' },
  empty: { alignItems: 'center', marginTop: 60, gap: 8 },
  emptyIcon: { fontSize: 48 },
  emptyText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  emptySubtext: { color: '#666', fontSize: 13, textAlign: 'center' },
});
