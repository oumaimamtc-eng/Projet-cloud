const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { getProjects, getProjectById, createProject, updateProject, deleteProject, addMember, removeMember, getStats } = require('../controllers/project.controller');

router.use(authenticate);

router.get('/stats', getStats);
router.get('/', getProjects);
router.post('/', createProject);
router.get('/:id', getProjectById);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);
router.post('/:id/members', addMember);
router.delete('/:id/members/:userId', removeMember);

module.exports = router;
