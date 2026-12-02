import "server-only";

import ExcelJS from "exceljs";
import { fromBuffer, type ZipFile, type Entry } from "yauzl";
import { amountField, currencies, entryKinds, parseAmount, parseRate, rateField, paymentMethods } from "./finance";
import type { FinanceEntry } from "./finance-data";
import { messages, type Locale } from "./messages";
import { isEmploymentDate } from "./workers";

export const excelRows = 1000;
export const excelBytes = 512 * 1024;
const headers = ["name", "amount", "currency", "date", "kind", "method"];

function localizedHeaders(locale: Locale, rateHeader?: string) {
  const t = messages[locale];
  return [t.entryName, t.amount, t.currency, t.date, t.entryKind, t.paymentMethod, ...(rateHeader ? [t.counterparty, rateHeader] : [])];
}

export async function makeWorkbook(entries: FinanceEntry[], locale: Locale) {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("Transactions");
  sheet.addRow(localizedHeaders(locale, messages[locale].usdRate));
  sheet.getRow(1).font = { bold: true };
  sheet.columns.forEach((column, index) => { column.width = index === 0 ? 36 : 20; });
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.getColumn(2).numFmt = "0.00";
  sheet.getColumn(4).numFmt = "@";
  for (const entry of entries) {
    sheet.addRow([entry.name, Number(amountField(entry.amount)), entry.currency, entry.date, entry.kind, entry.method,
      entry.counterparty ?? "", entry.usdRate ? Number(rateField(entry.usdRate)) : ""]);
  }
  return book.xlsx.writeBuffer();
}

async function checkArchive(bytes: Buffer) {
  const zip = await new Promise<ZipFile>((resolve, reject) => {
    fromBuffer(bytes, { lazyEntries: true, validateEntrySizes: true }, (error, file) =>
      error ? reject(error) : resolve(file));
  });
  try {
    if (zip.entryCount > 500) throw new Error("Too many workbook parts");
    let total = 0;
    const limit = 8 * 1024 * 1024;
    await new Promise<void>((resolve, reject) => {
      zip.once("error", reject);
      zip.once("end", resolve);
      zip.on("entry", (entry: Entry) => {
        if (entry.uncompressedSize > limit - total) {
          reject(new Error("Workbook exceeds expanded size limit"));
          return;
        }
        zip.openReadStream(entry, (error, stream) => {
          if (error) { reject(error); return; }
          stream.on("error", reject);
          stream.on("data", (chunk: Buffer) => {
            total += chunk.length;
            if (total > limit) {
              stream.destroy(new Error("Workbook exceeds expanded size limit"));
            }
          });
          stream.once("end", () => zip.readEntry());
        });
      });
      zip.readEntry();
    });
  } finally {
    zip.close();
  }
}

export async function readWorkbook(bytes: Buffer) {
  await checkArchive(bytes);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(new Uint8Array(bytes).buffer);
  const [sheet] = book.worksheets;
  const formats = [headers, localizedHeaders("ru"), localizedHeaders("uz"),
    localizedHeaders("ru", messages.ru.usdRate), localizedHeaders("uz", messages.uz.usdRate),
    localizedHeaders("ru", "Курс USDT в UZS"), localizedHeaders("uz", "USDT ning UZS kursi"),
  ];
  const columns = sheet && formats.find((format) => sheet.actualColumnCount === format.length &&
    format.every((name, index) => sheet.getRow(1).getCell(index + 1).value === name));
  if (!sheet || book.worksheets.length !== 1 || !columns || sheet.rowCount > excelRows + 1) {
    return { error: "excelFormat" as const };
  }

  const entries = [];
  for (let line = 2; line <= sheet.rowCount; line++) {
    const cells = columns.map((_, i) => sheet.getRow(line).getCell(i + 1).value);
    if (cells.every((value) => value === null || value === "")) continue;
    const [rawName, rawAmount, rawCurrency, rawDate, rawKind, rawMethod, rawCounterparty, rawRate] = cells;
    const name = typeof rawName === "string" ? rawName.trim().replace(/\s+/gu, " ") : "";
    const amount = typeof rawAmount === "string" || typeof rawAmount === "number" ? parseAmount(String(rawAmount)) : null;
    const date = rawDate instanceof Date && Number.isFinite(rawDate.valueOf()) && rawDate.toISOString().endsWith("T00:00:00.000Z")
      ? rawDate.toISOString().slice(0, 10) : typeof rawDate === "string" ? rawDate.trim() : "";
    const currency = currencies.find((value) => value === rawCurrency);
    const kind = entryKinds.find((value) => value === rawKind);
    const method = paymentMethods.find((value) => value === rawMethod);
    const counterparty = typeof rawCounterparty === "string" ? rawCounterparty.trim().replace(/\s+/gu, " ") : "";
    const usdRate = currency === "USD" && (typeof rawRate === "string" || typeof rawRate === "number")
      ? parseRate(String(rawRate)) : null;
    if ((currency === "USD" && usdRate === null) || counterparty.length > 120 ||
        (rawCounterparty != null && typeof rawCounterparty !== "string")) return { error: "excelRow" as const, line };
    if (!name || name.length > 120 || !amount || !currency || !kind || !method || !isEmploymentDate(date)) {
      return { error: "excelRow" as const, line };
    }
    entries.push({ name, amount: amount.toString(), currency, date, kind, method, ...(counterparty ? { counterparty } : {}), ...(usdRate ? { usdRate } : {}) });
  }
  return entries.length ? { entries } : { error: "excelFormat" as const };
}
