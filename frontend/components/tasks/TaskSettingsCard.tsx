"use client";

import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { useTaskSettings, useUpdateTaskSettings } from "@/hooks/useTasks";
import { cn } from "@/lib/utils";

/** Pengaturan tugas keluarga: persetujuan orang tua untuk tugas anak (diubah admin). */
export function TaskSettingsCard({ canEdit }: { canEdit: boolean }) {
  const settings = useTaskSettings();
  const update = useUpdateTaskSettings();
  const checked = settings.data?.approval ?? true;
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="min-w-0">
        <label htmlFor="task-approval" className="block text-sm font-semibold">
          Cek dulu tugas anak
        </label>
        <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
          Saat anak mencentang tugasnya, orang tua menyetujui dulu sebelum poinnya dihitung.
          {!canEdit && " Hanya admin yang bisa mengubah."}
        </span>
      </span>
      {settings.isPending ? (
        <Skeleton className="h-6 w-11 rounded-full" />
      ) : (
        <button
          id="task-approval"
          type="button"
          role="switch"
          aria-checked={checked}
          disabled={!canEdit || update.isPending}
          onClick={() =>
            update.mutate(
              { approval: !checked },
              {
                onSuccess: (s) =>
                  toast.success(s.approval ? "Tugas anak akan dicek dulu" : "Tugas anak langsung dihitung"),
                onError: () => toast.error("Pengaturan belum tersimpan. Coba lagi."),
              },
            )
          }
          className={cn(
            "relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
            checked ? "bg-primary-600" : "bg-neutral-300 dark:bg-neutral-600",
          )}
        >
          <span
            className={cn(
              "inline-block h-5 w-5 rounded-full bg-white shadow transition-transform",
              checked ? "translate-x-[22px]" : "translate-x-0.5",
            )}
          />
        </button>
      )}
    </div>
  );
}
