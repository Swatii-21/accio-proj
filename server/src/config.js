import 'dotenv/config';
for (const k of ['MONGODB_URI', 'JWT_SECRET'])
  if (!process.env[k]) throw new Error(`Missing environment variable ${k}`);
export const config = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  interval: Math.min(Number(process.env.BALL_INTERVAL_MS) || 2500, 2800),
};
