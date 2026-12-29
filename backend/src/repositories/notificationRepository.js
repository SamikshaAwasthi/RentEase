const { pool } = require('../config/database');

async function listForOwner(ownerId, limit, offset) {
  const [count, unread, notifications] = await Promise.all([
    pool.query('SELECT COUNT(*)::INTEGER AS total FROM public.owner_notifications WHERE owner_id = $1', [ownerId]),
    pool.query('SELECT COUNT(*)::INTEGER AS unread FROM public.owner_notifications WHERE owner_id = $1 AND is_read = FALSE', [ownerId]),
    pool.query(
      `SELECT id, building_id, payment_id, notification_type, title, message, is_read, created_at
       FROM public.owner_notifications WHERE owner_id = $1
       ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3`, [ownerId, limit, offset],
    ),
  ]);
  return { notifications: notifications.rows, total: count.rows[0].total, unread: unread.rows[0].unread };
}

async function markRead(notificationId, ownerId) {
  const { rows } = await pool.query(
    `UPDATE public.owner_notifications SET is_read = TRUE
     WHERE id = $1 AND owner_id = $2
     RETURNING id, building_id, payment_id, notification_type, title, message, is_read, created_at`,
    [notificationId, ownerId],
  );
  return rows[0] || null;
}

module.exports = { listForOwner, markRead };
