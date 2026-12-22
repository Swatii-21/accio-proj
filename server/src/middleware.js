import jwt from 'jsonwebtoken';
import User from './models/user.js';
import { config } from './config.js';

export async function requireAuth(req, res, next) {
  try {
    const token = req.headers.authorization?.replace(/^Bearer /, '');
    const { sub } = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    req.user = await User.findById(sub);
  } catch (e) {
    if (!['JsonWebTokenError', 'TokenExpiredError'].includes(e.name)) throw e;
  }
  if (!req.user) return res.status(401).json({ error: 'Login required' });
  next();
}
export const requireAdmin = (req, res, next) =>
  req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Admin only' });

export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Server error' : err.message });
}
