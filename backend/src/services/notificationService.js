const repository = require('../repositories/notificationRepository');

async function listForOwner(ownerId, limit, offset) {
  return repository.listForOwner(ownerId, limit, offset);
}

async function markRead(notificationId, ownerId) {
  const notification = await repository.markRead(notificationId, ownerId);
  if (!notification) {
    const error = new Error('Notification was not found.');
    error.statusCode = 404;
    throw error;
  }
  return notification;
}

module.exports = { listForOwner, markRead };
