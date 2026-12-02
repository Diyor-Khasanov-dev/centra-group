import "server-only";

import { createHash } from "node:crypto";
import sharp from "sharp";
import { UTApi } from "uploadthing/server";
import { invoiceMaxBytes, type SupplyInvoice } from "./supply";

const extensions = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

export async function prepareInvoice(file: File) {
  if (!file.size || file.size > invoiceMaxBytes) return null;
  const bytes = Buffer.from(await file.arrayBuffer());
  let type: SupplyInvoice["type"];
  try {
    const { format, width, height, pages } = await sharp(bytes, { limitInputPixels: 25_000_000 }).metadata();
    if (!width || !height || width * height > 25_000_000 || (pages ?? 1) > 1) return null;
    if (format !== "jpeg" && format !== "png" && format !== "webp") return null;
    type = `image/${format}`;
  } catch {
    return null;
  }
  return {
    file: new File([new Uint8Array(bytes)], `invoice.${extensions[type]}`, { type }),
    type,
    digest: createHash("sha256").update(bytes).digest("hex"),
  };
}

export async function uploadInvoice(invoice: NonNullable<Awaited<ReturnType<typeof prepareInvoice>>>): Promise<SupplyInvoice> {
  const { data } = await new UTApi().uploadFiles(invoice.file, {
    acl: "private", contentDisposition: "inline", signal: AbortSignal.timeout(30_000),
  });
  if (!data) throw new Error("Invoice upload failed");
  return { key: data.key, type: invoice.type, digest: invoice.digest };
}

export async function deleteInvoice(key: string) {
  try {
    await new UTApi().deleteFiles(key);
  } catch (error) {
    console.error("Unused invoice cleanup failed", error instanceof Error ? error.name : "Unknown error");
  }
}

export async function fetchInvoice(key: string) {
  const { ufsUrl } = await new UTApi().generateSignedURL(key, { expiresIn: 60 });
  return fetch(ufsUrl, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15_000) });
}
