import mongoose from 'mongoose';

const ballSchema = new mongoose.Schema(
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
    },
    sequenceNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    innings: {
      type: Number,
      required: true,
      enum: [1, 2],
    },
    overNumber: {
      type: Number,
      required: true,
      min: 0,
    },
    legalBallNumber: {
      type: Number,
      required: true,
      min: 0,
      max: 6,
    },
    displayBall: {
      type: String,
      required: true,
    },
    isLegalBall: {
      type: Boolean,
      required: true,
    },
    batter: {
      type: String,
      required: true,
    },
    bowler: {
      type: String,
      required: true,
    },
    batterRuns: {
      type: Number,
      default: 0,
      min: 0,
    },
    extras: {
      type: Number,
      default: 0,
      min: 0,
    },
    extraType: {
      type: String,
      default: null,
      enum: [null, 'wide', 'no_ball', 'bye', 'leg_bye', 'multiple'],
    },
    extrasBreakdown: {
      wide: { type: Number, default: 0 },
      noBall: { type: Number, default: 0 },
      bye: { type: Number, default: 0 },
      legBye: { type: Number, default: 0 },
      penalty: { type: Number, default: 0 },
    },
    totalRuns: {
      type: Number,
      default: 0,
      min: 0,
    },
    wicket: {
      type: Boolean,
      default: false,
    },
    wicketType: {
      type: String,
      default: null,
    },
    batterOut: {
      type: String,
      default: null,
    },
    fielder: {
      type: String,
      default: null,
    },
    dismissal: {
      type: String,
      default: null,
    },
    deliveryType: {
      type: String,
      required: true,
    },
    label: {
      type: String,
      required: true,
    },
    commentary: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Strictly enforce unique, monotonically ordered sequence numbers per match.
ballSchema.index({ matchId: 1, sequenceNumber: 1 }, { unique: true });
ballSchema.index({ matchId: 1, innings: 1, sequenceNumber: 1 });

export const Ball = mongoose.model('Ball', ballSchema);
