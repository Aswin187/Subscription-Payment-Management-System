import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes';
import customerRoutes from './routes/customerRoutes';
import subscriptionRoutes from './routes/subscriptionRoutes';
import paymentRoutes from './routes/paymentRoutes';
import webhookRoutes from './routes/webhookRoutes';
import dashboardRoutes from './routes/dashboardRoutes';
import { errorHandler } from './middleware/errorHandler';
import { apiLimiter } from './middleware/rateLimiter';

dotenv.config();

const app = express();

// Enable CORS
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
app.use(cors({
  origin: frontendUrl,
  credentials: true,
}));

// Capture raw body buffer for Razorpay Webhook verification
app.use(
  express.json({
    verify: (req: any, res, buf) => {
      if (req.originalUrl && req.originalUrl.includes('/api/webhooks')) {
        req.rawBody = buf;
      }
    },
  })
);

app.use(express.urlencoded({ extended: true }));

// Note: Mount webhooks FIRST so they bypass the global API rate limiter
app.use('/api/webhooks', webhookRoutes);

// Apply general API rate limiter to all other endpoints
app.use('/api/', apiLimiter);

// Bind routes
app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Centralized error handler
app.use(errorHandler);

export default app;
