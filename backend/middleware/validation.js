const mongoose = require('mongoose');

// Helper to validate ObjectId
exports.isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// Register validation middleware
exports.validateRegister = (req, res, next) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      error: 'Please provide name, email, and password',
    });
  }

  const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      error: 'Please provide a valid email address',
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      error: 'Password must be at least 6 characters long',
    });
  }

  if (role && !['Admin', 'Member'].includes(role)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid role. Only Admin and Member roles are permitted',
    });
  }

  next();
};

// Login validation middleware
exports.validateLogin = (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: 'Please provide both email and password',
    });
  }

  next();
};

// Project validation middleware
exports.validateProject = (req, res, next) => {
  const { name } = req.body;

  if (!name || name.trim() === '') {
    return res.status(400).json({
      success: false,
      error: 'Project name is required',
    });
  }

  next();
};

// Task validation middleware
exports.validateTask = (req, res, next) => {
  const { title, project } = req.body;

  if (!title || title.trim() === '') {
    return res.status(400).json({
      success: false,
      error: 'Task title is required',
    });
  }

  if (!project) {
    return res.status(400).json({
      success: false,
      error: 'Project reference is required',
    });
  }

  if (!exports.isValidObjectId(project)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid Project ID format',
    });
  }

  next();
};
