"use client";

import { Bell, CalendarClock, ClipboardCheck, Ellipsis, HandCoins, ClipboardList, Truck, LayoutDashboard, LogOut, PanelLeftClose, UserRound, UsersRound, WalletCards, Warehouse } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useRef, useState, type CSSProperties } from "react";
import { WorkerProfile } from "./worker-profile";
import { ApprovalBadge } from "./approvals/badge";
import { approvalsPath } from "@/lib/approvals";
import { signOut } from "./sign-out";

import { messages, type Locale } from "@/lib/messages";
import { futurePaymentsPath } from "@/lib/future-payments";
import { debtsPath } from "@/lib/debts";
import { canViewFinance, financePath } from "@/lib/finance";
import { requestsPath } from "@/lib/warehouse-requests";
import { canViewWarehouse, warehousePath } from "@/lib/warehouse";
import { supplyPath } from "@/lib/supply";
import type { Role } from "@/lib/workers";

const notificationsPath = "/dashboard/notifications";

const destinations = [
  { href: "/dashboard", label: "dashboard", icon: LayoutDashboard },
  { href: financePath, label: "finance", icon: WalletCards },
  { href: debtsPath, label: "debts", icon: HandCoins },
  { href: futurePaymentsPath, label: "futurePayments", icon: CalendarClock },
  { href: warehousePath, label: "warehouse", icon: Warehouse },
  { href: supplyPath, label: "supply", icon: Truck },
  { href: requestsPath, label: "requests", icon: ClipboardList },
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
  const currentSection = pathname === notificationsPath ? t.notifications
    : pathname.startsWith("/dashboard/settings") ? t[role === "director" ? "settings" : "profile"]
      : t[currentDestination?.label ?? "dashboard"];
  const primary = canViewFinance(role) ? financePath : role === "warehouseman" ? warehousePath : supplyPath;
  const links = destinations.filter(({ label }) => {
    if (label === "dashboard") return role !== "director";
    if (label === "workers" || label === "approvals") return role === "director";
    if (label === "finance" || label === "debts" || label === "futurePayments") return canViewFinance(role);
    if (label === "warehouse") return canViewWarehouse(role);
    return true;
  });
  const mobileInTopbar = (href: string) => role === "director" && href === requestsPath;
  const overflow = links.filter(({ label }) =>
    (role === "director" && (label === "workers" || label === "supply" || label === "futurePayments")) ||
    (role === "accountant" && (label === "supply" || label === "requests" || label === "futurePayments")));
  const mobileHidden = (href: string) => mobileInTopbar(href) || overflow.some((item) => item.href === href);
  const mobileLinks = links.filter(({ href }) => !mobileHidden(href));
  const mobileLinkCount = mobileLinks.length + Number(overflow.length > 0);
  const sideSlots = mobileLinkCount === 3 ? [2, 4] : [1, 2, 4, 5];
  const secondary = mobileLinks.filter(({ href }) => href !== primary);
  const more = useRef<HTMLDetailsElement>(null);
  const SectionIcon = pathname === notificationsPath ? Bell
    : pathname.startsWith("/dashboard/settings") ? UserRound : currentDestination?.icon ?? LayoutDashboard;
  const [collapsed, setCollapsed] = useState(false);
  const [error, action, signingOut] = useActionState<"signOutError" | "", FormData>(signOut, "");

  return (
    <div className="dashboard-shell" data-collapsed={collapsed}>
      <a href="#dashboard-content" className="skip-link">{t.skip}</a>
      <header className="dashboard-topbar">
        <div className="topbar-start">
          <Link href={primary} className="topbar-home" aria-label={t.home}>
            <Image src="/brand/dargoh-mark.svg" alt="" width={36} height={36} />
          </Link>
          <span className="topbar-section-icon"><SectionIcon size={19} aria-hidden="true" /></span>
          <span className="topbar-section" title={currentSection}>{currentSection}</span>
        </div>
        <div className="topbar-actions">
          {languageSwitch}
          {role === "director" && <Link href={requestsPath} className="topbar-control mobile-requests" aria-label={t.requests}
            title={t.requests} aria-current={pathname === requestsPath ? "page" : undefined}>
            <ClipboardList size={18} aria-hidden="true" />
          </Link>}
          {canViewFinance(role) && <Link href={notificationsPath} className="topbar-control topbar-notifications"
            aria-label={t.notifications} aria-describedby="finance-activity-count" title={t.notifications} aria-current={pathname === notificationsPath ? "page" : undefined}>
            <Bell size={19} aria-hidden="true" />
            <ApprovalBadge id="finance-activity-count" label={t.activityUnread} endpoint="/api/activity-count" />
          </Link>}
          {role === "director" ? <Link href="/dashboard/settings" className="topbar-profile" aria-label={t.settings} title={t.settings}
            aria-current={pathname === "/dashboard/settings" ? "page" : undefined}>
            <UserRound size={19} aria-hidden="true" />
          </Link> : <WorkerProfile name={fullName ?? t[role]} label={t.profile} />}
          <button type="submit" form="dashboard-sign-out" className="topbar-control mobile-sign-out" disabled={signingOut}
            title={t.signOut} aria-label={t.signOut}><LogOut size={18} aria-hidden="true" /></button>
        </div>
      </header>
      <aside className="dashboard-sidebar" data-link-count={mobileLinkCount} aria-label={t.sidebar}>
        <div className="sidebar-header">
          <Link href={role === "director" ? financePath : "/dashboard"} aria-label={t.home} className="brand sidebar-brand">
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
            {links.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} aria-label={t[label]} title={t[label]} data-primary={href === primary} data-mobile-hidden={mobileHidden(href)}
                style={{ "--mobile-slot": href === primary ? 3 : sideSlots[secondary.findIndex((link) => link.href === href)] } as CSSProperties}
                aria-current={currentDestination?.href === href ? "page" : undefined}
                aria-describedby={label === "approvals" ? "director-approval-count" : undefined}>
                <span className="nav-icon">
                  <Icon aria-hidden="true" />
                  {label === "approvals" && <ApprovalBadge id="director-approval-count" label={t.approvalPending} />}
                </span>
                <span className="sidebar-label">{t[label]}</span>
              </Link>
            ))}
            {overflow.length > 0 && <details className="mobile-nav-more" ref={more}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape" && event.currentTarget.open) {
                  event.currentTarget.open = false;
                  event.currentTarget.querySelector("summary")?.focus();
                }
              }}>
              <summary data-active={overflow.some(({ href }) => currentDestination?.href === href)}>
                <Ellipsis size={18} aria-hidden="true" />{t.moreNavigation}
              </summary>
              <div className="mobile-nav-more-links">
                {overflow.map(({ href, label, icon: Icon }) => <Link key={href} href={href}
                  aria-current={currentDestination?.href === href ? "page" : undefined}
                  onClick={() => { if (more.current) more.current.open = false; }}>
                  <Icon aria-hidden="true" />{t[label]}
                </Link>)}
              </div>
            </details>}
          </nav>
          <div className="sidebar-footer">
            <form id="dashboard-sign-out" action={action}>
              <button type="submit" disabled={signingOut} title={t.signOut} aria-label={t.signOut}>
                <LogOut aria-hidden="true" />
                <span className="sidebar-label">{signingOut ? t.signingOut : t.signOut}</span>
              </button>
            </form>
          </div>
        </div>
      </aside>
      <main id="dashboard-content" className="dashboard-content" tabIndex={-1}>
        {error && <p className="form-error" role="alert">{t[error]}</p>}
        {children}
      </main>
    </div>
  );
}
