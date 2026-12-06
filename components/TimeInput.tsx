"use client";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

export default function TimeInput({ label, value, onChange }: Props) {
  const [rawHour = "09", minute = "00"] = value.split(":");
  const hour24 = Number(rawHour);
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = String(hour24 % 12 || 12).padStart(2, "0");

  function update(hour: string, mins: string, ampm: string) {
    let hours = Number(hour) % 12;
    if (ampm === "PM") hours += 12;
    onChange(`${String(hours).padStart(2, "0")}:${mins}`);
  }

  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-xs font-bold uppercase tracking-[0.14em] text-neutral-400">
        {label}
      </span>
      <span className="flex items-center gap-1 rounded border border-neutral-700 bg-neutral-950 p-1.5 focus-within:border-neutral-300">
        <select
          aria-label={`${label} hour`}
          className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-white outline-none"
          value={hour12}
          onChange={(event) => update(event.target.value, minute, period)}
        >
          {Array.from({ length: 12 }, (_, index) =>
            String(index + 1).padStart(2, "0")
          ).map((hour) => (
            <option key={hour} value={hour}>
              {hour}
            </option>
          ))}
        </select>
        <span className="text-neutral-500">:</span>
        <select
          aria-label={`${label} minute`}
          className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-white outline-none"
          value={minute}
          onChange={(event) => update(hour12, event.target.value, period)}
        >
          {Array.from({ length: 60 }, (_, index) =>
            String(index).padStart(2, "0")
          ).map((mins) => (
            <option key={mins} value={mins}>
              {mins}
            </option>
          ))}
        </select>
        <select
          aria-label={`${label} AM or PM`}
          className="rounded bg-neutral-800 px-2 py-2 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-neutral-300"
          value={period}
          onChange={(event) => update(hour12, minute, event.target.value)}
        >
          <option value="AM">AM</option>
          <option value="PM">PM</option>
        </select>
      </span>
    </label>
  );
}
