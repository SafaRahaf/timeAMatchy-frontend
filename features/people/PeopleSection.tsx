"use client";

import { FormEvent } from "react";
import { api } from "@/lib/api";
import { displayInterval, otherPerson, personalInviteLink } from "@/lib/format";
import { buttonClass, PersonLine, quietButtonClass, SectionTitle } from "@/components/ui";
import type { Connection, MatchResponse, Person, Slot } from "@/types";

type Props = {
  user: Person;
  connections: Connection[];
  outgoingConnections: Array<{ _id: string; recipient: Person }>;
  token: string;
  busy: string;
  shareCode: string;
  matches: Record<string, MatchResponse>;
  activeMatches: string;
  proposing: { connectionId: string; to: string; slot: Slot } | null;
  proposalNote: string;
  timeZone: string;
  onShareCodeChange: (value: string) => void;
  onLoadMatches: (connectionId: string) => Promise<void>;
  onSetProposing: (value: { connectionId: string; to: string; slot: Slot } | null) => void;
  onProposalNoteChange: (value: string) => void;
  onSendProposal: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  onCopyText: (value: string, label: string) => Promise<void>;
  onRunAction: (key: string, action: () => Promise<unknown>, success?: string) => Promise<void>;
};

export default function PeopleSection(props: Props) {
  const {
    user, connections, outgoingConnections, token, busy, shareCode, matches,
    activeMatches, proposing, proposalNote, timeZone, onShareCodeChange,
    onLoadMatches, onSetProposing, onProposalNoteChange, onSendProposal,
    onCopyText, onRunAction
  } = props;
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
    }), "Request sent. It will appear here when the other person responds.");
    onShareCodeChange("");
  }

  return (
    <section>
      <SectionTitle kicker="YOUR CONNECTIONS" title="Bring your people together" detail="Share your code, accept requests, and find the moments that overlap." />
      <div className="grid items-start gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-5">
          <form onSubmit={submitConnection} className="panel p-5">
            <p className="font-mono text-xs font-bold tracking-[0.15em]">CONNECT WITH A CODE</p>
            <p className="mb-4 mt-2 text-sm text-neutral-500">Ask someone for their personal invite code.</p>
            <div className="flex gap-2">
              <input value={shareCode} onChange={(event) => onShareCodeChange(event.target.value)} placeholder="Enter their code" className="field min-w-0 flex-1 uppercase" />
              <button disabled={!shareCode.trim() || busy === "connect"} className={buttonClass}>{busy === "connect" ? "SENDING..." : "SEND"}</button>
            </div>
            <p className="mt-3 text-xs leading-5 text-neutral-600">They&apos;ll see your request on their overview. They must accept before you can plan together.</p>
          </form>
          <div className="panel p-5">
            <p className="font-mono text-xs font-bold tracking-[0.15em]">YOUR CODE</p>
            <p className="mt-2 font-mono text-2xl font-black tracking-[0.18em]">{user.shareCode}</p>
            <button onClick={() => onCopyText(inviteLink, "Invite link")} className={`${quietButtonClass} mt-3`}>COPY SHARE LINK</button>
          </div>
        </div>

        <div className="panel p-5 sm:p-6">
          <SectionTitle kicker={`${connections.length} CONNECTED`} title="Your people" detail="Check schedules and suggest a shared time." />
          {connections.length === 0 ? (
            <p className="border border-dashed border-neutral-800 p-5 text-sm text-neutral-500">No connections yet. Share your code, or send a request using someone else&apos;s.</p>
          ) : (
            <div className="space-y-3">
              {connections.map((connection) => {
                const person = otherPerson(connection, user._id);
                const result = matches[connection._id];
                return (
                  <article key={connection._id} className="border border-neutral-800 bg-neutral-950">
                    <div className="flex flex-wrap items-center justify-between gap-4 p-4">
                      <PersonLine person={person} />
                      <button disabled={busy === `matches-${connection._id}`} onClick={() => onLoadMatches(connection._id)} className={quietButtonClass}>
                        {busy === `matches-${connection._id}` ? "LOOKING..." : activeMatches === connection._id ? "HIDE TIMES" : "FIND SHARED TIME"}
                      </button>
                    </div>
                    {activeMatches === connection._id && result && (
                      <div className="space-y-2 border-t border-neutral-800 p-4">
                        <p className="font-mono text-[10px] font-bold tracking-[0.14em] text-neutral-500">OVERLAPPING FREE TIME · {timeZone}</p>
                        {result.matches.length === 0
                          ? <p className="text-sm text-neutral-500">No overlap found yet. Add a free-time slot to try again.</p>
                          : result.matches.map((slot, index) => (
                            <div key={`${slot.startAt}-${index}`} className="flex flex-wrap items-center justify-between gap-3 border border-neutral-800 px-3 py-2.5">
                              <span className="text-sm">{displayInterval(slot, timeZone)}</span>
                              <button className={quietButtonClass} onClick={() => onSetProposing({ connectionId: connection._id, to: person._id, slot })}>SUGGEST THIS</button>
                            </div>
                          ))}
                      </div>
                    )}
                    {proposing?.connectionId === connection._id && (
                      <form onSubmit={onSendProposal} className="space-y-3 border-t border-neutral-800 bg-neutral-900 p-4">
                        <p className="text-sm font-bold">Suggest {displayInterval(proposing.slot, timeZone)}</p>
                        <input value={proposalNote} maxLength={240} onChange={(event) => onProposalNoteChange(event.target.value)} placeholder="Add a note (optional)" className="field" />
                        <div className="flex gap-2">
                          <button disabled={busy === "proposal"} className={buttonClass}>{busy === "proposal" ? "SENDING..." : "SEND SUGGESTION"}</button>
                          <button type="button" className={quietButtonClass} onClick={() => onSetProposing(null)}>CANCEL</button>
                        </div>
                      </form>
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
