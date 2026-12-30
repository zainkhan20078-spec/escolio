export interface ConfirmOptions {
  title: string;
  body?: string;
  confirmLabel: string;
  tone?: "default" | "danger";
}

export interface PromptOptions {
  title: string;
  label: string;
  initialValue?: string;
  confirmLabel: string;
}

export interface NoticeOptions {
  title: string;
  body?: string;
}

export type DialogRequest =
  | { kind: "confirm"; options: ConfirmOptions; resolve: (confirmed: boolean) => void }
  | { kind: "prompt"; options: PromptOptions; resolve: (value: string | null) => void }
  | { kind: "notice"; options: NoticeOptions; resolve: () => void };

// Set by <DialogHost />. Without one, the browser's own dialogs are used.
let host: ((request: DialogRequest) => void) | null = null;

export function registerDialogHost(show: (request: DialogRequest) => void): () => void {
  host = show;
  return () => {
    if (host === show) host = null;
  };
}

export async function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  const show = host;
  if (!show) return window.confirm([options.title, options.body].filter(Boolean).join("\n\n"));
  return new Promise((resolve) => show({ kind: "confirm", options, resolve }));
}

export async function promptDialog(options: PromptOptions): Promise<string | null> {
  const show = host;
  if (!show) return window.prompt(options.title, options.initialValue);
  return new Promise((resolve) => show({ kind: "prompt", options, resolve }));
}

export async function noticeDialog(options: NoticeOptions): Promise<void> {
  const show = host;
  if (!show) {
    window.alert([options.title, options.body].filter(Boolean).join("\n\n"));
    return;
  }
  return new Promise((resolve) => show({ kind: "notice", options, resolve }));
}
