"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export function RouteDialog({ title, closeLabel, closeUrl, triggerId, fallbackTriggerId, queryParam, children }: {
  title: string;
  closeLabel: string;
  closeUrl: string;
  triggerId: string;
  fallbackTriggerId: string;
  queryParam: string;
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
        if (current.pathname === closeUrl.split("?")[0] && !current.searchParams.has(queryParam)) {
          (document.getElementById(triggerId) ?? document.getElementById(fallbackTriggerId))
            ?.focus({ preventScroll: true });
        }
      });
    };
  }, [closeUrl, fallbackTriggerId, queryParam, triggerId]);

  function close() {
    router.replace(closeUrl, { scroll: false });
  }

  return (
    <dialog ref={dialogRef} className="route-dialog" aria-labelledby="route-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}>
      <div className="route-dialog-header">
        <h2 id="route-dialog-title">{title}</h2>
        <button type="button" className="dialog-close" aria-label={closeLabel} onClick={close}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="route-dialog-body">{children}</div>
    </dialog>
  );
}
