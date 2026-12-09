"use client";

import { useEffect, useState } from "react";
import { format, getMonth, getYear } from "date-fns";
import { id as locale } from "date-fns/locale";
import { PiggyBank, Plus } from "lucide-react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { calendarNow } from "@/lib/calendarUtils";
import { localDateKey } from "@/lib/dashboard";
import { useCalendarContext } from "@/hooks/useCalendarContext";
import { useQuickAction } from "@/hooks/useQuickAction";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryError } from "@/components/shared/QueryError";
import { ContentState } from "@/components/shared/ContentState";
import { useCanManageFinance } from "@/hooks/useFinanceAccess";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MonthOverview } from "@/components/budget/MonthOverview";
import { LimitList } from "@/components/budget/LimitList";
import { TransactionList } from "@/components/budget/TransactionList";
import {
  TransactionModal,
  type TransactionKind,
  type TransactionValues,
} from "@/components/budget/TransactionModal";
import { LimitModal, type LimitValues } from "@/components/budget/LimitModal";
import { ShoppingList } from "@/components/budget/ShoppingList";
import { GoalCard } from "@/components/budget/GoalCard";
import { GoalModal, type GoalFormValues } from "@/components/budget/GoalModal";
import { GoalHistoryModal } from "@/components/budget/GoalHistoryModal";
import { AddFundModal } from "@/components/budget/AddFundModal";
import {
  useExpenses,
  useBudgetSummary,
  useBudgets,
  useCreateExpense,
  useUpdateExpense,
  useDeleteExpense,
  useUpsertBudget,
  useDeleteBudget,
  useCheckoutShopping,
} from "@/hooks/useBudget";
import {
  useIncomes,
  useCreateIncome,
  useUpdateIncome,
  useDeleteIncome,
} from "@/hooks/useIncome";
import {
  useFinancialGoals,
  useCreateGoal,
  useUpdateGoal,
  useAddFund,
  useDeleteGoal,
} from "@/hooks/useFinancialGoals";
import {
  EXPENSE_CATEGORIES,
  financeOverview,
  limitRows,
  mergeTransactions,
  rupiah,
} from "@/lib/finance";
import { cn } from "@/lib/utils";
import { useBills } from "@/hooks/useBills";
import { billSummary, billToday } from "@/lib/bills";
import type {
  Budget,
  Expense,
  FinancialGoal,
  Income,
  ShoppingItem,
} from "@/types";

const TABS = [
  { value: "month", label: "Bulan ini" },
  { value: "goals", label: "Tabungan" },
  { value: "shopping", label: "Belanja" },
] as const;
type Tab = (typeof TABS)[number]["value"];

/** Tautan lama (kalender, dashboard) masih memakai nama tab sebelumnya. */
function tabFromQuery(value?: string): Tab | undefined {
  if (value === "expenses" || value === "budgets" || value === "month")
    return "month";
  if (value === "goals" || value === "shopping") return value;
  return undefined;
}

function reportError(error: unknown, fallback: string) {
  toast.error(
    isAxiosError(error) && typeof error.response?.data?.message === "string"
      ? error.response.data.message
      : fallback,
  );
}

export default function BudgetPage() {
  const allowed = useCanManageFinance();
  if (!allowed)
    return (
      <div className="space-y-4">
        <PageHeader
          title="Keuangan"
          description="Uang masuk-keluar, batas belanja, dan tabungan keluarga."
        />
        <ContentState
          title="Akses terbatas"
          description="Menu Keuangan hanya tersedia untuk anggota dewasa keluarga."
        />
      </div>
    );
  return <BudgetContent />;
}

type TrxDialog = {
  kind?: TransactionKind;
  expense?: Expense;
  income?: Income;
  items?: ShoppingItem[];
};

