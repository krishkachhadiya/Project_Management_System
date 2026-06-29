const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const mongoose = require('mongoose');

// @desc    Get dashboard metrics overview
// @route   GET /api/dashboard/overview
// @access  Private
exports.getDashboardOverview = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const isAdmin = req.user.role === 'Admin';

    // 1. Project filtering based on role
    const projectFilter = isAdmin ? {} : {
      $or: [
        { createdBy: userId },
        { members: userId }
      ]
    };

    // Get project IDs that the user has access to
    const visibleProjects = await Project.find(projectFilter).select('_id');
    const visibleProjectIds = visibleProjects.map(p => p._id);

    // 2. Task filter based on visible projects
    const taskFilter = isAdmin
  ? {}
  : {
      $or: [
        {
          project: { $in: visibleProjectIds }
        },
        {
          assignedTo: userId
        },
        {
          createdBy: userId
        }
      ]
    };

    // --- PIPELINE 1: Tasks by Status ---
    const tasksByStatusPipeline = [
      { $match: taskFilter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ];
    const tasksByStatusRaw = await Task.aggregate(tasksByStatusPipeline);
    const tasksByStatus = {
      Pending: 0,
      'In Progress': 0,
      Completed: 0,
      Cancelled: 0
    };
    tasksByStatusRaw.forEach(item => {
      if (tasksByStatus.hasOwnProperty(item._id)) {
        tasksByStatus[item._id] = item.count;
      }
    });

    // --- PIPELINE 2: Tasks Per Project ---
    const tasksPerProjectPipeline = [
      { $match: taskFilter },
      {
        $group: {
          _id: '$project',
          taskCount: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'projects',
          localField: '_id',
          foreignField: '_id',
          as: 'projectInfo'
        }
      },
      { $unwind: '$projectInfo' },
      {
        $project: {
          _id: 1,
          projectName: '$projectInfo.name',
          taskCount: 1
        }
      }
    ];
    const tasksPerProject = await Task.aggregate(tasksPerProjectPipeline);

    // --- Simple Counts and Lists ---
    const totalProjects = await Project.countDocuments(projectFilter);
    const totalTasks = await Task.countDocuments(taskFilter);
    const membersCount = await User.countDocuments({});

    // Overdue tasks: Due date is past today, and status is not 'Completed' or 'Cancelled'
    const today = new Date();
    const overdueTasksFilter = {
      ...taskFilter,
      dueDate: { $lt: today },
      status: { $nin: ['Completed', 'Cancelled'] }
    };
    const overdueTasks = await Task.countDocuments(overdueTasksFilter);

    // Recent 5 projects
    const recentProjects = await Project.find(projectFilter)
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    // Recent 5 tasks
    const recentTasks = await Task.find(taskFilter)
      .populate('project', 'name')
      .populate('assignedTo', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      data: {
        totalProjects,
        totalTasks,
        tasksByStatus,
        overdueTasks,
        tasksPerProject,
        recentTasks,
        recentProjects,
        membersCount
      }
    });
  } catch (err) {
    next(err);
  }
};
