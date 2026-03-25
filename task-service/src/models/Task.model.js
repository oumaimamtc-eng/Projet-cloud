const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  content: { type: String, required: true, maxlength: 1000 },
  author: {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    username: String,
    avatar: String,
  },
}, { timestamps: true });

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Task title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
  },
  description: {
    type: String,
    trim: true,
    maxlength: [3000, 'Description cannot exceed 3000 characters'],
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium',
  },
  status: {
    type: String,
    enum: ['todo', 'in_progress', 'done'],
    default: 'todo',
  },
  deadline: { type: Date },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true, 'Project ID is required'],
  },
  createdBy: {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    username: String,
  },
  assignees: [{
    userId: { type: mongoose.Schema.Types.ObjectId },
    username: String,
    email: String,
    avatar: String,
  }],
  comments: [commentSchema],
  attachments: [{
    filename: String,
    originalName: String,
    mimetype: String,
    size: Number,
    url: String,
    uploadedBy: mongoose.Schema.Types.ObjectId,
    uploadedAt: { type: Date, default: Date.now },
  }],
  order: { type: Number, default: 0 },
}, {
  timestamps: true,
});

taskSchema.index({ projectId: 1, status: 1 });
taskSchema.index({ 'assignees.userId': 1 });
taskSchema.index({ deadline: 1 });
taskSchema.index({ priority: 1 });
taskSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Task', taskSchema);
