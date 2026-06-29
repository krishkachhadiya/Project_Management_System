require('dotenv').config();
if (!process.env.NODE_ENV || process.env.NODE_ENV === 'development') {
  const dns = require('dns');
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}


const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Initialize app
const app = express();

// Connect to Database if URI is provided (in production)
if (process.env.MONGO_URI) {
  connectDB();
} else {
  console.log('Skipping real MongoDB connection (Running in mocked/offline modes)');
}

// Enable CORS
app.use(cors());

// Body parser
app.use(express.json());

// Mount routers
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/projects', require('./routes/projectRoutes'));
app.use('/api/tasks', require('./routes/taskRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));

// Root path handler
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to the Project Management System API' });
});

// Middleware for 404
app.use(notFound);

// Global Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
