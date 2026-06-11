const mongoose = require('mongoose');

const scoreHistorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['resume', 'match'], required: true },
  score: { type: Number, required: true },
  breakdown: { type: Object },  // component scores
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' }, // for match scores
  createdAt: { type: Date, default: Date.now },
});

scoreHistorySchema.index({ userId: 1, type: 1, createdAt: -1 });

module.exports = mongoose.model('ScoreHistory', scoreHistorySchema);
