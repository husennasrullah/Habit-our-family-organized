"use client";

import { useEffect, useState } from "react";
import { X, Trash2, Loader2, Repeat, Star, UserRound } from "lucide-react";
import { ModalFrame } from "@/components/shared/ModalFrame";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { dateKey, localDateKey } from "@/lib/dashboard";
import {
  WEEKDAYS,
  buildRepeat,
  describeRepeat,
  parseRepeat,
  type RepeatForm,
  type RepeatKind,
} from "@/lib/tasks";
import type { Task, FamilyMember } from "@/types";

export interface TaskFormValues {
  title: string;
  description: string;
  assigned_to: string | null;
  points: number;
  due_date: string | null;
  recurrence_rule: string;
  is_recurring: boolean;
}

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (values: TaskFormValues) => void;
  onDelete?: () => void;
  task?: Task | null;
  members: FamilyMember[];
  isSaving?: boolean;
  isDeleting?: boolean;
  membersUnavailable?: boolean;
}

const POINT_PRESETS = [0, 5, 10, 20];
const REPEAT_OPTIONS: { kind: RepeatKind; label: string }[] = [
  { kind: "none", label: "Sekali" },
  { kind: "daily", label: "Harian" },
  { kind: "weekly", label: "Mingguan" },
  { kind: "monthly", label: "Bulanan" },
];

