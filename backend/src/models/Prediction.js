import mongoose from 'mongoose';

export const PREDICTION_BUCKETS = ['0-5', '6-10', '11+'];
export const PREDICTION_STATUSES = ['OPEN', 'LOCKED', 'SCORED'];

const predictionSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    cycleNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    innings: {
      type: Number,
      required: true,
      enum: [1, 2],
    },
    overNumber: {
      type: Number,
      required: true,
      min: 1, // 1-based cricket over number (e.g., Over 11 after 10.0)
    },
    selectedBucket: {
      type: String,
      required: true,
      enum: PREDICTION_BUCKETS,
    },
    status: {
      type: String,
      required: true,
      enum: PREDICTION_STATUSES,
      default: 'OPEN',
      index: true,
    },
    actualRuns: {
      type: Number,
      default: null,
      min: 0,
    },
    actualBucket: {
      type: String,
      default: null,
      enum: [null, ...PREDICTION_BUCKETS],
    },
    awardedPoints: {
      type: Number,
      default: 0,
      min: 0,
    },
    lockedAt: {
      type: Date,
      default: null,
    },
    scoredAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Strictly enforce one prediction per user per match/cycle/innings/over.
predictionSchema.index(
  { matchId: 1, cycleNumber: 1, userId: 1, innings: 1, overNumber: 1 },
  { unique: true }
);

// Fast lookup for locking/scoring all predictions of a specific over.
predictionSchema.index({ matchId: 1, cycleNumber: 1, innings: 1, overNumber: 1, status: 1 });

// Fast leaderboard aggregation lookup.
predictionSchema.index({ matchId: 1, status: 1, userId: 1 });

export const Prediction = mongoose.model('Prediction', predictionSchema);
