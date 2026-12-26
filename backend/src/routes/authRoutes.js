import { Router } from 'express';
import { getMe, login, signup } from '../controllers/authController.js';
import {
  requestForgotPasswordOtp,
  requestSignupOtp,
  resetPasswordWithOtp,
  verifySignupOtp,
} from '../controllers/otpController.js';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

// Direct signup / login
router.post('/signup', authRateLimiter, signup);
router.post('/login', authRateLimiter, login);
router.get('/me', authenticate, getMe);

// OTP-verified registration
router.post('/signup/request-otp', authRateLimiter, requestSignupOtp);
router.post('/signup/verify-otp', authRateLimiter, verifySignupOtp);

// OTP-verified password reset
router.post('/forgot-password/request-otp', authRateLimiter, requestForgotPasswordOtp);
router.post('/forgot-password/reset', authRateLimiter, resetPasswordWithOtp);

// Reserved permission check endpoint proving backend role enforcement.
router.get('/admin-check', authenticate, authorizeRoles('admin'), (req, res) => {
  res.status(200).json({
    status: 'ok',
    role: req.user.role,
    message: 'Admin access verified.',
  });
});

export default router;
