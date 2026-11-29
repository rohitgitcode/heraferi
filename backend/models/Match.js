const mongoose = require('mongoose');

const AwardSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    playerName: { type: String, required: true },
    reason: { type: String, required: true }
  },
  { _id: false }
);

const ParticipantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    finalCash: { type: Number, required: true }
  },
  { _id: false }
);

const MatchSchema = new mongoose.Schema({
  roomCode: { type: String, required: true },
  mode: { type: String, enum: ['1v1', 'group'], default: 'group' },
  winnerName: { type: String, required: true },
  winnerCash: { type: Number, required: true },
  headline: { type: String },
  rivalryHeadline: { type: String },
  awards: { type: [AwardSchema], default: [] },
  participants: { type: [ParticipantSchema], default: [] },
  playedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Match', MatchSchema);