const jwt = require('jsonwebtoken');
const User = require('./models/User');
const LocationTrack = require('./models/LocationTrack');

/**
 * Initialize Socket.io with authentication and room management
 */
const initializeSocket = (io) => {
  // Auth middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;

      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.user = await User.findById(decoded.id);
      }
      // Allow unauthenticated for public tracking
      next();
    } catch (err) {
      // Allow connection but mark as unauthenticated
      next();
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id} ${socket.user ? `(${socket.user.name})` : '(anonymous)'}`);

    // Authenticated user joins their personal room
    if (socket.user) {
      socket.join(`user_${socket.user._id}`);
      console.log(`👤 User ${socket.user.name} joined room user_${socket.user._id}`);
    }

    // ─── JOIN TRACKING ROOM (trusted contacts watching a live SOS) ───
    socket.on('join_track', async (data) => {
      const { token } = data;
      try {
        const track = await LocationTrack.findOne({
          shareToken: token,
          isActive: true,
          expiresAt: { $gt: new Date() }
        });

        if (track) {
          socket.join(`track_${token}`);
          socket.emit('track_joined', { success: true, trackId: track._id });
          console.log(`📍 Socket ${socket.id} joined track room: ${token}`);
        } else {
          socket.emit('track_error', { error: 'Invalid or expired tracking token.' });
        }
      } catch (err) {
        socket.emit('track_error', { error: 'Failed to join tracking room.' });
      }
    });

    // ─── LOCATION UPDATE FROM SOS USER ───────────────────────────────
    socket.on('location_ping', async (data) => {
      if (!socket.user) return;

      const { alertId, lat, lng, accuracy, batteryLevel } = data;

      // Find the active track
      const track = await LocationTrack.findOneAndUpdate(
        { sosAlert: alertId, user: socket.user._id, isActive: true },
        {
          $push: {
            trail: { lat, lng, accuracy, batteryLevel, timestamp: new Date() }
          }
        },
        { new: true }
      );

      if (track) {
        // Broadcast to all watchers
        io.to(`track_${track.shareToken}`).emit('location_update', {
          lat, lng, accuracy, batteryLevel, timestamp: new Date()
        });
      }
    });

    // ─── SOS CANCEL / RESOLVE ────────────────────────────────────────
    socket.on('sos_cancel', (data) => {
      if (!socket.user) return;
      io.to(`user_${socket.user._id}`).emit('sos_cancelled', data);
    });

    // ─── FAKE CALL REQUEST ───────────────────────────────────────────
    socket.on('fake_call', (data) => {
      if (!socket.user) return;
      socket.emit('incoming_call', {
        caller: data.callerName || 'Mom',
        callerNumber: data.callerNumber || '+1 (555) 000-0000',
        timestamp: new Date()
      });
    });

    // ─── COMMUNITY ALERT SUBSCRIPTION ───────────────────────────────
    socket.on('subscribe_area', (data) => {
      const { lat, lng } = data;
      // Create a geohash-like room key (simplified grid: 0.01 degree ≈ 1km)
      const gridLat = Math.floor(parseFloat(lat) * 10) / 10;
      const gridLng = Math.floor(parseFloat(lng) * 10) / 10;
      const roomKey = `area_${gridLat}_${gridLng}`;
      socket.join(roomKey);
      socket.emit('area_subscribed', { roomKey });
    });

    // ─── DISCONNECT ──────────────────────────────────────────────────
    socket.on('disconnect', (reason) => {
      console.log(`🔌 Socket disconnected: ${socket.id} (${reason})`);
    });
  });

  return io;
};

module.exports = initializeSocket;
