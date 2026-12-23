"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { sideMenu } from "@/lib/menu";
import { supabase } from "@/lib/supabase";
import { useCurrentUser, clearUserCache } from "@/lib/hooks/useCurrentUser";
import { getNavCounts } from "@/lib/queries/getNavCounts";
import { BrandLogo } from "@/app/component/common/BrandLogo";

interface SidebarProps {
  onNavigate: () => void;
  /** Icon-only rail. Only applies from `lg` up; the mobile drawer is always full. */
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export default function Sidebar({ onNavigate, collapsed = false, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();
  const { user } = useCurrentUser();
  const [counts, setCounts] = useState({ payments: 0, requests: 0 });
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    getNavCounts().then(setCounts);
  }, [pathname]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      // "local" clears this browser's session without waiting on a global
      // revoke; a failure there must not leave the user stuck logged in.
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) console.error("Logout error:", error);
    } catch (err: unknown) {
      console.error("Logout error:", err);
    } finally {
      clearUserCache();
      // Hard navigation drops the Next.js router cache and any in-memory
      // state, so the middleware sees the cleared cookies on the next request.
      window.location.replace("/");
    }
  };

  const name = `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() || "Admin";

  // Classes that only apply to the collapsed desktop rail
  const hideWhenCollapsed = collapsed ? "lg:hidden" : "";

  return (
    <nav className="flex h-full flex-col overflow-y-auto overflow-x-hidden border-r border-white/5 bg-[#14122b] bg-[radial-gradient(circle_at_0_0,#3b2d82,transparent_45%)] px-3 py-4 text-[#c7c5e0]">
      {/* Brand + collapse */}
      <div className={`flex items-center gap-3 px-1.5 pb-4 ${collapsed ? "lg:justify-center lg:px-0" : ""}`}>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white">
          <BrandLogo height={30} />
        </span>
        <div className={`min-w-0 text-base font-extrabold leading-tight text-white ${hideWhenCollapsed}`}>
          Shei Hoise
          <small className="block text-[11px] font-normal text-[#9a97bd]">Super admin</small>
        </div>
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`ml-auto hidden h-8 w-8 shrink-0 place-items-center rounded-lg text-[#9a97bd] hover:bg-white/10 hover:text-white lg:grid ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {collapsed && onToggleCollapse && (
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Expand sidebar"
          aria-label="Expand sidebar"
          className="mx-auto mb-2 hidden h-8 w-8 place-items-center rounded-lg text-[#9a97bd] hover:bg-white/10 hover:text-white lg:grid"
        >
          <PanelLeftOpen className="h-4 w-4" />
        </button>
      )}

      {/* Groups */}
      <div className="flex flex-col gap-0.5">
        {sideMenu.map(({ title, href, icon: Icon, badge, group }, idx) => {
          const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
          const count = badge ? counts[badge] : 0;
          const newGroup = idx === 0 || sideMenu[idx - 1].group !== group;
          return (
            <Fragment key={href}>
              {newGroup && (
                <>
                  <div
                    className={`px-3 pb-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#7c79a6] ${
                      idx === 0 ? "pt-1" : "pt-4"
                    } ${hideWhenCollapsed}`}
                  >
                    {group}
                  </div>
                  {idx > 0 && collapsed && <div className="mx-3 my-2 hidden h-px bg-white/10 lg:block" />}
                </>
              )}
              <Link
                href={href}
                onClick={onNavigate}
                title={collapsed ? title : undefined}
                aria-current={active ? "page" : undefined}
                className={`group relative flex items-center gap-3 rounded-xl py-1.5 pl-1.5 pr-3 text-sm font-semibold !no-underline transition-colors ${
                  collapsed ? "lg:justify-center lg:px-0" : ""
                } ${active ? "bg-white/10 !text-white" : "!text-[#b9b6d9] hover:bg-white/5 hover:!text-white"}`}
              >
                {active && (
                  <span className="absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-[#a78bfa]" />
                )}
                <span
                  className={`relative grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors ${
                    active
                      ? "bg-gradient-to-br from-violet-600 to-[#8b5cf6] text-white shadow-[0_6px_16px_#6d5df655]"
                      : "bg-white/5 text-[#a9a6cf] group-hover:bg-white/10 group-hover:text-white"
                  }`}
                >
                  <Icon className="h-[17px] w-[17px]" strokeWidth={1.9} />
                </span>
                <span className={`truncate ${hideWhenCollapsed}`}>{title}</span>
                {count > 0 && (
                  <em
                    className={`ml-auto rounded-full bg-[#fb7185] px-2 py-px text-[11px] font-bold not-italic text-white ${hideWhenCollapsed}`}
                  >
                    {count}
                  </em>
                )}
                {count > 0 && collapsed && (
                  <span className="absolute right-2 top-1.5 hidden h-2.5 w-2.5 rounded-full border-2 border-[#14122b] bg-[#fb7185] lg:block" />
                )}
              </Link>
            </Fragment>
          );
        })}
      </div>

      {/* Profile */}
      <div
        className={`mt-auto flex items-center gap-2.5 rounded-2xl bg-white/5 p-2 ${
          collapsed ? "lg:flex-col lg:bg-transparent lg:p-0" : ""
        }`}
      >
        <Link
          href="/dashboard/admin-profile"
          onClick={onNavigate}
          title={collapsed ? name : undefined}
          className="flex min-w-0 flex-1 items-center gap-2.5 !no-underline"
        >
          <i className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#f0e1ff] font-extrabold not-italic text-[#5b218a]">
            {name.charAt(0).toUpperCase()}
          </i>
          <span className={`min-w-0 ${hideWhenCollapsed}`}>
            <b className="block truncate text-[13px] text-white">{name}</b>
            <small className="block text-[11px] text-[#9a97bd]">View profile</small>
          </span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          title="Log out"
          aria-label="Log out"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[#fda4af] hover:bg-white/10 disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
