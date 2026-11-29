import { seedTickets, validDraft, type Draft, type Ticket } from "./model";

export const boardKey = "bugflow:local-board:v1";

export function readLocal(): Ticket[] {
  const raw = localStorage.getItem(boardKey);
  if (raw === null) {
    const initial = seedTickets();
    localStorage.setItem(boardKey, JSON.stringify(initial));
    return initial;
  }
  const items: unknown = JSON.parse(raw);
  if (
    !Array.isArray(items) ||
    !items.every(
      (v) =>
        v &&
        typeof v.id === "string" &&
        Number.isFinite(v.createdAt) &&
        Number.isFinite(v.updatedAt) &&
        validDraft(v),
    )
  ) {
    throw new Error("The saved board could not be read.");
  }
  return items;
}

export async function changeLocal(
  id: string | null,
  change: Partial<Draft> | null,
) {
  function apply() {
    const items = readLocal();
    const now = Date.now();
    if (id === null) {
      if (!change || !validDraft(change as Draft))
        throw new Error("Check the issue fields.");
      items.push({
        ...(change as Draft),
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
      });
    } else {
      const index = items.findIndex((item) => item.id === id);
      if (index < 0) throw new Error("This issue has already been removed.");
      if (!change) items.splice(index, 1);
      else {
        const updated = { ...items[index], ...change, updatedAt: now };
        if (!validDraft(updated)) throw new Error("Check the issue fields.");
        items[index] = updated;
      }
    }
    localStorage.setItem(boardKey, JSON.stringify(items));
    return items;
  }
  return navigator.locks ? navigator.locks.request(boardKey, apply) : apply();
}
