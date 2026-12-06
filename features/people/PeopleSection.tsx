"use client";

import { FormEvent, useState } from "react";
import { AvailabilityItem } from "@/components/AvailabilityForm";
import { api } from "@/lib/api";
import { displayInterval, formattedDate, otherPerson, personalInviteLink } from "@/lib/format";
import { buttonClass, PersonLine, quietButtonClass, SectionTitle } from "@/components/ui";
import type {
  Connection,
  ConnectionSchedules,
  Person,
  SearchPerson,
  Slot
} from "@/types";

type Props = {
  user: Person;
  connections: Connection[];
  ownAvailability: AvailabilityItem[];
  outgoingConnections: Array<{ _id: string; recipient: Person }>;
  token: string;
  busy: string;
  shareCode: string;
  schedules: Record<string, ConnectionSchedules>;
  searchQuery: string;
  searchResults: SearchPerson[];
  searchBusy: boolean;
  activeSchedules: string;
  timeZone: string;
  onShareCodeChange: (value: string) => void;
  onSearchQueryChange: (value: string) => void;
  onLoadSchedules: (connectionId: string) => Promise<void>;
  onCopyText: (value: string, label: string) => Promise<void>;
  onRunAction: (key: string, action: () => Promise<unknown>, success?: string) => Promise<void>;
};

type Proposal = {
  connectionId: string;
  to: string;
  kind: "suggestion" | "reschedule";
  slot: Slot;
  availabilityId?: string;
};

