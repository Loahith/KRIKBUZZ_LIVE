import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    shortName: { type: String, required: true, trim: true },
    color: { type: String, default: '#2457A6' },
  },
  { _id: false }
);

const batterStatsSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    runs: { type: Number, default: 0 },
    balls: { type: Number, default: 0 },
    fours: { type: Number, default: 0 },
    sixes: { type: Number, default: 0 },
    strikeRate: { type: Number, default: 0 },
    isOut: { type: Boolean, default: false },
    dismissal: { type: String, default: 'not out' },
    hasBatted: { type: Boolean, default: false },
  },
  { _id: false }
);

const bowlerStatsSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    legalBalls: { type: Number, default: 0 },
    overs: { type: String, default: '0.0' },
    maidens: { type: Number, default: 0 },
    runsConceded: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    economy: { type: Number, default: 0 },
    wides: { type: Number, default: 0 },
    noBalls: { type: Number, default: 0 },
    currentOverBowlerRuns: { type: Number, default: 0 },
    currentOverLegalBalls: { type: Number, default: 0 },
  },
  { _id: false }
);

const extrasSchema = new mongoose.Schema(
  {
    wide: { type: Number, default: 0 },
    noBall: { type: Number, default: 0 },
    bye: { type: Number, default: 0 },
    legBye: { type: Number, default: 0 },
    penalty: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
  },
  { _id: false }
);

const fallOfWicketSchema = new mongoose.Schema(
  {
    wicketNumber: { type: Number, required: true },
    batter: { type: String, required: true },
    runs: { type: Number, required: true },
    overs: { type: String, required: true },
    dismissal: { type: String, required: true },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    cycleNumber: { type: Number, default: 1 },
    format: { type: String, default: 'T20 International' },
    series: { type: String, default: 'Krikbuzz Live Demo Series' },
    venue: { type: String, default: 'Wankhede Stadium, Mumbai (Demo)' },
    toss: { type: String, default: 'India won the toss and elected to bat first' },
    maxOvers: { type: Number, default: 20 },
    maxWickets: { type: Number, default: 10 },
    target: { type: Number, default: null },
    firstInningsSummary: {
      teamName: { type: String, default: '' },
      runs: { type: Number, default: 0 },
      wickets: { type: Number, default: 0 },
      overs: { type: String, default: '0.0' },
    },

    teamA: { type: teamSchema, required: true },
    teamB: { type: teamSchema, required: true },
    battingTeam: { type: teamSchema, required: true },
    bowlingTeam: { type: teamSchema, required: true },

    innings: { type: Number, default: 1, enum: [1, 2] },
    totalRuns: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    legalBalls: { type: Number, default: 0 },
    currentOver: { type: String, default: '0.0' },
    runRate: { type: Number, default: 0 },

    striker: { type: String, required: true },
    nonStriker: { type: String, required: true },
    currentBowler: { type: String, required: true },
    battingOrder: [{ type: String }],
    nextBatterIndex: { type: Number, default: 2 },
    availableBowlers: [{ type: String }],

    extras: { type: extrasSchema, default: () => ({}) },
    batters: [batterStatsSchema],
    bowlers: [bowlerStatsSchema],
    fallOfWickets: [fallOfWicketSchema],

    latestBall: {
      label: { type: String, default: 'DOT' },
      type: { type: String, default: 'dot' },
      sequenceNumber: { type: Number, default: 0 },
    },

    status: {
      type: String,
      enum: ['UPCOMING', 'LIVE', 'COMPLETED'],
      default: 'LIVE',
      index: true,
    },
    inningsStatus: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed'],
      default: 'in_progress',
    },
    inningsResult: { type: String, default: '' },
    lastSequenceNumber: { type: Number, default: 0 },
    simulatorStatus: {
      type: String,
      enum: ['running', 'paused', 'stopped'],
      default: 'running',
    },
  },
  {
    timestamps: true,
  }
);

export const Match = mongoose.model('Match', matchSchema);
