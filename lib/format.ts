import type { Connection, Slot } from "@/types";

export function formattedDate(value: string, timeZone: string) {
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone
  }).format(new Date(value));
}

export function displayInterval(slot: Slot, timeZone: string) {
  const date = new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone
  }).format(new Date(slot.startAt));
  const time = new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
    timeZone
  });
  return `${date} · ${time.format(new Date(slot.startAt))} – ${time.format(new Date(slot.endAt))}`;
}

export function otherPerson(connection: Connection, userId: string) {
  return connection.requester._id === userId ? connection.recipient : connection.requester;
}

export function personalInviteLink(origin: string, code: string) {
  return `${origin}/?connect=${encodeURIComponent(code)}`;
}

export function groupInviteLink(origin: string, code: string) {
  return `${origin}/?join=${encodeURIComponent(code)}`;
}