function BudgetContent() {
  const context = useCalendarContext();
  const [tab, setTab] = useState<Tab>("month");
  const [date, setDate] = useState(calendarNow);
  useEffect(() => {
    if (context.date) setDate(new Date(context.date + "T12:00:00"));
    const fromQuery = tabFromQuery(context.tab);
    if (fromQuery) setTab(fromQuery);
  }, [context.date, context.tab]);

  const month = getMonth(date) + 1,
    year = getYear(date);
  const period = format(date, "MMMM yyyy", { locale });
  const today = localDateKey(new Date());
  const bills = useBills();
  const isCurrentMonth = today.slice(0, 7) === format(date, "yyyy-MM");
  const billInfo = bills.data ? billSummary(bills.data, billToday()) : null;

  const expenses = useExpenses(month, year),
    incomes = useIncomes(month, year),
    summary = useBudgetSummary(month, year),
    budgets = useBudgets(month, year),
    goals = useFinancialGoals();
  const createExpense = useCreateExpense(),
    updateExpense = useUpdateExpense(),
    deleteExpense = useDeleteExpense(),
    createIncome = useCreateIncome(),
    updateIncome = useUpdateIncome(),
    deleteIncome = useDeleteIncome(),
    upsertBudget = useUpsertBudget(),
    deleteBudget = useDeleteBudget(),
    checkout = useCheckoutShopping();
  const createGoal = useCreateGoal(),
    updateGoal = useUpdateGoal(),
    addFund = useAddFund(),
    deleteGoal = useDeleteGoal();

  const [trxDialog, setTrxDialog] = useState<TrxDialog | null>(null);
  const [limitDialog, setLimitDialog] = useState<{
    budget?: Budget;
    category?: string;
  } | null>(null);
  const [goalDialog, setGoalDialog] = useState<{ goal?: FinancialGoal } | null>(
    null,
  );
  const [fundGoal, setFundGoal] = useState<FinancialGoal | null>(null);
  const [historyGoal, setHistoryGoal] = useState<FinancialGoal | null>(null);

  // Dari tombol "+" di menu bawah.
  useQuickAction({
    expense: () => {
      setTab("month");
      setTrxDialog({ kind: "expense" });
    },
    income: () => {
      setTab("month");
      setTrxDialog({ kind: "income" });
    },
    shopping: () => {
      setTab("shopping");
      window.setTimeout(
        () => document.getElementById("shopping-new-item")?.focus(),
        300,
      );
    },
  });

  const actuals = summary.data?.by_category ?? [];
  const overview = financeOverview(budgets.data ?? [], actuals);
  const rows = limitRows(budgets.data ?? [], actuals);
  const income = (incomes.data ?? []).reduce((s, i) => s + i.amount, 0);
  const monthlyError = budgets.isError || summary.isError || incomes.isError;
  const monthlyPending =
    budgets.isPending || summary.isPending || incomes.isPending;
  const categories = Array.from(
    new Set([
      ...EXPENSE_CATEGORIES,
      ...actuals.map((a) => a.category),
      ...(budgets.data ?? []).map((b) => b.category),
    ]),
  );
  const trxSaving =
    createExpense.isPending ||
    updateExpense.isPending ||
    checkout.isPending ||
    createIncome.isPending ||
    updateIncome.isPending;
  const trxDeleting = deleteExpense.isPending || deleteIncome.isPending;

  const shiftMonth = (delta: number) =>
    setDate(new Date(year, month - 1 + delta, 1));
  const jumpTo = (key: string) => setDate(new Date(`${key}T12:00:00`));

  async function saveTransaction(kind: TransactionKind, v: TransactionValues) {
    if (trxSaving || !trxDialog) return;
    try {
      if (trxDialog.items) {
        await checkout.mutateAsync({
          ...v,
          item_ids: trxDialog.items.map((i) => i.id),
        });
        toast.success("Belanja tercatat sebagai pengeluaran");
        setTab("month");
        jumpTo(v.date);
      } else if (trxDialog.expense) {
        await updateExpense.mutateAsync({ id: trxDialog.expense.id, ...v });
        toast.success("Pengeluaran diperbarui");
      } else if (trxDialog.income) {
        await updateIncome.mutateAsync({ id: trxDialog.income.id, ...v });
        toast.success("Pemasukan diperbarui");
      } else if (kind === "income") {
        await createIncome.mutateAsync(v);
        toast.success("Pemasukan dicatat");
        jumpTo(v.date);
      } else {
        await createExpense.mutateAsync(v);
        toast.success("Pengeluaran dicatat");
        jumpTo(v.date);
      }
      setTrxDialog(null);
    } catch (error) {
      reportError(error, "Gagal menyimpan transaksi");
    }
  }

  async function removeTransaction() {
    const target = trxDialog?.expense ?? trxDialog?.income;
    if (!target || trxDeleting) return;
    const isIncome = !!trxDialog?.income;
    if (
      !window.confirm(
        `Hapus ${isIncome ? "pemasukan" : "pengeluaran"} ${rupiah(target.amount)}?`,
      )
    )
      return;
    try {
      if (isIncome) await deleteIncome.mutateAsync(target.id);
      else await deleteExpense.mutateAsync(target.id);
      setTrxDialog(null);
      toast.success(isIncome ? "Pemasukan dihapus" : "Pengeluaran dihapus");
    } catch (error) {
      reportError(error, "Gagal menghapus transaksi");
    }
  }

  async function saveLimit(values: LimitValues) {
    if (upsertBudget.isPending) return;
    try {
      await upsertBudget.mutateAsync({ ...values, month, year });
      setLimitDialog(null);
      toast.success("Batas disimpan");
    } catch (error) {
      reportError(error, "Gagal menyimpan batas");
    }
  }

  async function saveGoal(values: GoalFormValues) {
    if (createGoal.isPending || updateGoal.isPending) return;
    try {
      const payload = {
        title: values.title,
        target_amount: values.target_amount,
        deadline: values.deadline,
        notes: values.notes,
      };
      if (goalDialog?.goal)
        await updateGoal.mutateAsync({
          id: goalDialog.goal.id,
          ...payload,
          ...(values.adjust_balance
            ? { current_amount: values.current_amount }
            : {}),
        });
      else
        await createGoal.mutateAsync({
          ...payload,
          current_amount: values.current_amount,
        });
      setGoalDialog(null);
      toast.success("Tabungan disimpan");
    } catch (error) {
      reportError(error, "Gagal menyimpan tabungan");
    }
  }

  async function confirmFund(amount: number, note: string) {
    if (!fundGoal || addFund.isPending) return;
    try {
      const updated = await addFund.mutateAsync({
        id: fundGoal.id,
        amount,
        note,
      });
      setFundGoal(null);
      toast.success(
        updated.is_achieved ? "Target tabungan tercapai!" : "Setoran tercatat",
      );
    } catch (error) {
      reportError(error, "Gagal menambah dana");
    }
  }

  const goalTotals = (goals.data ?? []).reduce(
    (t, g) => ({
      saved: t.saved + g.current_amount,
      target: t.target + g.target_amount,
    }),
    { saved: 0, target: 0 },
  );

  const headerAction =
    tab === "month" ? (
      <Button onClick={() => setTrxDialog({})}>
        <Plus size={16} />
        Catat transaksi
      </Button>
    ) : tab === "goals" ? (
      <Button onClick={() => setGoalDialog({})}>
        <Plus size={16} />
        Tabungan baru
      </Button>
    ) : undefined;

  return (
    <div className="w-full min-w-0 space-y-4">
      <PageHeader
        title="Keuangan"
        calendarDate={format(date, "yyyy-MM-01")}
        description="Catat uang masuk-keluar, jaga batas belanja, dan kumpulkan tabungan keluarga."
        action={headerAction}
      />

      <div
        className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-card p-1"
        role="tablist"
        aria-label="Menu keuangan"
      >
        {TABS.map((item, index) => (
          <button
            key={item.value}
            id={`finance-tab-${item.value}`}
            role="tab"
            aria-selected={tab === item.value}
            aria-controls={`finance-panel-${item.value}`}
            tabIndex={tab === item.value ? 0 : -1}
            onKeyDown={(event) => {
              let next = index;
              if (event.key === "ArrowRight") next = (index + 1) % TABS.length;
              else if (event.key === "ArrowLeft")
                next = (index + TABS.length - 1) % TABS.length;
              else if (event.key === "Home") next = 0;
              else if (event.key === "End") next = TABS.length - 1;
              else return;
              event.preventDefault();
              setTab(TABS[next].value);
              document
                .getElementById(`finance-tab-${TABS[next].value}`)
                ?.focus();
            }}
            onClick={() => setTab(item.value)}
            className={cn(
              "min-h-9 rounded-lg px-2 py-2 text-sm font-semibold transition-colors",
              tab === item.value
                ? "bg-primary-600 text-white"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section
        role="tabpanel"
        id={`finance-panel-${tab}`}
        aria-labelledby={`finance-tab-${tab}`}
      >
        {tab === "month" && (
          <div className="grid items-start gap-4 lg:grid-cols-5">
            <div className="min-w-0 space-y-4 lg:col-span-2">
              <MonthOverview
                period={period}
                income={income}
                spent={overview.spent}
                allocated={overview.allocated}
                loading={monthlyPending}
                error={monthlyError}
                onPrev={() => shiftMonth(-1)}
                onNext={() => shiftMonth(1)}
                onSetLimit={() => setLimitDialog({})}
                onAddIncome={() => setTrxDialog({ kind: "income" })}
                billsDue={
                  isCurrentMonth && billInfo
                    ? {
                        total: billInfo.dueTotal,
                        count: billInfo.dueCount,
                        overdue: billInfo.overdueCount,
                      }
                    : undefined
                }
              />
              {monthlyError && (
                <QueryError
                  retry={() => {
                    void budgets.refetch();
                    void summary.refetch();
                    void incomes.refetch();
                  }}
                />
              )}
              {monthlyPending ? (
                <Skeleton className="h-48 rounded-2xl" />
              ) : (
                !monthlyError && (
                  <LimitList
                    rows={rows}
                    onAdd={() => setLimitDialog({})}
                    onEdit={(row) =>
                      setLimitDialog({
                        budget: row.budget,
                        category: row.category,
                      })
                    }
                  />
                )
              )}
            </div>
            <div className="min-w-0 lg:col-span-3">
              {expenses.isPending || incomes.isPending ? (
                <Skeleton className="h-72 rounded-2xl" />
              ) : expenses.isError || incomes.isError ? (
                <QueryError
                  retry={() => {
                    void expenses.refetch();
                    void incomes.refetch();
                  }}
                />
              ) : (
                <TransactionList
                  transactions={mergeTransactions(expenses.data, incomes.data)}
                  today={today}
                  onAdd={() => setTrxDialog({})}
                  onOpen={(t) => {
                    if (t.kind === "expense" && t.source.bill_name) {
                      toast.info(
                        `Dicatat dari tagihan “${t.source.bill_name}”. Ubah atau batalkan lewat menu Tagihan.`,
                      );
                      return;
                    }
                    setTrxDialog(
                      t.kind === "income"
                        ? { income: t.source }
                        : { expense: t.source },
                    );
                  }}
                />
              )}
            </div>
          </div>
        )}

        {tab === "goals" &&
          (goals.isPending ? (
            <Skeleton className="h-40 rounded-2xl" />
          ) : goals.isError ? (
            <QueryError retry={() => void goals.refetch()} />
          ) : goals.data.length === 0 ? (
            <ContentState
              title="Mulai tabungan keluarga"
              description="Buat target dana darurat, pendidikan, umrah, atau liburan, lalu catat setiap setoran."
              illustration={
                <PiggyBank className="mx-auto h-9 w-9 text-primary-600" />
              }
              action={
                <Button onClick={() => setGoalDialog({})}>Tabungan baru</Button>
              }
            />
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-2xl border border-border bg-card px-4 py-3">
                <p className="text-sm text-muted-foreground">
                  Total terkumpul{" "}
                  <span className="font-semibold text-foreground tabular-nums">
                    {rupiah(goalTotals.saved)}
                  </span>{" "}
                  dari {rupiah(goalTotals.target)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {goals.data.length} tabungan ·{" "}
                  {goals.data.filter((g) => g.is_achieved).length} tercapai
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {goals.data.map((goal) => (
                  <GoalCard
                    key={goal.id}
                    goal={goal}
                    onEdit={(g) => setGoalDialog({ goal: g })}
                    onAddFund={setFundGoal}
                    onHistory={setHistoryGoal}
                  />
                ))}
              </div>
            </div>
          ))}

        {tab === "shopping" && (
          <ShoppingList onCheckout={(items) => setTrxDialog({ items })} />
        )}
      </section>

      {trxDialog && (
        <TransactionModal
          kind={trxDialog.kind}
          expense={trxDialog.expense}
          income={trxDialog.income}
          shoppingItems={trxDialog.items}
          extraCategories={categories}
          saving={trxSaving}
          deleting={trxDeleting}
          onClose={() => !trxSaving && setTrxDialog(null)}
          onSave={saveTransaction}
          onDelete={
            trxDialog.expense || trxDialog.income
              ? removeTransaction
              : undefined
          }
        />
      )}
      {limitDialog && (
        <LimitModal
          budget={limitDialog.budget}
          initialCategory={limitDialog.category}
          categories={categories}
          usedCategories={rows.filter((r) => r.budget).map((r) => r.category)}
          spent={(c) => rows.find((r) => r.category === c)?.spent ?? 0}
          period={period}
          pending={upsertBudget.isPending || deleteBudget.isPending}
          onClose={() => setLimitDialog(null)}
          onSave={saveLimit}
          onDelete={
            limitDialog.budget
              ? async () => {
                  if (
                    !window.confirm(
                      "Hapus batas kategori ini? Pengeluarannya tetap tersimpan.",
                    )
                  )
                    return;
                  try {
                    await deleteBudget.mutateAsync(limitDialog.budget!.id);
                    setLimitDialog(null);
                    toast.success("Batas dihapus");
                  } catch (error) {
                    reportError(error, "Gagal menghapus batas");
                  }
                }
              : undefined
          }
        />
      )}
      {goalDialog && (
        <GoalModal
          isOpen
          goal={goalDialog.goal}
          onClose={() => setGoalDialog(null)}
          onSave={saveGoal}
          isSaving={createGoal.isPending || updateGoal.isPending}
          isDeleting={deleteGoal.isPending}
          onDelete={
            goalDialog.goal
              ? async () => {
                  if (
                    !window.confirm("Hapus tabungan ini beserta riwayatnya?")
                  )
                    return;
                  try {
                    await deleteGoal.mutateAsync(goalDialog.goal!.id);
                    setGoalDialog(null);
                    toast.success("Tabungan dihapus");
                  } catch (error) {
                    reportError(error, "Gagal menghapus tabungan");
                  }
                }
              : undefined
          }
        />
      )}
      <AddFundModal
        goal={fundGoal}
        onClose={() => !addFund.isPending && setFundGoal(null)}
        onConfirm={confirmFund}
        isSaving={addFund.isPending}
      />
      {historyGoal && (
        <GoalHistoryModal
          goal={goals.data?.find((g) => g.id === historyGoal.id) ?? historyGoal}
          onClose={() => setHistoryGoal(null)}
        />
      )}
    </div>
  );
}
