import { Router } from 'express';
import {
  SQUAD_AUSTRALIA,
  SQUAD_INDIA,
  TEAM_AUSTRALIA,
  TEAM_INDIA,
} from '../data/demoMatchConfig.js';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';
import { AuditLog } from '../models/AuditLog.js';
import { Ball } from '../models/Ball.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { Match } from '../models/Match.js';
import { Prediction } from '../models/Prediction.js';
import { Report } from '../models/Report.js';
import {
  DEFAULT_SYSTEM_SETTINGS,
  SystemSettings,
} from '../models/SystemSettings.js';
import { User } from '../models/User.js';
import { getAiStatus } from '../services/aiService.js';
import { matchSimulator } from '../services/matchSimulator.js';
import { getLeaderboardForMatch } from '../services/predictionService.js';
import { wsBroadcaster } from '../services/wsBroadcaster.js';

const router = Router();

const STAFF_ROLES = ['moderator', 'admin', 'super_admin'];
const ADMIN_ROLES = ['admin', 'super_admin'];

// Every single /api/admin/* route requires valid JWT + staff role.
router.use(authenticate, authorizeRoles(...STAFF_ROLES));

async function recordAudit({
  admin,
  action,
  resourceType,
  resourceId = '',
  summary,
  before = null,
  after = null,
  status = 'success',
}) {
  try {
    await AuditLog.create({
      adminId: admin._id,
      adminEmail: admin.email,
      adminRole: admin.role,
      action,
      resourceType,
      resourceId: String(resourceId || ''),
      summary,
      before,
      after,
      status,
    });
  } catch {
    // Non-fatal audit write failure should not crash valid response.
  }
}

/* ---------- 1. OVERVIEW DASHBOARD (100% Real MongoDB Stats) ---------- */
router.get('/overview', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      totalMatches,
      liveMatches,
      completedMatches,
      totalBalls,
      totalChatMessages,
      totalPredictions,
      openReports,
      recentUsers,
      recentLogs,
      activeMatch,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ status: { $ne: 'suspended' } }),
      User.countDocuments({ status: 'suspended' }),
      Match.countDocuments({}),
      Match.countDocuments({ status: 'LIVE' }),
      Match.countDocuments({ inningsStatus: 'completed' }),
      Ball.countDocuments({}),
      ChatMessage.countDocuments({ moderationStatus: 'approved' }),
      Prediction.countDocuments({}),
      Report.countDocuments({ status: { $in: ['open', 'reviewing'] } }),
      User.find({}).sort({ createdAt: -1 }).limit(6).select('name email role status createdAt').lean(),
      AuditLog.find({}).sort({ createdAt: -1 }).limit(8).lean(),
      Match.findOne({ matchId: 'demo' }).select('matchId battingTeam bowlingTeam totalRuns wickets currentOver status innings simulatorStatus lastSequenceNumber').lean(),
    ]);

    return res.status(200).json({
      stats: {
        totalUsers,
        activeUsers,
        suspendedUsers,
        onlineWsClients: wsBroadcaster.getStats().totalClients,
        totalMatches,
        liveMatches,
        completedMatches,
        upcomingMatches: Math.max(0, totalMatches - liveMatches - completedMatches),
        totalBalls,
        totalChatMessages,
        totalPredictions,
        openReports,
      },
      systemHealth: {
        database: 'connected',
        websocketClients: wsBroadcaster.getStats().totalClients,
        simulator: matchSimulator.getStatus(),
        ai: getAiStatus(),
      },
      activeMatch,
      recentUsers: recentUsers.map((u) => ({
        id: String(u._id),
        name: u.name,
        email: u.email,
        role: u.role,
        status: u.status || 'active',
        createdAt: u.createdAt,
      })),
      recentLogs: recentLogs.map((l) => ({
        id: String(l._id),
        action: l.action,
        adminEmail: l.adminEmail,
        adminRole: l.adminRole,
        summary: l.summary,
        resourceType: l.resourceType,
        createdAt: l.createdAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
});

/* ---------- 2. USER MANAGEMENT ---------- */
router.get('/users', async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const roleFilter = String(req.query.role || '').trim();
    const statusFilter = String(req.query.status || '').trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    if (roleFilter && ['fan', 'moderator', 'admin', 'super_admin'].includes(roleFilter)) {
      filter.role = roleFilter;
    }
    if (statusFilter === 'suspended') {
      filter.status = 'suspended';
    } else if (statusFilter === 'active') {
      filter.status = { $ne: 'suspended' };
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('name email role status chatRestricted createdAt lastLoginAt')
        .lean(),
      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      users: users.map((u) => ({
        id: String(u._id),
        name: u.name,
        email: u.email,
        role: u.role,
        status: u.status || 'active',
        chatRestricted: Boolean(u.chatRestricted),
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt || null,
      })),
    });
  } catch (error) {
    return next(error);
  }
});

