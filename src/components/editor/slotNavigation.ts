/** Keyboard movement between the fields of one equation, following what is on screen. */
import { isCaretAtBoundary } from "../mathEditorDom";

function slotsAround(current: HTMLElement): HTMLElement[] {
  return Array.from(current.closest(".eq")?.querySelectorAll<HTMLElement>(".eq-slot") ?? []);
}

export function getAdjacentSlot(current: HTMLElement, step: 1 | -1): HTMLElement | null {
  const slots = slotsAround(current);
  return slots[slots.indexOf(current) + step] ?? null;
}

export function getClosestSlot(current: HTMLElement, direction: "up" | "down"): HTMLElement | null {
  const from = current.getBoundingClientRect();
  const fromX = from.left + from.width / 2;
  const fromY = from.top + from.height / 2;
  let best: { element: HTMLElement; score: number } | null = null;

  for (const element of slotsAround(current)) {
    if (element === current) continue;
    const rect = element.getBoundingClientRect();
    const dy = rect.top + rect.height / 2 - fromY;
    const distance = direction === "up" ? -dy : dy;
    if (distance <= 4) continue;
    const score = distance + Math.abs(rect.left + rect.width / 2 - fromX) * 1.6;
    if (!best || score < best.score) best = { element, score };
  }
  return best?.element ?? null;
}

export function isCaretAtEdge(element: HTMLElement, edge: "start" | "end"): boolean {
  return (element.textContent ?? "") === "" || isCaretAtBoundary(element, edge);
}
