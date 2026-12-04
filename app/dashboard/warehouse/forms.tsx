"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Dropdown } from "@/app/ui/dropdown";
import { quantityField, units, type Unit } from "@/lib/quantity";
import { messages, type Locale } from "@/lib/messages";
import { movementKinds, productUrl, type Movement, type Product } from "@/lib/warehouse";
import { changeMovement, createMovement, deleteProduct, saveProduct, saveStockMinimum } from "./actions";

type Details = Pick<Product, "_id" | "name" | "revision" | "unit">;
type EditableMovement = Pick<Movement, "id" | "kind" | "quantity">;

function TargetFields({ id, revision, page }: { id: string; revision?: number; page?: number }) {
  return <>
    <input type="hidden" name="id" value={id} />
    {revision !== undefined && <input type="hidden" name="revision" value={revision} />}
    {page !== undefined && <input type="hidden" name="page" value={page} />}
  </>;
}

export function ProductForm({ locale, closeUrl, product }: {
  locale: Locale; closeUrl: string; product: Details;
}) {
  const t = messages[locale];
  const [state, action, pending] = useActionState(saveProduct, {});
  const [name, setName] = useState(product.name);

  return (
    <form action={action} className="account-panel worker-form" aria-busy={pending}>
      <TargetFields id={product._id} revision={product.revision} />
      <div className="setting-row">
        <label htmlFor="stock-product-name">{t.productName}</label>
        <input id="stock-product-name" name="name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={120} />
      </div>
      {state.error && <p className="form-error worker-form-error" role="alert">{t[state.error]}</p>}
      <div className="account-actions">
        <Link href={closeUrl} replace scroll={false} className="button-link button-secondary">{t.cancel}</Link>
        <button type="submit" className="button-primary" disabled={pending}>{pending ? t.saving : t.save}</button>
      </div>
    </form>
  );
}

export function StockMinimumForm({ locale, product, page, closeUrl }: {
  locale: Locale; product: Pick<Product, "_id" | "name" | "threshold" | "unit">; page: number; closeUrl: string;
}) {
  const t = messages[locale];
  const [state, action, pending] = useActionState(saveStockMinimum, {});
  const unit = product.unit ?? "pieces";
  const [value, setValue] = useState(product.threshold === undefined ? "" : quantityField(product.threshold, unit));

  return (
    <form action={action} className="account-panel worker-form" aria-busy={pending}>
      <TargetFields id={product._id} page={page} />
      <input type="hidden" name="previousMinimum" value={product.threshold ?? ""} />
      <div className="setting-row">
        <label htmlFor="stock-threshold">{t.lowThreshold} ({t[unit]})</label>
        <div className="field">
          <input id="stock-threshold" name="threshold" type="number" value={value}
            onChange={(event) => setValue(event.target.value)} min={0} max={1000000}
            step={unit === "pieces" ? 1 : 0.001} required aria-describedby="stock-threshold-help" />
          <p className="field-help" id="stock-threshold-help">{t.minimumHelp}</p>
        </div>
      </div>
      {state.error && <p className="form-error worker-form-error" role="alert">{t[state.error]}</p>}
      <div className="account-actions">
        <Link href={closeUrl} replace scroll={false} className="button-link button-secondary">{t.cancel}</Link>
        <button type="submit" className="button-primary" disabled={pending}>{pending ? t.saving : t.save}</button>
      </div>
    </form>
  );
}

type MovementFormProps = { locale: Locale; id: string; closeUrl: string } & (
  | { product: Details; movement: EditableMovement; page: number; suggestedNames?: never }
  | { product?: Details; movement?: undefined; page?: undefined; suggestedNames?: string[] }
);

export function MovementForm({ locale, id, closeUrl, product, movement, page, suggestedNames }: MovementFormProps) {
  const t = messages[locale];
  const [state, action, pending] = useActionState(movement ? changeMovement : createMovement, {});
  const [name, setName] = useState(product?.name ?? "");
  const [movementId] = useState(id);
  const [kind, setKind] = useState<string>(movement?.kind ?? "receipt");
  const [unit, setUnit] = useState<Unit>(product?.unit ?? "pieces");
  const [quantity, setQuantity] = useState(movement ? quantityField(movement.quantity, product?.unit) : "");

  return (
    <form action={action} className="account-panel worker-form" aria-busy={pending}>
      {movement && product && <TargetFields id={product._id} revision={product.revision} page={page} />}
      <input type="hidden" name="movementId" value={movementId} />
      {movement && <input type="hidden" name="operation" value="update" />}
      <div className="setting-row">
        <label htmlFor="movement-product">{t.productName}</label>
        <input id="movement-product" name="name" value={name} onChange={(event) => setName(event.target.value)}
          list={suggestedNames?.length ? "movement-product-names" : undefined} readOnly={Boolean(movement)} required maxLength={120} />
        {suggestedNames?.length ? (
          <datalist id="movement-product-names">{suggestedNames.map((value) => <option key={value} value={value} />)}</datalist>
        ) : null}
      </div>
      <div className="setting-row">
        <label htmlFor="movement-kind">{t.movementKind}</label>
        <Dropdown id="movement-kind" name="kind" value={kind} onChange={setKind}
          options={movementKinds.map((value) => ({ value, label: t[value] }))} />
      </div>
      <div className="setting-row">
        <label htmlFor="movement-unit">{t.unit}</label>
        {movement ? <input id="movement-unit" value={t[unit]} readOnly />
          : <Dropdown id="movement-unit" name="unit" value={unit} onChange={(value) => setUnit(value as Unit)}
            options={units.map((value) => ({ value, label: t[value] }))} />}
      </div>
      <div className="setting-row">
        <label htmlFor="movement-quantity">{t.quantity}</label>
        <input id="movement-quantity" type="number" name="quantity" value={quantity}
          onChange={(event) => setQuantity(event.target.value)} min={unit === "pieces" ? 1 : 0.001} max={1000000} step={unit === "pieces" ? 1 : 0.001} required />
      </div>
      {state.error && <p className="form-error worker-form-error" role="alert">{t[state.error]}</p>}
      <div className="account-actions">
        {movement && product && <Link href={productUrl(product._id, `delete-${movement.id}`, page)} replace scroll={false}
          className="button-link button-secondary button-danger">{t.deleteMovement}</Link>}
        <Link href={closeUrl} replace scroll={false} className="button-link button-secondary">{t.cancel}</Link>
        <button type="submit" className="button-primary" disabled={pending}>{pending ? t.saving : t.save}</button>
      </div>
    </form>
  );
}

export function StockDelete({ locale, product, page, movement }: {
  locale: Locale; product: Details; page: number; movement?: EditableMovement;
}) {
  const t = messages[locale];
  const [state, action, pending] = useActionState(movement ? changeMovement : deleteProduct, {});
  return (
    <form action={action} className="account-panel worker-form" aria-busy={pending}>
      <TargetFields id={product._id} revision={product.revision} page={page} />
      {movement && <><input type="hidden" name="movementId" value={movement.id} /><input type="hidden" name="operation" value="remove" /></>}
      <p className="worker-confirm">{movement ? t.confirmMovementDelete : t.confirmProductDelete}</p>
      {state.error && <p className="form-error worker-form-error" role="alert">{t[state.error]}</p>}
      <div className="account-actions">
        <Link href={productUrl(product._id, movement?.id, page)} replace scroll={false} className="button-link button-secondary">{t.cancel}</Link>
        <button type="submit" disabled={pending} className="button-secondary button-danger">{movement ? t.deleteMovement : t.deleteProduct}</button>
      </div>
    </form>
  );
}
