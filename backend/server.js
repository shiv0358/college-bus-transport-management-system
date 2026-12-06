import express from 'express';
import cors from 'cors';
import 'dotenv/config';

import { connectDatabase } from './config/db.js';

import authRoutes from './routes/authRoutes.js';
import routeRoutes from './routes/routeRoutes.js';
import stopRoutes from './routes/stopRoutes.js';
import scheduleRoutes from './routes/scheduleRoutes.js';

const app = express();

app.use(cors());
app.use(express.json());

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/stops', stopRoutes);
app.use('/api/schedules', scheduleRoutes);

// Health check
app.get('/api/health', (request, response) => {
  response.json({
    status: 'ok',
    message: 'College Transport Backend is running',
  });
});

const PORT = process.env.PORT || 5001;

async function startServer() {
  try {
    await connectDatabase();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Server startup failed:', error);
    process.exit(1);
  }
}

startServer();

export default app;