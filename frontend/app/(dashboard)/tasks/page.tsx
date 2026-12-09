"use client";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Plus, Search, X, PartyPopper } from "lucide-react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { useCalendarContext } from "@/hooks/useCalendarContext";
import { useQuickAction } from "@/hooks/useQuickAction";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryError } from "@/components/shared/QueryError";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskCard } from "@/components/tasks/TaskCard";
import { TaskModal, type TaskFormValues } from "@/components/tasks/TaskModal";
import { Leaderboard } from "@/components/tasks/Leaderboard";
import {
  useTasks,
  useLeaderboard,
  useCreateTask,
  useUpdateTask,
  useCompleteTask,
  useReopenTask,
  useApproveTask,
  useDeleteTask,
} from "@/hooks/useTasks";
import { useFamilyMembers } from "@/hooks/useFamilyMembers";
import { useAuthStore } from "@/stores/authStore";
import {
  TASK_SECTIONS,
  canCompleteTask,
  canManageTasks,
  filterTasks,
  groupTasks,
  weekProgress,
  type TaskScope,
} from "@/lib/tasks";
import { cn } from "@/lib/utils";
import type { Task } from "@/types";

function errorMessage(error: unknown) {
  return isAxiosError(error) && typeof error.response?.data?.message === "string"
    ? error.response.data.message
    : "Perubahan belum tersimpan. Coba lagi.";
}

