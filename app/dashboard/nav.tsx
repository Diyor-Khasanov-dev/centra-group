"use client";

import { ClipboardCheck, Truck, LayoutDashboard, LogOut, Menu, PanelLeftClose, UserRound, UsersRound, WalletCards, Warehouse, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import { WorkerProfile } from "./worker-profile";
import { ApprovalBadge } from "./approvals/badge";
import { approvalsPath } from "@/lib/approvals";
import { signOut } from "./sign-out";

import { messages, type Locale } from "@/lib/messages";
import { canViewFinance, financePath } from "@/lib/finance";
import { canViewWarehouse, warehousePath } from "@/lib/warehouse";
import { supplyPath } from "@/lib/supply";
import type { Role } from "@/lib/workers";

const destinations = [
  { href: "/dashboard", label: "dashboard", icon: LayoutDashboard },
  { href: financePath, label: "finance", icon: WalletCards },
  { href: warehousePath, label: "warehouse", icon: Warehouse },
  { href: supplyPath, label: "supply", icon: Truck },
  { href: approvalsPath, label: "approvals", icon: ClipboardCheck },
  { href: "/dashboard/workers", label: "workers", icon: UsersRound },
] as const;

export function DashboardShell({ children, locale, role, fullName, languageSwitch }: {
  children: React.ReactNode;
  locale: Locale;
  role: Role;
  fullName?: string;
  languageSwitch: React.ReactNode;
}) {
  const t = messages[locale];
  const pathname = usePathname();
  const currentDestination = destinations.find(({ href }) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(href + "/")));
  const currentSection = pathname.startsWith("/dashboard/settings") ? t[role === "director" ? "settings" : "profile"] : t[currentDestination?.label ?? "dashboard"];
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileToggle = useRef<HTMLButtonElement>(null);
  const [error, action, signingOut] = useActionState<"signOutError" | "", FormData>(signOut, "");

  return (
    <div className="dashboard-shell" data-collapsed={collapsed} data-mobile-open={mobileOpen}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented && mobileOpen) {
          setMobileOpen(false);
          mobileToggle.current?.focus();
        }
      }}>
      <a href="#dashboard-content" className="skip-link">{t.skip}</a>
      <header className="dashboard-topbar">
        <div className="topbar-start">
          <button ref={mobileToggle} className="sidebar-toggle mobile-toggle" type="button"
            aria-label={mobileOpen ? t.closeMenu : t.openMenu}
            aria-expanded={mobileOpen} aria-controls="sidebar-menu"
            onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
          <span className="topbar-section">{currentSection}</span>
        </div>
        <div className="topbar-actions">
          {languageSwitch}
          {role === "director" ? <Link href="/dashboard/settings" className="topbar-profile" aria-label={t.settings} title={t.settings}
            aria-current={pathname === "/dashboard/settings" ? "page" : undefined}
            onClick={() => setMobileOpen(false)}>
            <UserRound size={19} aria-hidden="true" />
          </Link> : <WorkerProfile name={fullName ?? t[role]} label={t.profile} />}
        </div>
      </header>
      <aside className="dashboard-sidebar" aria-label={t.sidebar}>
        <div className="sidebar-header">
          <Link href="/dashboard" aria-label={t.home} className="brand sidebar-brand"
            onClick={() => setMobileOpen(false)}>
            <Image src="/brand/dargoh-wordmark.svg" className="sidebar-wordmark" alt="" width={145} height={42} />
          </Link>
          <button className="sidebar-toggle desktop-toggle" type="button"
            aria-label={collapsed ? t.expand : t.collapse}
            title={collapsed ? t.expand : t.collapse}
            aria-expanded={!collapsed} aria-controls="sidebar-menu"
            onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <Image src="/brand/dargoh-mark.svg" alt="" width={42} height={42} /> : <PanelLeftClose aria-hidden="true" />}
          </button>
        </div>
        <div id="sidebar-menu" className="sidebar-menu">
          <nav className="dashboard-nav" aria-label={t.dashboard}>
            {destinations.filter(({ label }) => {
              if (label === "workers" || label === "approvals") return role === "director";
              if (label === "finance") return canViewFinance(role);
              if (label === "warehouse") return canViewWarehouse(role);
              return true;
            }).map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} aria-label={t[label]} title={t[label]}
                aria-current={currentDestination?.href === href ? "page" : undefined}
                onClick={() => setMobileOpen(false)}>
                <Icon aria-hidden="true" />
                <span className="sidebar-label">{t[label]}</span>
                {label === "approvals" && <ApprovalBadge label={t.approvalPending} />}
              </Link>
            ))}
          </nav>
          <div className="sidebar-footer">
            <form action={action}>
              <button type="submit" disabled={signingOut} title={t.signOut} aria-label={t.signOut}>
                <LogOut aria-hidden="true" />
                <span className="sidebar-label">{signingOut ? t.signingOut : t.signOut}</span>
              </button>
              {error && <p className="sidebar-error" role="alert">{t[error]}</p>}
            </form>
          </div>
        </div>
      </aside>
      <main id="dashboard-content" className="dashboard-content" tabIndex={-1}>{children}</main>
    </div>
  );
}
