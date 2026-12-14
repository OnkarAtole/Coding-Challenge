const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const AppError = require('../utils/AppError');
const {
  validateName,
  validateEmail,
  validateAddress,
  validatePassword,
  collectErrors,
} = require('../utils/validators');

function generateToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    address: user.address,
    role: user.role,
    created_at: user.created_at,
  };
}

async function register(req, res, next) {
  try {
    const { name, email, address, password } = req.body;

    const errors = collectErrors({
      name: validateName(name),
      email: validateEmail(email),
      address: validateAddress(address),
      password: validatePassword(password),
    });

    if (errors) {
      return next(new AppError('Validation failed. Please check your input.', 400, errors));
    }

    const existingUser = await userModel.findByEmail(email.trim());
    if (existingUser) {
      return next(new AppError('An account with this email already exists.', 409));
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const createdUser = await userModel.createUser({
      name,
      email,
      passwordHash,
      address,
      role: 'USER',
    });

    const token = generateToken(createdUser);

    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      user: sanitizeUser(createdUser),
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const errors = collectErrors({
      email: validateEmail(email),
      password: typeof password === 'string' && password.length > 0 ? null : 'Password is required.',
    });

    if (errors) {
      return next(new AppError('Please provide a valid email and password.', 400, errors));
    }

    const user = await userModel.findByEmail(email.trim());
    if (!user) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const token = generateToken(user);

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

async function getCurrentUser(req, res) {
  res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
}

async function updatePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    const errors = collectErrors({
      currentPassword:
        typeof currentPassword === 'string' && currentPassword.length > 0
          ? null
          : 'Current password is required.',
      newPassword: validatePassword(newPassword, 'New password'),
    });

    if (errors) {
      return next(new AppError('Validation failed. Please check your input.', 400, errors));
    }

    if (currentPassword === newPassword) {
      return next(new AppError('New password must be different from your current password.', 400));
    }

    const user = await userModel.findByIdWithPassword(req.user.id);
    if (!user) {
      return next(new AppError('User not found.', 404));
    }

    const isCurrentValid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isCurrentValid) {
      return next(new AppError('Current password is incorrect.', 401));
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await userModel.updatePassword(req.user.id, newHash);

    res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  getCurrentUser,
  updatePassword,
};
