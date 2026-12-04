import type { EnteredQuantity, Unit } from "./quantity";
import type { Role } from "./workers";

export const warehousePath = "/dashboard/warehouse";
export const warehouseOverviewPath = `${warehousePath}/overview`;

export function canViewWarehouse(role: Role) {
  return role === "director" || role === "accountant" || role === "warehouseman";
}
export function canViewWarehouseOverview(role: Role) {
  return role === "warehouseman";
}

export const movementKinds = ["receipt", "issue"] as const;
export type MovementKind = typeof movementKinds[number];

export type StockDestination = { block: string; floor: string; recipient: string };

export function stockDestination(form: FormData): StockDestination | null {
  const read = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value.trim().replace(/\s+/gu, " ") : "";
  };
  const block = read("block");
  const floor = read("floor");
  const recipient = read("recipient");
  return block && block.length <= 40 && floor && floor.length <= 40 && recipient.length >= 2 && recipient.length <= 120
    ? { block, floor, recipient } : null;
}

export type Movement = {
  id: string;
  kind: MovementKind;
  quantity: number;
  day: string;
  createdAt: Date;
  createdBy: string;
  supplyId?: string;
  destination?: StockDestination;
  entered?: EnteredQuantity;
};

export type Product = {
  _id: string;
  name: string;
  nameKey: string;
  unit?: Unit;
  threshold?: number;
  quantity: number;
  revision: number;
  movements: Movement[];
};

export type ProductSummary = Pick<Product, "_id" | "name" | "threshold" | "quantity" | "unit">;

export const warehouseViews = ["products", "lowStock", "outOfStock"] as const;
export type WarehouseView = typeof warehouseViews[number];

export function productUrl(id: string, movement?: string, page = 1) {
  const params = new URLSearchParams();
  if (page !== 1) params.set("page", String(page));
  if (movement) params.set("movement", movement);
  return `${warehousePath}/${encodeURIComponent(id)}${params.size ? `?${params}` : ""}`;
}

export function isWarehouseId(value: string) {
  return /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(value);
}

export function stockStatus(product: Pick<Product, "quantity" | "threshold">) {
  if (product.quantity === 0) return "outOfStock";
  if (product.threshold === undefined) return "minimumPending";
  return product.quantity <= product.threshold ? "lowStock" : "inStock";
}

export function inventoryQuantity(movements: Movement[]) {
  let quantity = 0;
  for (const movement of movements) {
    quantity += movement.kind === "receipt" ? movement.quantity : -movement.quantity;
    if (quantity < 0) return null;
  }
  return quantity;
}

export function productName(value: string) {
  const name = value.trim().replace(/\s+/gu, " ");
  return name && name.length <= 120 ? { name, nameKey: name.normalize("NFKC").toLowerCase() } : null;
}
