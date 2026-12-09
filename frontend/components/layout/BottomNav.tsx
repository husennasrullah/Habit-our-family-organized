"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  navigation,
  isNavigationActive,
  canSeeNavigation,
} from "@/lib/navigation";
import { useAuthStore } from "@/stores/authStore";

const items = ["/dashboard", "/calendar", "/tasks", "/budget", "/meals"].map(
  (href) => navigation.find((item) => item.href === href)!,
);

export function BottomNav() {
  const pathname = usePathname();
  const role = useAuthStore((s) => s.user?.role);
  const visible = items.filter(({ href }) => canSeeNavigation(href, role));
  return (
    <nav
      aria-label="Navigasi cepat"
      className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+0.5rem)] z-30 mx-auto w-[calc(100%-1.5rem)] max-w-md rounded-[22px] border border-white/10 bg-primary-950/95 p-1 text-white shadow-[0_14px_34px_rgba(0,0,0,0.32)] backdrop-blur-xl dark:border-primary-300/20 dark:bg-primary-900/85 dark:shadow-[0_14px_34px_rgba(0,0,0,0.55)] lg:hidden"
    >
      <ul className="flex">
        {visible.map(({ href, label, icon: Icon }) => {
          const active = isNavigationActive(pathname, href);
          return (
            <li key={href} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] font-medium transition-colors",
                  active
                    ? "text-white dark:text-primary-50"
                    : "text-white/55 hover:text-white/80 dark:text-primary-100/60 dark:hover:text-primary-50",
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-10 items-center justify-center rounded-lg transition-colors",
                    active &&
                      "bg-primary-400 text-primary-950 shadow-sm dark:bg-primary-300 dark:text-primary-950",
                  )}
                >
                  <Icon size={17} strokeWidth={1.7} />
                </span>
                <span className="flex max-w-full items-center justify-center text-center leading-tight">
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
