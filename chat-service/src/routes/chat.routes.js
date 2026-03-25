const router = require('express').Router();
const jwt = require('jsonwebtoken');
const Message = require('../models/Message.model');
const Notification = require('../models/Notification.model');

// Auth middleware
const authenticate = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'No token' });
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch { res.status(401).json({ success: false, message: 'Invalid token' }); }
};

router.use(authenticate);

// GET messages for a project
router.get('/messages/:projectId', async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const messages = await Message.find({ projectId: req.params.projectId, isDeleted: false })
      .sort({ createdAt: -1 }).skip(skip).limit(Number(limit));
    res.json({ success: true, data: messages.reverse() });
  } catch (err) { next(err); }
});

// DELETE message
router.delete('/messages/:id', async (req, res, next) => {
  try {
    const msg = await Message.findById(req.params.id);
    if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });
    if (msg.sender.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    msg.isDeleted = true;
    msg.content = '[Message deleted]';
    await msg.save();
    // Broadcast deletion
    req.app.get('io')?.to(`project:${msg.projectId}`).emit('message_deleted', { messageId: msg._id });
    res.json({ success: true, message: 'Message deleted' });
  } catch (err) { next(err); }
});

// GET notifications for current user
router.get('/notifications', async (req, res, next) => {
  try {
    const { unreadOnly, page = 1, limit = 20 } = req.query;
    const query = { userId: req.user.id };
    if (unreadOnly === 'true') query.isRead = false;
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));
    const unreadCount = await Notification.countDocuments({ userId: req.user.id, isRead: false });
    res.json({ success: true, data: notifications, unreadCount });
  } catch (err) { next(err); }
});

// PATCH mark notification as read
router.patch('/notifications/:id/read', async (req, res, next) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, { isRead: true });
    res.json({ success: true });
  } catch (err) { next(err); }
});

// PATCH mark all notifications as read
router.patch('/notifications/read-all', async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user.id, isRead: false }, { isRead: true });
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err) { next(err); }
});

// POST send notification (internal use)
router.post('/notifications', async (req, res, next) => {
  try {
    const { userId, type, title, body, data } = req.body;
    const notification = await Notification.create({ userId, type, title, body, data: data || {} });
    // Push via Socket.io
    req.app.get('io')?.to(`user:${userId}`).emit('notification', notification);
    res.status(201).json({ success: true, data: notification });
  } catch (err) { next(err); }
});

module.exports = router;
