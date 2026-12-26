import { env, validateEnv } from './config/env.js';
import { createApp } from './app.js';
import { prisma } from './lib/prisma.js';

validateEnv();

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(`CampusPulse API running on http://localhost:${env.port} (${env.nodeEnv})`);
});

async function shutdown(signal) {
  console.log(`\n${signal} received. Closing server and database connection...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
