import { config } from './config/app.config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes';
import facebookRoutes from './routes/facebook.routes';
import instagramRoutes from './routes/instagram.routes';
import userRoutes from './routes/user.routes';
import postsRoutes from './routes/posts.routes';
import soundsRoutes from './routes/sounds.routes';
import socialAccountsRoutes from './routes/socialAccounts.routes';
import aiRoutes from './routes/ai.routes';
import insightsRoutes from './routes/insights.routes';

import storiesRoutes from './routes/stories.routes';
import calendarRoutes from './routes/calendar.routes';
import { errorHandler } from './middlewares/error.middleware';

const app = express();



const allowedOrigins = [
  'http://localhost:5173',
  'https://localhost:5173',
  'http://localhost:5174',
  'https://localhost:5174',
  config.clientUrl
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);

    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/accounts', socialAccountsRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/stories', storiesRoutes);
app.use('/api/sounds', soundsRoutes);
app.use('/api/user', userRoutes);
app.use('/api/facebook', facebookRoutes);
app.use('/api/instagram', instagramRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/insights', insightsRoutes);

app.use('/api/calendar', calendarRoutes);





app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API Server is running (TypeScript)',
    version: '1.0.0'
  });
});


app.use(errorHandler);

export default app;