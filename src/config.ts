export const config = {
  port: Number(process.env.PORT || 3000),
  storeLatencyMs: Number(process.env.STORE_LATENCY_MS || 0),
  logLevel: process.env.LOG_LEVEL || 'info',
  seedOnStart: process.env.SEED_ON_START !== 'false',
};
