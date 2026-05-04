const LEVELS: Record<string, number> = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 };

// NOTE: reads the env directly because config.ts imports nothing and we want logging available everywhere
const current = LEVELS[process.env.LOG_LEVEL || 'info'] || 20;

function write(level: string, msg: string, meta?: any) {
  if (LEVELS[level] < current) return;
  const line = { ts: new Date().toISOString(), level, msg, ...meta };
  if (level === 'error') {
    console.error(JSON.stringify(line));
  } else {
    console.log(JSON.stringify(line));
  }
}

export const logger = {
  debug: (msg: string, meta?: any) => write('debug', msg, meta),
  info: (msg: string, meta?: any) => write('info', msg, meta),
  warn: (msg: string, meta?: any) => write('warn', msg, meta),
  error: (msg: string, meta?: any) => write('error', msg, meta),
};
