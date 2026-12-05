import "server-only";

import { PassThrough, Readable } from "node:stream";
import ExcelJS from "exceljs";

type Cell = string | number | boolean | null | undefined;
type Column = { header: string; width?: number; style?: Partial<ExcelJS.Style> };

export function tableWorkbook(request: Request, filename: string, title: string, columns: Column[],
  rows: AsyncIterable<readonly Cell[]> | Iterable<readonly Cell[]>, options?: {
    footer?: () => readonly (readonly Cell[])[];
  }) {
  const output = new PassThrough();
  const body = Readable.toWeb(output) as ReadableStream<Uint8Array>;
  const book = new ExcelJS.stream.xlsx.WorkbookWriter({ stream: output, useStyles: true });
  let sheetCount = 0;
  let rowCount = 0;
  const newSheet = () => {
    sheetCount++;
    const sheet = book.addWorksheet(sheetCount === 1 ? title : `${title.slice(0, 23)} ${sheetCount}`,
      { views: [{ state: "frozen", ySplit: 1 }] });
    sheet.columns = columns;
    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).commit();
    rowCount = 1;
    return sheet;
  };
  const abort = () => output.destroy();
  request.signal.addEventListener("abort", abort, { once: true });
  output.once("close", () => request.signal.removeEventListener("abort", abort));

  void (async () => {
    try {
      let sheet = newSheet();
      for await (const values of rows) {
        if (output.destroyed || request.signal.aborted) break;
        if (rowCount >= 1_048_572) {
          sheet.commit();
          sheet = newSheet();
        }
        sheet.addRow([...values]).commit();
        rowCount++;
        if (output.writableNeedDrain) await new Promise<void>((resolve) => {
          const resume = () => { output.off("drain", resume); output.off("close", resume); resolve(); };
          output.once("drain", resume);
          output.once("close", resume);
        });
      }
      if (!output.destroyed) {
        for (const values of options?.footer?.() ?? []) {
          const row = sheet.addRow([...values]);
          row.font = { bold: true };
          for (let i = 1; i <= 3; i++) if (typeof values[i - 1] === "number") row.getCell(i).numFmt = "#,##0.00";
          row.commit();
        }
        await book.commit();
      }
    } catch (error) {
      output.destroy(error instanceof Error ? error : new Error("Excel export failed"));
    }
  })();

  return new Response(body, { headers: {
    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Content-Disposition": `attachment; filename="${filename}.xlsx"`,
    "Cache-Control": "private, no-store",
  } });
}

export async function* workbookRows<T>(entries: AsyncIterable<T> | Iterable<T>, row: (value: T) => readonly Cell[]) {
  for await (const entry of entries) yield row(entry);
}
