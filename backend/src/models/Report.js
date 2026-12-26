import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: ['chat', 'user', 'match', 'prediction', 'other'],
      default: 'chat',
    },
    targetType: { type: String, default: 'message' },
    targetId: { type: String, default: '' },
    reason: { type: String, required: true, trim: true, maxlength: 400 },
    status: {
      type: String,
      enum: ['open', 'reviewing', 'resolved', 'dismissed'],
      default: 'open',
      index: true,
    },
    adminNotes: { type: String, trim: true, maxlength: 600, default: '' },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

reportSchema.index({ createdAt: -1 });

export const Report = mongoose.model('Report', reportSchema);