function addDays(key: string, days: number) {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function TaskModal(props: TaskModalProps) {
  if (!props.isOpen) return null;
  // key: form direset setiap kali dibuka untuk tugas lain.
  return <TaskForm key={props.task?.id ?? "new"} {...props} />;
}

function TaskForm({
  onClose,
  onSave,
  onDelete,
  task,
  members,
  isSaving,
  isDeleting,
  membersUnavailable,
}: TaskModalProps) {
  const today = localDateKey(new Date());
  const tomorrow = addDays(today, 1);
  const isEditing = !!task;
  const busy = !!isSaving || !!isDeleting;
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [assignee, setAssignee] = useState<string | null>(task?.assigned_to ?? null);
  const [points, setPoints] = useState(String(task?.points ?? 0));
  const [due, setDue] = useState(dateKey(task?.due_date) ?? "");
  const [repeat, setRepeat] = useState<RepeatForm>(() =>
    parseRepeat(task?.recurrence_rule, dateKey(task?.due_date) ?? today),
  );
  const [error, setError] = useState<{ field: string; message: string } | null>(null);

  // Tugas berulang selalu punya tanggal mulai.
  useEffect(() => {
    if (repeat.kind !== "none" && !due) setDue(today);
  }, [repeat.kind, due, today]);

  const close = () => !busy && onClose();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = title.trim();
    if (!name) return setError({ field: "title", message: "Judul wajib diisi" });
    const value = Number(points || 0);
    if (!Number.isInteger(value) || value < 0 || value > 1000)
      return setError({ field: "points", message: "Poin 0–1000, bilangan bulat" });
    if (repeat.kind === "weekly" && repeat.weekdays.length === 0)
      return setError({ field: "repeat", message: "Pilih minimal satu hari" });
    setError(null);
    const rule = buildRepeat(repeat);
    onSave({
      title: name,
      description: description.trim(),
      assigned_to: assignee,
      points: value,
      due_date: due || null,
      recurrence_rule: rule,
      is_recurring: rule !== "",
    });
  };

  const assigneeMissing = !!assignee && !members.some((m) => m.id === assignee);
  const rule = buildRepeat(repeat);

  return (
    <ModalFrame
      className="task-dialog fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      onClose={close}
    >
      <div className="absolute inset-0 bg-black/40" onClick={close} />
      <div className="task-sheet relative z-10 flex w-full flex-col bg-card shadow-xl sm:max-w-md">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold">{isEditing ? "Ubah tugas" : "Tugas baru"}</h2>
          <button onClick={close} className="task-icon-button" aria-label="Tutup">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form id="task-form" onSubmit={submit} className="flex-1 overflow-y-auto px-5 py-4">
          <fieldset disabled={busy} className="space-y-5">
            <div>
              <label htmlFor="task-title" className="task-field-label">
                Apa yang perlu dikerjakan?
              </label>
              <input
                id="task-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="mis. Cuci piring setelah makan malam"
                aria-invalid={error?.field === "title"}
                className="task-input"
                autoFocus={!isEditing}
              />
              {error?.field === "title" && <p role="alert" className="task-error">{error.message}</p>}
              <textarea
                aria-label="Catatan"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="Catatan (opsional)"
                className="task-input mt-2 resize-none"
              />
            </div>

            <div>
              <p className="task-field-label">
                <UserRound size={13} /> Untuk siapa
              </p>
              {membersUnavailable ? (
                <p className="text-xs text-muted-foreground">
                  Daftar anggota belum tersedia. Penanggung jawab tetap dipertahankan.
                </p>
              ) : (
                <div className="task-chip-row" role="radiogroup" aria-label="Untuk siapa">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={assignee === null}
                    onClick={() => setAssignee(null)}
                    className="task-chip"
                  >
                    Siapa saja
                  </button>
                  {members.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={assignee === m.id}
                      onClick={() => setAssignee(m.id)}
                      className="task-chip has-avatar"
                    >
                      <span className="task-avatar is-chip" aria-hidden="true">
                        <MemberAvatar member={m} size={24} />
                      </span>
                      {m.name.split(" ")[0]}
                    </button>
                  ))}
                  {assigneeMissing && (
                    <button type="button" role="radio" aria-checked className="task-chip">
                      Anggota sebelumnya
                    </button>
                  )}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="task-due" className="task-field-label">
                Tenggat
              </label>
              <div className="task-chip-row">
                {[
                  { label: "Hari ini", value: today },
                  { label: "Besok", value: tomorrow },
                ].map((o) => (
                  <button
                    key={o.label}
                    type="button"
                    aria-pressed={due === o.value}
                    onClick={() => setDue(o.value)}
                    className="task-chip"
                  >
                    {o.label}
                  </button>
                ))}
                {repeat.kind === "none" && (
                  <button
                    type="button"
                    aria-pressed={due === ""}
                    onClick={() => setDue("")}
                    className="task-chip"
                  >
                    Tanpa tenggat
                  </button>
                )}
                <input
                  id="task-due"
                  type="date"
                  value={due}
                  onChange={(e) => setDue(e.target.value)}
                  className="task-input task-date"
                  aria-label="Pilih tanggal tenggat"
                />
              </div>
            </div>

            <div>
              <p className="task-field-label">
                <Repeat size={13} /> Ulangi
              </p>
              <div className="task-segment" role="radiogroup" aria-label="Ulangi">
                {REPEAT_OPTIONS.map((o) => (
                  <button
                    key={o.kind}
                    type="button"
                    role="radio"
                    aria-checked={repeat.kind === o.kind}
                    onClick={() =>
                      setRepeat((r) => ({
                        ...r,
                        kind: o.kind,
                        ...(due && o.kind === "monthly" ? { monthDay: Number(due.slice(8, 10)) } : {}),
                      }))
                    }
                  >
                    {o.label}
                  </button>
                ))}
              </div>
              {repeat.kind === "weekly" && (
                <div className="task-weekdays" role="group" aria-label="Hari">
                  {WEEKDAYS.map((d) => {
                    const on = repeat.weekdays.includes(d.value);
                    return (
                      <button
                        key={d.value}
                        type="button"
                        aria-pressed={on}
                        aria-label={d.long}
                        onClick={() =>
                          setRepeat((r) => ({
                            ...r,
                            weekdays: on
                              ? r.weekdays.filter((x) => x !== d.value)
                              : [...r.weekdays, d.value],
                          }))
                        }
                      >
                        {d.short}
                      </button>
                    );
                  })}
                </div>
              )}
              {repeat.kind === "monthly" && (
                <label className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                  Setiap tanggal
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={repeat.monthDay}
                    onChange={(e) =>
                      setRepeat((r) => ({
                        ...r,
                        monthDay: Math.min(31, Math.max(1, Number(e.target.value) || 1)),
                      }))
                    }
                    className="task-input w-20"
                  />
                </label>
              )}
              {error?.field === "repeat" && <p role="alert" className="task-error">{error.message}</p>}
              {rule && (
                <p className="task-hint">
                  {describeRepeat(rule)}. Tugas berikutnya muncul otomatis setelah yang ini dicentang.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="task-points" className="task-field-label">
                <Star size={13} /> Poin apresiasi
              </label>
              <div className="task-chip-row">
                {POINT_PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={Number(points) === p}
                    onClick={() => setPoints(String(p))}
                    className="task-chip"
                  >
                    {p === 0 ? "Tanpa poin" : `${p}`}
                  </button>
                ))}
                <input
                  id="task-points"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={1000}
                  value={points}
                  onChange={(e) => setPoints(e.target.value)}
                  aria-invalid={error?.field === "points"}
                  className="task-input w-20"
                />
              </div>
              {error?.field === "points" && <p role="alert" className="task-error">{error.message}</p>}
            </div>
          </fieldset>
        </form>

        <div className="flex items-center justify-between gap-2 border-t border-border px-5 py-3">
          {isEditing && onDelete ? (
            <button
              type="button"
              onClick={onDelete}
              disabled={busy}
              className="task-delete-button"
            >
              {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Hapus
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={close}>
              Batal
            </Button>
            <Button type="submit" form="task-form" disabled={busy} className={cn("bg-primary-500 hover:bg-primary-600")}>
              {isSaving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              {isEditing ? "Simpan" : "Tambah"}
            </Button>
          </div>
        </div>
      </div>
    </ModalFrame>
  );
}
