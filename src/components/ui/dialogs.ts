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

export async function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return window.confirm([options.title, options.body].filter(Boolean).join("\n\n"));
}

export async function promptDialog(options: PromptOptions): Promise<string | null> {
  return window.prompt(options.title, options.initialValue);
}

export async function noticeDialog(options: NoticeOptions): Promise<void> {
  window.alert([options.title, options.body].filter(Boolean).join("\n\n"));
}
