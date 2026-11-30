"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export function WorkerDialog({ title, closeLabel, closeUrl, triggerId, children }: {
  title: string;
  closeLabel: string;
  closeUrl: string;
  triggerId: string;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      requestAnimationFrame(() => {
        const current = new URL(window.location.href);
        if (current.pathname === "/dashboard/workers" && !current.searchParams.has("worker")) {
          (document.getElementById(triggerId) ?? document.getElementById("worker-trigger-new"))
            ?.focus({ preventScroll: true });
        }
      });
    };
  }, [triggerId]);

  function close() {
    router.replace(closeUrl, { scroll: false });
  }

  return (
    <dialog ref={dialogRef} className="worker-dialog" aria-labelledby="worker-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}>
      <div className="worker-dialog-header">
        <h2 id="worker-dialog-title">{title}</h2>
        <button type="button" className="dialog-close" aria-label={closeLabel} onClick={close}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="worker-dialog-body">{children}</div>
    </dialog>
  );
}
