import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

// Public health check endpoint
router.get('/', async (_req, res) => {
  let dbStatus = 'disconnected';
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch {
    dbStatus = 'unavailable';
  }

  res.status(dbStatus === 'connected' ? 200 : 503).json({
    status: dbStatus === 'connected' ? 'ok' : 'degraded',
    service: 'campuspulse-api',
    phase: 1,
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

export default router;
