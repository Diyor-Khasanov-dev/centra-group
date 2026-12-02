"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function ApprovalBadge({ id, label, endpoint = "/api/approval-count" }: { id: string; label: string; endpoint?: string }) {
  const [count, setCount] = useState(0);
  const path = usePathname();
  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal });
        if (response.ok && !controller.signal.aborted) setCount((await response.json()).count);
      } catch {
        // A later poll can recover from a transient network error.
      }
    }

    void refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [endpoint, path]);

  return count > 0 ? <span className="approval-badge" id={id}>
    <span className="sr-only">{label} </span>{count > 99 ? "99+" : count}
  </span> : null;
}
