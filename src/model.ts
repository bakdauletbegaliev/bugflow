export const statuses = {
  inbox: "Inbox",
  doing: "In progress",
  review: "In review",
  done: "Done",
} as const;
export type Status = keyof typeof statuses;
export const statusIds = Object.keys(statuses) as Status[];
export const priorities = ["High", "Medium", "Low"] as const;
export const areas = ["Interface", "Platform", "Data"] as const;
export type Priority = (typeof priorities)[number];
export type Area = (typeof areas)[number];
export type Draft = {
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  area: Area;
};
export type Ticket = Draft & {
  id: string;
  createdAt: number;
  updatedAt: number;
};
export const blankDraft = (status: Status): Draft => ({
  title: "",
  description: "",
  status,
  priority: "Medium",
  area: "Interface",
});
export const ticketRef = (id: string) =>
  "BF-" + id.split("-")[0].slice(0, 6).toUpperCase();

const examples: [string, string, string, Status, Priority, Area][] = [
  [
    "108",
    "Restore focus after closing a dialog",
    "Return keyboard focus to the button that opened the dialog.",
    "inbox",
    "High",
    "Interface",
  ],
  [
    "107",
    "Preserve line breaks in release notes",
    "Keep paragraph breaks when a note is pasted into the editor.",
    "inbox",
    "Low",
    "Data",
  ],
  [
    "106",
    "Keep filters after a page refresh",
    "Save the selected filter and restore it when the board opens again.",
    "doing",
    "Medium",
    "Interface",
  ],
  [
    "105",
    "Handle an empty server response",
    "Show a recovery message if a response has no content.",
    "doing",
    "High",
    "Platform",
  ],
  [
    "104",
    "Align labels on small screens",
    "Check the field labels at narrow widths and allow them to wrap.",
    "review",
    "Low",
    "Interface",
  ],
  [
    "103",
    "Prevent duplicate submissions",
    "Disable the submit control while the first save is pending.",
    "done",
    "Medium",
    "Platform",
  ],
  [
    "102",
    "Show the empty search state",
    "Explain that no issues match and offer a way to clear the search.",
    "done",
    "Low",
    "Data",
  ],
];
export function seedTickets(): Ticket[] {
  const now = Date.now();
  return examples.map(
    ([id, title, description, status, priority, area], i) => ({
      id,
      title,
      description,
      status,
      priority,
      area,
      createdAt: now - i * 3600000,
      updatedAt: now - i * 3600000,
    }),
  );
}
export function validDraft(value: Draft) {
  return (
    typeof value.title === "string" &&
    !!value.title.trim() &&
    value.title.length <= 120 &&
    typeof value.description === "string" &&
    value.description.length <= 4000 &&
    statusIds.includes(value.status) &&
    priorities.includes(value.priority) &&
    areas.includes(value.area)
  );
}
export function difference(original: Ticket, next: Draft): Partial<Draft> {
  const changed: Partial<Draft> = {};
  if (original.title !== next.title) changed.title = next.title;
  if (original.description !== next.description)
    changed.description = next.description;
  if (original.status !== next.status) changed.status = next.status;
  if (original.priority !== next.priority) changed.priority = next.priority;
  if (original.area !== next.area) changed.area = next.area;
  return changed;
}
