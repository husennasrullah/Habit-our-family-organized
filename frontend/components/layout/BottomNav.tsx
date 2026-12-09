"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  bottomNavigation,
  isNavigationActive,
  quickActions,
  type QuickAction,
} from "@/lib/navigation";
import { launchQuickAction } from "@/hooks/useQuickAction";
import { useAuthStore } from "@/stores/authStore";

type Item = ReturnType<typeof bottomNavigation>["left"][number];

function NavLink({ item, pathname }: { item: Item; pathname: string }) {
  const active = isNavigationActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <li className="min-w-0 flex-1">
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group flex min-h-[58px] flex-col items-center justify-center gap-1 px-0.5 text-[10px] font-semibold tracking-wide transition-colors",
          active
            ? "text-white"
            : "text-white/55 hover:text-white/85 dark:text-primary-100/60",
        )}
      >
        <span
          className={cn(
            "flex h-7 w-12 items-center justify-center rounded-full transition-all duration-300",
            active
              ? "bg-gradient-to-br from-primary-300 to-primary-500 text-primary-950 shadow-[0_4px_14px_rgba(52,211,153,0.35)]"
              : "group-hover:bg-white/5",
          )}
        >
          <Icon size={18} strokeWidth={active ? 2.1 : 1.8} />
        </span>
        <span className="max-w-full truncate leading-none">{item.label}</span>
      </Link>
    </li>
  );
}

function QuickSheet({
  actions,
  onPick,
  onClose,
}: {
  actions: QuickAction[];
  onPick: (a: QuickAction) => void;
  onClose: () => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(true));
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden",
          shown ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-add-title"
        className={cn(
          "fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+5.75rem)] z-50 mx-auto w-[calc(100%-1.5rem)] max-w-md rounded-[26px] border border-border bg-card p-4 shadow-[0_24px_60px_rgba(0,0,0,0.35)] transition-all duration-200 ease-out lg:hidden",
          shown ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
        )}
      >
        <div className="mb-3 flex items-baseline justify-between gap-2 px-1">
          <h2 id="quick-add-title" className="text-sm font-semibold">
            Catat cepat
          </h2>
          <p className="text-xs text-muted-foreground">Mau mencatat apa?</p>
        </div>
        <ul className="grid grid-cols-3 gap-2">
          {actions.map((a, i) => {
            const Icon = a.icon;
            return (
              <li key={a.id}>
                <button
                  ref={i === 0 ? first : undefined}
                  type="button"
                  onClick={() => onPick(a)}
                  className="flex w-full flex-col items-center gap-1.5 rounded-2xl px-1 py-3 text-center transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-12 w-12 items-center justify-center rounded-2xl",
                      a.tone,
                    )}
                  >
                    <Icon className="h-[22px] w-[22px]" strokeWidth={2} />
                  </span>
                  <span className="text-xs font-semibold leading-tight">
                    {a.label}
                  </span>
                  <span className="text-[10px] leading-tight text-muted-foreground">
                    {a.hint}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const role = useAuthStore((s) => s.user?.role);
  const [open, setOpen] = useState(false);
  const { left, right } = bottomNavigation(role);
  const actions = quickActions(role);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      {open && (
        <QuickSheet
          actions={actions}
          onClose={() => setOpen(false)}
          onPick={(a) => {
            setOpen(false);
            launchQuickAction(a.href, pathname, router.push);
          }}
        />
      )}
      <nav
        aria-label="Navigasi cepat"
        className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] z-50 mx-auto w-[calc(100%-1.5rem)] max-w-md lg:hidden"
      >
        <div className="relative rounded-[26px] border border-white/10 bg-gradient-to-b from-primary-900/95 to-primary-950/95 px-1.5 text-white shadow-[0_16px_40px_rgba(0,0,0,0.35)] backdrop-blur-xl dark:border-primary-300/15 dark:from-primary-900/90 dark:to-primary-950/90">
          {/* kilau tipis di tepi atas */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
          />
          <ul className="flex items-center">
            {left.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} />
            ))}
            <li className="flex w-[72px] shrink-0 justify-center">
              {actions.length > 0 ? (
                <button
                  type="button"
                  aria-label={open ? "Tutup catat cepat" : "Catat cepat"}
                  aria-expanded={open}
                  aria-haspopup="dialog"
                  onClick={() => setOpen((v) => !v)}
                  className={cn(
                    "-mt-7 flex h-[60px] w-[60px] items-center justify-center rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-orange-400 text-primary-950 shadow-[0_10px_24px_rgba(251,191,36,0.45)] ring-[5px] ring-[hsl(var(--background))] transition-transform duration-300 active:scale-95",
                    open && "rotate-45",
                  )}
                >
                  <Plus className="h-7 w-7" strokeWidth={2.6} />
                </button>
              ) : (
                <span className="w-[60px]" />
              )}
            </li>
            {right.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} />
            ))}
          </ul>
        </div>
      </nav>
    </>
  );
}