router.patch('/users/:id/status', authorizeRoles(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const nextStatus = req.body?.status;
    if (!['active', 'suspended'].includes(nextStatus)) {
      return res.status(400).json({ message: 'status must be "active" or "suspended".' });
    }
    if (String(req.user._id) === req.params.id) {
      return res.status(400).json({ message: 'You cannot suspend your own admin account.' });
    }

    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const before = { status: target.status || 'active' };
    target.status = nextStatus;
    await target.save();

    await recordAudit({
      admin: req.user,
      action: nextStatus === 'suspended' ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
      resourceType: 'user',
      resourceId: target._id,
      summary: `${nextStatus === 'suspended' ? 'Suspended' : 'Reactivated'} ${target.email}`,
      before,
      after: { status: nextStatus },
    });

    return res.status(200).json({
      success: true,
      user: { id: String(target._id), status: target.status },
    });
  } catch (error) {
    return next(error);
  }
});

router.patch('/users/:id/role', authorizeRoles(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const nextRole = req.body?.role;
    if (!['fan', 'moderator', 'admin', 'super_admin'].includes(nextRole)) {
      return res.status(400).json({ message: 'Invalid role.' });
    }
    if (nextRole === 'super_admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Only a Super Admin can assign Super Admin.' });
    }
    if (String(req.user._id) === req.params.id) {
      return res.status(400).json({ message: 'You cannot modify your own role.' });
    }

    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const before = { role: target.role };
    target.role = nextRole;
    await target.save();

    await recordAudit({
      admin: req.user,
      action: 'USER_ROLE_CHANGED',
      resourceType: 'user',
      resourceId: target._id,
      summary: `Changed role of ${target.email} from ${before.role} to ${nextRole}`,
      before,
      after: { role: nextRole },
    });

    return res.status(200).json({
      success: true,
      user: { id: String(target._id), role: target.role },
    });
  } catch (error) {
    return next(error);
  }
});

router.patch('/users/:id/chat-restriction', async (req, res, next) => {
  try {
    const restricted = Boolean(req.body?.chatRestricted);
    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const before = { chatRestricted: Boolean(target.chatRestricted) };
    target.chatRestricted = restricted;
    await target.save();

    await recordAudit({
      admin: req.user,
      action: restricted ? 'USER_CHAT_RESTRICTED' : 'USER_CHAT_RESTORED',
      resourceType: 'user',
      resourceId: target._id,
      summary: `${restricted ? 'Restricted' : 'Restored'} chat for ${target.email}`,
      before,
      after: { chatRestricted: restricted },
    });

    return res.status(200).json({
      success: true,
      user: { id: String(target._id), chatRestricted: target.chatRestricted },
    });
  } catch (error) {
    return next(error);
  }
});

router.delete('/users/:id', authorizeRoles(...ADMIN_ROLES), async (req, res, next) => {
  try {
    if (String(req.user._id) === req.params.id) {
      return res.status(400).json({ message: 'You cannot delete your own account.' });
    }
    const target = await User.findByIdAndDelete(req.params.id);
    if (!target) {
      return res.status(404).json({ message: 'User not found.' });
    }

    await recordAudit({
      admin: req.user,
      action: 'USER_DELETED',
      resourceType: 'user',
      resourceId: req.params.id,
      summary: `Deleted user ${target.email}`,
      before: { email: target.email, role: target.role },
    });

    return res.status(200).json({ success: true });
  } catch (error) {
    return next(error);
  }
});

