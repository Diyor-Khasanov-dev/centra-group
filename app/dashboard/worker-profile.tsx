"use client";

import { UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function WorkerProfile({ name, label }: { name: string; label: string }) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false);
    }

    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  return (
    <div className="profile-disclosure" ref={container}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          setOpen(false);
        }
      }}>
      <button className="topbar-profile" type="button" aria-label={label} title={label}
        aria-expanded={open} aria-controls="worker-profile-name" onClick={() => setOpen(!open)}>
        <UserRound size={19} aria-hidden="true" />
      </button>
      <div className="profile-popover" id="worker-profile-name" hidden={!open}>{name}</div>
    </div>
  );
}
