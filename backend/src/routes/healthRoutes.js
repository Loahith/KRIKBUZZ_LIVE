import { Router } from 'express';
import { getDatabaseStatus } from '../config/db.js';
import { getAiStatus } from '../services/aiService.js';
import { matchSimulator } from '../services/matchSimulator.js';
import { wsBroadcaster } from '../services/wsBroadcaster.js';

const router = Router();

router.get('/', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'krikbuzz-live-api',
    timestamp: new Date().toISOString(),
    database: getDatabaseStatus(),
    websocketClients: wsBroadcaster.getStats().totalClients,
    simulator: matchSimulator.getStatus(),
    ai: getAiStatus(),
  });
});

export default router;
