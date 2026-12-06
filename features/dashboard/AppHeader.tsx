"use client";

import type { Dashboard, Tab } from "@/types";
import { quietButtonClass } from "@/components/ui";

const tabs: Array<{ id: Tab; label: string }> = [
  { id: "home", label: "OVERVIEW" },
  { id: "schedule", label: "MY TIME" },
  { id: "people", label: "PEOPLE" },
  { id: "groups", label: "GROUPS" }
];

type Props = {
  dashboard: Dashboard;
  activeTab: Tab;
  pendingCount: number;
  onSelectTab: (tab: Tab) => void;
  onSignOut: () => void;
};

export default function AppHeader({ dashboard, activeTab, pendingCount, onSelectTab, onSignOut }: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-neutral-800 bg-neutral-950/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-7">
        <a href="#" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center border border-neutral-300 font-mono font-black">T.</span>
          <span className="font-mono text-xs font-bold tracking-[0.15em]">TIMEBRIDGE</span>
        </a>
        <nav className="hidden items-center gap-1 md:flex">
          {tabs.map(({ id, label }) => (
            <button key={id} onClick={() => onSelectTab(id)} className={`rounded px-3 py-2 font-mono text-[10px] font-bold tracking-[0.12em] transition ${activeTab === id ? "bg-neutral-800 text-white" : "text-neutral-500 hover:text-neutral-200"}`}>
              {label}
              {id === "home" && pendingCount > 0 && <span className="ml-1.5 rounded bg-neutral-100 px-1 text-neutral-950">{pendingCount}</span>}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="max-w-40 truncate text-xs font-bold">{dashboard.user.displayName}</p>
            <p className="text-[10px] text-neutral-500">@{dashboard.user.username}</p>
          </div>
          <button onClick={onSignOut} className={quietButtonClass}>SIGN OUT</button>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-t border-neutral-900 px-4 py-2 md:hidden">
        {tabs.map(({ id, label }) => (
          <button key={id} onClick={() => onSelectTab(id)} className={`shrink-0 rounded px-3 py-2 font-mono text-[10px] font-bold tracking-wider ${activeTab === id ? "bg-neutral-800 text-white" : "text-neutral-500"}`}>
            {label}{id === "home" && pendingCount > 0 ? ` · ${pendingCount}` : ""}
          </button>
        ))}
      </nav>
    </header>
  );
}
