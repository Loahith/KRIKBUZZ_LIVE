import { Router } from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import {
  ALLOWED_TEAMS,
  DEFAULT_USER_SETTINGS,
  UserSettings,
} from '../models/UserSettings.js';

const router = Router();

function isValidTimeZone(zone) {
  if (typeof zone !== 'string' || !zone.trim() || zone.length > 64) {
    return false;
  }
  try {
    Intl.DateTimeFormat(undefined, { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

function sanitizeBooleanGroup(input, allowedKeys, errors, groupName) {
  const patch = {};
  if (input === undefined) return patch;
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    errors.push(`${groupName} must be an object.`);
    return patch;
  }

  for (const key of allowedKeys) {
    if (Object.hasOwn(input, key)) {
      if (typeof input[key] !== 'boolean') {
        errors.push(`${groupName}.${key} must be a boolean.`);
      } else {
        patch[`${groupName}.${key}`] = input[key];
      }
    }
  }
  return patch;
}

function buildValidatedPatch(body = {}) {
  const errors = [];
  const patch = {};

  if (Object.hasOwn(body, 'theme')) {
    if (body.theme === 'light' || body.theme === 'dark') {
      patch.theme = body.theme;
    } else {
      errors.push('theme must be "light" or "dark".');
    }
  }

  Object.assign(
    patch,
    sanitizeBooleanGroup(
      body.notifications,
      Object.keys(DEFAULT_USER_SETTINGS.notifications),
      errors,
      'notifications'
    )
  );

  Object.assign(
    patch,
    sanitizeBooleanGroup(
      body.dataSaver,
      Object.keys(DEFAULT_USER_SETTINGS.dataSaver),
      errors,
      'dataSaver'
    )
  );

  if (body.privacy !== undefined) {
    if (!body.privacy || typeof body.privacy !== 'object' || Array.isArray(body.privacy)) {
      errors.push('privacy must be an object.');
    } else {
      if (Object.hasOwn(body.privacy, 'profileVisibility')) {
        if (['public', 'private'].includes(body.privacy.profileVisibility)) {
          patch['privacy.profileVisibility'] = body.privacy.profileVisibility;
        } else {
          errors.push('privacy.profileVisibility must be "public" or "private".');
        }
      }
      Object.assign(
        patch,
        sanitizeBooleanGroup(
          body.privacy,
          ['showProfileInfo', 'showOnLeaderboard', 'showActivity'],
          errors,
          'privacy'
        )
      );
    }
  }

  if (Object.hasOwn(body, 'preferredTeams')) {
    if (!Array.isArray(body.preferredTeams)) {
      errors.push('preferredTeams must be an array of team codes.');
    } else {
      const unique = [...new Set(body.preferredTeams.map((c) => String(c).toUpperCase()))];
      const invalid = unique.filter((code) => !ALLOWED_TEAMS.includes(code));
      if (invalid.length > 0) {
        errors.push(`Unsupported team codes: ${invalid.join(', ')}.`);
      } else {
        patch.preferredTeams = unique;
      }
    }
  }

  if (body.timezone !== undefined) {
    if (!body.timezone || typeof body.timezone !== 'object' || Array.isArray(body.timezone)) {
      errors.push('timezone must be an object.');
    } else {
      if (Object.hasOwn(body.timezone, 'autoDetect')) {
        if (typeof body.timezone.autoDetect !== 'boolean') {
          errors.push('timezone.autoDetect must be a boolean.');
        } else {
          patch['timezone.autoDetect'] = body.timezone.autoDetect;
        }
      }
      if (Object.hasOwn(body.timezone, 'zone')) {
        if (!isValidTimeZone(body.timezone.zone)) {
          errors.push('timezone.zone must be a valid IANA timezone identifier.');
        } else {
          patch['timezone.zone'] = body.timezone.zone.trim();
        }
      }
      if (Object.hasOwn(body.timezone, 'timeFormat')) {
        if (['12h', '24h'].includes(body.timezone.timeFormat)) {
          patch['timezone.timeFormat'] = body.timezone.timeFormat;
        } else {
          errors.push('timezone.timeFormat must be "12h" or "24h".');
        }
      }
    }
  }

  Object.assign(
    patch,
    sanitizeBooleanGroup(
      body.accessibility,
      Object.keys(DEFAULT_USER_SETTINGS.accessibility),
      errors,
      'accessibility'
    )
  );

  return { patch, errors };
}

/**
 * GET /api/settings
 * Returns persisted settings for the authenticated user (auto-initializing defaults).
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const settings = await UserSettings.findOneAndUpdate(
      { userId: req.user._id },
      { $setOnInsert: { userId: req.user._id, ...DEFAULT_USER_SETTINGS } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({ settings });
  } catch (error) {
    return next(error);
  }
});

/**
 * PUT /api/settings
 * Validates and persists partial or full settings strictly for the authenticated user.
 */
router.put('/', authenticate, async (req, res, next) => {
  try {
    const { patch, errors } = buildValidatedPatch(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    if (Object.keys(patch).length === 0) {
      return res.status(400).json({ message: 'No valid settings fields provided.' });
    }

    const settings = await UserSettings.findOneAndUpdate(
      { userId: req.user._id },
      {
        $set: patch,
        $setOnInsert: { userId: req.user._id },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      settings,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
