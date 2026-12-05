import { Download } from "lucide-react";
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
