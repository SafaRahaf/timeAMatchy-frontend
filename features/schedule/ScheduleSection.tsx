"use client";

import AvailabilityForm, {
  AvailabilityItem,
} from "@/components/AvailabilityForm";
import { api } from "@/lib/api";
import { formattedDate } from "@/lib/format";
import { buttonClass, quietButtonClass, SectionTitle } from "@/components/ui";

type Props = {
  availability: AvailabilityItem[];
  timeZone: string;
  token: string;
  busy: string;
  editor: AvailabilityItem | null | "new";
  onSetEditor: (editor: AvailabilityItem | null | "new") => void;
  onRunAction: (
    key: string,
    action: () => Promise<unknown>,
    success?: string,
  ) => Promise<void>;
  onSave: (value: {
    title: string;
    type: "available" | "occupied";
    hidden: boolean;
    startAt: string;
    endAt: string;
  }) => Promise<void>;
};

export default function ScheduleSection({
  availability,
  timeZone,
  token,
  busy,
  editor,
  onSetEditor,
  onRunAction,
  onSave,
}: Props) {
  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <SectionTitle
          kicker={`YOUR TIME ZONE · ${timeZone}`}
          title="My time"
          detail="Mark each slot available or occupied. Hidden slots stay private to you and never count toward shared times."
        />
        {editor !== "new" && !editor && (
          <button className={buttonClass} onClick={() => onSetEditor("new")}>
            + ADD FREE TIME
          </button>
        )}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_390px]">
        <div className="space-y-3">
          {availability.length === 0 && (
            <div className="panel border-dashed p-8 text-center">
              <p className="font-mono text-sm font-bold">
                NO FREE TIME ADDED YET
              </p>
              <p className="mt-2 text-sm text-neutral-500">
                Choose a date and time to get started.
              </p>
              <button
                className={`${buttonClass} mt-5`}
                onClick={() => onSetEditor("new")}
              >
                ADD MY FIRST SLOT
              </button>
            </div>
          )}
          {availability.map((item) => (
            <article
              key={item._id}
              className="panel flex flex-wrap items-center justify-between gap-4 p-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{item.title || "Free time"}</p>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.12em] ${item.type === "occupied" ? "bg-neutral-700 text-neutral-200" : "bg-neutral-100 text-neutral-900"}`}
                  >
                    {item.type === "occupied" ? "OCCUPIED" : "AVAILABLE"}
                  </span>
                  {item.hidden && (
                    <span className="rounded border border-neutral-600 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.12em] text-neutral-400">
                      HIDDEN
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-neutral-400">
                  {formattedDate(item.startAt, timeZone)}
                </p>
                <p className="text-xs text-neutral-500">
                  to {formattedDate(item.endAt, timeZone)}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  className={quietButtonClass}
                  onClick={() => onSetEditor(item)}
                >
                  EDIT
                </button>
                <button
                  disabled={busy === item._id}
                  className={quietButtonClass}
                  onClick={() =>
                    onRunAction(
                      item._id,
                      () =>
                        api(`/availability/${item._id}`, token, {
                          method: "DELETE",
                        }),
                      "Free-time slot removed.",
                    )
                  }
                >
                  REMOVE
                </button>
              </div>
            </article>
          ))}
        </div>
        {editor && (
          <AvailabilityForm
            key={editor === "new" ? "new" : editor._id}
            initial={editor === "new" ? null : editor}
            onSave={onSave}
            onCancel={() => onSetEditor(null)}
          />
        )}
      </div>
    </section>
  );
}
