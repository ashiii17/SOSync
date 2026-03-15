const jwt = require('jsonwebtoken');

const socketHandler = (io) => {
  // Authenticate socket connections with JWT
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication error'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 User connected: ${socket.userId}`);

    // User joins their own room so others can target them by userId
    socket.join(socket.userId);

    // User can join multiple contact rooms to receive their updates
    socket.on('join:contacts', (contactIds) => {
      contactIds.forEach(id => socket.join(id));
    });

    // Real-time location ping (lightweight alternative to REST update)
    socket.on('location:ping', (data) => {
      const { sharedWithIds, lat, lng } = data;
      sharedWithIds.forEach(id => {
        io.to(id).emit('tracking:update', {
          userId: socket.userId,
          lat, lng,
          timestamp: new Date()
        });
      });
    });

    socket.on('disconnect', () => {
      console.log(`❌ User disconnected: ${socket.userId}`);
    });
  });
};

module.exports = { socketHandler };
