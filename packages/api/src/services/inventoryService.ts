import { inventoryRepo } from '../repositories/inventoryRepo';
import { warehouseRepo } from '../repositories/warehouseRepo';
import { reservationFailures } from '../observability/metrics';
import { Shipment, ShipmentLine, StockLevel } from '@shipyard/domain';

export class InsufficientStockError extends Error {
  status = 409;

  constructor(public sku: string, public requested: number, public available: number) {
    super(`Insufficient stock for ${sku}: requested ${requested}, available ${available}`);
  }
}

interface Allocation {
  warehouseId: string;
  sku: string;
  qty: number;
}

/**
 * Picks warehouses for every line:
 *   1. warehouses in the customer's region first,
 *   2. then the warehouse with the most stock,
 *   3. a line may be split across warehouses.
 * Returns one shipment per warehouse.
 */
export async function allocate(lines: ShipmentLine[], region: string): Promise<Shipment[]> {
  const warehouses = await warehouseRepo.findAll();
  const regionOf = new Map(warehouses.map((w) => [w.id, w.region]));

  const allocations: Allocation[] = [];
  for (const line of lines) {
    const levels = await inventoryRepo.levelsForSku(line.sku);
    const ordered = rankLevels(levels, region, regionOf);
    let remaining = line.qty;
    for (const level of ordered) {
      if (remaining === 0) break;
      const take = Math.min(level.qty, remaining);
      if (take <= 0) continue;
      allocations.push({ warehouseId: level.warehouseId, sku: line.sku, qty: take });
      remaining -= take;
    }
    if (remaining > 0) {
      reservationFailures.inc();
      const available = levels.reduce((sum, l) => sum + l.qty, 0);
      throw new InsufficientStockError(line.sku, line.qty, available);
    }
  }

  for (const a of allocations) {
    await inventoryRepo.adjust(a.warehouseId, a.sku, -a.qty);
  }

  return toShipments(allocations);
}

export async function release(shipments: Shipment[]): Promise<void> {
  for (const shipment of shipments) {
    for (const line of shipment.lines) {
      await inventoryRepo.adjust(shipment.warehouseId, line.sku, line.qty);
    }
  }
}

function rankLevels(levels: StockLevel[], region: string, regionOf: Map<string, string>): StockLevel[] {
  return levels.slice().sort((a, b) => {
    const aLocal = regionOf.get(a.warehouseId) === region ? 1 : 0;
    const bLocal = regionOf.get(b.warehouseId) === region ? 1 : 0;
    if (aLocal !== bLocal) return bLocal - aLocal;
    return b.qty - a.qty;
  });
}

function toShipments(allocations: Allocation[]): Shipment[] {
  const byWarehouse = new Map<string, Shipment>();
  for (const a of allocations) {
    let shipment = byWarehouse.get(a.warehouseId);
    if (!shipment) {
      shipment = { warehouseId: a.warehouseId, lines: [] };
      byWarehouse.set(a.warehouseId, shipment);
    }
    shipment.lines.push({ sku: a.sku, qty: a.qty });
  }
  return Array.from(byWarehouse.values());
}

export async function stockBySku(): Promise<Map<string, number>> {
  const levels = await inventoryRepo.findAll();
  const totals = new Map<string, number>();
  for (const l of levels) totals.set(l.sku, (totals.get(l.sku) || 0) + l.qty);
  return totals;
}

export async function lowStock(threshold = 20): Promise<{ sku: string; stock: number }[]> {
  const totals = await stockBySku();
  return Array.from(totals.entries())
    .filter(([, stock]) => stock < threshold)
    .map(([sku, stock]) => ({ sku, stock }))
    .sort((a, b) => a.stock - b.stock);
}
