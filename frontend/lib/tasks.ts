import { dateKey, localDateKey } from "./dashboard";
import type { Task } from "@/types";

const isAdult = (role?: string) => role === "admin" || role === "member";

/** Membuat, mengubah, menghapus dan menyetujui tugas: hanya orang dewasa. */
export const canManageTasks = isAdult;

/** Anak hanya boleh mencentang tugas untuknya atau yang belum dibagikan. */
export function canCompleteTask(
  task: Pick<Task, "assigned_to">,
  role?: string,
  memberId?: string,
) {
  if (isAdult(role)) return true;
  if (role !== "child") return false;
  return task.assigned_to === null || task.assigned_to === memberId;
}

// ─── Tanggal (selalu kalender WIB) ───────────────────────────────────────────

function addDays(key: string, days: number) {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Senin dan Minggu pekan berjalan (WIB). */
export function weekBounds(now = new Date()) {
  const today = localDateKey(now);
  const weekday = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7;
  return { today, start: addDays(today, -weekday), end: addDays(today, 6 - weekday) };
}

function completedKey(task: Task) {
  return task.completed_at ? localDateKey(new Date(task.completed_at)) : null;
}

// ─── Filter & pengelompokan ──────────────────────────────────────────────────

export type TaskScope = "mine" | "all" | "unassigned";

export function filterTasks(
  tasks: Task[],
  filters: { search: string; scope: TaskScope; memberId?: string },
) {
  const query = filters.search.trim().toLocaleLowerCase("id-ID");
  return tasks.filter((task) => {
    if (
      query &&
      !`${task.title} ${task.description ?? ""}`
        .toLocaleLowerCase("id-ID")
        .includes(query)
    )
      return false;
    switch (filters.scope) {
      case "mine":
        return task.assigned_to === filters.memberId;
      case "unassigned":
        return task.assigned_to === null;
    }
    return true;
  });
}

export const TASK_SECTIONS = [
  { key: "overdue", title: "Terlambat" },
  { key: "today", title: "Hari ini" },
  { key: "week", title: "Minggu ini" },
  { key: "later", title: "Nanti" },
  { key: "unscheduled", title: "Tanpa tenggat" },
] as const;
export type TaskSectionKey = (typeof TASK_SECTIONS)[number]["key"];

/**
 * Tugas aktif dikelompokkan menurut tenggat; tugas selesai hanya yang
 * diselesaikan pekan ini (yang menunggu dicek selalu ikut).
 */
export function groupTasks(tasks: Task[], now = new Date()) {
  const { today, start, end } = weekBounds(now);
  const groups: Record<TaskSectionKey | "done", Task[]> = {
    overdue: [],
    today: [],
    week: [],
    later: [],
    unscheduled: [],
    done: [],
  };
  for (const task of tasks) {
    if (task.status === "done") {
      const done = completedKey(task);
      if (task.needs_approval || (done !== null && done >= start)) groups.done.push(task);
      continue;
    }
    const due = dateKey(task.due_date);
    if (due === null) groups.unscheduled.push(task);
    else if (due < today) groups.overdue.push(task);
    else if (due === today) groups.today.push(task);
    else if (due <= end) groups.week.push(task);
    else groups.later.push(task);
  }
  const byDue = (a: Task, b: Task) =>
    (dateKey(a.due_date) ?? "").localeCompare(dateKey(b.due_date) ?? "") ||
    a.title.localeCompare(b.title, "id-ID");
  for (const key of ["overdue", "today", "week", "later"] as const) groups[key].sort(byDue);
  groups.unscheduled.sort((a, b) => a.title.localeCompare(b.title, "id-ID"));
  // Menunggu dicek di atas, lalu yang terbaru selesai.
  groups.done.sort(
    (a, b) =>
      Number(!!b.needs_approval) - Number(!!a.needs_approval) ||
      (b.completed_at ?? "").localeCompare(a.completed_at ?? ""),
  );
  return groups;
}

/** Progres pekan ini: selesai pekan ini dibanding semua yang jatuh tempo s.d. akhir pekan. */
export function weekProgress(tasks: Task[], now = new Date()) {
  const { start, end } = weekBounds(now);
  let done = 0;
  let open = 0;
  for (const task of tasks) {
    if (task.status === "done") {
      const key = completedKey(task);
      if (key !== null && key >= start && key <= end) done++;
      continue;
    }
    const due = dateKey(task.due_date);
    if (due !== null && due <= end) open++;
  }
  return { done, total: done + open };
}

export function taskOverview(tasks: Task[], now = new Date()) {
  const groups = groupTasks(tasks, now);
  return {
    overdue: groups.overdue.length,
    today: groups.today.length,
    review: groups.done.filter((t) => t.needs_approval).length,
  };
}

// ─── Pengulangan ─────────────────────────────────────────────────────────────

export type RepeatKind = "none" | "daily" | "weekly" | "monthly";
export interface RepeatForm {
  kind: RepeatKind;
  weekdays: number[]; // 1 = Senin … 7 = Minggu
  monthDay: number;
}

export const WEEKDAYS = [
  { value: 1, short: "Sen", long: "Senin" },
  { value: 2, short: "Sel", long: "Selasa" },
  { value: 3, short: "Rab", long: "Rabu" },
  { value: 4, short: "Kam", long: "Kamis" },
  { value: 5, short: "Jum", long: "Jumat" },
  { value: 6, short: "Sab", long: "Sabtu" },
  { value: 7, short: "Min", long: "Minggu" },
] as const;

/** Hari ISO (1 = Senin) dari tanggal YYYY-MM-DD. */
export function isoWeekday(key: string) {
  return ((new Date(`${key}T12:00:00Z`).getUTCDay() + 6) % 7) + 1;
}

export function parseRepeat(rule: string | null | undefined, fallbackDate: string): RepeatForm {
  const base: RepeatForm = {
    kind: "none",
    weekdays: [isoWeekday(fallbackDate)],
    monthDay: Number(fallbackDate.slice(8, 10)) || 1,
  };
  const [kind, arg = ""] = (rule ?? "").trim().split(":");
  if (kind === "daily") return { ...base, kind: "daily" };
  if (kind === "weekly") {
    const days = arg
      .split(",")
      .map(Number)
      .filter((d) => d >= 1 && d <= 7);
    return { ...base, kind: "weekly", weekdays: days.length ? days : base.weekdays };
  }
  if (kind === "monthly") {
    const day = Number(arg);
    return { ...base, kind: "monthly", monthDay: day >= 1 && day <= 31 ? day : base.monthDay };
  }
  return base;
}

export function buildRepeat(form: RepeatForm) {
  switch (form.kind) {
    case "daily":
      return "daily";
    case "weekly":
      return form.weekdays.length
        ? `weekly:${Array.from(new Set(form.weekdays)).sort((a, b) => a - b).join(",")}`
        : "";
    case "monthly":
      return `monthly:${form.monthDay}`;
  }
  return "";
}

export function describeRepeat(rule: string | null | undefined) {
  const [kind, arg = ""] = (rule ?? "").trim().split(":");
  if (kind === "daily") return "Setiap hari";
  if (kind === "weekly") {
    const days = arg.split(",").map(Number).sort((a, b) => a - b);
    if (days.join() === "1,2,3,4,5") return "Setiap hari kerja";
    if (days.join() === "6,7") return "Setiap akhir pekan";
    if (days.length === 7) return "Setiap hari";
    const names = WEEKDAYS.filter((d) => days.includes(d.value)).map((d) =>
      days.length > 2 ? d.short : d.long,
    );
    return `Setiap ${names.join(", ")}`;
  }
  if (kind === "monthly") return `Setiap tanggal ${arg}`;
  return "";
}
