# Finance requirements

Owner: finance (Ellen de Wit). Last reviewed: 2026-11-21.
These rules come from our accountants and the Dutch tax authority. If the code disagrees with this
document, the code is wrong.

## 1. Revenue

- **Net revenue** is what we invoiced for goods, **after all discounts** (tier, bulk, coupon and
  promotions), **excluding VAT and shipping**, minus the net value of refunds.
- Cancelled orders are not revenue.
- When revenue is broken down (per category, per product), order-level discounts are allocated to
  the lines **pro rata to the line value** (`unitPrice × qty`), rounded to cents. The breakdown must
  add up to the order's net amount; put any rounding difference on the largest line.
- Every revenue report must reconcile with the ledger:
  `Σ revenue = Σ invoice.net − Σ creditNote.net − Σ refund.net` for the same period.

## 2. Business days

All daily figures (dashboards, exports, reconciliation) use the **Amsterdam business day**, i.e. the
calendar date in the `Europe/Amsterdam` time zone (CET in winter, CEST in summer). An order placed at
23:30 Amsterdam time on the 14th belongs to the 14th, whatever the UTC date is.

## 3. VAT

- 21% VAT on goods, calculated on the discounted amount.
- **Since 1 July 2026 shipping fees are subject to 21% VAT as well** (advice from our tax advisor,
  ticket FIN-88). Orders placed before that date keep the old treatment.

## 4. Invoices

- Every order gets exactly one invoice. Numbers look like `INV-2026-000123`.
- Invoice numbers must be **unique and gapless within a calendar year** (Amsterdam time). An auditor
  must be able to see every number from 1 up to the last one.
- An invoice is **never deleted or changed**. Cancelling an order issues a **credit note**
  (`CN-2026-000001`, its own gapless sequence) that references the invoice and negates its amounts.
- Under no circumstances may two invoices carry the same number, including under load.

## 5. Returns and refunds

- A refund pays back what the customer actually paid for the returned units: the line value after
  its pro-rata share of **all** order discounts, plus the VAT on that amount.
- Shipping is not refunded unless the whole order is returned.
- Across all returns of an order, a customer can never return more units of a SKU than they bought.
- Returned units go back to the warehouse that shipped them.

## 6. Contract prices (B2B)

Contract prices are confidential. A customer must never be charged, or shown, another customer's
contract price.
