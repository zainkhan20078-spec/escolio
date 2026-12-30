export interface CaptchaSolveResult {
  solved: boolean;
  level: 0 | 1 | 2 | 3;
  message: string;
}

export type CaptchaProvider = "recaptcha" | "hcaptcha" | "turnstile" | "generic";
export type CaptchaKind = "checkbox" | "challenge" | "badge" | "unknown";

export interface CaptchaFinding {
  element: HTMLElement;
  provider: CaptchaProvider;
  kind: CaptchaKind;
  label: string;
  visible: boolean;
}

export interface CaptchaWaitOptions {
  /** How long to wait for the user to solve the challenge manually. */
  waitTimeoutMs?: number;
  /** How often to re-check whether the challenge is gone. */
  pollIntervalMs?: number;
  /** Called when the user is asked to step in; wire this to the extension UI. */
  notifyManualRequired?: (message: string) => void;
}

interface Deps {
  hasResponse: () => boolean;
  detect: () => CaptchaFinding[];
  sleep: (ms: number) => Promise<void>;
  highlight: (finding: CaptchaFinding) => void;
}

const PROVIDER_DETECTORS: Array<{
  provider: CaptchaProvider;
  selectors: string[];
  kind: CaptchaKind;
  label: string;
}> = [
  {
    provider: "recaptcha",
    selectors: ["iframe[src*='recaptcha/api2/anchor']", ".g-recaptcha", ".g-recaptcha-badge"],
    kind: "checkbox",
    label: "reCAPTCHA",
  },
  {
    provider: "recaptcha",
    selectors: ["iframe[src*='recaptcha/api2/bframe']", "iframe[src*='recaptcha'][src*='bframe']"],
    kind: "challenge",
    label: "reCAPTCHA challenge",
  },
  {
    provider: "recaptcha",
    selectors: [".g-recaptcha-badge", "iframe[src*='recaptcha/releases']"],
    kind: "badge",
    label: "reCAPTCHA badge",
  },
  {
    provider: "hcaptcha",
    selectors: ["iframe[src*='hcaptcha.com']", ".h-captcha", "[data-hcaptcha-widget-id]"],
    kind: "checkbox",
    label: "hCaptcha",
  },
  {
    provider: "turnstile",
    selectors: ["iframe[src*='challenges.cloudflare.com']", ".cf-turnstile"],
    kind: "checkbox",
    label: "Cloudflare Turnstile",
  },
  {
    provider: "generic",
    selectors: ["iframe[title*='captcha' i]", "[id*='captcha' i]", "[class*='captcha' i]"],
    kind: "unknown",
    label: "CAPTCHA",
  },
];

const KIND_PRIORITY: Record<CaptchaKind, number> = {
  checkbox: 0,
  challenge: 1,
  unknown: 2,
  badge: 3,
};

function isVisible(element: HTMLElement): boolean {
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return false;
  }

  const style = window.getComputedStyle(element);
  return style.visibility !== "hidden" && style.display !== "none" && style.opacity !== "0";
}

function classifyElement(element: HTMLElement): CaptchaFinding {
  const source =
    `${element.tagName} ${element.getAttribute("src") ?? ""} ${element.id} ${element.className}`.toLowerCase();

  for (const detector of PROVIDER_DETECTORS) {
    if (!detector.selectors.some((selector) => element.matches(selector))) {
      continue;
    }

    let kind = detector.kind;
    if (detector.provider === "recaptcha" && source.includes("bframe")) {
      kind = "challenge";
    } else if (detector.provider === "recaptcha" && source.includes("badge")) {
      kind = "badge";
    } else if (detector.provider === "recaptcha" && source.includes("anchor")) {
      kind = "checkbox";
    }

    return {
      element,
      provider: detector.provider,
      kind,
      label: detector.label,
      visible: isVisible(element),
    };
  }

  return {
    element,
    provider: "generic",
    kind: "unknown",
    label: "CAPTCHA",
    visible: isVisible(element),
  };
}

