/**
 * @file server.js
 * @description TaskFlow Chat Service – Real-time messaging with Socket.io
 * Handles project chat rooms, notifications, and online presence
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const Redis = require('ioredis');

const chatRoutes = require('./routes/chat.routes');
const Message = require('./models/Message.model');
const Notification = require('./models/Notification.model');
const { errorHandler } = require('./middleware/error.middleware');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 4004;

// ── Redis for online presence & pub/sub ────────────────────────
let redis;
try {
  redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
  redis.on('connect', () => console.log('✅ Chat Service: Redis connected'));
  redis.on('error', (err) => console.error('Redis error:', err.message));
} catch (err) {
  console.warn('⚠️  Redis unavailable, proceeding without it');
}

// ── Socket.io Setup ─────────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  pingTimeout: 60000,
});

// Socket.io JWT Authentication middleware
io.use((socket, next) => {
  const token = socket.handshake.auth.token || socket.handshake.query.token;
  if (!token) return next(new Error('Authentication token required'));
  try {
    socket.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

// Track online users: { socketId -> { userId, username } }
const onlineUsers = new Map();

io.on('connection', async (socket) => {
  const { id: userId, username } = socket.user;
  console.log(`🟢 ${username} connected [${socket.id}]`);

  // Store online presence
  onlineUsers.set(socket.id, { userId, username });
  if (redis) await redis.sadd('online_users', userId);

  // Broadcast updated online list
  io.emit('online_users', [...new Set([...onlineUsers.values()].map(u => u.userId))]);

  // ── Join project room ─────────────────────────────────────────
  socket.on('join_project', (projectId) => {
    socket.join(`project:${projectId}`);
    socket.to(`project:${projectId}`).emit('user_joined', { userId, username, projectId });
    console.log(`${username} joined project:${projectId}`);
  });

  socket.on('leave_project', (projectId) => {
    socket.leave(`project:${projectId}`);
    socket.to(`project:${projectId}`).emit('user_left', { userId, username, projectId });
  });

  // ── Send message ──────────────────────────────────────────────
  socket.on('send_message', async (data) => {
    try {
      const { projectId, content, type = 'text' } = data;
      if (!projectId || !content?.trim()) return;

      const message = await Message.create({
        projectId,
        content: content.trim(),
        type,
        sender: { userId, username },
      });

      // Emit to all in project room (including sender)
      io.to(`project:${projectId}`).emit('new_message', message);
    } catch (err) {
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // ── Typing indicator ──────────────────────────────────────────
  socket.on('typing_start', ({ projectId }) => {
    socket.to(`project:${projectId}`).emit('user_typing', { userId, username, projectId });
  });

  socket.on('typing_stop', ({ projectId }) => {
    socket.to(`project:${projectId}`).emit('user_stop_typing', { userId, username, projectId });
  });

  // ── Notifications ─────────────────────────────────────────────
  socket.on('join_notifications', () => {
    socket.join(`user:${userId}`);
  });

  // ── Disconnect ────────────────────────────────────────────────
  socket.on('disconnect', async () => {
    onlineUsers.delete(socket.id);
    if (redis) await redis.srem('online_users', userId);
    io.emit('online_users', [...new Set([...onlineUsers.values()].map(u => u.userId))]);
    console.log(`🔴 ${username} disconnected`);
  });
});

// Expose io for use in controllers
app.set('io', io);

// ── Express Middleware ──────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: '*', methods: ['GET','POST','PUT','DELETE'] }));
app.use(express.json({ limit: '10mb' }));
app.use(morgan('combined'));

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'chat-service', timestamp: new Date().toISOString() }));
app.use('/api/chat', chatRoutes);
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use(errorHandler);

// ── DB Connection ───────────────────────────────────────────────
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Chat Service: MongoDB connected');
  } catch (err) {
    console.error('❌ MongoDB error:', err.message);
    setTimeout(connectDB, 5000);
  }
};

connectDB().then(() => {
  server.listen(PORT, () => console.log(`🚀 Chat Service running on port ${PORT}`));
});

// Export io for notifications from other services
module.exports = { app, io };
