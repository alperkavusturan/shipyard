import { describe, expect, it } from 'vitest';
import { convertFromEur, roundMoney } from '../src/money';

describe('money', () => {
  it('rounds to cents', () => {
    expect(roundMoney(12.345)).toBe(12.35);
  });

  it('converts from EUR', () => {
    expect(convertFromEur(100, 'EUR')).toBe(100);
    expect(convertFromEur(100, 'GBP')).toBe(86);
    expect(convertFromEur(10, 'CHF')).toBe(9.4);
  });
});