export default function PeopleSection({
  user,
  connections,
  ownAvailability,
  outgoingConnections,
  token,
  busy,
  shareCode,
  schedules,
  searchQuery,
  searchResults,
  searchBusy,
  activeSchedules,
  timeZone,
  onShareCodeChange,
  onSearchQueryChange,
  onLoadSchedules,
  onCopyText,
  onRunAction
}: Props) {
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [sourceSlotId, setSourceSlotId] = useState("");
  const [proposalNote, setProposalNote] = useState("");
  const inviteLink = typeof window !== "undefined"
    ? personalInviteLink(window.location.origin, user.shareCode)
    : "";

  async function submitConnection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = shareCode.trim();
    if (!clean) return;
    await onRunAction("connect", () => api("/connections", token, {
      method: "POST",
      body: JSON.stringify({ shareCode: clean })
    }), "Request sent. It will appear when the other person responds.");
    onShareCodeChange("");
  }

  async function requestPerson(personId: string) {
    await onRunAction(`request-${personId}`, () => api("/connections", token, {
      method: "POST",
      body: JSON.stringify({ userId: personId })
    }), "Connection request sent.");
  }

  function openProposal(nextProposal: Proposal) {
    setProposal(nextProposal);
    setSourceSlotId(
      nextProposal.kind === "suggestion"
        ? ownAvailability.find((slot) =>
          new Date(slot.startAt) <= new Date(nextProposal.slot.startAt) &&
          new Date(slot.endAt) >= new Date(nextProposal.slot.endAt)
        )?._id || ""
        : ""
    );
    setProposalNote("");
  }

  async function sendProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!proposal || !sourceSlotId) return;
    await onRunAction("proposal", () => api("/time-requests", token, {
      method: "POST",
      body: JSON.stringify({
        connectionId: proposal.connectionId,
        to: proposal.to,
        kind: proposal.kind,
        availabilityId: proposal.availabilityId,
        fromAvailabilityId: sourceSlotId,
        startAt: proposal.slot.startAt,
        endAt: proposal.slot.endAt,
        note: proposalNote
      })
    }), proposal.kind === "reschedule" ? "Reschedule request sent." : "Time suggestion sent.");
    setProposal(null);
  }

  return (
    <section>
      <SectionTitle
        kicker="YOUR CONNECTIONS"
        title="Bring your people together"
        detail="Search people by name, see connected schedules, and ask to move a time when you need an overlap."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-5">
          <form onSubmit={submitConnection} className="panel p-5">
            <p className="font-mono text-xs font-bold tracking-[0.15em]">CONNECT WITH A CODE</p>
            <p className="mb-4 mt-2 text-sm text-neutral-500">Enter someone&apos;s personal invite code.</p>
            <div className="flex gap-2">
              <input value={shareCode} onChange={(event) => onShareCodeChange(event.target.value)} placeholder="Enter their code" className="field min-w-0 flex-1 uppercase" />
              <button disabled={!shareCode.trim() || busy === "connect"} className={buttonClass}>{busy === "connect" ? "SENDING..." : "SEND"}</button>
            </div>
          </form>

          <div className="panel p-5">
            <p className="font-mono text-xs font-bold tracking-[0.15em]">YOUR PERSONAL INVITE</p>
            <p className="mt-2 font-mono text-2xl font-black tracking-[0.18em]">{user.shareCode}</p>
            <button onClick={() => onCopyText(inviteLink, "Invite link")} className={`${quietButtonClass} mt-3`}>COPY SHARE LINK</button>
          </div>

          <div className="panel p-5">
            <label className="block">
              <span className="font-mono text-xs font-bold tracking-[0.15em]">FIND PEOPLE BY NAME</span>
              <input
                value={searchQuery}
                onChange={(event) => onSearchQueryChange(event.target.value)}
                placeholder="Search a name or username..."
                className="field mt-3"
              />
            </label>
            <p className="mt-2 text-xs text-neutral-600">Search by at least 2 characters. Only send a request to someone you know.</p>
            {searchBusy && <p className="mt-3 text-xs text-neutral-500">SEARCHING...</p>}
            {!searchBusy && searchQuery.trim().length >= 2 && searchResults.length === 0 && (
              <p className="mt-3 text-sm text-neutral-500">No people found for that search.</p>
            )}
            <div className="mt-3 space-y-2">
              {searchResults.map((person) => (
                <div key={person._id} className="flex flex-wrap items-center justify-between gap-3 border border-neutral-800 bg-neutral-950 p-3">
                  <PersonLine person={person} />
                  {person.connectionStatus === "connected" ? (
                    <span className="font-mono text-[10px] text-neutral-500">CONNECTED</span>
                  ) : person.connectionStatus === "incoming" ? (
                    <span className="font-mono text-[10px] text-neutral-500">CHECK REQUESTS</span>
                  ) : person.connectionStatus === "outgoing" ? (
                    <span className="font-mono text-[10px] text-neutral-500">REQUEST SENT</span>
                  ) : (
                    <button
                      disabled={busy === `request-${person._id}`}
                      onClick={() => requestPerson(person._id)}
                      className={quietButtonClass}
                    >
                      {busy === `request-${person._id}` ? "SENDING..." : "SEND REQUEST"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="panel p-5 sm:p-6">
          <SectionTitle kicker={`${connections.length} CONNECTED`} title="Your people" detail="Open a person to see their schedule and your shared free times." />
          {connections.length === 0 ? (
            <p className="border border-dashed border-neutral-800 p-5 text-sm text-neutral-500">No connections yet. Search for someone or share your code.</p>
          ) : (
            <div className="space-y-3">
              {connections.map((connection) => {
                const person = otherPerson(connection, user._id);
                const result = schedules[connection._id];
                const visible = !searchQuery.trim() ||
                  `${person.displayName} ${person.username}`.toLowerCase().includes(searchQuery.trim().toLowerCase());
                if (!visible) return null;
                return (
                  <article key={connection._id} className="border border-neutral-800 bg-neutral-950">
                    <div className="flex flex-wrap items-center justify-between gap-4 p-4">
                      <PersonLine person={person} />
                      <button
                        disabled={busy === `schedules-${connection._id}`}
                        onClick={() => onLoadSchedules(connection._id)}
                        className={quietButtonClass}
                      >
                        {busy === `schedules-${connection._id}`
                          ? "LOADING..."
                          : activeSchedules === connection._id
                            ? "HIDE SCHEDULE"
                            : "VIEW SCHEDULE"}
                      </button>
                    </div>

                    {activeSchedules === connection._id && result && (
                      <div className="space-y-5 border-t border-neutral-800 p-4">
                        <section>
                          <p className="mb-2 font-mono text-[10px] font-bold tracking-[0.14em] text-neutral-500">
                            {person.displayName.toUpperCase()} · UPCOMING FREE TIME
                          </p>
                          {result.availability.length === 0 ? (
                            <p className="text-sm text-neutral-500">They have no upcoming free-time slots yet.</p>
                          ) : (
                            <div className="space-y-2">
                              {result.availability.map((slot) => (
                                <div key={slot._id} className="flex flex-wrap items-center justify-between gap-3 border border-neutral-800 px-3 py-2.5">
                                  <span className="text-sm">
                                    <span className="font-semibold">{slot.title || "Free time"}</span>
                                    <span className="block text-xs text-neutral-400">
                                      {formattedDate(slot.startAt, timeZone)} – {formattedDate(slot.endAt, timeZone)}
                                    </span>
                                  </span>
                                  <button
                                    className={quietButtonClass}
                                    disabled={ownAvailability.length === 0}
                                    onClick={() => openProposal({
                                      connectionId: connection._id,
                                      to: person._id,
                                      kind: "reschedule",
                                      availabilityId: slot._id,
                                      slot: { startAt: slot.startAt, endAt: slot.endAt }
                                    })}
                                  >
                                    ASK TO RESCHEDULE
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                          {ownAvailability.length === 0 && (
                            <p className="mt-2 text-xs text-neutral-500">Add your own free time before proposing a schedule change.</p>
                          )}
                        </section>

                        <section className="border-t border-neutral-800 pt-4">
                          <p className="mb-2 font-mono text-[10px] font-bold tracking-[0.14em] text-neutral-500">
                            TIME THAT WORKS FOR BOTH OF YOU
                          </p>
                          {result.matches.length === 0 ? (
                            <p className="text-sm text-neutral-500">No overlap yet. Ask them to reschedule one of their slots.</p>
                          ) : (
                            <div className="space-y-2">
                              {result.matches.map((slot, index) => (
                                <div key={`${slot.startAt}-${index}`} className="flex flex-wrap items-center justify-between gap-3 border border-neutral-800 px-3 py-2.5">
                                  <span className="text-sm">{displayInterval(slot, timeZone)}</span>
                                  <button className={quietButtonClass} onClick={() => openProposal({
                                    connectionId: connection._id,
                                    to: person._id,
                                    kind: "suggestion",
                                    slot
                                  })}>
                                    SUGGEST THIS TIME
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </section>

                        {proposal?.connectionId === connection._id && (
                          <form onSubmit={sendProposal} className="space-y-3 border border-neutral-700 bg-neutral-900 p-4">
                            <p className="text-sm font-bold">
                              {proposal.kind === "reschedule" ? "Request a reschedule" : "Suggest this shared time"}
                            </p>
                            {proposal.kind === "reschedule" ? (
                              <label className="block">
                                <span className="mb-2 block text-xs text-neutral-400">YOUR FREE TIME TO PROPOSE</span>
                                <select
                                  required
                                  value={sourceSlotId}
                                  onChange={(event) => {
                                    const source = ownAvailability.find((slot) => slot._id === event.target.value);
                                    setSourceSlotId(event.target.value);
                                    if (source) setProposal({ ...proposal, slot: { startAt: source.startAt, endAt: source.endAt } });
                                  }}
                                  className="field"
                                >
                                  <option value="">Choose one of your free-time slots</option>
                                  {ownAvailability.map((slot) => (
                                    <option key={slot._id} value={slot._id}>
                                      {slot.title || "Free time"} · {displayInterval(slot, timeZone)}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            ) : (
                              <p className="text-sm text-neutral-300">{displayInterval(proposal.slot, timeZone)}</p>
                            )}
                            <input value={proposalNote} maxLength={240} onChange={(event) => setProposalNote(event.target.value)} placeholder="Add a note (optional)" className="field" />
                            <div className="flex gap-2">
                              <button disabled={!sourceSlotId || busy === "proposal"} className={buttonClass}>
                                {busy === "proposal" ? "SENDING..." : "SEND REQUEST"}
                              </button>
                              <button type="button" className={quietButtonClass} onClick={() => setProposal(null)}>CANCEL</button>
                            </div>
                          </form>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
          {outgoingConnections.length > 0 && (
            <div className="mt-6 border-t border-neutral-800 pt-4">
              <p className="mb-3 font-mono text-[10px] font-bold tracking-[0.14em] text-neutral-500">WAITING FOR A REPLY</p>
              {outgoingConnections.map((item) => (
                <div key={item._id} className="flex items-center justify-between border border-neutral-800 px-3 py-2.5">
                  <PersonLine person={item.recipient} /><span className="text-xs text-neutral-500">Pending</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
