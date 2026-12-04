import "server-only";

import ExcelJS from "exceljs";
import { fromBuffer, type ZipFile, type Entry } from "yauzl";
import { amountField, currencies, entryKinds, parseAmount, parseRate, rateField, paymentMethods, toUzsMinorUnits } from "./finance";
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

function totalHeaders(locale: Locale) {
  const t = messages[locale];
  return [t.totalIncome, t.totalExpense, t.totalBalance].map((label) => `${label} (UZS)`);
}

export function excelMoney(minor: bigint) {
  const abs = minor < BigInt(0) ? -minor : minor;
  const value = (minor < BigInt(0) ? "-" : "") + amountField(abs.toString());
  // Excel keeps at most 15 significant decimal digits in a numeric cell.
  return abs < BigInt("1000000000000000") ? Number(value) : value;
}

function exportTotals(entries: FinanceEntry[]) {
  const totals = { income: BigInt(0), expense: BigInt(0) };
  const missing = { income: false, expense: false };
  for (const { amount, currency, kind, usdRate } of entries) {
    const minor = BigInt(amount);
    if (currency === "UZS") totals[kind] += minor;
    else if (usdRate !== null) totals[kind] += toUzsMinorUnits(minor, usdRate);
    else missing[kind] = true;
  }
  return [
    missing.income ? "—" : excelMoney(totals.income),
    missing.expense ? "—" : excelMoney(totals.expense),
    missing.income || missing.expense ? "—" : excelMoney(totals.income - totals.expense),
  ];
}

export async function makeWorkbook(entries: FinanceEntry[], locale: Locale, template: boolean) {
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
  if (!template) {
    sheet.addRow([]);
    const labels = sheet.addRow(totalHeaders(locale));
    labels.font = { bold: true };
    const sums = sheet.addRow(exportTotals(entries));
    sums.font = { bold: true };
    for (let column = 1; column <= 3; column++) sums.getCell(column).numFmt = "#,##0.00";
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
  if (!sheet || book.worksheets.length !== 1 || !columns) return { error: "excelFormat" as const };

  let lastDataRow = sheet.rowCount;
  if (sheet.rowCount >= 4) {
    const label = sheet.getRow(sheet.rowCount - 1);
    const total = sheet.getRow(sheet.rowCount);
    const headerMatches = (["ru", "uz"] as const).some((locale) =>
      totalHeaders(locale).every((value, i) => label.getCell(i + 1).value === value));
    const validValues = [1, 2, 3].every((i) => {
      const value = total.getCell(i).value;
      return typeof value === "number" || (typeof value === "string" && (value === "—" || /^-?\d+\.\d{2}$/.test(value)));
    });
    if (headerMatches && validValues && label.actualCellCount === 3 && total.actualCellCount === 3 &&
        sheet.getRow(sheet.rowCount - 2).actualCellCount === 0) lastDataRow -= 3;
  }
  if (lastDataRow > excelRows + 1) return { error: "excelFormat" as const };
  const entries = [];
  for (let line = 2; line <= lastDataRow; line++) {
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
