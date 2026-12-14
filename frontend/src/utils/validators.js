const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[^A-Za-z0-9\s]/;

export function validateName(name, label = 'Name') {
  if (!name || !name.trim()) {
    return `${label} is required.`;
  }
  const trimmed = name.trim();
  if (trimmed.length < 20 || trimmed.length > 60) {
    return `${label} must be between 20 and 60 characters (currently ${trimmed.length}).`;
  }
  return '';
}

export function validateEmail(email, label = 'Email') {
  if (!email || !email.trim()) {
    return `${label} is required.`;
  }
  const trimmed = email.trim();
  if (trimmed.length > 255 || !EMAIL_REGEX.test(trimmed)) {
    return `${label} must be a valid email address.`;
  }
  return '';
}

export function validateAddress(address, label = 'Address') {
  if (!address || !address.trim()) {
    return `${label} is required.`;
  }
  if (address.trim().length > 400) {
    return `${label} must not exceed 400 characters.`;
  }
  return '';
}

export function validatePassword(password, label = 'Password') {
  if (!password) {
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
  return '';
}

export function validateRating(rating) {
  const num = Number(rating);
  if (!Number.isInteger(num) || num < 1 || num > 5) {
    return 'Rating must be between 1 and 5.';
  }
  return '';
}
