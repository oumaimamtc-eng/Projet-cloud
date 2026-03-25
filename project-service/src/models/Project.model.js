const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Project name is required'],
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required'],
  },
  endDate: {
    type: Date,
  },
  status: {
    type: String,
    enum: ['active', 'paused', 'completed', 'archived'],
    default: 'active',
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    default: null,
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    required: true, 
  },
  members: [{
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    username: String,
    email: String,
    role: { type: String, enum: ['owner', 'member', 'viewer'], default: 'member' },
    joinedAt: { type: Date, default: Date.now },
  }],
  taskCount: { type: Number, default: 0 },
}, {
  timestamps: true,
});

projectSchema.index({ name: 'text', description: 'text' });
projectSchema.index({ status: 1 });
projectSchema.index({ startDate: 1, endDate: 1 });
projectSchema.index({ owner: 1 });
projectSchema.index({ 'members.userId': 1 });

module.exports = mongoose.model('Project', projectSchema);
