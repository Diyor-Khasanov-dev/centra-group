import "server-only";

import type { Sort } from "mongodb";

import { getDatabase } from "./database";
import type { WarehouseRequest } from "./warehouse-requests";

export const activeRequest = { deletedAt: { $exists: false } } as const;

export function warehouseRequests() {
  return getDatabase().collection<WarehouseRequest>("warehouse_requests");
}


export function findRequests(order?: string) {
  const sort: Sort = order === "name" ? { product: 1, createdAt: -1, _id: -1 }
    : order === "oldest" ? { createdAt: 1, _id: 1 } : { createdAt: -1, _id: -1 };
  return warehouseRequests().find(activeRequest).sort(sort);
}
