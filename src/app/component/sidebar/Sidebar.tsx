"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { sideMenu } from "@/lib/menu";
import { supabase } from "@/lib/supabase";
import { useCurrentUser, clearUserCache } from "@/lib/hooks/useCurrentUser";
import { getNavCounts } from "@/lib/queries/getNavCounts";
import { BrandLogo } from "@/app/component/common/BrandLogo";

export default function Sidebar({ onNavigate }: { onNavigate: () => void }) {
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

  return (
    <nav className="flex h-full flex-col gap-1 overflow-y-auto bg-[#14122b] bg-[radial-gradient(circle_at_0_0,#3b2d82,transparent_45%)] px-3.5 py-[18px] text-[#c7c5e0]">
      <div className="flex items-center gap-3 px-1.5 pb-[18px]">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-white">
          <BrandLogo height={30} />
        </span>
        <div className="text-base font-extrabold text-white">
          Shei Hoise
          <small className="block text-[11px] font-normal text-[#9a97bd]">Super admin</small>
        </div>
      </div>

      {sideMenu.map(({ title, href, icon: Icon, badge }) => {
        const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
        const count = badge ? counts[badge] : 0;
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold !no-underline ${
              active
                ? "bg-gradient-to-r from-violet-600 to-[#8b5cf6] !text-white shadow-[0_10px_24px_#6d5df655]"
                : "!text-[#c7c5e0] hover:bg-white/5 hover:!text-white"
            }`}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
            <span>{title}</span>
            {count > 0 && (
              <em className="ml-auto rounded-full bg-[#fb7185] px-2 text-[11px] not-italic text-white">{count}</em>
            )}
          </Link>
        );
      })}

      <div className="mt-auto flex items-center gap-2.5 border-t border-white/10 pt-3.5">
        <Link
          href="/dashboard/admin-profile"
          onClick={onNavigate}
          className="flex min-w-0 flex-1 items-center gap-2.5 !no-underline"
        >
          <i className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#f0e1ff] font-extrabold not-italic text-[#5b218a]">
            {name.charAt(0).toUpperCase()}
          </i>
          <span className="min-w-0">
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
          className="rounded-lg bg-white/10 p-2 text-[#fda4af] hover:bg-white/20 disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
