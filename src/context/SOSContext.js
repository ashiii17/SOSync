import React, { createContext, useContext, useState, useRef } from 'react';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { sosAPI } from '../services/api';
import { getSocket } from '../services/socket';

const SOSContext = createContext(null);

export const SOSProvider = ({ children }) => {
  const [activeAlert, setActiveAlert] = useState(null);
  const [isTriggering, setIsTriggering] = useState(false);
  const countdownRef = useRef(null);

  const triggerSOS = async (method = 'tap') => {
    if (isTriggering) return;
    setIsTriggering(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

    try {
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const res = await sosAPI.trigger({
        lat: coords.latitude,
        lng: coords.longitude,
        triggerMethod: method,
      });
      setActiveAlert(res.data.alert);
      return res.data.alert;
    } catch (err) {
      console.error('SOS trigger failed:', err);
      throw err;
    } finally {
      setIsTriggering(false);
    }
  };

  const resolveAlert = async (alertId, status = 'resolved') => {
    await sosAPI.resolve(alertId, status);
    setActiveAlert(null);
  };

  return (
    <SOSContext.Provider value={{ activeAlert, isTriggering, triggerSOS, resolveAlert }}>
      {children}
    </SOSContext.Provider>
  );
};

export const useSOS = () => useContext(SOSContext);
