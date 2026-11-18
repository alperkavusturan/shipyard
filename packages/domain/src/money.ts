export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function sumMoney(values: number[]): number {
  return roundMoney(values.reduce((a, b) => a + b, 0));
}

export function formatMoney(value: number, currency = 'EUR'): string {
  return new Intl.NumberFormat('nl-NL', { style: 'currency', currency }).format(value);
}

export type Currency = 'EUR' | 'GBP' | 'CHF';

// ECB reference rates (EUR base). Updated by hand until we hook up the FX feed.
export const FX_RATES: Record<Currency, number> = {
  EUR: 1,
  GBP: 0.86,
  CHF: 0.94,
};

export function convertFromEur(amountEur: number, to: Currency): number {
  return roundMoney(amountEur * FX_RATES[to]);
}
