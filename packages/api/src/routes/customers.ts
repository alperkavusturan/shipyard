import { Router } from 'express';
import { customerRepo } from '../repositories/customerRepo';
import { generateId } from '../utils/helpers';

const router = Router();

const TIERS = ['standard', 'gold', 'platinum'];

router.get('/', async (req, res) => {
  try {
    const customers = await customerRepo.findAll();
    res.json(customers);
  } catch (err) {
    res.status(500).send({ message: 'Something went wrong' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const customer = await customerRepo.getById(req.params.id);
    if (!customer) {
      res.status(404).send({ message: 'Customer not found' });
      return;
    }
    res.json(customer);
  } catch (err) {
    res.status(500).send({ message: 'Something went wrong' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, email, tier, region } = req.body || {};
    if (!name) {
      res.status(400).send({ message: 'name is required' });
      return;
    }
    if (!email || email.indexOf('@') === -1) {
      res.status(400).send({ message: 'a valid email is required' });
      return;
    }
    if (tier && TIERS.indexOf(tier) === -1) {
      res.status(400).send({ message: 'unknown tier' });
      return;
    }
    const customer = await customerRepo.insert({
      id: generateId('cus'),
      name,
      email,
      tier: tier || 'standard',
      region: region || 'NL',
    });
    res.status(201).json(customer);
  } catch (err) {
    res.status(500).send({ message: 'Something went wrong' });
  }
});

export default router;
