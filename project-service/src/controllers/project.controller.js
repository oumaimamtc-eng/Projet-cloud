const Project = require('../models/Project.model');

const getProjects = async (req, res, next) => {
  try {
    const { name, status, startDate, endDate, categoryId, page = 1, limit = 20 } = req.query;
    const userId = req.user.id;

    const query = {
      $or: [
        { owner: userId },
        { 'members.userId': userId },
      ],
    };

    if (name)       query.name = { $regex: name, $options: 'i' };
    if (status)     query.status = status;
    if (categoryId) query.category = categoryId;
    if (startDate)  query.startDate = { $gte: new Date(startDate) };
    if (endDate)    query.endDate   = { $lte: new Date(endDate) };

    const skip = (Number(page) - 1) * Number(limit);
    const [projects, total] = await Promise.all([
      Project.find(query)
        .populate('category', 'name color')
        .skip(skip).limit(Number(limit))
        .sort({ createdAt: -1 }),
      Project.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: projects,
      pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / limit) },
    });
  } catch (err) { next(err); }
};

const getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).populate('category', 'name color');
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const userId = req.user.id.toString();
    const isMember = project.owner.toString() === userId ||
      project.members.some(m => m.userId.toString() === userId);
    if (!isMember && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, data: project });
  } catch (err) { next(err); }
};

const createProject = async (req, res, next) => {
  try {
    const { name, description, startDate, endDate, status, category } = req.body;

    const project = await Project.create({
      name, description, startDate, endDate,
      status: status || 'active',
      category: category || null,
      owner: req.user.id,
      members: [{
        userId: req.user.id,
        username: req.user.username,
        email: req.user.email,
        role: 'owner',
      }],
    });

    const populated = await project.populate('category', 'name color');
    res.status(201).json({ success: true, message: 'Project created', data: populated });
  } catch (err) { next(err); }
};

const updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const isOwner = project.owner.toString() === req.user.id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only project owner can update' });
    }

    const allowed = ['name', 'description', 'startDate', 'endDate', 'status', 'category'];
    allowed.forEach(f => { if (req.body[f] !== undefined) project[f] = req.body[f]; });
    await project.save();
    const updated = await project.populate('category', 'name color');
    res.json({ success: true, message: 'Project updated', data: updated });
  } catch (err) { next(err); }
};

/**
 * @route DELETE /api/projects/:id
 */
const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const isOwner = project.owner.toString() === req.user.id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only project owner can delete' });
    }

    await project.deleteOne();
    res.json({ success: true, message: 'Project deleted' });
  } catch (err) { next(err); }
};

const addMember = async (req, res, next) => {
  try {
    const { userId, username, email, role = 'member' } = req.body;
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const isOwner = project.owner.toString() === req.user.id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only owner can add members' });
    }

    const alreadyMember = project.members.some(m => m.userId.toString() === userId);
    if (alreadyMember) return res.status(409).json({ success: false, message: 'User is already a member' });

    project.members.push({ userId, username, email, role });
    await project.save();
    res.json({ success: true, message: 'Member added', data: project });
  } catch (err) { next(err); }
};

const removeMember = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const isOwner = project.owner.toString() === req.user.id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only owner can remove members' });
    }

    project.members = project.members.filter(m => m.userId.toString() !== req.params.userId);
    await project.save();
    res.json({ success: true, message: 'Member removed', data: project });
  } catch (err) { next(err); }
};

const getStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const baseQuery = { $or: [{ owner: userId }, { 'members.userId': userId }] };

    const [total, byStatus] = await Promise.all([
      Project.countDocuments(baseQuery),
      Project.aggregate([
        { $match: baseQuery },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    res.json({ success: true, data: { total, byStatus } });
  } catch (err) { next(err); }
};

module.exports = { getProjects, getProjectById, createProject, updateProject, deleteProject, addMember, removeMember, getStats };
