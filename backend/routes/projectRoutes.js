const express = require('express');
const router = express.Router();
const {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');
const { protect } = require('../middleware/auth');
const { validateProject } = require('../middleware/validation');

router
  .route('/')
  .post(protect, validateProject, createProject)
  .get(protect, getProjects);

router
  .route('/:id')
  .get(protect, getProjectById)
  .put(protect, validateProject, updateProject)
  .delete(protect, deleteProject);

module.exports = router;
