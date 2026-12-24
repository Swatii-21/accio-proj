import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  matchId: String, cycle: Number, innings: Number, over: Number, bucket: String,
  points: { type: Number, default: 0 }, scored: { type: Boolean, default: false },
}, { timestamps: true });
schema.index({ userId: 1, matchId: 1, cycle: 1, innings: 1, over: 1 }, { unique: true });
schema.index({ scored: 1, matchId: 1, cycle: 1, innings: 1, over: 1 });
export default mongoose.model('Prediction', schema);
