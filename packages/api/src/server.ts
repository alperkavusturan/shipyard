import { createApp } from './app';
import { config } from './config';
import { logger } from './observability/logger';
import { seedIfConfigured } from './db/seed';
import { worker } from './jobs';

async function main() {
  await seedIfConfigured();
  worker.start();
  const app = createApp();
  app.listen(config.port, () => {
    logger.info(`shipyard listening on :${config.port}`);
  });
}

main();
