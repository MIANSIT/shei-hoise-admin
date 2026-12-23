"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowUp, Menu, Moon, Sun } from "lucide-react";
import { ConfigProvider, theme as antdTheme, App as AntdApp } from "antd";
import Sidebar from "@/app/component/sidebar/Sidebar";
import { sideMenu, subPages } from "@/lib/menu";
import { useTheme } from "@/lib/context/ThemeContext";
import { useSupabaseAuth } from "../../lib/hooks/userCheckAuth";
import { useCurrentUser } from "@/lib/hooks/useCurrentUser";
import { USER_TYPES } from "@/lib/types/enums";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    setCollapsed(localStorage.getItem("sidebar-collapsed") === "1");
  }, []);
  const toggleCollapsed = () => {
    setCollapsed((c) => {
      localStorage.setItem("sidebar-collapsed", c ? "0" : "1");
      return !c;
    });
  };
  const [showBackToTop, setShowBackToTop] = useState(false);
  const { theme, toggleTheme } = useTheme();

  const { session, loading: authLoading } = useSupabaseAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { role, loading: userLoading } = useCurrentUser();

  // Redirect if no session or wrong role
  useEffect(() => {
    if (authLoading || userLoading) return;

    if (!session) {
      router.replace("/");
      return;
    }

    if (role !== undefined && role !== USER_TYPES.SUPER_ADMIN) {
      router.push("/");
    }
  }, [authLoading, userLoading, session, router, role]);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 200);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const subPage = subPages.find((p) => pathname.startsWith(p.prefix));
  const page = subPage ?? sideMenu.find((i) => i.href === pathname) ?? sideMenu[0];

  return (
    <ConfigProvider
      theme={{
        algorithm: theme === "dark" ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: "#6d5df6",
          colorLink: "#6d5df6",
          borderRadius: 10,
          fontFamily: '"Segoe UI", system-ui, -apple-system, sans-serif',
        },
      }}
    >
      <AntdApp message={{ top: 24, duration: 2, maxCount: 3 }}>
        <div
          className={`grid min-h-screen grid-cols-[minmax(0,1fr)] transition-[grid-template-columns] duration-200 print:block ${
            collapsed ? "lg:grid-cols-[80px_minmax(0,1fr)]" : "lg:grid-cols-[256px_minmax(0,1fr)]"
          }`}
        >
          {menuOpen && (
            <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setMenuOpen(false)} />
          )}
          <aside
            className={`fixed inset-y-0 left-0 z-50 w-[min(270px,84vw)] transition-[translate,visibility] duration-200 lg:visible lg:sticky lg:top-0 lg:h-dvh lg:w-auto lg:translate-x-0 print:hidden ${
              menuOpen ? "visible translate-x-0" : "invisible -translate-x-full"
            }`}
          >
            <Sidebar onNavigate={() => setMenuOpen(false)} collapsed={collapsed} onToggleCollapse={toggleCollapsed} />
          </aside>

          <div className="min-w-0">
            <header className="sticky top-0 z-30 flex flex-wrap items-center gap-3.5 bg-background/90 px-3.5 py-3 backdrop-blur md:px-7 print:hidden">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Open menu"
                className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-card lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              {subPage && (
                <Link
                  href={subPage.back}
                  aria-label="Back"
                  className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-card !text-foreground"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Link>
              )}
              <div className="mr-auto min-w-0">
                <h1 className="m-0 text-[23px] font-bold leading-tight tracking-tight text-foreground">
                  {page.title}
                </h1>
                <p className="m-0 text-[13px] text-muted-foreground">{page.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
                className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-card"
              >
                {theme === "light" ? <Moon className="h-[18px] w-[18px]" /> : <Sun className="h-[18px] w-[18px]" />}
              </button>
              <div id="header-actions" className="flex flex-wrap items-center gap-2 empty:hidden" />
            </header>

            <main>{children}</main>
          </div>
        </div>

        {showBackToTop && (
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="fixed bottom-4 right-3 z-20 rounded-full bg-violet-600 p-3.5 text-white shadow-2xl transition hover:scale-110 print:hidden"
            aria-label="Back to top"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        )}
      </AntdApp>
    </ConfigProvider>
  );
}
