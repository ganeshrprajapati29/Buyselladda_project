const http = require('http');
const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');
const { initSocket } = require('./utils/socket');
const { startJobs } = require('./utils/jobs');
const { ensureBaseData } = require('./utils/seed');

async function start() {
  if (env.NODE_ENV === 'production' && env.JWT_SECRET === 'dev_only_change_me') {
    console.error('JWT_SECRET must be set in production');
    process.exit(1);
  }
  let uri = env.MONGO_URI;
  if (process.env.USE_MEMORY_DB === 'true') {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    uri = (await MongoMemoryServer.create()).getUri('buyselladda');
  }
  await connectDB(uri);
  await ensureBaseData();
  if (process.env.SEED_DEMO === 'true') await require('../seed/demo').run();
  const server = http.createServer(app);
  initSocket(server);
  startJobs();
  server.listen(env.PORT, process.env.HOST || '127.0.0.1', () => console.log(`Buyselladda API running on :${env.PORT}`));
}

start().catch((e) => {
  console.error('Failed to start', e);
  process.exit(1);
});
