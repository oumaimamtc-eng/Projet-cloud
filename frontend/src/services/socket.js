import { io } from 'socket.io-client';

let socket = null;

export const connectSocket = (token) => {
  if (socket?.connected) return socket;

  const URL = process.env.REACT_APP_API_URL || '';
  socket = io(URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5,
  });

  socket.on('connect', () => {
    console.log('🔌 Socket connected:', socket.id);
    socket.emit('join_notifications');
  });

  socket.on('connect_error', (err) => {
    console.error('Socket connection error:', err.message);
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', reason);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;

export const joinProject = (projectId) => {
  socket?.emit('join_project', projectId);
};

export const leaveProject = (projectId) => {
  socket?.emit('leave_project', projectId);
};

export const sendMessage = (projectId, content) => {
  socket?.emit('send_message', { projectId, content });
};

export const startTyping = (projectId) => {
  socket?.emit('typing_start', { projectId });
};

export const stopTyping = (projectId) => {
  socket?.emit('typing_stop', { projectId });
};
