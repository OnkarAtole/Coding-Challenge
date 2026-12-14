const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[^A-Za-z0-9\s]/;

const VALID_ROLES = ['ADMIN', 'USER', 'STORE_OWNER'];

function validateName(name, label = 'Name') {
  if (typeof name !== 'string' || !name.trim()) {
    return `${label} is required.`;
  }
  const trimmed = name.trim();
  if (trimmed.length < 20 || trimmed.length > 60) {
    return `${label} must be between 20 and 60 characters.`;
  }
  return null;
}

function validateEmail(email, label = 'Email') {
  if (typeof email !== 'string' || !email.trim()) {
    return `${label} is required.`;
  }
  const trimmed = email.trim();
  if (trimmed.length > 255 || !EMAIL_REGEX.test(trimmed)) {
    return `${label} must be a valid email address.`;
  }
  return null;
}

function validateAddress(address, label = 'Address') {
  if (typeof address !== 'string' || !address.trim()) {
    return `${label} is required.`;
  }
  const trimmed = address.trim();
  if (trimmed.length > 400) {
    return `${label} must not exceed 400 characters.`;
  }
  return null;
}

function validatePassword(password, label = 'Password') {
  if (typeof password !== 'string' || password.length === 0) {
    return `${label} is required.`;
  }
  if (password.length < 8 || password.length > 16) {
    return `${label} must be between 8 and 16 characters.`;
  }
  if (!UPPERCASE_REGEX.test(password)) {
    return `${label} must include at least one uppercase letter.`;
  }
  if (!SPECIAL_CHAR_REGEX.test(password)) {
    return `${label} must include at least one special character.`;
  }
  return null;
}

function validateRating(rating) {
  const num = Number(rating);
  if (!Number.isInteger(num) || num < 1 || num > 5) {
    return 'Rating must be a whole number between 1 and 5.';
  }
  return null;
}

function validateRole(role) {
  if (!VALID_ROLES.includes(role)) {
    return 'Role must be ADMIN, USER, or STORE_OWNER.';
  }
  return null;
}

function collectErrors(checks) {
  const errors = {};
  for (const [field, message] of Object.entries(checks)) {
    if (message) {
      errors[field] = message;
    }
  }
  return Object.keys(errors).length > 0 ? errors : null;
}

module.exports = {
  VALID_ROLES,
  validateName,
  validateEmail,
  validateAddress,
  validatePassword,
  validateRating,
  validateRole,
  collectErrors,
};
