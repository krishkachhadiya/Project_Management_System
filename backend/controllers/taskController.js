const Task = require('../models/Task');
const Project = require('../models/Project');

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
exports.createTask = async (req, res, next) => {
  try {
    const { title, description, project, assignedTo, dueDate, priority } = req.body;

    // Verify project exists and user has access to it
    const projectDoc = await Project.findById(project);
    if (!projectDoc) {
      return res.status(404).json({
        success: false,
        error: `Project not found with id: ${project}`,
      });
    }
    // Automatically add assigned member to project
    if (assignedTo) {
      const alreadyMember = projectDoc.members.some(
        (memberId) => memberId.toString() === assignedTo.toString()
      );

      if (!alreadyMember) {
        projectDoc.members.push(assignedTo);
        await projectDoc.save();
      }
    }

    // Role-based verification
    // Members cannot assign tasks to others
    let finalAssignedTo = null;
    if (req.user.role === 'Admin') {
      finalAssignedTo = assignedTo || null;
    } else {
      // If member, task stays unassigned or assigned to themselves, cannot assign to others
      if (assignedTo && assignedTo !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          error: 'Members are not authorized to assign tasks to other users',
        });
      }
      finalAssignedTo = assignedTo || null;
    }

    const task = await Task.create({
      title,
      description: description || '',
      project,
      assignedTo: finalAssignedTo,
      dueDate: dueDate || null,
      priority: priority || 'Medium',
      createdBy: req.user._id,
      activityLogs: [
        {
          action: 'Task created',
          user: req.user._id,
          userName: req.user.name,
        },
      ],
    });

    res.status(201).json({
      success: true,
      data: task,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all tasks with filtering, sorting, pagination, search, date-range
// @route   GET /api/tasks
// @access  Private
exports.getTasks = async (req, res, next) => {
  try {
    const {
      status,
      project,
      assignedTo,
      priority,
      search,
      startDate,
      endDate,
      sortBy,
      sortOrder,
      page = 1,
      limit = 10,
    } = req.query;

    // Filter criteria object
    const filter = {};

    // Scope check: Members can only see tasks of projects they belong to
   // Scope check for Members
if (req.user.role !== 'Admin') {
  const myProjects = await Project.find({
    $or: [
      { createdBy: req.user._id },
      { members: req.user._id },
    ],
  }).select('_id');

  const projectIds = myProjects.map((p) => p._id);

  filter.$or = [
    {
      project: { $in: projectIds },
    },
    {
      assignedTo: req.user._id,
    },
    {
      createdBy: req.user._id,
    },
  ];
}

    // Direct filters
    if (status) filter.status = status;
    if (project) filter.project = project;
    if (assignedTo) filter.assignedTo = assignedTo === 'unassigned' ? null : assignedTo;
    if (priority) filter.priority = priority;

    // Search query on title and description
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    // Date range filter on dueDate
    if (startDate || endDate) {
      filter.dueDate = {};
      if (startDate) filter.dueDate.$gte = new Date(startDate);
      if (endDate) filter.dueDate.$lte = new Date(endDate);
    }

    // Pagination values
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skipNum = (pageNum - 1) * limitNum;

    // Sorting parameters
    const sortField = sortBy || 'createdAt';
    const sortDir = sortOrder === 'asc' ? 1 : -1;
    const sortObj = { [sortField]: sortDir };

    // Execute query
    const total = await Task.countDocuments(filter);
    const tasks = await Task.find(filter)
      .populate('project', 'name')
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email')
      .sort(sortObj)
      .skip(skipNum)
      .limit(limitNum);

    res.status(200).json({
      success: true,
      count: tasks.length,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
      data: tasks,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get a single task
// @route   GET /api/tasks/:id
// @access  Private
exports.getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('project', 'name members')
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email');

    if (!task) {
      return res.status(404).json({
        success: false,
        error: `Task not found with id: ${req.params.id}`,
      });
    }

    // Security check: Must belong to project members or Admin
    if (req.user.role !== 'Admin') {
      const isMember = task.project.members.some(
        (m) => m.toString() === req.user._id.toString()
      );
      if (!isMember && task.createdBy.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to view this task',
        });
      }
    }

    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update task details (including adding logs/comments)
// @route   PUT /api/tasks/:id
// @access  Private
exports.updateTask = async (req, res, next) => {
  try {
    let task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: `Task not found with id: ${req.params.id}`,
      });
    }

    // Role validation:
    // Admin: Can update everything
    // Member: Can update OWN task (created by them, or assigned to them)
    const isCreator = task.createdBy.toString() === req.user._id.toString();
    const isAssigned = task.assignedTo && task.assignedTo.toString() === req.user._id.toString();

    if (req.user.role !== 'Admin' && !isCreator && !isAssigned) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this task. You must be an Admin, creator, or assignee.',
      });
    }

    const { title, description, status, priority, dueDate, assignedTo } = req.body;

    // Member constraint: cannot assign task to other people
    if (req.user.role !== 'Admin' && assignedTo && assignedTo !== task.assignedTo?.toString()) {
      if (assignedTo !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          error: 'Members are not authorized to assign tasks to other users',
        });
      }
    }

    // Track status/priority change for activity log
    const updates = [];
    if (status && status !== task.status) {
      updates.push(`status to '${status}'`);
    }
    if (priority && priority !== task.priority) {
      updates.push(`priority to '${priority}'`);
    }
    if (assignedTo && assignedTo !== task.assignedTo?.toString()) {
      updates.push(`assignment updated`);
    }

    // Apply updates
    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (status) task.status = status;
    if (priority) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (assignedTo !== undefined) task.assignedTo = assignedTo || null;

    // Add activity log
    if (updates.length > 0) {
      task.activityLogs.push({
        action: `Updated ${updates.join(', ')}`,
        user: req.user._id,
        userName: req.user.name,
      });
    }

    await task.save();

    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private
