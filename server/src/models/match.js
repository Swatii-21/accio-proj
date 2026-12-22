import mongoose from 'mongoose';
export default mongoose.model('Match', new mongoose.Schema({
  matchId: { type: String, required: true, unique: true },
  teams: [String],
  status: { type: String, default: 'live' },
  cycle: Number, innings: Number, lastSeq: Number,
  currentScore: Number, totalWickets: Number, legalBalls: Number, currentOver: Number,
}, { timestamps: true }));
