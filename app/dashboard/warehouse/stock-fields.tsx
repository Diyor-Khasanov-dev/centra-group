"use client";

import { useId, useState } from "react";
import { messages, type Locale } from "@/lib/messages";
import { formatQuantity, stockQuantity, type Unit } from "@/lib/quantity";
import type { StockDestination } from "@/lib/warehouse";

export function DestinationFields({ locale, initial }: { locale: Locale; initial?: StockDestination }) {
  const t = messages[locale];
  const [values, setValues] = useState(initial ?? { block: "", floor: "", recipient: "" });
  const fields = [
    { field: "block", label: t.destinationBlock, limit: 40, minimum: 1 },
    { field: "floor", label: t.destinationFloor, limit: 40, minimum: 1 },
    { field: "recipient", label: t.destinationRecipient, limit: 120, minimum: 2 },
  ] as const;
  return fields.map(({ field, label, limit, minimum }) => (
    <div className="setting-row" key={field}>
      <label htmlFor={`destination-${field}`}>{label}</label>
      <input id={`destination-${field}`} name={field} required minLength={minimum} maxLength={limit}
        value={values[field]} onChange={(event) => setValues({ ...values, [field]: event.target.value })} />
    </div>
  ));
}

export function ConversionField({ locale, unit, stockUnit, quantity, initial = "" }: {
  locale: Locale; unit: Unit; stockUnit: Unit; quantity: number | null; initial?: string;
}) {
  const t = messages[locale];
  const id = useId();
  const [factor, setFactor] = useState(initial);
  const conversion = quantity === null || !factor ? null : stockQuantity(quantity, unit, stockUnit, factor, stockUnit);

  return (
    <div className="field conversion-field">
      <input type="hidden" name="conversionUnit" value={stockUnit} />
      <label htmlFor={id}>{t.conversionFactor}</label>
      <input id={id} name="factor" value={factor} inputMode="decimal" required maxLength={14}
        aria-describedby={`${id}-help ${id}-preview`} onChange={(event) => setFactor(event.target.value)} />
      <p id={`${id}-help`} className="field-help">1 {t[unit]} = {factor || "…"} {t[stockUnit]}</p>
      <p id={`${id}-preview`} className="field-help" aria-live="polite">
        {conversion && ("error" in conversion ? t.invalidConversion
          : `${t.stockEquivalent} ${formatQuantity(conversion.quantity, stockUnit, locale === "ru" ? "ru-RU" : "uz-Latn-UZ")} ${t[stockUnit]}`)}
      </p>
    </div>
  );
}
