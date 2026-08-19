const getAllowedOrigins = () => {
  const envOrigins = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(',')
        .map((url) => url.trim().replace(/\/+$/, ''))
        .filter(Boolean)
    : [];

  const defaultOrigins = [
    'https://app.girprecast.com',
    'https://www.girprecast.com',
    'https://girprecast.com',
    'http://app.girprecast.com',
    'http://www.girprecast.com',
    'http://girprecast.com',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:3000',
    'http://localhost:5050',
    'http://localhost:5051',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5050',
  ];

  return Array.from(new Set([...envOrigins, ...defaultOrigins]));
};

const isOriginAllowed = (origin) => {
  // Allow requests with no origin (like mobile apps, curl, Postman, server-to-server)
  if (!origin) return true;

  const normalizedOrigin = origin.trim().replace(/\/+$/, '');
  const allowedList = getAllowedOrigins();

  if (allowedList.includes(normalizedOrigin)) {
    return true;
  }

  // Regex patterns to match any subdomain of girprecast.com and any localhost/127.0.0.1 port
  const regexPatterns = [
    /^https?:\/\/([a-zA-Z0-9-]+\.)*girprecast\.com(:\d+)?$/,
    /^https?:\/\/localhost(:\d+)?$/,
    /^https?:\/\/127\.0\.0\.1(:\d+)?$/,
  ];

  return regexPatterns.some((pattern) => pattern.test(normalizedOrigin));
};

const corsOptions = {
  origin: (origin, callback) => {
    console.log("🌐 CORS Origin:", origin);

    if (isOriginAllowed(origin)) {
      console.log("✅ CORS Allowed:", origin);
      callback(null, true);
    } else {
      console.log("❌ CORS Blocked:", origin);
      callback(new Error(`CORS Error: Origin ${origin} is not allowed`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'Origin',
    'Access-Control-Request-Method',
    'Access-Control-Request-Headers',
  ],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
  maxAge: 86400, // 24 hours preflight cache
  optionsSuccessStatus: 204,
};

module.exports = {
  corsOptions,
  isOriginAllowed,
  getAllowedOrigins,
};
