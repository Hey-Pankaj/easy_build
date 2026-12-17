require('dotenv').config();
const app = require('./src/app');
const { connectDB } = require('./src/config/db');
const { seedIfEmpty } = require('./src/seed/seedData');

const PORT = process.env.PORT || 5000;

(async () => {
  try {
    await connectDB();
    await seedIfEmpty();
    const server = app.listen(PORT, () => {
      console.log(`[Server] ReclaimBuild MERN API running on http://localhost:${PORT}`);
    });
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(
          `[Server Error] Port ${PORT} is already in use. Stop the process using port ${PORT} or set a different PORT in server/.env.`
        );
      } else {
        console.error('[Server Error]', err);
      }
      process.exit(1);
    });
  } catch (err) {
    console.error('[Startup Error]', err);
    process.exit(1);
  }
})();
