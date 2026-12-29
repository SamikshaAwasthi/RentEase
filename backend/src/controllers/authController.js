const authService = require('../services/authService');

async function registerOwner(req, res, next) {
  try {
    const user = await authService.registerOwner(req.body);
    res.status(201).json({ status: 'success', message: 'Owner registered successfully.', user });
  } catch (error) { next(error); }
}

async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    res.status(200).json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

async function getMe(req, res, next) {
  try {
    const user = await authService.getProfile(req.user.id);
    res.status(200).json({ status: 'success', user });
  } catch (error) { next(error); }
}

async function updateMe(req, res, next) {
  try {
    const user = await authService.updateOwnerProfile(req.user.id, req.body);
    res.status(200).json({ status: 'success', message: 'Profile updated successfully.', user });
  } catch (error) { next(error); }
}

function logout(_req, res) {
  res.status(200).json({ status: 'success', message: 'Logged out. Discard the token on this device.' });
}

module.exports = { registerOwner, login, getMe, updateMe, logout };
