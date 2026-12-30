import { useCallback, useRef, useState } from "react";

export interface Status {
  id: number;
  text: string;
  failed: boolean;
}

export type Report = (text: string) => void;

export function useStatus() {
  const [status, setStatus] = useState<Status | null>(null);
  // The id changes on every report, so a repeated message is shown again.
  const nextId = useRef(0);

  const report = useCallback<Report>((text) => setStatus({ id: ++nextId.current, text, failed: false }), []);
  const reportError = useCallback<Report>((text) => setStatus({ id: ++nextId.current, text, failed: true }), []);

  return { status, report, reportError };
}

export function errorText(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}
