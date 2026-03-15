import { useState, useEffect, useRef } from 'react';
import * as Location from 'expo-location';
import { trackingAPI } from '../services/api';

export const useLocation = (autoTrack = false) => {
  const [location, setLocation] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const watchRef = useRef(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Location permission denied');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      setLocation(loc.coords);
    })();
    return () => { if (watchRef.current) watchRef.current.remove(); };
  }, []);

  const startTracking = async (sharedWith = []) => {
    const res = await trackingAPI.start(sharedWith);
    const sid = res.data.sessionId;
    setSessionId(sid);

    watchRef.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, distanceInterval: 10 },
      async (loc) => {
        setLocation(loc.coords);
        await trackingAPI.update(sid, {
          lat: loc.coords.latitude,
          lng: loc.coords.longitude,
          speed: loc.coords.speed,
          accuracy: loc.coords.accuracy,
        });
      }
    );
    return sid;
  };

  const stopTracking = async () => {
    if (watchRef.current) watchRef.current.remove();
    if (sessionId) await trackingAPI.stop(sessionId);
    setSessionId(null);
  };

  return { location, errorMsg, sessionId, startTracking, stopTracking };
};
