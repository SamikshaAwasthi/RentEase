function getHealth(_req, res) {
  res.json({ status: 'ok', message: 'RentEase backend is running' });
}

module.exports = { getHealth };
