import mongoose from 'mongoose';

/**
 * Persisted simulator state + DB-backed lease lock.
 * Guarantees only one backend instance generates deliveries for a matchId at a time
 * and allows exact state recovery across server restarts.
 */
const simulatorStateSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    currentInnings: { type: Number, default: 1 },
    currentOver: { type: String, default: '0.0' },
    legalBalls: { type: Number, default: 0 },
    totalRuns: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    striker: { type: String, default: '' },
    nonStriker: { type: String, default: '' },
    currentBowler: { type: String, default: '' },
    lastSequenceNumber: { type: Number, default: 0 },
    cycleNumber: { type: Number, default: 1 },
    simulatorStatus: {
      type: String,
      enum: ['running', 'paused', 'stopped'],
      default: 'running',
    },
    // Distributed lease lock fields
    leaseOwner: { type: String, default: null },
    leaseExpiresAt: { type: Date, default: null },
    lastTickAt: { type: Date, default: null },
    lastError: { type: String, default: '' },
  },
  {
    timestamps: true,
  }
);

export const SimulatorState = mongoose.model('SimulatorState', simulatorStateSchema);
