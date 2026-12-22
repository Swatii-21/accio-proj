import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  matchId: String, seq: Number, cycle: Number, innings: Number, over: Number, ballNumber: Number,
  battingTeam: String, bowlingTeam: String, batter: String, bowler: String,
  runs: Number, extras: Number, extraType: String, wicket: Boolean, isLegal: Boolean,
  commentary: { text: String, source: String },
  stateAfter: Object,
  timestamp: { type: Date, default: Date.now },
}, { versionKey: false });
schema.index({ matchId: 1, seq: 1 }, { unique: true });
export default mongoose.model('Ball', schema);
