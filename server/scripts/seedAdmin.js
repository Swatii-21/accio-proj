import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../src/models/user.js';
import { config } from '../src/config.js';
const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
if (!email || !password || password.length < 8) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8+)');
await mongoose.connect(config.mongoUri);
await User.updateOne({ email: email.toLowerCase() },
  { name: 'Admin', role: 'admin', passwordHash: await bcrypt.hash(password, 10) }, { upsert: true });
console.log('Admin ready');
await mongoose.disconnect();
