require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');

const { logger } = require('./utils/logger');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { prisma } = require('./utils/database');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const competitionRoutes = require('./routes/competitions');
const teamRoutes = require('./routes/teams');
const playerRoutes = require('./routes/players');
const fantasyRoutes = require('./routes/fantasy'); // ✅ MIGRADO
// const leagueRoutes = require('./routes/leagues'); // TEMPORAL: Requiere migración
const fixtureRoutes = require('./routes/fixtures');
const roundsRoutes = require('./routes/rounds');
// const adminRoutes = require('./routes/admin'); // TEMPORAL: Requiere migración
// const apiMonitorRoutes = require('./routes/apiMonitor'); // TEMPORAL: Requiere migración
const sponsorRoutes = require('./routes/sponsors');
const transfersRoutes = require('./routes/transfers');
const liveRoutes = require('./routes/live');
// const notificationsRoutes = require('./routes/notifications'); // TEMPORAL: Requiere migración
// const historyRoutes = require('./routes/history.routes'); // Temporalmente comentado

// Import core services
const orchestratorService = require('./services/orchestratorService');
const { initializeAppConfig } = require('./scripts/initAppConfig');

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet());
app.use(compression());

// Rate limiting - configuración más permisiva para desarrollo
const limiter = rateLimit({
  windowMs: (process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000, // 15 minutes
  max: process.env.RATE_LIMIT_MAX || 1000, // aumentado a 1000 requests por ventana
  message: 'Demasiadas solicitudes desde esta IP, intenta nuevamente más tarde.',
  skip: (req) => {
    // Skip rate limiting en desarrollo para localhost
    if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'dev') {
      return true;
    }
    return false;
  }
});
app.use('/api', limiter);

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = process.env.CORS_ORIGIN ? 
      process.env.CORS_ORIGIN.split(',') : 
      ['http://localhost:3000', 'http://localhost:3002'];
    
    // In development, allow localhost origins
    if (process.env.NODE_ENV === 'development') {
      if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
        return callback(null, true);
      }
    }
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.log('CORS blocked origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
  exposedHeaders: ['Content-Range', 'X-Content-Range']
};
app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path} - ${req.ip}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV
  });
});

// API Documentation with Swagger
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'FanFutBol API Docs'
}));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/competitions', competitionRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/players', playerRoutes);
app.use('/api/fantasy', fantasyRoutes); // ✅ MIGRADO
// app.use('/api/leagues', leagueRoutes); // TEMPORAL: Requiere migración
app.use('/api/fixtures', fixtureRoutes);
app.use('/api/rounds', roundsRoutes);
// app.use('/api/admin', adminRoutes); // TEMPORAL: Requiere migración
// app.use('/api/admin', apiMonitorRoutes); // TEMPORAL: Requiere migración
app.use('/api/sponsors', sponsorRoutes);
app.use('/api/transfers', transfersRoutes);
app.use('/api/live', liveRoutes);
// app.use('/api/notifications', notificationsRoutes); // TEMPORAL: Requiere migración
// app.use('/api/history', historyRoutes); // Temporalmente comentado

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Shutting down gracefully...');
  
  // Stop intelligent scheduler if running
  if (global.intelligentScheduler) {
    global.intelligentScheduler.stopScheduler();
  }
  
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Shutting down gracefully...');
  
  // Stop intelligent scheduler if running
  if (global.intelligentScheduler) {
    global.intelligentScheduler.stopScheduler();
  }
  
  await prisma.$disconnect();
  process.exit(0);
});

// Start server
async function startServer() {
  try {
    // Initialize database connection
    await prisma.$connect();
    logger.info('Database connected successfully');

    // Initialize application configuration
    await initializeAppConfig();

    const orchestratorEnabled = process.env.ENABLE_ORCHESTRATOR !== '0';

    if (orchestratorEnabled) {
      // Initialize orchestrator service (24/7 coordinator)
      await orchestratorService.initialize();
      logger.info('Orchestrator service initialized');
    } else {
      logger.info('Orchestrator service disabled by environment');
    }

    app.listen(PORT, () => {
      logger.info(`🚀 Server running on http://${process.env.HOST || 'localhost'}:${PORT}`);
      logger.info(`📱 Environment: ${process.env.NODE_ENV}`);
      logger.info(`🏆 League: ${process.env.LEAGUE}`);
      logger.info(`📊 API Plan: ${process.env.API_PLAN}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();