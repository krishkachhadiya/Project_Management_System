const Project = require('../models/Project');
const Task = require('../models/Task');

// @desc    Create a new project
// @route   POST /api/projects
// @access  Private (Admin or Member)
exports.createProject = async (req, res, next) => {
  try {
    const { name, description, members } = req.body;

    // Automatically set createdBy to the logged in user
    const project = await Project.create({
      name,
      description: description || '',
      createdBy: req.user._id,
      members: members || [req.user._id], // Default includes creator
    });

    res.status(201).json({
      success: true,
      data: project,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all projects
// @route   GET /api/projects
// @access  Private (Admin or Member)
exports.getProjects = async (req, res, next) => {
  try {
    let query;

    // Admin can see all projects; Members see projects they created or are members of
    if (req.user.role === 'Admin') {
      query = Project.find();
    } else {
      query = Project.find({
        $or: [
          { createdBy: req.user._id },
          { members: req.user._id },
        ],
      });
    }

    // Populate creator and members
    const projects = await query
      .populate('createdBy', 'name email role')
      .populate('members', 'name email role');

    res.status(200).json({
      success: true,
      count: projects.length,
      data: projects,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get a single project
// @route   GET /api/projects/:id
// @access  Private
exports.getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('createdBy', 'name email role')
      .populate('members', 'name email role');

    if (!project) {
      return res.status(404).json({
        success: false,
        error: `Project not found with id: ${req.params.id}`,
      });
    }

    // Authorization check: Must be Admin, creator, or member
    const isCreator = project.createdBy._id.toString() === req.user._id.toString();
    const isMember = project.members.some(
      (m) => m._id.toString() === req.user._id.toString()
    );

    if (req.user.role !== 'Admin' && !isCreator && !isMember) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to view this project',
      });
    }

    res.status(200).json({
      success: true,
      data: project,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update a project
// @route   PUT /api/projects/:id
// @access  Private
exports.updateProject = async (req, res, next) => {
  try {
    let project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: `Project not found with id: ${req.params.id}`,
      });
    }

    // Authorization: Only Admin or Project Creator can edit projects
    const isCreator = project.createdBy.toString() === req.user._id.toString();
    if (req.user.role !== 'Admin' && !isCreator) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this project',
      });
    }

    const { name, description, members } = req.body;

    project = await Project.findByIdAndUpdate(
      req.params.id,
      { name, description, members },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      data: project,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete a project
// @route   DELETE /api/projects/:id
// @access  Private
exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: `Project not found with id: ${req.params.id}`,
      });
    }

    // Role Based Access:
    // Admin: Can delete any project
    // Member: Can delete own project
    const isCreator = project.createdBy.toString() === req.user._id.toString();
    if (req.user.role !== 'Admin' && !isCreator) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this project. Only project creators or Admins can perform this action.',
      });
    }

    // Delete associated tasks
    await Task.deleteMany({ project: project._id });

    // Delete the project itself
    await project.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Project and all its tasks have been deleted',
      data: {},
    });
  } catch (err) {
    next(err);
  }
};
