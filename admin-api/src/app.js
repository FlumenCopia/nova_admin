const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const publicRoutes = require('./routes/publicRoutes');
const enquiryRoutes = require('./routes/enquiryRoutes');
const portfolioRoutes = require('./routes/portfolioRoutes');
const clientRoutes = require('./routes/clientRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const testimonialRoutes = require('./routes/testimonialRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const founderSlideRoutes = require('./routes/founderSlideRoutes');
const blogRoutes = require('./routes/blogRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Resolve proxy trust explicitly:
// In production behind same-server Nginx connecting via loopback (127.0.0.1 / ::1),
// 'loopback' ensures Express correctly respects X-Forwarded-* headers from Nginx while preventing spoofing.
// In development, trust proxy is disabled (false) to prevent forwarded IP spoofing.
// SECURITY REQUIREMENT: Port 5000 must NOT be directly exposed to the public internet (bind to 127.0.0.1 or firewall port 5000).
app.set('trust proxy', process.env.NODE_ENV === 'production' ? 'loopback' : false);

// Disable X-Powered-By header
app.disable('x-powered-by');

// Security Headers Middleware
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (process.env.NODE_ENV === 'production' && req.secure) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Middleware & CORS Configuration
const isProduction = process.env.NODE_ENV === 'production';
const envOrigins = [
  process.env.PUBLIC_FRONTEND_URL,
  process.env.ADMIN_FRONTEND_URL,
  ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()) : []),
].filter(Boolean);

const defaultOrigins = [
  'https://novainnovations.in',
  'https://www.novainnovations.in',
  'https://admin.novainnovations.in',
  'https://api.novainnovations.in',
  'http://novainnovations.in',
  'http://www.novainnovations.in',
  'http://admin.novainnovations.in',
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
];

const allowedOrigins = Array.from(new Set([...envOrigins, ...defaultOrigins]));

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (such as mobile apps, curl, server-to-server, health checks)
    if (!origin) {
      return callback(null, true);
    }
    if (
      allowedOrigins.includes(origin) ||
      /^https?:\/\/([a-zA-Z0-9-]+\.)*novainnovations\.in(:[0-9]+)?$/.test(origin) ||
      /^http:\/\/(localhost|127\.0\.0\.1)(:[0-9]+)?$/.test(origin)
    ) {
      return callback(null, true);
    }
    // Reject by passing false: Express CORS omits Access-Control-Allow-Origin header
    // without throwing an unhandled exception, causing the browser to block cross-origin access.
    return callback(null, false);
  },
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const { getUploadsRoot, serveMediaFromGridFS } = require('./utils/mediaStorage');
const uploadsRoot = getUploadsRoot();
const bundledUploadsRoot = path.join(__dirname, '../uploads');

const staticOptions = {
  maxAge: '7d',
  setHeaders: (res) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  },
};

// Serve static uploaded files with isolated Cross-Origin-Resource-Policy header,
// falling back to bundled assets and MongoDB GridFS if local disk was wiped on redeploy.
const staticUploadsMiddleware = [
  (req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(uploadsRoot, staticOptions),
  ...(uploadsRoot !== bundledUploadsRoot ? [express.static(bundledUploadsRoot, staticOptions)] : []),
  serveMediaFromGridFS,
];

app.use('/uploads', staticUploadsMiddleware);
app.use('/api/uploads', staticUploadsMiddleware);

const { connectDB } = require('./config/db');

// Connect to MongoDB immediately on module load (vital for Hostinger/Passenger/serverless wrappers)
connectDB().catch((err) => {
  console.error('Initial MongoDB connection attempt failed:', err.message);
});

// Middleware to ensure DB connection is ready before processing API routes
app.use(async (req, res, next) => {
  if (req.path === '/api/health') return next();
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error(`Database unavailable for [${req.method} ${req.path}]:`, err.message);
    return res.status(503).json({
      success: false,
      message: `Database connection unavailable: ${err.message}. Please verify DATABASE_URL in environment settings.`,
    });
  }
});

// Routes
app.use('/api/public', publicRoutes);
app.use('/public', publicRoutes); // Dual mount for seamless routing with or without /api prefix
app.use('/api/admin/auth', authRoutes);
app.use('/api/admin/enquiries', enquiryRoutes);
app.use('/api/admin/portfolio', portfolioRoutes);
app.use('/api/admin/clients', clientRoutes);
app.use('/api/admin/services', serviceRoutes);
app.use('/api/admin/testimonials', testimonialRoutes);
app.use('/api/admin/settings', settingsRoutes);
app.use('/api/admin/founder-gallery', founderSlideRoutes);
app.use('/api/admin/blogs', blogRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'Nova Admin API', endpoints: { health: '/api/health', settings: '/api/public/settings' } });
});

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'Nova Admin API', timestamp: new Date() });
});

// Global error handler
app.use((err, req, res, next) => {
  const errMessage = err && err.message ? err.message : String(err);
  console.error('Express Error Handler:', errMessage);

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload.',
    });
  }

  const statusCode = (typeof err.status === 'number' && err.status >= 400 && err.status < 500)
    ? err.status
    : 500;

  const safeMessage = statusCode < 500
    ? (err.message || 'Bad request.')
    : 'Internal server error.';

  return res.status(statusCode).json({
    success: false,
    message: safeMessage,
  });
});


if (require.main === module) {
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Nova Admin API running on http://localhost:${PORT}`);
    });
  }).catch((err) => {
    console.error('Failed to connect to MongoDB on startup:', err.message);
    process.exit(1);
  });
}

module.exports = app;
