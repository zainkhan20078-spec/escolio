import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { Status } from "../../hooks/useStatus";

const VISIBLE_MS = 6000;

/** Failures stay until dismissed; other messages leave on their own. */
export function Toast({ status }: { status: Status | null }) {
  const [dismissedId, setDismissedId] = useState(0);
  const visible = status && status.id !== dismissedId ? status : null;

  useEffect(() => {
    if (!status || status.failed) return;
    const timer = window.setTimeout(() => setDismissedId(status.id), VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [status]);

  return (
    <div className="toast-region" role="status">
      {visible && (
        <div className={visible.failed ? "toast toast--failed" : "toast"}>
          <span>{visible.text}</span>
          <button
            type="button"
            className="btn btn--quiet btn--icon"
            aria-label="Dismiss message"
            title="Dismiss message"
            onClick={() => setDismissedId(visible.id)}
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>
      )}
    </div>
  );
}
