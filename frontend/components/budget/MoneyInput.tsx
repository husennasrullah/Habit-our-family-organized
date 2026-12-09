"use client";

import { useEffect, useRef, useState } from "react";
import {
  QUICK_AMOUNTS,
  formatMoneyInput,
  parseMoneyInput,
  reformatMoneyInput,
  shortRupiah,
} from "@/lib/finance";
import { cn } from "@/lib/utils";

/**
 * Kolom Rupiah dengan pemisah ribuan otomatis ("1.500.000") dan tombol nominal
 * cepat. `value` null berarti kosong/tidak valid.
 */
export function MoneyInput({
  id,
  value,
  onChange,
  quick = false,
  invalid,
  disabled,
  autoFocus,
  describedBy,
  size = "md",
}: {
  id: string;
  value: number | null;
  onChange: (value: number | null) => void;
  quick?: boolean | number[];
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  describedBy?: string;
  size?: "md" | "lg";
}) {
  const [text, setText] = useState(() => formatMoneyInput(value || null));
  const last = useRef<number | null>(value);
  // Sinkron bila nilai diubah dari luar (mis. tombol cepat / buka data lain).
  useEffect(() => {
    if (value !== last.current) {
      last.current = value;
      setText(formatMoneyInput(value || null));
    }
  }, [value]);
  const chips = quick === true ? QUICK_AMOUNTS : quick || [];
  return (
    <div>
      <div
        className={cn(
          "flex items-center rounded-xl border bg-background transition-shadow focus-within:border-primary-400 focus-within:ring-2 focus-within:ring-primary-400/20",
          invalid ? "border-red-500" : "border-border",
          disabled && "opacity-60",
        )}
      >
        <span
          className={cn(
            "pl-3 font-semibold text-muted-foreground",
            size === "lg" ? "text-base" : "text-sm",
          )}
        >
          Rp
        </span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={text}
          disabled={disabled}
          autoFocus={autoFocus}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onChange={(e) => {
            const next = reformatMoneyInput(e.target.value);
            const parsed = parseMoneyInput(next);
            setText(next);
            last.current = parsed;
            onChange(parsed);
          }}
          className={cn(
            "money-input w-full min-w-0 border-0 bg-transparent px-2 tabular-nums text-foreground outline-none focus:ring-0",
            size === "lg"
              ? "money-input-lg h-12 text-xl font-bold"
              : "h-10 text-sm font-semibold",
          )}
        />
      </div>
      {chips.length > 0 && !disabled && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {chips.map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() => {
                const next = (value ?? 0) + amount;
                last.current = next;
                setText(formatMoneyInput(next));
                onChange(next);
              }}
              className="rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 dark:hover:bg-primary-950 dark:hover:text-primary-200"
            >
              +{shortRupiah(amount)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
