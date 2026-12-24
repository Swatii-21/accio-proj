import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  userId: mongoose.Schema.Types.ObjectId, name: String, matchId: String,
  text: String, moderationStatus: String,
}, { timestamps: { createdAt: 'timestamp', updatedAt: false } });
schema.index({ matchId: 1, timestamp: -1 });
export default mongoose.model('ChatMessage', schema);
