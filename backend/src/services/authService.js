const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { jwtSecret, jwtExpiresIn } = require('../config/env');
const userRepository = require('../repositories/userRepository');

const PASSWORD_HASH_ROUNDS = 12;
const INVALID_CREDENTIALS = 'Invalid mobile number or password.';

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function safeUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    mobile_number: user.mobile_number,
    role: user.role,
    is_active: user.is_active,
    created_at: user.created_at,
    updated_at: user.updated_at,
  };
}

async function registerOwner(details) {
  if (await userRepository.findByEmail(details.email)) {
    throw httpError(409, 'Email is already registered.');
  }
  if (await userRepository.findByMobileNumber(details.mobile_number)) {
    throw httpError(409, 'Mobile number is already registered.');
  }

  const passwordHash = await bcrypt.hash(details.password, PASSWORD_HASH_ROUNDS);
  try {
    return safeUser(await userRepository.createOwner({
      fullName: details.full_name,
      email: details.email,
      mobileNumber: details.mobile_number,
      passwordHash,
    }));
  } catch (error) {
    if (error.code === '23505' && error.constraint === 'users_email_lower_unique_idx') {
      throw httpError(409, 'Email is already registered.');
    }
    if (error.code === '23505' && error.constraint === 'users_mobile_number_key') {
      throw httpError(409, 'Mobile number is already registered.');
    }
    throw error;
  }
}

async function login({ mobile_number: mobileNumber, email, password }) {
  const user = email ? await userRepository.findByEmailForLogin(email) : await userRepository.findByMobileNumber(mobileNumber);
  if (!user || !user.is_active) throw httpError(401, INVALID_CREDENTIALS);

  const passwordMatches = await bcrypt.compare(password, user.password_hash);
  if (!passwordMatches) throw httpError(401, INVALID_CREDENTIALS);

  const token = jwt.sign({ role: user.role }, jwtSecret, {
    subject: user.id,
    expiresIn: jwtExpiresIn,
  });
  return { token, user: safeUser(user) };
}

async function getProfile(userId) {
  const user = await userRepository.findById(userId);
  if (!user) throw httpError(404, 'User account was not found.');
  return safeUser(user);
}

async function updateOwnerProfile(userId, details) {
  if (await userRepository.emailExistsForAnotherUser(details.email, userId)) {
    throw httpError(409, 'Email is already registered.');
  }
  if (await userRepository.mobileNumberExistsForAnotherUser(details.mobile_number, userId)) {
    throw httpError(409, 'Mobile number is already registered.');
  }

  try {
    const user = await userRepository.updateOwnerProfile(userId, {
      fullName: details.full_name,
      email: details.email,
      mobileNumber: details.mobile_number,
    });
    if (!user) throw httpError(404, 'Owner account was not found.');
    return safeUser(user);
  } catch (error) {
    if (error.code === '23505' && error.constraint === 'users_email_lower_unique_idx') {
      throw httpError(409, 'Email is already registered.');
    }
    if (error.code === '23505' && error.constraint === 'users_mobile_number_key') {
      throw httpError(409, 'Mobile number is already registered.');
    }
    throw error;
  }
}

module.exports = { registerOwner, login, getProfile, updateOwnerProfile };
