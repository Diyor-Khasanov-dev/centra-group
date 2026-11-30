"use client";

import { LayoutDashboard, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Settings, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import { signOut } from "./sign-out";

const destinations = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileToggle = useRef<HTMLButtonElement>(null);
  const [error, action, signingOut] = useActionState(signOut, "");

  return (
    <div className="dashboard-shell" data-collapsed={collapsed} data-mobile-open={mobileOpen}
      onKeyDown={(event) => {
        if (event.key === "Escape" && mobileOpen) {
          setMobileOpen(false);
          mobileToggle.current?.focus();
        }
      }}>
      <a href="#dashboard-content" className="skip-link">Skip to content</a>
      <aside className="dashboard-sidebar" aria-label="Workspace sidebar">
        <div className="sidebar-header">
          <Link href="/dashboard" aria-label="Dargoh Residence home" className="brand sidebar-brand"
            onClick={() => setMobileOpen(false)}>
            <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
            <span className="sidebar-label">Dargoh Residence</span>
          </Link>
          <button className="sidebar-toggle desktop-toggle" type="button"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed} aria-controls="sidebar-menu"
            onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
          </button>
          <button ref={mobileToggle} className="sidebar-toggle mobile-toggle" type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen} aria-controls="sidebar-menu"
            onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
        <div id="sidebar-menu" className="sidebar-menu">
          <nav className="dashboard-nav" aria-label="Dashboard navigation">
            {destinations.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} aria-label={label} title={label}
                aria-current={pathname === href ? "page" : undefined}
                onClick={() => setMobileOpen(false)}>
                <Icon aria-hidden="true" />
                <span className="sidebar-label">{label}</span>
              </Link>
            ))}
          </nav>
          <form action={action} className="sidebar-footer">
            <button type="submit" disabled={signingOut} title="Sign out" aria-label="Sign out">
              <LogOut aria-hidden="true" />
              <span className="sidebar-label">{signingOut ? "Signing out…" : "Sign out"}</span>
            </button>
            {error && <p className="sidebar-error" role="alert">{error}</p>}
          </form>
        </div>
      </aside>
      <main id="dashboard-content" className="dashboard-content" tabIndex={-1}>{children}</main>
    </div>
  );
}