export default function TasksPage() {
  const context = useCalendarContext();
  const user = useAuthStore((s) => s.user);
  const manage = canManageTasks(user?.role);
  const [dialog, setDialog] = useState<{ task?: Task } | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [scope, setScope] = useState<TaskScope | null>(null);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  useQuickAction({ task: () => setDialog({}) }, manage);

  const tasksQuery = useTasks(),
    leaderboard = useLeaderboard(),
    membersQuery = useFamilyMembers();
  const create = useCreateTask(),
    update = useUpdateTask(),
    complete = useCompleteTask(),
    reopen = useReopenTask(),
    approve = useApproveTask(),
    remove = useDeleteTask();
  const members = membersQuery.data ?? [];
  const tasks = useMemo(() => tasksQuery.data ?? [], [tasksQuery.data]);
  const unavailable = membersQuery.isPending || membersQuery.isError;

  // Anak langsung melihat tugasnya sendiri; orang dewasa melihat semua.
  const activeScope: TaskScope = scope ?? (manage ? "all" : "mine");

  // Dibuka dari kalender: pastikan tugasnya terlihat.
  useEffect(() => {
    const target = tasksQuery.data?.find((t) => t.id === context.record);
    if (!target) return;
    setScope("all");
    setSearch("");
    if (target.status === "done") setShowDone(true);
  }, [context.record, tasksQuery.data]);

  const scoped = filterTasks(tasks, { search: "", scope: activeScope, memberId: user?.id });
  const visible = search ? filterTasks(scoped, { search, scope: "all" }) : scoped;
  const groups = groupTasks(visible);
  const progress = weekProgress(scoped);
  const awaiting = tasks.filter((t) => t.status === "done" && t.needs_approval);
  // Orang tua selalu melihat semua yang menunggu dicek, apa pun filternya.
  const review = manage ? groupTasks(awaiting).done : [];
  const finished = manage ? groups.done.filter((t) => !t.needs_approval) : groups.done;
  const openCount = TASK_SECTIONS.reduce((n, s) => n + groups[s.key].length, 0);
  const pending =
    create.isPending || update.isPending || remove.isPending || reopen.isPending || approve.isPending;

  const scopes: { key: TaskScope; label: string }[] = [
    { key: "mine", label: "Tugasku" },
    { key: "all", label: "Semua" },
    { key: "unassigned", label: "Siapa saja" },
  ];

  async function save(values: TaskFormValues) {
    if (pending) return;
    try {
      const payload = {
        ...values,
        assigned_to: unavailable ? (dialog?.task?.assigned_to ?? null) : values.assigned_to,
      };
      if (dialog?.task) await update.mutateAsync({ id: dialog.task.id, ...payload });
      else await create.mutateAsync(payload);
      setDialog(null);
      toast.success(dialog?.task ? "Tugas diperbarui" : "Tugas ditambahkan");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  async function run(task: Task, action: () => Promise<unknown>) {
    if (busyId || pending) return;
    setBusyId(task.id);
    try {
      await action();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  const toggle = (task: Task) =>
    run(task, async () => {
      if (task.status === "done") {
        await reopen.mutateAsync(task.id);
        toast.success("Tugas dibuka lagi");
        return;
      }
      const result = await complete.mutateAsync(task.id);
      const next = task.is_recurring ? " Jadwal berikutnya sudah disiapkan." : "";
      if (result?.needs_approval) toast.success(`Mantap! Tinggal dicek orang tua ya.${next}`);
      else toast.success(`Tugas selesai. Terima kasih sudah membantu!${next}`);
    });

  const approveTask = (task: Task) =>
    run(task, async () => {
      await approve.mutateAsync(task.id);
      toast.success(task.points > 0 ? `Disetujui. +${task.points} poin!` : "Disetujui");
    });

  const rejectTask = (task: Task) =>
    run(task, async () => {
      await reopen.mutateAsync(task.id);
      toast.success("Dikembalikan ke daftar tugas");
    });

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      if (dialog?.task?.id === deleting.id) setDialog(null);
      toast.success("Tugas dihapus");
      setDeleting(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  const card = (task: Task) => (
    <TaskCard
      key={task.id}
      task={task}
      members={members}
      canComplete={canCompleteTask(task, user?.role, user?.id)}
      canManage={manage}
      onToggle={(t) => void toggle(t)}
      onEdit={(t) => setDialog({ task: t })}
      onDelete={(t) => setDeleting(t)}
      onApprove={(t) => void approveTask(t)}
      onReject={(t) => void rejectTask(t)}
      isBusy={!!busyId || pending}
      isWorking={busyId === task.id}
    />
  );

  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="task-page w-full min-w-0 space-y-4">
      <PageHeader
        title="Tugas"
        description="Sedikit bantuan dari setiap orang, lebih banyak waktu bersama."
        action={
          manage && (
            <button onClick={() => setDialog({})} className="task-add-button">
              <Plus size={16} />
              Tambah tugas
            </button>
          )
        }
      />

      <div className="task-workspace">
        <div className="min-w-0 space-y-4">
          <section className="task-hero" aria-label="Progres pekan ini">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="task-hero-label">
                  {activeScope === "mine" ? "Tugasku pekan ini" : "Pekan ini"}
                </p>
                {tasksQuery.isPending ? (
                  <Skeleton className="mt-1 h-7 w-32" />
                ) : (
                  <p className="task-hero-value">
                    {progress.done}
                    <span> dari {progress.total} beres</span>
                  </p>
                )}
              </div>
              <div className="task-hero-badges">
                {groups.overdue.length > 0 && (
                  <span className="is-overdue">{groups.overdue.length} terlambat</span>
                )}
                {groups.today.length > 0 && <span>{groups.today.length} hari ini</span>}
              </div>
            </div>
            <div
              className="task-hero-bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              aria-label="Persentase tugas selesai pekan ini"
            >
              <span style={{ width: `${pct}%` }} />
            </div>
          </section>

          <div className="task-scope-bar">
            {searchOpen ? (
              <label className="task-search">
                <Search size={16} className="shrink-0 text-muted-foreground" />
                <span className="sr-only">Cari tugas</span>
                <input
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari tugas…"
                />
                <button
                  type="button"
                  aria-label="Tutup pencarian"
                  onClick={() => {
                    setSearch("");
                    setSearchOpen(false);
                  }}
                >
                  <X size={16} />
                </button>
              </label>
            ) : (
              <>
                <div className="task-scope" role="tablist" aria-label="Tampilkan tugas">
                  {scopes.map((s) => (
                    <button
                      key={s.key}
                      role="tab"
                      aria-selected={activeScope === s.key}
                      onClick={() => setScope(s.key)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="task-search-toggle"
                  aria-label="Cari tugas"
                  onClick={() => setSearchOpen(true)}
                >
                  <Search size={17} />
                </button>
              </>
            )}
          </div>

          {membersQuery.isError && (
            <div className="task-inline-error" role="alert">
              Daftar anggota belum bisa dimuat.
              <button onClick={() => void membersQuery.refetch()}>Coba lagi</button>
            </div>
          )}

          {tasksQuery.isError ? (
            <QueryError retry={() => void tasksQuery.refetch()} />
          ) : tasksQuery.isPending ? (
            <div className="space-y-2">
              <Skeleton className="h-16 rounded-2xl" />
              <Skeleton className="h-16 rounded-2xl" />
              <Skeleton className="h-16 rounded-2xl" />
            </div>
          ) : (
            <div className="space-y-5">
              {review.length > 0 && (
                <section className="task-section is-review">
                  <h2 className="task-section-title">
                    Perlu dicek <span>{review.length}</span>
                  </h2>
                  <div className="task-list">{review.map(card)}</div>
                </section>
              )}

              {openCount === 0 ? (
                <div className="task-empty">
                  <PartyPopper size={22} className="text-amber-500" />
                  <p className="font-semibold text-foreground">
                    {search
                      ? "Tidak ada tugas yang cocok."
                      : activeScope === "mine"
                        ? "Tidak ada tugas untukmu. Santai dulu!"
                        : "Semua tugas beres."}
                  </p>
                  {manage && !search && (
                    <button onClick={() => setDialog({})} className="task-empty-action">
                      <Plus size={14} /> Tambah tugas
                    </button>
                  )}
                </div>
              ) : (
                TASK_SECTIONS.filter((s) => groups[s.key].length > 0).map((s) => (
                  <section key={s.key} className={cn("task-section", `is-${s.key}`)}>
                    <h2 className="task-section-title">
                      {s.title} <span>{groups[s.key].length}</span>
                    </h2>
                    <div className="task-list">{groups[s.key].map(card)}</div>
                  </section>
                ))
              )}

              {finished.length > 0 && (
                <section className="task-section is-done">
                  <button
                    type="button"
                    className="task-done-toggle"
                    aria-expanded={showDone}
                    onClick={() => setShowDone((v) => !v)}
                  >
                    Selesai pekan ini <span>{finished.length}</span>
                    <ChevronDown size={16} className={cn("ml-auto transition-transform", showDone && "rotate-180")} />
                  </button>
                  {showDone && <div className="task-list">{finished.map(card)}</div>}
                </section>
              )}
            </div>
          )}
        </div>

        <Leaderboard
          entries={leaderboard.data ?? []}
          members={members}
          isLoading={leaderboard.isPending}
          isError={leaderboard.isError}
          onRetry={() => void leaderboard.refetch()}
        />
      </div>

      <TaskModal
        isOpen={!!dialog}
        onClose={() => !pending && setDialog(null)}
        onSave={save}
        onDelete={dialog?.task ? () => setDeleting(dialog.task!) : undefined}
        task={dialog?.task}
        members={members}
        membersUnavailable={unavailable}
        isSaving={create.isPending || update.isPending}
        isDeleting={remove.isPending}
      />
      {deleting && (
        <ConfirmDialog
          title={`Hapus "${deleting.title}"?`}
          description={
            deleting.is_recurring
              ? "Tugas berulang ini berhenti: jadwal berikutnya tidak dibuat lagi."
              : "Tugas akan hilang dari daftar keluarga."
          }
          busy={remove.isPending}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
