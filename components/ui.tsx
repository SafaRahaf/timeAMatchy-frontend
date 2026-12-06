import type { Person } from "@/types";

export const buttonClass = "pixel-button inline-flex items-center justify-center gap-2";
export const quietButtonClass =
  "inline-flex items-center justify-center rounded border border-neutral-700 px-3 py-2 text-xs font-bold tracking-wide text-neutral-300 transition hover:border-neutral-400 hover:text-white disabled:opacity-40";

export function SectionTitle({
  kicker,
  title,
  detail
}: {
  kicker: string;
  title: string;
  detail?: string;
}) {
  return (
    <div className="mb-5">
      <p className="font-mono text-[10px] font-bold tracking-[0.22em] text-neutral-500">
        {kicker}
      </p>
      <h2 className="mt-1 text-xl font-black tracking-tight">{title}</h2>
      {detail && <p className="mt-1 text-sm text-neutral-400">{detail}</p>}
    </div>
  );
}

export function PersonLine({
  person
}: {
  person: Pick<Person, "displayName" | "username" | "role">;
}) {
  return (
    <div className="min-w-0">
      <p className="truncate font-semibold">{person.displayName}</p>
      <p className="truncate text-xs text-neutral-500">
        @{person.username} · {person.role}
      </p>
    </div>
  );
}
