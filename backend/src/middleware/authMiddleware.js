import { User } from '../models/User.js';
import { verifyAuthToken } from '../utils/token.js';

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ message: 'Authentication token missing.' });
    }

    let payload;
    try {
      payload = verifyAuthToken(token);
    } catch {
      return res
        .status(401)
        .json({ message: 'Invalid or expired authentication token.' });
    }

    const user = await User.findById(payload.sub).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'Account no longer exists.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ message: 'This account has been suspended by an administrator.' });
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: 'You do not have permission to perform this action.' });
    }
    return next();
  };
}
