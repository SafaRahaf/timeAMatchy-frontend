"use client";

import { api } from "@/lib/api";
import { displayInterval, personalInviteLink } from "@/lib/format";
import { buttonClass, PersonLine, quietButtonClass, SectionTitle } from "@/components/ui";
import type { Dashboard, Tab } from "@/types";

type Props = {
  dashboard: Dashboard;
  token: string;
  busy: string;
  onRunAction: (key: string, action: () => Promise<unknown>, success?: string) => Promise<void>;
  onCopyText: (value: string, label: string) => Promise<void>;
  onSelectTab: (tab: Tab) => void;
  onAddAvailability: () => void;
};

export default function OverviewSection({
  dashboard,
  token,
  busy,
  onRunAction,
  onCopyText,
  onSelectTab,
  onAddAvailability
}: Props) {
  const timezone = dashboard.user.timeZone || "UTC";
  const shareLink = typeof window !== "undefined"
    ? personalInviteLink(window.location.origin, dashboard.user.shareCode)
    : "";

  return (
    <>
      <section className="mb-8 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-neutral-500">YOUR SHARED-TIME HQ</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Hey, {dashboard.user.displayName.split(" ")[0]}.</h1>
          <p className="mt-2 text-sm text-neutral-400">A little overlap can make a big difference. Let&apos;s find yours.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={buttonClass} onClick={onAddAvailability}>+ ADD FREE TIME</button>
          <button className={quietButtonClass} onClick={() => onSelectTab("people")}>+ CONNECT</button>
        </div>
      </section>

      <div className="mb-7 grid gap-3 sm:grid-cols-3">
        {[
          { number: dashboard.availability.length, label: "FREE-TIME SLOTS", action: () => onSelectTab("schedule") },
          { number: dashboard.connections.length, label: "PEOPLE CONNECTED", action: () => onSelectTab("people") },
          { number: dashboard.groups.length, label: "GROUPS YOU'RE IN", action: () => onSelectTab("groups") }
        ].map((stat) => (
          <button key={stat.label} onClick={stat.action} className="group border border-neutral-800 bg-neutral-900 p-4 text-left transition hover:border-neutral-600">
            <p className="font-mono text-3xl font-black">{stat.number.toString().padStart(2, "0")}</p>
            <p className="mt-1 font-mono text-[9px] font-bold tracking-[0.16em] text-neutral-500 group-hover:text-neutral-300">{stat.label}</p>
          </button>
        ))}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_0.9fr]">
        <section className="panel p-5 sm:p-6">
          <SectionTitle kicker="YOUR NEXT STEP" title="Find time together" detail="Start with the moments that work for you." />
          <div className="grid gap-3 sm:grid-cols-2">
            <button className="action-tile text-left" onClick={onAddAvailability}>
              <span className="font-mono text-xs text-neutral-500">01 / YOUR CALENDAR</span>
              <span className="mt-3 block text-base font-bold">Add when you&apos;re free</span>
              <span className="mt-1 block text-xs leading-5 text-neutral-500">Pick an exact date, start, and end time.</span>
            </button>
            <button className="action-tile text-left" onClick={() => onSelectTab("people")}>
              <span className="font-mono text-xs text-neutral-500">02 / YOUR PEOPLE</span>
              <span className="mt-3 block text-base font-bold">Connect by invite code</span>
              <span className="mt-1 block text-xs leading-5 text-neutral-500">Only the person you invite can find you.</span>
            </button>
          </div>
        </section>
        <section className="panel p-5 sm:p-6">
          <SectionTitle kicker="YOUR INVITE" title="Your personal code" detail="Share this with someone to connect." />
          <div className="flex flex-wrap items-center justify-between gap-3 border border-neutral-800 bg-neutral-950 p-3">
            <span className="font-mono text-xl font-black tracking-[0.18em]">{dashboard.user.shareCode}</span>
            <button onClick={() => onCopyText(shareLink, "Invite link")} className={quietButtonClass}>COPY INVITE LINK</button>
          </div>
          <p className="mt-3 text-xs leading-5 text-neutral-500">People send you a request with this code. You decide whether to accept or reject it.</p>
        </section>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <section className="panel p-5 sm:p-6">
          <SectionTitle kicker="NEEDS YOUR REPLY" title="Connection requests" detail="People you accept will appear in your connections." />
          {dashboard.incomingConnections.length === 0 ? (
            <p className="border border-dashed border-neutral-800 p-4 text-sm text-neutral-500">No connection requests waiting right now.</p>
          ) : (
            <div className="space-y-2">
              {dashboard.incomingConnections.map((item) => (
                <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 border border-neutral-800 bg-neutral-950 p-3">
                  <PersonLine person={item.requester} />
                  <div className="flex gap-2">
                    <button disabled={busy === item._id} onClick={() => onRunAction(item._id, () => api(`/connections/${item._id}`, token, { method: "PATCH", body: JSON.stringify({ decision: "accepted" }) }), "You're connected.")} className={buttonClass}>ACCEPT</button>
                    <button disabled={busy === item._id} onClick={() => onRunAction(item._id, () => api(`/connections/${item._id}`, token, { method: "PATCH", body: JSON.stringify({ decision: "rejected" }) }), "Request declined.")} className={quietButtonClass}>REJECT</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="panel p-5 sm:p-6">
          <SectionTitle kicker="TIME PROPOSALS" title="Someone suggested a time" detail="Accept or decline each suggestion." />
          {dashboard.incomingTimeRequests.length === 0 ? (
            <p className="border border-dashed border-neutral-800 p-4 text-sm text-neutral-500">No time suggestions waiting for you.</p>
          ) : (
            <div className="space-y-2">
              {dashboard.incomingTimeRequests.map((item) => (
                <div key={item._id} className="border border-neutral-800 bg-neutral-950 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      {item.from && <PersonLine person={item.from} />}
                      <p className="mt-2 text-sm font-semibold">{displayInterval(item, timezone)}</p>
                      {item.kind === "reschedule" && (
                        <p className="mt-1 text-xs text-neutral-300">
                          Accepting moves your selected free-time slot to this time.
                        </p>
                      )}
                      {item.note && <p className="mt-1 text-xs text-neutral-500">{item.note}</p>}
                    </div>
                    <div className="flex gap-2">
                      <button disabled={busy === item._id} onClick={() => onRunAction(item._id, () => api(`/time-requests/${item._id}`, token, { method: "PATCH", body: JSON.stringify({ decision: "accepted" }) }), item.kind === "reschedule" ? "Schedule updated and request accepted." : "Time suggestion accepted.")} className={buttonClass}>{item.kind === "reschedule" ? "ACCEPT & MOVE TIME" : "ACCEPT"}</button>
                      <button disabled={busy === item._id} onClick={() => onRunAction(item._id, () => api(`/time-requests/${item._id}`, token, { method: "PATCH", body: JSON.stringify({ decision: "rejected" }) }), "Time suggestion declined.")} className={quietButtonClass}>REJECT</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
