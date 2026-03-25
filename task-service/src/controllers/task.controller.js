const Task = require('../models/Task.model');

const getTasks = async (req, res, next) => {
  try {
    const { projectId, status, priority, assigneeId, search, page = 1, limit = 50 } = req.query;
    if (!projectId) return res.status(400).json({ success: false, message: 'projectId is required' });

    const query = { projectId };
    if (status)     query.status = status;
    if (priority)   query.priority = priority;
    if (assigneeId) query['assignees.userId'] = assigneeId;
    if (search)     query.$text = { $search: search };

    const tasks = await Task.find(query).sort({ order: 1, createdAt: -1 });

    const kanban = {
      todo:        tasks.filter(t => t.status === 'todo'),
      in_progress: tasks.filter(t => t.status === 'in_progress'),
      done:        tasks.filter(t => t.status === 'done'),
    };

    res.json({ success: true, data: tasks, kanban });
  } catch (err) { next(err); }
};

const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    res.json({ success: true, data: task });
  } catch (err) { next(err); }
};

const createTask = async (req, res, next) => {
  try {
    const { title, description, priority, deadline, projectId, assignees, status } = req.body;

    const task = await Task.create({
      title, description, priority, deadline, projectId,
      status: status || 'todo',
      assignees: assignees || [],
      createdBy: { userId: req.user.id, username: req.user.username },
    });

    res.status(201).json({ success: true, message: 'Task created', data: task });
  } catch (err) { next(err); }
};

const updateTask = async (req, res, next) => {
  try {
    const allowed = ['title', 'description', 'priority', 'deadline', 'status', 'assignees', 'order'];
    const updates = {};
    allowed.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const task = await Task.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    res.json({ success: true, message: 'Task updated', data: task });
  } catch (err) { next(err); }
};

const updateStatus = async (req, res, next) => {
  try {
    const { status, order } = req.body;
    const validStatuses = ['todo', 'in_progress', 'done'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: `Status must be one of: ${validStatuses.join(', ')}` });
    }

    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { status, ...(order !== undefined && { order }) },
      { new: true }
    );
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    res.json({ success: true, message: 'Status updated', data: task });
  } catch (err) { next(err); }
};

const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    res.json({ success: true, message: 'Task deleted' });
  } catch (err) { next(err); }
};

const addComment = async (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ success: false, message: 'Comment content is required' });

    const task = await Task.findByIdAndUpdate(
      req.params.id,
      {
        $push: {
          comments: {
            content: content.trim(),
            author: { userId: req.user.id, username: req.user.username },
          },
        },
      },
      { new: true }
    );
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    res.status(201).json({ success: true, message: 'Comment added', data: task.comments[task.comments.length - 1] });
  } catch (err) { next(err); }
};

const deleteComment = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const comment = task.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });

    const isAuthor = comment.author.userId.toString() === req.user.id.toString();
    if (!isAuthor && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    comment.deleteOne();
    await task.save();
    res.json({ success: true, message: 'Comment deleted' });
  } catch (err) { next(err); }
};

const getTaskStats = async (req, res, next) => {
  try {
    const { projectId } = req.query;
    const matchStage = projectId ? { $match: { projectId: require('mongoose').Types.ObjectId.createFromHexString(projectId) } } : { $match: {} };

    const [byStatus, byPriority, byAssignee] = await Promise.all([
      Task.aggregate([matchStage, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Task.aggregate([matchStage, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
      Task.aggregate([
        matchStage,
        { $unwind: { path: '$assignees', preserveNullAndEmptyArrays: true } },
        { $group: { _id: '$assignees.username', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
    ]);

    res.json({ success: true, data: { byStatus, byPriority, byAssignee } });
  } catch (err) { next(err); }
};

module.exports = { getTasks, getTaskById, createTask, updateTask, updateStatus, deleteTask, addComment, deleteComment, getTaskStats };
