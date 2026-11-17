import { Router } from 'express';
import { isPromotionActive, Promotion, systemClock } from '@shipyard/domain';
import { promotionRepo } from '../repositories/promotionRepo';
import { generateId } from '../utils/helpers';

export const promotionsRouter = Router();

const KINDS = ['category_percent', 'buy_x_get_y', 'threshold'];

promotionsRouter.get('/', async (req, res, next) => {
  try {
    const all = await promotionRepo.findAll();
    const now = systemClock.now();
    const promotions = req.query.active === 'true' ? all.filter((p) => isPromotionActive(p, now)) : all;
    res.json(promotions);
  } catch (e) {
    next(e);
  }
});

promotionsRouter.post('/', async (req, res, next) => {
  try {
    const body = req.body || {};
    if (KINDS.indexOf(body.kind) === -1) return res.status(400).json({ error: 'unknown promotion kind' });
    if (!body.name || !body.startsAt || !body.endsAt) {
      return res.status(400).json({ error: 'name, startsAt and endsAt are required' });
    }
    const promotion: Promotion = { ...body, id: body.id || generateId('promo') };
    res.status(201).json(await promotionRepo.insert(promotion));
  } catch (e) {
    next(e);
  }
});

promotionsRouter.delete('/:id', async (req, res, next) => {
  try {
    const removed = await promotionRepo.delete(req.params.id);
    res.status(removed ? 204 : 404).end();
  } catch (e) {
    next(e);
  }
});
