import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { resetAndSeed } from '../helpers';

const app = createApp();

describe('observability endpoints', () => {
  beforeEach(async () => {
    await resetAndSeed();
  });

  it('reports health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('exposes prometheus metrics', async () => {
    await request(app).get('/products');
    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/plain/);
    expect(res.text).toContain('shipyard_http_request_duration_seconds');
    expect(res.text).toContain('shipyard_store_queries_total');
    expect(res.text).toContain('shipyard_process_cpu_seconds_total');
  });

  it('counts store round trips per table', async () => {
    await request(app).get('/products');
    const res = await request(app).get('/metrics');
    expect(res.text).toMatch(/shipyard_store_queries_total\{table="products",op="findAll"[^}]*\} \d+/);
  });
});
