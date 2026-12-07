const jwt = require('jsonwebtoken');
const env = require('../config/env');
const logger = require('../config/logger');
const User = require('../models/User');
const AppError = require('../utils/AppError');

async function registerUser({ username, email, password }) {
  const normalizedEmail = email.toLowerCase().trim();
  const trimmedUsername = username.trim();

  const existingUser = await User.findOne({
    $or: [{ email: normalizedEmail }, { username: trimmedUsername }],
  });

  if (existingUser) {
    const conflictField = existingUser.email === normalizedEmail ? 'email' : 'username';
    logger.warn('Signup rejected: duplicate user', { conflictField });
    throw new AppError(
      conflictField === 'email'
        ? 'An account with this email already exists.'
        : 'This username is already taken.',
      409
    );
  }

  const user = await User.create({
    username: trimmedUsername,
    email: normalizedEmail,
    password,
  });

  logger.info('User registered successfully', {
    userId: user._id.toString(),
    username: user.username,
  });

  return user.toJSON();
}

async function authenticateUser({ username, email, identifier, password }) {
  const loginValue = (email || username || identifier || '').trim();
  let query;

  if (email) {
    query = { email: loginValue.toLowerCase() };
  } else if (username) {
    query = { username: loginValue };
  } else {
    query = {
      $or: [{ email: loginValue.toLowerCase() }, { username: loginValue }],
    };
  }

  const user = await User.findOne(query).select('+password');
  if (!user) {
    logger.warn('Login failed: account not found', { loginField: email ? 'email' : 'username' });
    throw new AppError('Invalid credentials.', 401);
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    logger.warn('Login failed: incorrect password', { userId: user._id.toString() });
    throw new AppError('Invalid credentials.', 401);
  }

  const token = jwt.sign(
    { id: user._id.toString(), username: user.username },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  logger.info('User authenticated successfully', {
    userId: user._id.toString(),
    username: user.username,
  });

  return {
    token,
    user: user.toJSON(),
  };
}

module.exports = {
  registerUser,
  authenticateUser,
};
