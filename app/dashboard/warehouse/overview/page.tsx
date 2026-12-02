import { notFound } from "next/navigation";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { requireWarehouseAccess } from "@/lib/warehouse-data";
import { canViewWarehouseOverview } from "@/lib/warehouse";
import { WarehouseOverview } from "../overview";

export async function generateMetadata() {
  return { title: messages[await getLocale()].warehouseOverview };
}

export default async function WarehouseOverviewPage() {
  const session = await requireWarehouseAccess();
  if (!canViewWarehouseOverview(session.role)) notFound();
  return <WarehouseOverview locale={await getLocale()} />;
}
