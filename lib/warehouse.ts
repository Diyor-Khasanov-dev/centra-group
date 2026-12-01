import type { Role } from "./workers";

export const warehousePath = "/dashboard/warehouse";
export const warehouseOverviewPath = `${warehousePath}/overview`;

export function canViewWarehouse(role: Role) {
  return role === "director" || role === "accountant" || role === "warehouseman";
}
export const movementKinds = ["receipt", "issue"] as const;
export type MovementKind = typeof movementKinds[number];

export type Movement = {
  id: string;
  kind: MovementKind;
  quantity: number;
  unitPrice: string;
  day: string;
  createdAt: Date;
  createdBy: string;
};

export type Product = {
  _id: string;
  name: string;
  nameKey: string;
  category: string;
  threshold: number;
  quantity: number;
  value: string;
  revision: number;
  movements: Movement[];
};

export type ProductSummary = Pick<Product, "_id" | "name" | "category" | "threshold" | "quantity" | "value">;

export const warehouseViews = ["products", "inventoryValue", "lowStock", "outOfStock"] as const;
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
  return product.quantity <= product.threshold ? "lowStock" : "inStock";
}

export function inventoryBalance(movements: Movement[]) {
  let quantity = 0;
  let value = BigInt(0);
  for (const movement of movements) {
    if (movement.kind === "receipt") {
      quantity += movement.quantity;
      value += BigInt(movement.unitPrice) * BigInt(movement.quantity);
    } else {
      if (movement.quantity > quantity) return null;
      const remaining = quantity - movement.quantity;
      const divisor = BigInt(quantity);
      value = (value * BigInt(remaining) + divisor / BigInt(2)) / divisor;
      quantity = remaining;
    }
  }
  return { quantity, value: value.toString() };
}

export function warehouseMoney(value: string | bigint, locale: string) {
  const minor = BigInt(value);
  const scale = BigInt(100);
  const fraction = String(minor % scale).padStart(2, "0");
  const formatter = new Intl.NumberFormat(locale, {
    style: "currency", currency: "UZS", minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  return formatter.formatToParts(minor / scale).map((part) => part.type === "fraction" ? fraction : part.value).join("");
}

export function movementAmount(movement: Movement) {
  return BigInt(movement.unitPrice) * BigInt(movement.quantity);
}
