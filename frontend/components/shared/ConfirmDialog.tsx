"use client";

import { Loader2 } from "lucide-react";
import { ModalFrame } from "@/components/shared/ModalFrame";
import { Button } from "@/components/ui/button";

/** Konfirmasi singkat sebelum aksi yang tidak bisa dibatalkan (pengganti window.confirm). */
export function ConfirmDialog({
  title,
  description,
  confirmLabel = "Hapus",
  busy,
  onConfirm,
  onCancel,
}: {
  title: string;
  description?: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancel = () => !busy && onCancel();
  return (
    <ModalFrame
      className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center"
      onClose={cancel}
    >
      <div className="absolute inset-0 bg-black/40" onClick={cancel} />
      <div className="relative z-10 w-full max-w-sm rounded-2xl bg-card p-5 shadow-xl">
        <h2 className="text-base font-semibold">{title}</h2>
        {description && (
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={cancel} disabled={busy}>
            Batal
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="bg-red-600 text-white hover:bg-red-700"
          >
            {busy && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            {confirmLabel}
          </Button>
        </div>
      </div>
    </ModalFrame>
  );
}
