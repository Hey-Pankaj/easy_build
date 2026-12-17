const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let memoryServer = null;
let dbStatus = {
  mode: 'disconnected',
  uri: null,
};

function findExistingMongoCacheDir() {
  const candidates = [
    path.resolve(__dirname, '../../node_modules/.cache/mongodb-memory-server'),
    path.resolve(__dirname, '../../../node_modules/.cache/mongodb-memory-server'),
  ];
  return candidates.find(
    (dir) => fs.existsSync(dir) && fs.readdirSync(dir).some((f) => f.startsWith('mongod'))
  );
}

const connectDB = async () => {
  const configuredUri = process.env.MONGODB_URI;
  const allowFallback = process.env.USE_IN_MEMORY_FALLBACK !== 'false';

  if (configuredUri) {
    try {
      await mongoose.connect(configuredUri, {
        serverSelectionTimeoutMS: 2500,
      });
      dbStatus = { mode: 'mongodb_external', uri: configuredUri.replace(/\/\/.*@/, '//***@') };
      console.log(`[DB] Connected to MongoDB: ${dbStatus.uri}`);
      return dbStatus;
    } catch (err) {
      if (!allowFallback) {
        throw err;
      }
      console.warn(`[DB] External MongoDB unavailable (${err.message}). Starting embedded MongoDB Memory Server...`);
    }
  }

  const existingCacheDir = findExistingMongoCacheDir();
  memoryServer = await MongoMemoryServer.create({
    instance: { dbName: 'reclaimbuild' },
    ...(existingCacheDir ? { binary: { downloadDir: existingCacheDir } } : {}),
  });
  const memUri = memoryServer.getUri();
  await mongoose.connect(memUri);
  dbStatus = { mode: 'mongodb_memory_server', uri: 'mongodb://embedded-in-memory/reclaimbuild' };
  console.log('[DB] Connected to embedded MongoDB Memory Server');
  return dbStatus;
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
  }
};

const getDbStatus = () => dbStatus;

module.exports = { connectDB, disconnectDB, getDbStatus };
