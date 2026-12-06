"use client";

import { FormEvent, useState } from "react";
import TimeInput from "./TimeInput";

export type SlotType = "available" | "occupied";

export type AvailabilityItem = {
  _id: string;
  title: string;
  type: SlotType;
  hidden: boolean;
  startAt: string;
  endAt: string;
};

type Props = {
  initial?: AvailabilityItem | null;
  onSave: (value: {
    title: string;
    type: SlotType;
    hidden: boolean;
    startAt: string;
    endAt: string;
  }) => Promise<void>;
  onCancel: () => void;
};

function localParts(value?: string) {
  const date = value ? new Date(value) : new Date();
  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000,
  ).toISOString();
  return { date: local.slice(0, 10), time: local.slice(11, 16) };
}

const typeOptions: Array<{ value: SlotType; label: string; help: string }> = [
  { value: "available", label: "AVAILABLE", help: "I'm free to meet." },
  { value: "occupied", label: "OCCUPIED", help: "I'm busy (e.g. work)." },
];

export default function AvailabilityForm({ initial, onSave, onCancel }: Props) {
  const initialStart = localParts(initial?.startAt);
  const initialEnd = localParts(
    initial?.endAt || new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  );
  const [title, setTitle] = useState(initial?.title || "");
  const [type, setType] = useState<SlotType>(
    initial?.type === "occupied" ? "occupied" : "available",
  );
  const [hidden, setHidden] = useState<boolean>(initial?.hidden ?? false);
  const [startDate, setStartDate] = useState(initialStart.date);
  const [startTime, setStartTime] = useState(initialStart.time || "09:00");
  const [endDate, setEndDate] = useState(initialEnd.date);
  const [endTime, setEndTime] = useState(initialEnd.time || "10:00");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const startAt = new Date(`${startDate}T${startTime}:00`);
    const endAt = new Date(`${endDate}T${endTime}:00`);
    if (
      !Number.isFinite(startAt.getTime()) ||
      !Number.isFinite(endAt.getTime())
    ) {
      setError("Choose a valid date and time.");
      return;
    }
    if (endAt <= startAt) {
      setError(
        "End time must be after start time. For overnight availability, choose the next day as the end date.",
      );
      return;
    }
    setSaving(true);
    try {
      await onSave({
        title: title.trim() || "Free time",
        type,
        hidden,
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
      });
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save your availability.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="space-y-4 rounded border border-neutral-700 bg-neutral-900 p-4"
      onSubmit={submit}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-mono text-sm font-bold">
          {initial ? "EDIT YOUR TIME" : "ADD YOUR TIME"}
        </h3>
        <button
          type="button"
          className="text-xs text-neutral-400 hover:text-white"
          onClick={onCancel}
        >
          CANCEL
        </button>
      </div>
      <label className="block">
        <span className="mb-2 block text-xs font-bold uppercase tracking-[0.14em] text-neutral-400">
          What for?
        </span>
        <input
          className="field"
          maxLength={60}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Study session, meeting, work block..."
          value={title}
        />
      </label>
      <div>
        <span className="mb-2 block text-xs font-bold uppercase tracking-[0.14em] text-neutral-400">
          Is this time available or occupied?
        </span>
        <div className="grid grid-cols-2 gap-2">
          {typeOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={type === option.value}
              onClick={() => setType(option.value)}
              className={`rounded border px-3 py-2 text-left transition ${
                type === option.value
                  ? "border-neutral-200 bg-neutral-100 text-neutral-900"
                  : "border-neutral-700 text-neutral-300 hover:border-neutral-500"
              }`}
            >
              <span className="block font-mono text-[11px] font-bold tracking-[0.12em]">
                {option.label}
              </span>
              <span
                className={`mt-0.5 block text-[10px] ${type === option.value ? "text-neutral-600" : "text-neutral-500"}`}
              >
                {option.help}
              </span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-neutral-500">
          Only available slots count toward shared times.
        </p>
      </div>
      <label className="flex items-start gap-2 rounded border border-neutral-800 bg-neutral-950 p-3">
        <input
          type="checkbox"
          checked={hidden}
          onChange={(event) => setHidden(event.target.checked)}
          className="mt-0.5 h-4 w-4 accent-neutral-200"
        />
        <span className="text-xs leading-relaxed text-neutral-300">
          Only visible to me
          <span className="mt-0.5 block text-neutral-500">
            Hide this slot from connections and groups. It won&apos;t count
            toward shared times.
          </span>
        </span>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-xs font-bold uppercase tracking-[0.14em] text-neutral-400">
            Start date
          </span>
          <input
            required
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className="field"
          />
        </label>
        <TimeInput
          label="Start time"
          value={startTime}
          onChange={setStartTime}
        />
        <label className="block">
          <span className="mb-2 block text-xs font-bold uppercase tracking-[0.14em] text-neutral-400">
            End date
          </span>
          <input
            required
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            className="field"
          />
        </label>
        <TimeInput label="End time" value={endTime} onChange={setEndTime} />
      </div>
      {error && (
        <p
          role="alert"
          className="rounded border border-neutral-600 bg-neutral-800 px-3 py-2 text-sm text-neutral-100"
        >
          {error}
        </p>
      )}
      <p className="text-xs leading-relaxed text-neutral-500">
        Choose dates as well as times. An end date on the following day lets you
        add an overnight slot.
      </p>
      <button
        disabled={saving}
        className="pixel-button w-full disabled:cursor-wait disabled:opacity-50"
      >
        {saving ? "SAVING..." : "SAVE TIME"}
      </button>
    </form>
  );
}