/* ---------- 3. MATCHES, TEAMS & COMMENTARY ---------- */
router.get('/matches', async (_req, res, next) => {
  try {
    const matches = await Match.find({}).sort({ updatedAt: -1 }).lean();
    return res.status(200).json({
      matches,
      simulator: matchSimulator.getStatus(),
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/matches/:id/control', authorizeRoles(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const action = req.body?.action;
    let result;
    if (action === 'start' || action === 'resume') {
      result = await matchSimulator.start();
    } else if (action === 'pause') {
      result = await matchSimulator.pause();
    } else {
      return res.status(400).json({ message: 'action must be "start", "resume", or "pause".' });
    }

    await recordAudit({
      admin: req.user,
      action: `MATCH_${action.toUpperCase()}`,
      resourceType: 'match',
      resourceId: req.params.id,
      summary: `Simulator ${action} triggered on match "${req.params.id}"`,
      after: result,
    });

    return res.status(200).json({
      success: true,
      action,
      simulator: matchSimulator.getStatus(),
      result,
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/matches/:id/balls', async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 40));
    const balls = await Ball.find({ matchId: req.params.id })
      .sort({ sequenceNumber: -1 })
      .limit(limit)
      .lean();
    return res.status(200).json({ balls });
  } catch (error) {
    return next(error);
  }
});

router.get('/teams', (_req, res) => {
  return res.status(200).json({
    teams: [
      { ...TEAM_INDIA, ...SQUAD_INDIA },
      { ...TEAM_AUSTRALIA, ...SQUAD_AUSTRALIA },
    ],
  });
});

/* ---------- 4. AI STATUS (NEVER EXPOSES API KEYS) ---------- */
router.get('/ai-status', (_req, res) => {
  return res.status(200).json({
    ai: getAiStatus(),
    features: {
      commentary: true,
      askTheMatch: true,
      moderation: true,
      inningsSummary: true,
    },
  });
});

/* ---------- 5. CHAT MODERATION ---------- */
router.get('/chat', async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const statusFilter = String(req.query.status || '').trim();
    const filter = {};
    if (search) {
      filter.$or = [
        { text: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
      ];
    }
    if (statusFilter && ['approved', 'blocked', 'removed'].includes(statusFilter)) {
      filter.moderationStatus = statusFilter;
    }

    const messages = await ChatMessage.find(filter)
      .sort({ createdAt: -1 })
      .limit(80)
      .lean();

    return res.status(200).json({
      messages: messages.map((m) => ({
        id: String(m._id),
        matchId: m.matchId,
        userId: String(m.userId),
        username: m.username,
        text: m.text,
        moderationStatus: m.moderationStatus,
        moderationReason: m.moderationReason || '',
        createdAt: m.createdAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
});

router.delete('/chat/:messageId', async (req, res, next) => {
  try {
    const updated = await ChatMessage.findByIdAndUpdate(
      req.params.messageId,
      {
        $set: {
          moderationStatus: 'removed',
          moderationReason: `Removed by ${req.user.email}`,
        },
      },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Message not found.' });
    }

    wsBroadcaster.broadcastEvent(updated.matchId, {
      type: 'chat_message_removed',
      data: { messageId: String(updated._id) },
    });

    await recordAudit({
      admin: req.user,
      action: 'CHAT_MESSAGE_REMOVED',
      resourceType: 'chat',
      resourceId: updated._id,
      summary: `Removed message by ${updated.username}`,
      before: { text: updated.text, moderationStatus: 'approved' },
      after: { moderationStatus: 'removed' },
    });

    return res.status(200).json({ success: true, id: String(updated._id) });
  } catch (error) {
    return next(error);
  }
});

/* ---------- 6. PREDICTIONS & LEADERBOARD ---------- */
router.get('/predictions', async (_req, res, next) => {
  try {
    const [recent, leaderboard, total] = await Promise.all([
      Prediction.find({})
        .sort({ createdAt: -1 })
        .limit(40)
        .populate('userId', 'name email')
        .lean(),
      getLeaderboardForMatch('demo'),
      Prediction.countDocuments({}),
    ]);

    return res.status(200).json({
      total,
      leaderboard,
      predictions: recent.map((p) => ({
        id: String(p._id),
        matchId: p.matchId,
        cycleNumber: p.cycleNumber,
        innings: p.innings,
        overNumber: p.overNumber,
        selectedBucket: p.selectedBucket,
        actualRuns: p.actualRuns,
        awardedPoints: p.awardedPoints,
        status: p.status,
        userName: p.userId?.name || 'Unknown',
        userEmail: p.userId?.email || '',
        createdAt: p.createdAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
});

/* ---------- 7. REPORTS ---------- */
router.get('/reports', async (_req, res, next) => {
  try {
    const reports = await Report.find({})
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('reportedBy', 'name email')
      .lean();

    return res.status(200).json({
      reports: reports.map((r) => ({
        id: String(r._id),
        category: r.category,
        targetType: r.targetType,
        targetId: r.targetId,
        reason: r.reason,
        status: r.status,
        adminNotes: r.adminNotes || '',
        reportedBy: r.reportedBy?.name || 'System',
        createdAt: r.createdAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
});

router.patch('/reports/:id', async (req, res, next) => {
  try {
    const { status, adminNotes } = req.body || {};
    const patch = {};
    if (status && ['open', 'reviewing', 'resolved', 'dismissed'].includes(status)) {
      patch.status = status;
      if (status === 'resolved' || status === 'dismissed') {
        patch.resolvedBy = req.user._id;
      }
    }
    if (typeof adminNotes === 'string') {
      patch.adminNotes = adminNotes.slice(0, 600);
    }

    const updated = await Report.findByIdAndUpdate(
      req.params.id,
      { $set: patch },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    await recordAudit({
      admin: req.user,
      action: 'REPORT_UPDATED',
      resourceType: 'report',
      resourceId: updated._id,
      summary: `Updated report status to ${updated.status}`,
      after: patch,
    });

    return res.status(200).json({ success: true, report: updated });
  } catch (error) {
    return next(error);
  }
});

/* ---------- 8. ANNOUNCEMENTS / NOTIFICATIONS ---------- */
router.post('/announcements', authorizeRoles(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const message = String(req.body?.message || '').trim();
    if (!message || message.length > 300) {
      return res.status(400).json({ message: 'Announcement must be 1 to 300 characters.' });
    }

    await SystemSettings.findOneAndUpdate(
      { key: 'global' },
      { $set: { announcement: message } },
      { upsert: true, new: true }
    );

    wsBroadcaster.broadcastEvent('demo', {
      type: 'announcement',
      data: {
        message,
        sentBy: req.user.name,
        createdAt: new Date().toISOString(),
      },
    });

    await recordAudit({
      admin: req.user,
      action: 'ANNOUNCEMENT_SENT',
      resourceType: 'notification',
      resourceId: 'demo',
      summary: `Broadcast announcement: ${message.slice(0, 80)}`,
    });

    return res.status(200).json({ success: true, message });
  } catch (error) {
    return next(error);
  }
});

/* ---------- 9. AUDIT LOGS (IMMUTABLE READ-ONLY) ---------- */
router.get('/audit-logs', async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const logs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(limit).lean();
    return res.status(200).json({
      logs: logs.map((l) => ({
        id: String(l._id),
        adminEmail: l.adminEmail,
        adminRole: l.adminRole,
        action: l.action,
        resourceType: l.resourceType,
        resourceId: l.resourceId,
        summary: l.summary,
        status: l.status,
        createdAt: l.createdAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
});

/* ---------- 10. SYSTEM SETTINGS ---------- */
router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await SystemSettings.findOneAndUpdate(
      { key: 'global' },
      { $setOnInsert: DEFAULT_SYSTEM_SETTINGS },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    return res.status(200).json({ settings });
  } catch (error) {
    return next(error);
  }
});

router.put('/settings', authorizeRoles(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const allowedBooleans = [
      'maintenanceMode',
      'registrationsEnabled',
      'chatEnabled',
      'commentaryEnabled',
      'predictionsEnabled',
    ];
    const patch = {};
    for (const key of allowedBooleans) {
      if (typeof req.body?.[key] === 'boolean') {
        patch[key] = req.body[key];
      }
    }
    if (typeof req.body?.platformName === 'string' && req.body.platformName.trim()) {
      patch.platformName = req.body.platformName.trim().slice(0, 80);
    }
    if (['light', 'dark'].includes(req.body?.defaultTheme)) {
      patch.defaultTheme = req.body.defaultTheme;
    }

    const settings = await SystemSettings.findOneAndUpdate(
      { key: 'global' },
      { $set: patch, $setOnInsert: { key: 'global' } },
      { new: true, upsert: true }
    );

    await recordAudit({
      admin: req.user,
      action: 'SYSTEM_SETTINGS_UPDATED',
      resourceType: 'settings',
      resourceId: 'global',
      summary: `Updated platform settings: ${Object.keys(patch).join(', ')}`,
      after: patch,
    });

    return res.status(200).json({ success: true, settings });
  } catch (error) {
    return next(error);
  }
});

export default router;
