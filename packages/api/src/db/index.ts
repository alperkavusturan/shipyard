import { db, InMemoryStore } from '@shipyard/store';
import { storeQueries } from '../observability/metrics';

db.setQueryListener((table, op) => storeQueries.inc({ table, op }));

export { db, InMemoryStore };
