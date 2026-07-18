const { config, validateConfig } = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');

validateConfig();

let server;

async function start() {
  await connectDB();
  server = app.listen(config.port, () => {
    console.log(`Server running in ${config.env} mode on port ${config.port}`);
    console.log(`API docs available at http://localhost:${config.port}/api/docs`);
  });
}

// Graceful shutdown so in-flight requests finish and Mongo closes cleanly.
function shutdown(signal) {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(() => {
      // Mongoose 7+ removed callback APIs — close() returns a promise.
      require('mongoose')
        .connection.close(false)
        .then(() => process.exit(0))
        .catch(() => process.exit(1));
    });
    // Force-exit if it hangs.
    setTimeout(() => process.exit(1), 10000).unref();
  } else {
    process.exit(0);
  }
}

['SIGINT', 'SIGTERM'].forEach((sig) => process.on(sig, () => shutdown(sig)));

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
});

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

module.exports = app;
