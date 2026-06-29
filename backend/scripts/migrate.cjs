require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Import Schemas
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');

const runMigration = async () => {
  const mongoURI = process.env.MONGO_URI;
  if (!mongoURI) {
    console.error('Migration failed: MONGO_URI environment variable is missing in the .env configuration.');
    process.exit(1);
  }

  console.log('---------------------------------------------------------');
  console.log('📊 DATABASE MIGRATION ENGINE - PLANVIBE PRO');
  console.log('---------------------------------------------------------');
  console.log(`Connecting to: ${mongoURI.split('@')[1] || mongoURI}`);

  try {
    // 1. Connect to Database
    await mongoose.connect(mongoURI);
    console.log('✔ Connected to MongoDB successfully.');

    // 2. Clear Existing Collections (Ensures clean state)
    console.log('⚙ Clearing legacy table registers...');
    await User.deleteMany({});
    await Project.deleteMany({});
    await Task.deleteMany({});
    console.log('✔ Legacy registers cleared.');

    // 3. Create Indexes explicitly to ensure performance triggers are armed
    console.log('⚙ Rebuilding indexes...');
    await User.syncIndexes();
    await Project.syncIndexes();
    await Task.syncIndexes();
    console.log('✔ Core indexes created.');

    // 4. Seed Collaborator Accounts
    console.log('⚙ Migrating core user roles...');

    // Hash passwords securely
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password', salt);

    const usersToInsert = [
      {
        name: 'Sarah Connor',
        email: 'admin@pms.com',
        password: hashedPassword,
        role: 'Admin',
      },
      {
        name: 'John Doe',
        email: 'member@pms.com',
        password: hashedPassword,
        role: 'Member',
      },
      {
        name: 'Jane Foster',
        email: 'jane@pms.com',
        password: hashedPassword,
        role: 'Member',
      },
      {
        name: 'Bruce Banner',
        email: 'bruce@pms.com',
        password: hashedPassword,
        role: 'Member',
      }
    ];

    const insertedUsers = await User.insertMany(usersToInsert);
    console.log(`✔ Inserted ${insertedUsers.length} collaborator account records.`);

    // Extract user objects for mapping references
    const adminUser = insertedUsers.find(u => u.role === 'Admin');
    const johnMember = insertedUsers.find(u => u.email === 'member@pms.com');
    const janeMember = insertedUsers.find(u => u.email === 'jane@pms.com');
    const bruceMember = insertedUsers.find(u => u.email === 'bruce@pms.com');

    // 5. Seed Core Projects
    console.log('⚙ Migrating project workspaces...');
    const projectsToInsert = [
      {
        name: 'Alpha Core Portal',
        description: 'Design and deploy the corporate client dashboard using React & Tailwind.',
        createdBy: adminUser._id,
        members: [adminUser._id, johnMember._id, janeMember._id],
      },
      {
        name: 'Database Migration v2',
        description: 'Migrate legacy relational database to secure cloud-based clusters with zero downtime.',
        createdBy: adminUser._id,
        members: [adminUser._id, janeMember._id, bruceMember._id],
      },
      {
        name: 'Marketing Campaign Launch',
        description: 'Coordinate digital assets and target landing pages for the product launch.',
        createdBy: johnMember._id,
        members: [johnMember._id, bruceMember._id],
      }
    ];

    const insertedProjects = await Project.insertMany(projectsToInsert);
    console.log(`✔ Inserted ${insertedProjects.length} project board workspaces.`);

    // Extract project ids
    const alphaProj = insertedProjects.find(p => p.name === 'Alpha Core Portal');
    const dbProj = insertedProjects.find(p => p.name === 'Database Migration v2');
    const marketingProj = insertedProjects.find(p => p.name === 'Marketing Campaign Launch');

    // 6. Seed Operational Tasks
    console.log('⚙ Migrating deliverables and task logs...');
    const tasksToInsert = [
      {
        title: 'Review System Architecture Wireframes',
        description: 'Inspect initial screen wireframes and approve UX flows with stakeholders.',
        project: alphaProj._id,
        assignedTo: adminUser._id,
        status: 'Completed',
        dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        priority: 'High',
        createdBy: adminUser._id,
        comments: [
          {
            text: 'All screens look fantastic! Approved.',
            user: adminUser._id,
            userName: adminUser.name,
            createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
          }
        ],
        activityLogs: [
          { action: 'Task created', user: adminUser._id, userName: adminUser.name, createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) },
          { action: "Updated status to 'Completed'", user: adminUser._id, userName: adminUser.name, createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) }
        ],
        attachments: [],
      },
      {
        title: 'Set up Vite React Project Structure',
        description: 'Initialize repo, configure Tailwind CSS, routing, and axios client wrapper.',
        project: alphaProj._id,
        assignedTo: johnMember._id,
        status: 'In Progress',
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        priority: 'High',
        createdBy: adminUser._id,
        comments: [
          {
            text: 'Installed Tailwind successfully. Working on routing now.',
            user: johnMember._id,
            userName: johnMember.name,
            createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          }
        ],
        activityLogs: [
          { action: 'Task created', user: adminUser._id, userName: adminUser.name, createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000) },
          { action: "Updated status to 'In Progress'", user: johnMember._id, userName: johnMember.name, createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) }
        ],
        attachments: [],
      },
      {
        title: 'Create MongoDB Sharding Strategy',
        description: 'Prepare cluster specification details to ensure smooth scaling to 1M+ active records.',
        project: dbProj._id,
        assignedTo: janeMember._id,
        status: 'Pending',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        priority: 'Medium',
        createdBy: adminUser._id,
        comments: [],
        activityLogs: [
          { action: 'Task created', user: adminUser._id, userName: adminUser.name, createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000) }
        ],
        attachments: [],
      },
      {
        title: 'Draft Marketing Press Release',
        description: 'Write launch statement focusing on AI automation modules and developer experience.',
        project: marketingProj._id,
        assignedTo: bruceMember._id,
        status: 'Pending',
        dueDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // Overdue Task
        priority: 'Low',
        createdBy: johnMember._id,
        comments: [],
        activityLogs: [
          { action: 'Task created', user: johnMember._id, userName: johnMember.name, createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000) }
        ],
        attachments: [],
      },
      {
        title: 'Design API Gateway Spec',
        description: 'Document endpoints, request models, parameters, response models, and rate limits.',
        project: dbProj._id,
        assignedTo: null, // Unassigned
        status: 'Pending',
        dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        priority: 'Medium',
        createdBy: adminUser._id,
        comments: [],
        activityLogs: [
          { action: 'Task created', user: adminUser._id, userName: adminUser.name, createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000) }
        ],
        attachments: [],
      }
    ];

    const insertedTasks = await Task.insertMany(tasksToInsert);
    console.log(`✔ Inserted ${insertedTasks.length} task deliverable cards.`);

    console.log('---------------------------------------------------------');
    console.log('🎉 DATABASE MIGRATION AND SEEDING COMPLETED SUCCESSFULLY');
    console.log('---------------------------------------------------------');
    console.log('Default credentials to access this environment:');
    console.log('🔑 Admin Account: admin@pms.com / password');
    console.log('🔑 Member Account: member@pms.com / password');
    console.log('---------------------------------------------------------');

    // Close Database Connection gracefully
    await mongoose.connection.close();
    process.exit(0);

  } catch (error) {
    console.error('❌ MIGRATION CRITICAL EXCEPTION:', error.message);
    process.exit(1);
  }
};

// Fire the migration
runMigration();
