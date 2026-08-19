const { Server } = require('socket.io');
const { isOriginAllowed } = require('./cors');

let io = null;

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`Socket CORS blocked for origin: ${origin}`));
        }
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`🔌 Socket connected: ${socket.id}`);
    }

    socket.on('join_branch', (branchId) => {
      if (branchId) {
        // Clean up previous branch rooms first
        const rooms = Array.from(socket.rooms);
        rooms.forEach((room) => {
          if (room.startsWith('branch_') && room !== `branch_${branchId}`) {
            socket.leave(room);
            if (process.env.NODE_ENV === 'development') {
              console.log(`👤 Socket ${socket.id} left room: ${room}`);
            }
          }
        });

        socket.join(`branch_${branchId}`);
        if (process.env.NODE_ENV === 'development') {
          console.log(`👤 Socket ${socket.id} joined room: branch_${branchId}`);
        }
      }
    });

    socket.on('join_super_admin', () => {
      socket.join('super_admin');
      if (process.env.NODE_ENV === 'development') {
        console.log(`👤 Socket ${socket.id} joined room: super_admin`);
      }
    });

    socket.on('disconnect', () => {
      if (process.env.NODE_ENV === 'development') {
        console.log(`🔌 Socket disconnected: ${socket.id}`);
      }
    });
  });

  return io;
};

const getIO = () => {
  return io;
};

const emitToBranch = (branchId, event, data) => {
  if (io) {
    if (branchId) {
      io.to(`branch_${branchId}`).emit(event, data);
    }
    // Always push notification to super admins
    io.to('super_admin').emit(event, data);
  }
};

module.exports = {
  initSocket,
  getIO,
  emitToBranch,
};
