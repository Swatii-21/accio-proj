import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/user.js';
import { config } from '../config.js';

const reply = (res, u, status = 200) => res.status(status).json({
  token: jwt.sign({ sub: u.id }, config.jwtSecret, { expiresIn: '7d' }),
  user: { id: u.id, name: u.name, email: u.email, role: u.role },
});
const valid = (email, password) =>
  typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
  typeof password === 'string' && password.length >= 8 && Buffer.byteLength(password) <= 72;

export async function signup(req, res) {
  const { email, password, name } = req.body ?? {};
  if (!valid(email, password) || typeof name !== 'string' || !name.trim() || name.length > 50)
    return res.status(400).json({ error: 'Valid email, name and password (8+ characters) required' });
  try {
    // role is never read from the request
    const u = await User.create({ email, name: name.trim(), passwordHash: await bcrypt.hash(password, 10) });
    reply(res, u, 201);
  } catch (e) {
    if (e.code !== 11000) throw e;
    res.status(409).json({ error: 'Email already registered' });
  }
}
export async function login(req, res) {
  const { email, password } = req.body ?? {};
  const u = valid(email, password) && await User.findOne({ email: email.toLowerCase() });
  if (!u || !await bcrypt.compare(password, u.passwordHash))
    return res.status(401).json({ error: 'Invalid email or password' });
  reply(res, u);
}
