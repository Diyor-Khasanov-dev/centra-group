import { ChevronDown, Download, SlidersHorizontal } from "lucide-react";
import Link from "next/link";

export function ExcelLink({ href, label }: { href: string; label: string }) {
  return <a className="button-link button-secondary" href={href}><Download size={17} aria-hidden="true" />{label}</a>;
}

export function TableChoices({ label, options }: { label: string; options: { label: string; href: string; active: boolean }[] }) {
  return (
    <nav className="finance-periods" aria-label={label}>
      {options.map((option) => <Link key={option.href} href={option.href} aria-current={option.active ? "true" : undefined}>{option.label}</Link>)}
    </nav>
  );
}

export function FilterPanel({ label, activeLabel, children }: {
  label: string;
  activeLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <details className="filter-panel">
      <summary>
        <SlidersHorizontal size={18} aria-hidden="true" />
        <span>{label}</span>
        {activeLabel && <span className="filter-active">{activeLabel}</span>}
        <ChevronDown className="filter-chevron" size={17} aria-hidden="true" />
      </summary>
      <div className="filter-panel-body">{children}</div>
    </details>
  );
}
