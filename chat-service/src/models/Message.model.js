const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  content: { type: String, required: true, maxlength: 5000 },
  type: { type: String, enum: ['text', 'file', 'system'], default: 'text' },
  sender: {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    username: { type: String, required: true },
    avatar: String,
  },
  readBy: [{ userId: mongoose.Schema.Types.ObjectId, readAt: { type: Date, default: Date.now } }],
  attachments: [{
    filename: String, url: String, mimetype: String, size: Number,
  }],
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

messageSchema.index({ projectId: 1, createdAt: -1 });

module.exports = mongoose.model('Message', messageSchema);
