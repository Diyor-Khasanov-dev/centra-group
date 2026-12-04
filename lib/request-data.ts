import "server-only";

import { getDatabase } from "./database";
import type { WarehouseRequest } from "./warehouse-requests";

export const activeRequest = { deletedAt: { $exists: false } } as const;

export function warehouseRequests() {
  return getDatabase().collection<WarehouseRequest>("warehouse_requests");
}
