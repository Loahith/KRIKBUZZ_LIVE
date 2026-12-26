export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function getPasswordChecks(password = '') {
  return {
    minLength: password.length >= 8,
    hasLower: /[a-z]/.test(password),
    hasUpper: /[A-Z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };
}

export function getPasswordStrength(password = '') {
  if (!password) {
    return { score: 0, label: '', tone: 'none', checks: getPasswordChecks('') };
  }

  const checks = getPasswordChecks(password);
  let score = 0;
  if (checks.minLength) score += 1;
  if (checks.hasLower) score += 1;
  if (checks.hasUpper) score += 1;
  if (checks.hasNumber) score += 1;
  if (checks.hasSpecial) score += 1;

  if (score <= 2) {
    return { score, label: 'Weak', tone: 'weak', checks };
  }
  if (score === 3) {
    return { score, label: 'Fair', tone: 'fair', checks };
  }
  if (score === 4) {
    return { score, label: 'Good', tone: 'good', checks };
  }
  return { score, label: 'Strong', tone: 'strong', checks };
}

export function isPasswordAcceptable(password = '') {
  const checks = getPasswordChecks(password);
  return checks.minLength && checks.hasLower && checks.hasUpper && checks.hasNumber;
}
