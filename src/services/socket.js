import { io } from 'socket.io-client';
import * as SecureStore from 'expo-secure-store';

const SOCKET_URL = 'http://localhost:5000';
let socket = null;

export const connectSocket = async () => {
  const token = await SecureStore.getItemAsync('authToken');
  if (!token) return;
  socket = io(SOCKET_URL, { auth: { token }, transports: ['websocket'] });
  socket.on('connect', () => console.log('Socket connected'));
  socket.on('connect_error', (err) => console.log('Socket error:', err.message));
  return socket;
};

export const getSocket = () => socket;
export const disconnectSocket = () => { if (socket) socket.disconnect(); };
