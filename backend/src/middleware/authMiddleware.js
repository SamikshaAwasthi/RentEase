const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');

const ALLOWED_ROLES = new Set(['OWNER', 'TENANT', 'ADMIN']);

function authenticateToken(req, res, next) {
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ status: 'error', message: 'Authentication token is required.' });
  }

  try {
    const payload = jwt.verify(match[1], jwtSecret);
    if (typeof payload.sub !== 'string' || !ALLOWED_ROLES.has(payload.role)) {
      throw new Error('Invalid token claims');
    }
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch (_error) {
    return res.status(401).json({ status: 'error', message: 'Invalid or expired authentication token.' });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ status: 'error', message: 'Authentication token is required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ status: 'error', message: 'You are not authorized to access this resource.' });
    }
    return next();
  };
}

module.exports = { authenticateToken, authorizeRoles };
