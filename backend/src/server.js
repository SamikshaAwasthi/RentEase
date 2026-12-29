const { port } = require('./config/env');
const { checkDatabaseConnection } = require('./config/database');
const app = require('./app');

const server = app.listen(port, () => {
  console.log(`RentEase backend listening on port ${port}`);
  checkDatabaseConnection();
});

function shutdown() {
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
