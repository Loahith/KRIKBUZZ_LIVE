import { User } from '../models/User.js';
import { signAuthToken } from '../utils/token.js';
import {
  isValidEmail,
  normalizeEmail,
  normalizeName,
  validatePasswordStrength,
} from '../utils/validation.js';

function formatUserResponse(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function signup(req, res, next) {
  try {
    const name = normalizeName(req.body?.name);
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;

    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({
        message: 'Full name must be between 2 and 80 characters.',
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        message: 'Please provide a valid email address.',
      });
    }

    const passwordCheck = validatePasswordStrength(password);
    if (!passwordCheck.valid) {
      return res.status(400).json({ message: passwordCheck.message });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      });
    }

    // Never allow callers to supply or escalate role during signup.
    const user = await User.create({
      name,
      email,
      password,
      role: 'fan',
    });

    const token = signAuthToken(user);

    return res.status(201).json({
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;

    if (!isValidEmail(email) || typeof password !== 'string' || !password) {
      return res.status(400).json({
        message: 'Please provide a valid email and password.',
      });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    const token = signAuthToken(user);

    return res.status(200).json({
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    return next(error);
  }
}

export function getMe(req, res) {
  return res.status(200).json({
    user: formatUserResponse(req.user),
  });
}
