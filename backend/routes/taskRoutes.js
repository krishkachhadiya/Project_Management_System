const express = require('express');
const router = express.Router();
const {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  addTaskComment,
  addTaskAttachment,
} = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const { validateTask } = require('../middleware/validation');

router
  .route('/')
  .post(protect, validateTask, createTask)
  .get(protect, getTasks);

router
  .route('/:id')
  .get(protect, getTaskById)
  .put(protect, updateTask)
  .delete(protect, deleteTask);

router.post('/:id/comments', protect, addTaskComment);
router.post('/:id/attachments', protect, addTaskAttachment);

module.exports = router;
