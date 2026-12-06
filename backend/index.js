import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';

dotenv.config();

import connectDB from './config/db.js';
import { configureCloudinary } from './config/cloudinary.js';
import { rejectMongoOperators } from './utils/sanitize.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { startReminderScheduler } from './services/reminderScheduler.js';

import authRoutes from './routes/authRoutes.js';
import patientRoutes from './routes/patientRoutes.js';
import memoryRoutes from './routes/memoryRoutes.js';
import reminderRoutes from './routes/reminderRoutes.js';
import timelineRoutes from './routes/timelineRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import emergencyRoutes from './routes/emergencyRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';

export const app = express();

if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean);
app.use(helmet());
app.use(cors({
  origin: (origin, cb) => (!origin || allowedOrigins.includes(origin) ? cb(null, true) : cb(null, false)),
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
// Express 5 leaves req.body undefined when no body is sent; normalise so controllers can read it safely.
app.use((req, res, next) => { if (req.body === undefined || req.body === null) req.body = {}; next(); });
app.use(rejectMongoOperators);

app.get('/', (req, res) => res.status(200).json({ success: true, message: 'Welcome to SiddhiSaathi API' }));
app.get('/api/health', (req, res) => res.status(200).json({ success: true, message: 'SiddhiSaathi backend is running' }));

app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/memories', memoryRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/timeline', timelineRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/uploads', uploadRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 8080;

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET must be set in .env and be at least 32 characters long.');
    }
    await connectDB();
    if (!configureCloudinary()) console.warn('Cloudinary is not configured: image uploads are disabled.');
    if (!process.env.GEMINI_API_KEY) console.warn('GEMINI_API_KEY is not set: AI quiz and chat are disabled.');
    startReminderScheduler();
    app.listen(PORT, () => {
      console.log(`SiddhiSaathi server running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error('Server startup failed:', error.message);
    process.exit(1);
  }
};

if (process.env.NODE_ENV !== 'test') startServer();
