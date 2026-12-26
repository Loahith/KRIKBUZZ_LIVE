import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { Match } from '../models/Match.js';
import { moderateContent } from '../services/moderationService.js';
import { wsBroadcaster } from '../services/wsBroadcaster.js';

const router = Router();

const MAX_MESSAGE_LENGTH = 400;
const RATE_LIMIT_MAX_MESSAGES = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 1000;

function formatChatMessage(doc) {
  return {
    messageId: String(doc._id),
    matchId: doc.matchId,
    userId: String(doc.userId),
    username: doc.username,
    text: doc.text,
    moderationStatus: doc.moderationStatus,
    createdAt: doc.createdAt,
  };
}

/**
 * MongoDB-backed per-user sliding window check (5 messages / 10 seconds).
 * Works safely across multiple horizontal backend instances because timestamps live in MongoDB.
 */
async function checkChatRateLimit(userId) {
  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  const recentCount = await ChatMessage.countDocuments({
    userId,
    createdAt: { $gte: windowStart },
    moderationStatus: { $in: ['approved', 'blocked'] },
  });
  return recentCount < RATE_LIMIT_MAX_MESSAGES;
}

/**
 * POST /api/matches/:id/chat
 * Authenticated fan chat submission with validation, DB-backed rate limit, and AI moderation.
 */
router.post('/:id/chat', authenticate, async (req, res, next) => {
  try {
    if (req.user?.chatRestricted) {
      return res.status(403).json({
        message: 'Your chat access has been temporarily restricted by a moderator.',
      });
    }

    const matchId = req.params.id;
    const rawText = req.body?.text;

    if (typeof rawText !== 'string') {
      return res.status(400).json({ message: 'Message text must be a string.' });
    }

    const text = rawText.trim();
    if (!text) {
      return res.status(400).json({ message: 'Message cannot be empty.' });
    }

    if (text.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({
        message: `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`,
      });
    }

    const matchExists = await Match.exists({ matchId });
    if (!matchExists) {
      return res.status(404).json({ message: 'Match not found.' });
    }

    // DB-backed rate limit (5 messages per user per 10 seconds)
    const allowedByRate = await checkChatRateLimit(req.user._id);
    if (!allowedByRate) {
      return res.status(429).json({
        message: 'Rate limit reached: maximum 5 messages per 10 seconds. Please pause briefly.',
      });
    }

    // Content moderation BEFORE broadcasting (blocked messages are NEVER broadcast!).
    const moderation = await moderateContent(text);
    if (!moderation.allowed) {
      // Save audit record silently as 'blocked' so rate limits also count spam attempts.
      await ChatMessage.create({
        matchId,
        userId: req.user._id,
        username: req.user.name,
        text,
        moderationStatus: 'blocked',
        moderationReason: moderation.reason,
      });

      return res.status(422).json({
        message: moderation.reason,
        moderationStatus: 'blocked',
      });
    }

    // Identity strictly comes from authenticated JWT (req.user), never req.body.
    const saved = await ChatMessage.create({
      matchId,
      userId: req.user._id,
      username: req.user.name,
      text,
      moderationStatus: 'approved',
      moderationReason: '',
    });

    const formatted = formatChatMessage(saved);

    // Broadcast strictly AFTER successful MongoDB persistence.
    wsBroadcaster.broadcastEvent(matchId, {
      type: 'chat_message',
      data: formatted,
    });

    return res.status(201).json({
      success: true,
      message: formatted,
    });
  } catch (error) {
    return next(error);
  }
});

async function fetchChronologicalHistory(req, res, next) {
  try {
    const matchId = req.params.id;
    const matchExists = await Match.exists({ matchId });
    if (!matchExists) {
      return res.status(404).json({ message: 'Match not found.' });
    }

    const limit = Math.min(100, Math.max(1, Math.floor(Number(req.query.limit) || 50)));
    const filter = {
      matchId,
      moderationStatus: 'approved',
    };

    if (req.query.before) {
      const beforeDate = new Date(req.query.before);
      if (!Number.isNaN(beforeDate.getTime())) {
        filter.createdAt = { $lt: beforeDate };
      }
    }

    const docs = await ChatMessage.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const messages = docs.reverse().map(formatChatMessage);

    return res.status(200).json({
      matchId,
      count: messages.length,
      messages,
    });
  } catch (error) {
    return next(error);
  }
}

router.get('/:id/chat', fetchChronologicalHistory);
router.get('/:id/chat/history', fetchChronologicalHistory);

/**
 * Admin-only moderation removal endpoint.
 */
router.delete(
  '/:id/chat/:messageId',
  authenticate,
  authorizeRoles('admin'),
  async (req, res, next) => {
    try {
      const { id: matchId, messageId } = req.params;
      const updated = await ChatMessage.findOneAndUpdate(
        { _id: messageId, matchId },
        {
          $set: {
            moderationStatus: 'removed',
            moderationReason: 'Removed by moderator.',
          },
        },
        { new: true }
      );

      if (!updated) {
        return res.status(404).json({ message: 'Chat message not found.' });
      }

      wsBroadcaster.broadcastEvent(matchId, {
        type: 'chat_message_removed',
        data: { messageId: String(updated._id) },
      });

      return res.status(200).json({
        success: true,
        messageId: String(updated._id),
      });
    } catch (error) {
      return next(error);
    }
  }
);

export default router;
