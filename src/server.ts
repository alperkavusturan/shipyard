import { createApp } from './app';
import { config } from './config';
import { logger } from './observability/logger';

async function main() {
  const app = createApp();
  app.listen(config.port, () => {
    logger.info(`shipyard listening on :${config.port}`);
  });
}

main();
