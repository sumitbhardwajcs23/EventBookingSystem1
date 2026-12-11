import { createApp } from './app';
import { config } from './config';
import { createContainer } from './container';
import { logger } from './utils/logger';

const container = createContainer();
const app = createApp({ container });

const server = app.listen(config.PORT, () => {
  logger.info({ port: config.PORT }, 'Backend server listening');
});

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, 'Shutting down server gracefully');
  server.close(async () => {
    await container.prisma.$disconnect();
    logger.info('Server stopped');
    process.exit(0);
  });
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});
