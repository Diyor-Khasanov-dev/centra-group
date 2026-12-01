"use client";

import { useActionState } from "react";
import { messages, type Locale } from "@/lib/messages";
import { importWorkbook } from "./excel-action";

export function ExcelImport({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const [state, action, pending] = useActionState(importWorkbook, {});

  return (
    <form action={action} className="account-panel worker-form" aria-busy={pending}>
      <div className="setting-row">
        <label htmlFor="finance-workbook">{t.excelFile}</label>
        <div className="field">
          <input id="finance-workbook" type="file" name="workbook" accept=".xlsx" required aria-describedby="excel-help" />
          <p id="excel-help" className="field-help">{t.excelHelp}</p>
          <a className="text-link" href="/dashboard/finance/excel?template=1">{t.excelTemplate}</a>
        </div>
      </div>
      {state.error && <p className="form-error worker-form-error" role="alert">{t[state.error]}{state.line ? ` ${state.line}.` : ""}</p>}
      {state.count !== undefined && <p className="form-success worker-form-error" role="status">{t.excelImported}{` ${state.count}`}</p>}
      <div className="account-actions">
        <button type="submit" className="button-primary" disabled={pending}>{pending ? t.saving : t.excelImport}</button>
      </div>
    </form>
  );
}
