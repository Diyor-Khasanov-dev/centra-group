import "server-only";

import { createHash, randomUUID } from "node:crypto";
import sharp from "sharp";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client, S3ServiceException } from "@aws-sdk/client-s3";
import { invoiceMaxBytes, type SupplyInvoice } from "./supply";

let storage: { client: S3Client; bucket: string } | undefined;

function invoiceStorage() {
  if (storage) return storage;
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME } = process.env;
  if (!R2_ACCOUNT_ID || !/^[0-9a-f]{32}$/i.test(R2_ACCOUNT_ID) ||
      !R2_BUCKET_NAME || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
    throw new Error("Cloudflare R2 invoice storage settings are missing or invalid");
  }

  const client = new S3Client({
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    region: "auto",
    forcePathStyle: true,
    credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  storage = { client, bucket: R2_BUCKET_NAME };
  return storage;
}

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
    bytes,
    type,
    digest: createHash("sha256").update(bytes).digest("hex"),
  };
}

export async function uploadInvoice(invoice: NonNullable<Awaited<ReturnType<typeof prepareInvoice>>>): Promise<SupplyInvoice> {
  const { client, bucket } = invoiceStorage();
  const key = `invoices/${randomUUID()}`;
  await client.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: invoice.bytes,
    ContentType: invoice.type,
    ContentLength: invoice.bytes.length,
  }), { abortSignal: AbortSignal.timeout(30_000) });
  return { key, type: invoice.type, digest: invoice.digest };
}

export async function deleteInvoice(key: string) {
  try {
    const { client, bucket } = invoiceStorage();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }), {
      abortSignal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    console.error("Unused invoice cleanup failed", error instanceof Error ? error.name : "Unknown error");
  }
}

export async function fetchInvoice(key: string) {
  const { client, bucket } = invoiceStorage();
  try {
    const { Body, ContentLength } = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }), {
      abortSignal: AbortSignal.timeout(15_000),
    });
    if (!Body) throw new Error("Missing invoice body");
    const stream = Body.transformToWebStream();
    if (!ContentLength || ContentLength > invoiceMaxBytes) {
      await stream.cancel();
      throw new Error("Invalid invoice size");
    }
    return stream;
  } catch (error) {
    if (error instanceof S3ServiceException && error.name === "NoSuchKey") return null;
    throw error;
  }
}
