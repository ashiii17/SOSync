import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const BASE_URL = 'http://localhost:5000/api';
const api = axios.create({ baseURL: BASE_URL, timeout: 10000 });

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('authToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateSettings: (data) => api.put('/auth/settings', data),
};
export const sosAPI = {
  trigger: (data) => api.post('/sos/trigger', data),
  resolve: (id, status) => api.put(`/sos/${id}/resolve`, { status }),
  getHistory: () => api.get('/sos/history'),
  getActive: () => api.get('/sos/active'),
};
export const incidentAPI = {
  report: (data) => api.post('/incidents', data),
  getNearby: (lat, lng, radius = 2) => api.get(`/incidents/nearby?lat=${lat}&lng=${lng}&radius=${radius}`),
  getHeatmap: (lat, lng, radius = 5) => api.get(`/incidents/heatmap?lat=${lat}&lng=${lng}&radius=${radius}`),
  upvote: (id) => api.post(`/incidents/${id}/upvote`),
};
export const contactAPI = {
  list: () => api.get('/contacts'),
  add: (email) => api.post('/contacts/add', { email }),
  remove: (id) => api.delete(`/contacts/${id}`),
};
export const trackingAPI = {
  start: (sharedWith) => api.post('/tracking/start', { sharedWith }),
  update: (sessionId, data) => api.post(`/tracking/${sessionId}/update`, data),
  stop: (sessionId) => api.put(`/tracking/${sessionId}/stop`),
  getContactLocation: (userId) => api.get(`/tracking/contact/${userId}`),
};
export default api;
