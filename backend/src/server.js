import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { matchSimulator } from './services/matchSimulator.js';
import { wsBroadcaster } from './services/wsBroadcaster.js';

async function startServer() {
  try {
    await connectDatabase();
    const app = createApp();

    const server = app.listen(env.port, () => {
      console.log(`[api] Krikbuzz Live API listening on http://localhost:${env.port}`);
    });

    // Attach WebSocket broadcaster to the HTTP server.
    wsBroadcaster.attach(server);

    // Automatically resume and run the persistent demo match simulator.
    await matchSimulator.start();

    const handleShutdown = async (signal) => {
      console.log(`[server] Received ${signal}. Shutting down gracefully...`);
      await matchSimulator.shutdown();
      wsBroadcaster.shutdown();
      server.close(() => {
        process.exit(0);
      });
    };

    process.on('SIGINT', () => handleShutdown('SIGINT'));
    process.on('SIGTERM', () => handleShutdown('SIGTERM'));
  } catch (error) {
    console.error('[startup] Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
