const path = require('path');
const fs = require('fs');
const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const seedDefaultUsers = require('./utils/seedUsers');
const { apiLimiter } = require('./middleware/rateLimitMiddleware');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const { getSessionSecret, getSessionCookieOptions } = require('./config/security');

// Load environment variables
dotenv.config();

// Fail fast if SESSION_SECRET is missing or too short in production
const SESSION_SECRET = getSessionSecret(process.env);

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;

// Connect to Database (non-fatal if offline)
connectDB().then((connected) => {
  if (connected) {
    seedDefaultUsers(process.env);
  }
});

// Security headers (configured so iframe previews work cleanly)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
    frameguard: false,
  })
);

// Middleware
app.use(
  cors({
    origin: true,
    credentials: true, // Allow cookies over CORS
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Trust first proxy in cloud/iframe preview environments
app.set('trust proxy', 1);

// Apply general rate limit across API routes
app.use('/api', apiLimiter);

// Session configuration: use MongoDB store only when MONGO_URI is configured
const sessionOptions = {
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: getSessionCookieOptions(process.env),
};

if (MONGO_URI) {
  sessionOptions.store = MongoStore.create({
    mongoUrl: MONGO_URI,
    collectionName: 'sessions',
    ttl: 7 * 24 * 60 * 60, // 7 days
    autoRemove: 'native',
  });
} else {
  console.warn('[AI Studio] MONGO_URI not set — using in-memory session store');
}

app.use(session(sessionOptions));

// Ensure cookies work inside HTTPS preview iframes even when NODE_ENV !== 'production'
app.use((req, _res, next) => {
  if (req.session && req.session.cookie) {
    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
    if (isHttps) {
      req.session.cookie.secure = true;
      req.session.cookie.sameSite = 'none';
    }
  }
  next();
});

// Routes
const superAdminRoutes = require('./routes/superAdminRoutes');
const customerRoutes = require('./routes/customerRoutes');
const contestRoutes = require('./routes/contestRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/super-admin', superAdminRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/contests', contestRoutes);
app.use('/api/payments', paymentRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    sessionActive: !!(req.session && req.session.user),
    user: req.session ? req.session.user : null,
  });
});

// Unmatched API routes -> 404 { error, details }
app.use('/api', notFoundHandler);

// Serve built React frontend
const clientDistPath = path.join(__dirname, '../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Central Error Handler (uniform { error, details }, no stack traces in production)
app.use(errorHandler);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Competition Portal Server running on http://0.0.0.0:${PORT}`);
});
