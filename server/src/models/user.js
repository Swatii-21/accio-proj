import mongoose from 'mongoose';
export default mongoose.model('User', new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['fan', 'admin'], default: 'fan' },
}, { timestamps: true }));
