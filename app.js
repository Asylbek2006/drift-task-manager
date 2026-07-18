const path = require('path');
const express = require('express');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const mongoose = require('mongoose');
const swaggerUi = require('swagger-ui-express');

const { config } = require('./config/env');
const openapiSpec = require('./config/swagger');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const {
  securityHeaders,
  globalLimiter,
  mongoSanitize,
  hpp
} = require('./middleware/security');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const taskRoutes = require('./routes/taskRoutes');
const categoryRoutes = require('./routes/categoryRoutes');

const app = express();

// Trust the platform proxy (Render) so rate-limit sees real client IPs.
app.set('trust proxy', 1);

// API docs are mounted before helmet so the Swagger UI inline bootstrap script
// isn't blocked by the app's Content-Security-Policy.
app.get('/api/docs.json', (req, res) => res.json(openapiSpec));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec, { customSiteTitle: 'Drift API Docs' }));

app.use(securityHeaders);
app.use(cors({ origin: config.clientOrigin }));
app.use(compression());
if (!config.isTest) app.use(morgan(config.isProd ? 'combined' : 'dev'));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(mongoSanitize);
app.use(hpp);

app.use('/api', globalLimiter);

app.get('/api/health', (req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.status(200).json({
    success: true,
    message: 'API is running',
    uptime: Math.round(process.uptime()),
    db: states[mongoose.connection.readyState] || 'unknown',
    env: config.env
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/categories', categoryRoutes);

// Serve the static SPA for any non-API route.
app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (req, res, next) => {
  if (req.originalUrl.startsWith('/api')) return next();
  return res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;
