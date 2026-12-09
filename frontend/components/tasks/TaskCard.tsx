"use client";

import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import {
  Check,
  Loader2,
  Pencil,
  Repeat,
  Star,
  Trash2,
  CalendarDays,
  RotateCcw,
  Hourglass,
  X,
} from "lucide-react";
import { ActionMenu } from "@/components/shared/ActionMenu";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { calendarHref } from "@/lib/calendarSources";
import { dateKey, localDateKey } from "@/lib/dashboard";
import { describeRepeat } from "@/lib/tasks";
import { cn } from "@/lib/utils";
import type { Task, FamilyMember } from "@/types";

interface TaskCardProps {
  task: Task;
  members: FamilyMember[];
  canComplete: boolean;
  canManage: boolean;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onApprove: (task: Task) => void;
  onReject: (task: Task) => void;
  isBusy?: boolean;
  isWorking?: boolean;
}

function dueText(due: string, today: string) {
  if (due === today) return "Hari ini";
  const tomorrow = new Date(`${today}T12:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  if (due === tomorrow.toISOString().slice(0, 10)) return "Besok";
  return format(new Date(`${due}T12:00:00`), "EEE, d MMM", { locale: id });
}

export function TaskCard({
  task,
  members,
  canComplete,
  canManage,
  onToggle,
  onEdit,
  onDelete,
  onApprove,
  onReject,
  isBusy,
  isWorking,
}: TaskCardProps) {
  const due = dateKey(task.due_date);
  const today = localDateKey(new Date());
  const done = task.status === "done";
  const waiting = done && !!task.needs_approval;
  const overdue = !done && due !== null && due < today;
  const member = members.find((m) => m.id === task.assigned_to);
  const repeat = describeRepeat(task.recurrence_rule);
  const router = useRouter();

  return (
    <article
      data-calendar-record={task.id}
      className={cn("task-row", done && "is-done", overdue && "is-overdue", waiting && "is-waiting")}
    >
      <button
        type="button"
        onClick={() => onToggle(task)}
        disabled={isBusy || !canComplete}
        aria-label={done ? `Batalkan selesai: ${task.title}` : `Selesaikan ${task.title}`}
        aria-pressed={done}
        className="task-check-hit"
        title={canComplete ? undefined : "Hanya untuk yang ditugaskan"}
      >
        <span className="task-check">
          {isWorking ? (
            <Loader2 size={13} className="animate-spin" />
          ) : waiting ? (
            <Hourglass size={12} />
          ) : done ? (
            <Check size={13} strokeWidth={3} />
          ) : null}
        </span>
      </button>

      <div className="min-w-0 flex-1">
        {canManage ? (
          <button type="button" disabled={isBusy} onClick={() => onEdit(task)} className="task-title">
            {task.title}
          </button>
        ) : (
          <p className="task-title">{task.title}</p>
        )}
        {task.description && !done && <p className="task-description">{task.description}</p>}
        <div className="task-meta">
          <span className="task-person">
            {member ? (
              <>
                <span className="task-avatar" aria-hidden="true">
                  <MemberAvatar member={member} size={18} />
                </span>
                {member.name.split(" ")[0]}
              </>
            ) : (
              <span className="text-muted-foreground">
                {task.assigned_to ? "Anggota keluarga" : "Siapa saja"}
              </span>
            )}
          </span>
          {due && !done && (
            <span className={cn("task-due", overdue && "is-overdue", due === today && "is-today")}>
              {overdue ? `Terlambat · ${dueText(due, today)}` : dueText(due, today)}
            </span>
          )}
          {repeat && (
            <span className="task-tag" title={repeat}>
              <Repeat size={11} />
              {repeat}
            </span>
          )}
          {task.points > 0 && (
            <span className="task-points">
              <Star size={11} />
              {task.points}
            </span>
          )}
          {waiting && <span className="task-waiting">Menunggu dicek</span>}
        </div>
        {waiting && canManage && (
          <div className="task-review-actions">
            <button type="button" disabled={isBusy} onClick={() => onApprove(task)} className="is-approve">
              <Check size={14} /> Setujui
            </button>
            <button type="button" disabled={isBusy} onClick={() => onReject(task)}>
              <X size={14} /> Belum beres
            </button>
          </div>
        )}
      </div>

      {canManage && (
        <ActionMenu
          label={`Aksi untuk ${task.title}`}
          items={[
            { label: "Ubah", icon: Pencil, onSelect: () => onEdit(task) },
            {
              label: "Buka lagi",
              icon: RotateCcw,
              onSelect: () => onToggle(task),
              hidden: !done,
            },
            {
              label: "Lihat di kalender",
              icon: CalendarDays,
              onSelect: () => router.push(calendarHref(due!, "task")),
              hidden: !due,
            },
            { label: "Hapus", icon: Trash2, onSelect: () => onDelete(task), danger: true },
          ]}
        />
      )}
    </article>
  );
}
