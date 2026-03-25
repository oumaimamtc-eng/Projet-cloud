const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Category name is required'],
    trim: true,
    unique: true,
    maxlength: [50, 'Category name cannot exceed 50 characters'],
  },
  color: {
    type: String,
    default: '#6366f1',
    match: [/^#[0-9A-Fa-f]{6}$/, 'Please provide a valid hex color'],
  },
  description: { type: String, trim: true, maxlength: [200] },
  createdBy: { type: mongoose.Schema.Types.ObjectId },
}, { timestamps: true });

module.exports = mongoose.model('Category', categorySchema);
