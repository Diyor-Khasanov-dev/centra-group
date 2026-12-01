import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { requireWarehouseAccess } from "@/lib/warehouse-data";
import { WarehouseOverview } from "../overview";

export async function generateMetadata() {
  return { title: messages[await getLocale()].warehouseOverview };
}

export default async function WarehouseOverviewPage() {
  await requireWarehouseAccess();
  return <WarehouseOverview locale={await getLocale()} />;
}
