import React, { useEffect } from 'react';
import { AuthProvider } from './src/context/AuthContext';
import { SOSProvider } from './src/context/SOSContext';
import AppNavigator from './src/navigation/AppNavigator';
import { connectSocket } from './src/services/socket';

export default function App() {
  useEffect(() => {
    connectSocket(); // Establish socket connection on app load
  }, []);

  return (
    <AuthProvider>
      <SOSProvider>
        <AppNavigator />
      </SOSProvider>
    </AuthProvider>
  );
}
