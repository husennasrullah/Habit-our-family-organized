"use client";

import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { id as dateLocale } from "date-fns/locale";
import { CheckCircle2, History, Pencil, PiggyBank, Plus } from "lucide-react";
import { CalendarDateLink } from "@/components/shared/CalendarDateLink";
import { rupiah } from "@/lib/finance";
import { cn } from "@/lib/utils";
import type { FinancialGoal } from "@/types";

function deadlineNote(deadline: string, achieved: boolean) {
  const date = parseISO(deadline.slice(0, 10));
  const label = format(date, "d MMM yyyy", { locale: dateLocale });
  if (achieved) return `Tenggat ${label}`;
  const days = differenceInCalendarDays(date, new Date());
  if (days < 0) return `Lewat tenggat · ${label}`;
  if (days === 0) return `Tenggat hari ini`;
  if (days < 45) return `${days} hari lagi · ${label}`;
  return `${Math.round(days / 30)} bulan lagi · ${label}`;
}

export function GoalCard({
  goal,
  onEdit,
  onAddFund,
  onHistory,
}: {
  goal: FinancialGoal;
  onEdit: (g: FinancialGoal) => void;
  onHistory: (goal: FinancialGoal) => void;
  onAddFund: (g: FinancialGoal) => void;
}) {
  const pct =
    goal.target_amount > 0
      ? Math.min((goal.current_amount / goal.target_amount) * 100, 100)
      : 0;
  const remaining = Math.max(goal.target_amount - goal.current_amount, 0);

  return (
    <article
      data-calendar-record={goal.id}
      className={cn(
        "flex flex-col rounded-2xl border bg-card p-4",
        goal.is_achieved
          ? "border-emerald-200 dark:border-emerald-800"
          : "border-border",
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
            goal.is_achieved
              ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-200",
          )}
        >
          {goal.is_achieved ? (
            <CheckCircle2 className="h-5 w-5" />
          ) : (
            <PiggyBank className="h-5 w-5" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold">{goal.title}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {goal.deadline ? (
              <CalendarDateLink date={goal.deadline} source="goal">
                {deadlineNote(goal.deadline, goal.is_achieved)}
              </CalendarDateLink>
            ) : goal.is_achieved ? (
              "Target tercapai"
            ) : (
              "Tanpa tenggat"
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onEdit(goal)}
          className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label={`Ubah ${goal.title}`}
        >
          <Pencil className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4">
        <p className="text-xl font-bold tabular-nums">
          {rupiah(goal.current_amount)}
        </p>
        <p className="text-xs text-muted-foreground tabular-nums">
          dari {rupiah(goal.target_amount)}
        </p>
        <div
          role="progressbar"
          aria-label={`Progres ${goal.title}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pct)}
          className="mt-2.5 h-2 overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500",
              goal.is_achieved ? "bg-emerald-500" : "bg-primary-500",
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-1.5 flex justify-between gap-2 text-xs">
          <span
            className={cn(
              "font-semibold",
              goal.is_achieved
                ? "text-emerald-600 dark:text-emerald-300"
                : "text-foreground",
            )}
          >
            {goal.is_achieved ? "Tercapai 🎉" : `${Math.floor(pct)}%`}
          </span>
          {!goal.is_achieved && (
            <span className="text-muted-foreground tabular-nums">
              Kurang {rupiah(remaining)}
            </span>
          )}
        </div>
      </div>

      {goal.notes && (
        <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">
          {goal.notes}
        </p>
      )}

      <div className="mt-auto flex gap-2 pt-4">
        <button
          type="button"
          onClick={() => onHistory(goal)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border py-2 text-xs font-semibold hover:bg-muted"
        >
          <History className="h-3.5 w-3.5" />
          Riwayat
        </button>
        {!goal.is_achieved && (
          <button
            type="button"
            onClick={() => onAddFund(goal)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary-600 py-2 text-xs font-semibold text-white hover:bg-primary-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah dana
          </button>
        )}
      </div>
    </article>
  );
}