export function detectCaptchaFindings(): CaptchaFinding[] {
  if (typeof document === "undefined") {
    return [];
  }

  const selector = PROVIDER_DETECTORS.flatMap((detector) => detector.selectors).join(", ");
  const elements = Array.from(document.querySelectorAll<HTMLElement>(selector));

  const findings: CaptchaFinding[] = [];
  const seen = new Set<HTMLElement>();
  for (const element of elements) {
    if (seen.has(element)) {
      continue;
    }
    seen.add(element);
    findings.push(classifyElement(element));
  }

  return findings.sort((a, b) => KIND_PRIORITY[a.kind] - KIND_PRIORITY[b.kind]);
}

export function addWatchModeHighlight(finding: CaptchaFinding): void {
  const { element } = finding;
  if (element.dataset.captchaHighlight === "true") {
    return;
  }

  element.dataset.captchaHighlight = "true";
  element.dataset.captchaPreviousOutline = element.style.outline;
  element.style.outline = "3px solid #ef4444";
  element.scrollIntoView({ behavior: "smooth", block: "center" });
}

export function clearCaptchaHighlight(element: HTMLElement): void {
  if (element.dataset.captchaHighlight !== "true") {
    return;
  }

  element.style.outline = element.dataset.captchaPreviousOutline ?? "";
  delete element.dataset.captchaHighlight;
  delete element.dataset.captchaPreviousOutline;
}

// Providers write their token here once the challenge is passed. The widget itself stays on the page.
const RESPONSE_FIELDS = "[name='g-recaptcha-response'], [name='h-captcha-response'], [name='cf-turnstile-response']";

function hasCaptchaResponse(): boolean {
  return Array.from(document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(RESPONSE_FIELDS)).some(
    (field) => field.value.trim().length > 0,
  );
}

/**
 * Hands a CAPTCHA to the user and waits for them.
 *
 * Nothing here answers a challenge. The widget is highlighted, the user is notified, and the
 * outcome is reported as solved only when the provider has issued a response or no visible
 * challenge is left on the page.
 */
export async function solveCaptchaWithFallback(
  options: CaptchaWaitOptions = {},
  deps: Deps = {
    detect: detectCaptchaFindings,
    hasResponse: hasCaptchaResponse,
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    highlight: addWatchModeHighlight,
  },
): Promise<CaptchaSolveResult> {
  const waitTimeoutMs = options.waitTimeoutMs ?? 120_000;
  const pollIntervalMs = options.pollIntervalMs ?? 2_000;
  const deadline = Date.now() + waitTimeoutMs;
  // Badges only announce background checks, and hidden widgets ask nothing of the user.
  const findOpen = () => deps.detect().find((finding) => finding.visible && finding.kind !== "badge");

  let target = findOpen();
  if (!target || deps.hasResponse()) {
    return { solved: true, level: 0, message: "No CAPTCHA needs an answer." };
  }

  deps.highlight(target);

  const message = `${target.label} detected. Please solve it in the page; the agent will continue once it is done.`;

  options.notifyManualRequired?.(message);
  if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
    void chrome.runtime.sendMessage({
      type: "CAPTCHA_MANUAL_REQUIRED",
      payload: { message, provider: target.provider, kind: target.kind },
    });
  }

  while (Date.now() < deadline) {
    await deps.sleep(Math.min(pollIntervalMs, Math.max(0, deadline - Date.now())));

    const open = findOpen();
    if (!open || deps.hasResponse()) {
      clearCaptchaHighlight(target.element);
      return { solved: true, level: 2, message: `${target.label} solved by you.` };
    }

    if (open.element !== target.element) {
      clearCaptchaHighlight(target.element);
      target = open;
      deps.highlight(target);
    }
  }

  clearCaptchaHighlight(target.element);
  return { solved: false, level: 3, message: `Timed out waiting for you to solve ${target.label}.` };
}
