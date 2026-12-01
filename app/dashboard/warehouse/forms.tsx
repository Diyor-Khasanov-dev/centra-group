"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Dropdown } from "@/app/ui/dropdown";
import { amountField, parseAmount } from "@/lib/finance";
import { messages, type Locale } from "@/lib/messages";
import { movementKinds, productUrl, warehouseMoney, type Movement, type Product } from "@/lib/warehouse";
import { changeMovement, deleteProduct, saveProduct } from "./actions";

type Details = Pick<Product, "_id" | "name" | "category" | "threshold" | "revision">;
type EditableMovement = Pick<Movement, "id" | "kind" | "quantity" | "unitPrice">;

function TargetFields({ id, revision, page }: { id: string; revision?: number; page?: number }) {
  return <>
    <input type="hidden" name="id" value={id} />
    {revision !== undefined && <input type="hidden" name="revision" value={revision} />}
    {page !== undefined && <input type="hidden" name="page" value={page} />}
  </>;
}

export function ProductForm({ id, locale, closeUrl, product }: {
  id: string; locale: Locale; closeUrl: string; product?: Details;
}) {
  const t = messages[locale];
  const [state, action, pending] = useActionState(saveProduct, {});
  const [productId] = useState(id);
  const [name, setName] = useState(product?.name ?? "");
  const [category, setCategory] = useState(product?.category ?? "");
  const [threshold, setThreshold] = useState(String(product?.threshold ?? 5));

  return (
    <form action={action} className="account-panel worker-form" aria-busy={pending}>
      <TargetFields id={productId} revision={product?.revision} />
      <div className="setting-row">
        <label htmlFor="stock-product-name">{t.productName}</label>
        <input id="stock-product-name" name="name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={120} />
      </div>
      <div className="setting-row">
        <label htmlFor="stock-category">{t.category}</label>
        <input id="stock-category" name="category" value={category} onChange={(event) => setCategory(event.target.value)} required maxLength={64} />
      </div>
      <div className="setting-row">
        <label htmlFor="stock-threshold">{t.lowThreshold}</label>
        <input id="stock-threshold" name="threshold" type="number" value={threshold}
          onChange={(event) => setThreshold(event.target.value)} min={0} max={1000000} step={1} required />
      </div>
      {state.error && <p className="form-error worker-form-error" role="alert">{t[state.error]}</p>}
      <div className="account-actions">
        <Link href={closeUrl} replace scroll={false} className="button-link button-secondary">{t.cancel}</Link>
        <button type="submit" className="button-primary" disabled={pending}>{pending ? t.saving : t.save}</button>
      </div>
    </form>
  );
}

export function MovementForm({ locale, id, product, movement, page }: {
  locale: Locale; id: string; product: Details; movement?: EditableMovement; page: number;
}) {
  const t = messages[locale];
  const [state, action, pending] = useActionState(changeMovement, {});
  const [movementId] = useState(id);
  const [kind, setKind] = useState<string>(movement?.kind ?? "receipt");
  const [quantity, setQuantity] = useState(movement ? String(movement.quantity) : "");
  const [price, setPrice] = useState(movement ? amountField(movement.unitPrice) : "");
  const unit = parseAmount(price);
  const total = unit && /^\d{1,7}$/.test(quantity) ? unit * BigInt(quantity) : null;

  return (
    <form action={action} className="account-panel worker-form" aria-busy={pending}>
      <TargetFields id={product._id} revision={product.revision} page={page} />
      <input type="hidden" name="movementId" value={movementId} />
      <input type="hidden" name="operation" value={movement ? "update" : "create"} />
      <div className="setting-row">
        <label htmlFor="movement-product">{t.productName}</label>
        <input id="movement-product" value={product.name} readOnly />
      </div>
      <div className="setting-row">
        <label htmlFor="movement-kind">{t.movementKind}</label>
        <Dropdown id="movement-kind" name="kind" value={kind} onChange={setKind}
          options={movementKinds.map((value) => ({ value, label: t[value] }))} />
      </div>
      <div className="setting-row">
        <label htmlFor="movement-quantity">{t.quantity}</label>
        <input id="movement-quantity" type="number" name="quantity" value={quantity}
          onChange={(event) => setQuantity(event.target.value)} min={1} max={1000000} step={1} required />
      </div>
      <div className="setting-row">
        <label htmlFor="movement-price">{t.unitPrice} (UZS)</label>
        <input id="movement-price" name="unitPrice" inputMode="decimal" value={price}
          onChange={(event) => setPrice(event.target.value)} maxLength={15} required />
      </div>
      <div className="setting-row"><span className="worker-label">{t.movementTotal}</span>
        <output htmlFor="movement-quantity movement-price">{total === null ? "—" : warehouseMoney(total, locale === "ru" ? "ru-RU" : "uz-Latn-UZ")}</output>
      </div>
      {state.error && <p className="form-error worker-form-error" role="alert">{t[state.error]}</p>}
      <div className="account-actions">
        {movement && <Link href={productUrl(product._id, `delete-${movement.id}`, page)} replace scroll={false}
          className="button-link button-secondary button-danger">{t.deleteMovement}</Link>}
        <Link href={productUrl(product._id, undefined, page)} replace scroll={false} className="button-link button-secondary">{t.cancel}</Link>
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
