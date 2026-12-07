const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const requestLogger = require('./middleware/requestLogger');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { UPLOADS_DIR } = require('./utils/fileHelper');
const AppError = require('./utils/AppError');
const healthRoutes = require('./routes/healthRoutes');
const userRoutes = require('./routes/userRoutes');
const employeeRoutes = require('./routes/employeeRoutes');

const app = express();

// Trust first proxy when deployed behind Nginx/Docker or cloud load balancers
app.set('trust proxy', 1);

// Security headers; allow cross-origin <img> loading for uploaded profile pictures
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser clients (Postman, curl, healthchecks) with no Origin header
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new AppError(`CORS policy blocked origin: ${origin}`, 403));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(requestLogger);

app.use('/uploads', express.static(UPLOADS_DIR));

app.use('/', healthRoutes);
app.use('/api/v1/user', userRoutes);
app.use('/api/v1/emp', employeeRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