exports.deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: `Task not found with id: ${req.params.id}`,
      });
    }

    // Role-based Access:
    // Admin: Can delete any task
    // Member: Can delete ONLY own tasks (created by them) and cannot delete other tasks
    const isCreator = task.createdBy.toString() === req.user._id.toString();

    if (req.user.role !== 'Admin' && !isCreator) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this task. Members can only delete tasks they created themselves.',
      });
    }

    await task.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Task successfully deleted',
      data: {},
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Add comment to task
// @route   POST /api/tasks/:id/comments
// @access  Private
exports.addTaskComment = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || text.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Comment text is required',
      });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found',
      });
    }

    const comment = {
      text,
      user: req.user._id,
      userName: req.user.name,
      createdAt: new Date(),
    };

    task.comments.push(comment);

    task.activityLogs.push({
      action: `Added a comment`,
      user: req.user._id,
      userName: req.user.name,
    });

    await task.save();

    res.status(201).json({
      success: true,
      data: task.comments[task.comments.length - 1],
      task,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Upload attachment to task
// @route   POST /api/tasks/:id/attachments
// @access  Private
exports.addTaskAttachment = async (req, res, next) => {
  try {
    const { name, url, size } = req.body;
    if (!name || !url) {
      return res.status(400).json({
        success: false,
        error: 'Attachment name and URL are required',
      });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found',
      });
    }

    const attachment = {
      name,
      url,
      size: size || 0,
      uploadedAt: new Date(),
    };

    task.attachments.push(attachment);
    task.activityLogs.push({
      action: `Uploaded attachment: ${name}`,
      user: req.user._id,
      userName: req.user.name,
    });

    await task.save();

    res.status(201).json({
      success: true,
      data: task.attachments[task.attachments.length - 1],
      task,
    });
  } catch (err) {
    next(err);
  }
};
