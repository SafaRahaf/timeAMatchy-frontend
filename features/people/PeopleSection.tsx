"use client";

import { FormEvent, useState } from "react";
import { AvailabilityItem } from "@/components/AvailabilityForm";
import { api } from "@/lib/api";
import {
  displayInterval,
  formattedDate,
  otherPerson,
  personalInviteLink,
} from "@/lib/format";
import {
  buttonClass,
  PersonLine,
  quietButtonClass,
  SectionTitle,
} from "@/components/ui";
import type {
  Connection,
  ConnectionSchedules,
  Person,
  SearchPerson,
  Slot,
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
  timeZone: string;
  onShareCodeChange: (value: string) => void;
  onSearchQueryChange: (value: string) => void;
  onLoadSchedules: (connectionId: string) => Promise<void>;
  onCopyText: (value: string, label: string) => Promise<void>;
  onRunAction: (
    key: string,
    action: () => Promise<unknown>,
    success?: string,
  ) => Promise<void>;
};

type Proposal = {
  connectionId: string;
  to: string;
  kind: "suggestion" | "reschedule";
  slot: Slot;
  availabilityId?: string;
};

function typeBadge(type?: string) {
  return type === "occupied"
    ? "rounded bg-neutral-700 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.12em] text-neutral-200"
    : "rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.12em] text-neutral-900";
}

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
  timeZone,
  onShareCodeChange,
  onSearchQueryChange,
  onLoadSchedules,
  onCopyText,
  onRunAction,
}: Props) {
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [sourceSlotId, setSourceSlotId] = useState("");
  const [proposalNote, setProposalNote] = useState("");
  const [openConnectionId, setOpenConnectionId] = useState("");
  const ownFreeSlots = ownAvailability.filter(
    (slot) => slot.type !== "occupied" && !slot.hidden,
  );
  const inviteLink =
    typeof window !== "undefined"
      ? personalInviteLink(window.location.origin, user.shareCode)
      : "";

  const openConnection = openConnectionId
    ? connections.find((connection) => connection._id === openConnectionId) ||
      null
    : null;
  const openPerson = openConnection
    ? otherPerson(openConnection, user._id)
    : null;
  const openResult = openConnectionId ? schedules[openConnectionId] : undefined;
  const openLoading = busy === `schedules-${openConnectionId}`;

  async function submitConnection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = shareCode.trim();
    if (!clean) return;
    await onRunAction(
      "connect",
      () =>
        api("/connections", token, {
          method: "POST",
          body: JSON.stringify({ shareCode: clean }),
        }),
      "Request sent. It will appear when the other person responds.",
    );
    onShareCodeChange("");
  }

  async function requestPerson(personId: string) {
    await onRunAction(
      `request-${personId}`,
      () =>
        api("/connections", token, {
          method: "POST",
          body: JSON.stringify({ userId: personId }),
        }),
      "Connection request sent.",
    );
  }

  async function openSchedule(connectionId: string) {
    setProposal(null);
    setOpenConnectionId(connectionId);
    if (!schedules[connectionId]) await onLoadSchedules(connectionId);
  }

  function closeModal() {
    setOpenConnectionId("");
    setProposal(null);
  }

  function openProposal(nextProposal: Proposal) {
    setProposal(nextProposal);
    setSourceSlotId(
      nextProposal.kind === "suggestion"
        ? ownFreeSlots.find(
            (slot) =>
              new Date(slot.startAt) <= new Date(nextProposal.slot.startAt) &&
              new Date(slot.endAt) >= new Date(nextProposal.slot.endAt),
          )?._id || ""
        : "",
    );
    setProposalNote("");
  }

  async function sendProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!proposal || !sourceSlotId) return;
    await onRunAction(
      "proposal",
      () =>
        api("/time-requests", token, {
          method: "POST",
          body: JSON.stringify({
            connectionId: proposal.connectionId,
            to: proposal.to,
            kind: proposal.kind,
            availabilityId: proposal.availabilityId,
            fromAvailabilityId: sourceSlotId,
            startAt: proposal.slot.startAt,
            endAt: proposal.slot.endAt,
            note: proposalNote,
          }),
        }),
      proposal.kind === "reschedule"
        ? "Reschedule request sent."
        : "Time suggestion sent.",
    );
    setProposal(null);
    setOpenConnectionId("");
  }

  return (
    <section>
      <SectionTitle
        kicker="YOUR CONNECTIONS"
        title="Bring your people together"
        detail="Open a person to see their full schedule in a modal and the times that work for both of you."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-5">
          <form onSubmit={submitConnection} className="panel p-5">
            <p className="font-mono text-xs font-bold tracking-[0.15em]">
              CONNECT WITH A CODE
            </p>
            <p className="mb-4 mt-2 text-sm text-neutral-500">
              Enter someone&apos;s personal invite code.
            </p>
            <div className="flex gap-2">
              <input
                value={shareCode}
                onChange={(event) => onShareCodeChange(event.target.value)}
                placeholder="Enter their code"
                className="field min-w-0 flex-1 uppercase"
              />
              <button
                disabled={!shareCode.trim() || busy === "connect"}
                className={buttonClass}
              >
                {busy === "connect" ? "SENDING..." : "SEND"}
              </button>
            </div>
          </form>

          <div className="panel p-5">
            <p className="font-mono text-xs font-bold tracking-[0.15em]">
              YOUR PERSONAL INVITE
            </p>
            <p className="mt-2 font-mono text-2xl font-black tracking-[0.18em]">
              {user.shareCode}
            </p>
            <button
              onClick={() => onCopyText(inviteLink, "Invite link")}
              className={`${quietButtonClass} mt-3`}
            >
              COPY SHARE LINK
            </button>
          </div>

          <div className="panel p-5">
            <label className="block">
              <span className="font-mono text-xs font-bold tracking-[0.15em]">
                FIND PEOPLE BY NAME
              </span>
              <input
                value={searchQuery}
                onChange={(event) => onSearchQueryChange(event.target.value)}
                placeholder="Search a name or username..."
                className="field mt-3"
              />
            </label>
            <p className="mt-2 text-xs text-neutral-600">
              Search by at least 2 characters. Only send a request to someone
              you know.
            </p>
            {searchBusy && (
              <p className="mt-3 text-xs text-neutral-500">SEARCHING...</p>
            )}
            {!searchBusy &&
              searchQuery.trim().length >= 2 &&
              searchResults.length === 0 && (
                <p className="mt-3 text-sm text-neutral-500">
                  No people found for that search.
                </p>
              )}
            <div className="mt-3 space-y-2">
              {searchResults.map((person) => (
                <div
                  key={person._id}
                  className="flex flex-wrap items-center justify-between gap-3 border border-neutral-800 bg-neutral-950 p-3"
                >
                  <PersonLine person={person} />
                  {person.connectionStatus === "connected" ? (
                    <span className="font-mono text-[10px] text-neutral-500">
                      CONNECTED
                    </span>
                  ) : person.connectionStatus === "incoming" ? (
                    <span className="font-mono text-[10px] text-neutral-500">
                      CHECK REQUESTS
                    </span>
                  ) : person.connectionStatus === "outgoing" ? (
                    <span className="font-mono text-[10px] text-neutral-500">
                      REQUEST SENT
                    </span>
                  ) : (
                    <button
                      disabled={busy === `request-${person._id}`}
                      onClick={() => requestPerson(person._id)}
                      className={quietButtonClass}
                    >
                      {busy === `request-${person._id}`
                        ? "SENDING..."
                        : "SEND REQUEST"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="panel p-5 sm:p-6">
          <SectionTitle
            kicker={`${connections.length} CONNECTED`}
            title="Your people"
            detail="Click a person to open their schedule and the shared free times."
          />
          {connections.length === 0 ? (
            <p className="border border-dashed border-neutral-800 p-5 text-sm text-neutral-500">
              No connections yet. Search for someone or share your code.
            </p>
          ) : (
            <div className="space-y-3">
              {connections.map((connection) => {
                const person = otherPerson(connection, user._id);
                const visible =
                  !searchQuery.trim() ||
                  `${person.displayName} ${person.username}`
                    .toLowerCase()
                    .includes(searchQuery.trim().toLowerCase());
                if (!visible) return null;
                return (
                  <div
                    key={connection._id}
                    className="flex flex-wrap items-center justify-between gap-4 border border-neutral-800 bg-neutral-950 p-4"
                  >
                    <PersonLine person={person} />
                    <button
                      disabled={busy === `schedules-${connection._id}`}
                      onClick={() => openSchedule(connection._id)}
                      className={quietButtonClass}
                    >
                      {busy === `schedules-${connection._id}`
                        ? "LOADING..."
                        : "VIEW SCHEDULE"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          {outgoingConnections.length > 0 && (
            <div className="mt-6 border-t border-neutral-800 pt-4">
              <p className="mb-3 font-mono text-[10px] font-bold tracking-[0.14em] text-neutral-500">
                WAITING FOR A REPLY
              </p>
              {outgoingConnections.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between border border-neutral-800 px-3 py-2.5"
                >
                  <PersonLine person={item.recipient} />
                  <span className="text-xs text-neutral-500">Pending</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {openConnection && openPerson && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${openPerson.displayName}'s schedule`}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-4 sm:items-center"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-2xl rounded border border-neutral-700 bg-neutral-900 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-neutral-800 p-4 sm:p-5">
              <div>
                <p className="font-mono text-[10px] font-bold tracking-[0.16em] text-neutral-500">
                  SCHEDULE
                </p>
                <div className="mt-1">
                  <PersonLine person={openPerson} />
                </div>
              </div>
              <button
                onClick={closeModal}
                aria-label="Close schedule"
                className="font-mono text-xl leading-none text-neutral-500 hover:text-white"
              >
                ×
              </button>
            </div>

            <div className="max-h-[70vh] space-y-5 overflow-y-auto p-4 sm:p-5">
              {!openResult ? (
                openLoading ? (
                  <p className="text-sm text-neutral-400">
                    Loading schedule...
                  </p>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-neutral-400">
                      Couldn&apos;t load this schedule right now.
                    </p>
                    <button
                      className={quietButtonClass}
                      onClick={() => onLoadSchedules(openConnection._id)}
                    >
                      TRY AGAIN
                    </button>
                  </div>
                )
              ) : (
                <>
                  <section>
                    <p className="mb-2 font-mono text-[10px] font-bold tracking-[0.14em] text-neutral-500">
                      {openPerson.displayName.toUpperCase()} · THEIR UPCOMING
                      TIME
                    </p>
                    {openResult.availability.length === 0 ? (
                      <p className="text-sm text-neutral-500">
                        They have no upcoming time shared with you.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {openResult.availability.map((slot) => (
                          <div
                            key={slot._id}
                            className="flex flex-wrap items-center justify-between gap-3 border border-neutral-800 px-3 py-2.5"
                          >
                            <span className="min-w-0 text-sm">
                              <span className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold">
                                  {slot.title || "Time"}
                                </span>
                                <span className={typeBadge(slot.type)}>
                                  {slot.type === "occupied"
                                    ? "OCCUPIED"
                                    : "AVAILABLE"}
                                </span>
                              </span>
                              <span className="mt-0.5 block text-xs text-neutral-400">
                                {formattedDate(slot.startAt, timeZone)} –{" "}
                                {formattedDate(slot.endAt, timeZone)}
                              </span>
                            </span>
                            {slot.type !== "occupied" && (
                              <button
                                className={quietButtonClass}
                                disabled={ownFreeSlots.length === 0}
                                onClick={() =>
                                  openProposal({
                                    connectionId: openConnection._id,
                                    to: openPerson._id,
                                    kind: "reschedule",
                                    availabilityId: slot._id,
                                    slot: {
                                      startAt: slot.startAt,
                                      endAt: slot.endAt,
                                    },
                                  })
                                }
                              >
                                ASK TO RESCHEDULE
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    {ownFreeSlots.length === 0 && (
                      <p className="mt-2 text-xs text-neutral-500">
                        Add an available slot before proposing a change.
                      </p>
                    )}
                  </section>

                  <section className="rounded border border-neutral-200 bg-neutral-100 p-4 text-neutral-900">
                    <p className="mb-2 font-mono text-[10px] font-bold tracking-[0.14em] text-neutral-600">
                      TIME THAT WORKS FOR BOTH OF YOU
                    </p>
                    {openResult.matches.length === 0 ? (
                      <p className="text-sm text-neutral-600">
                        No overlap yet. Ask them to reschedule a slot, or add an
                        available slot.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {openResult.matches.map((slot, index) => (
                          <div
                            key={`${slot.startAt}-${index}`}
                            className="flex flex-wrap items-center justify-between gap-3 border border-neutral-300 bg-white px-3 py-2.5"
                          >
                            <span className="text-sm font-semibold">
                              {displayInterval(slot, timeZone)}
                            </span>
                            <button
                              className="rounded border border-neutral-800 px-3 py-1.5 text-xs font-bold transition hover:bg-neutral-900 hover:text-white"
                              onClick={() =>
                                openProposal({
                                  connectionId: openConnection._id,
                                  to: openPerson._id,
                                  kind: "suggestion",
                                  slot,
                                })
                              }
                            >
                              SUGGEST THIS TIME
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {proposal?.connectionId === openConnection._id && (
                    <form
                      onSubmit={sendProposal}
                      className="space-y-3 border border-neutral-700 bg-neutral-950 p-4"
                    >
                      <p className="text-sm font-bold">
                        {proposal.kind === "reschedule"
                          ? "Request a reschedule"
                          : "Suggest this shared time"}
                      </p>
                      {proposal.kind === "reschedule" ? (
                        <label className="block">
                          <span className="mb-2 block text-xs text-neutral-400">
                            YOUR FREE TIME TO PROPOSE
                          </span>
                          <select
                            required
                            value={sourceSlotId}
                            onChange={(event) => {
                              const source = ownFreeSlots.find(
                                (slot) => slot._id === event.target.value,
                              );
                              setSourceSlotId(event.target.value);
                              if (source)
                                setProposal({
                                  ...proposal,
                                  slot: {
                                    startAt: source.startAt,
                                    endAt: source.endAt,
                                  },
                                });
                            }}
                            className="field"
                          >
                            <option value="">
                              Choose one of your free-time slots
                            </option>
                            {ownFreeSlots.map((slot) => (
                              <option key={slot._id} value={slot._id}>
                                {slot.title || "Free time"} ·{" "}
                                {displayInterval(slot, timeZone)}
                              </option>
                            ))}
                          </select>
                        </label>
                      ) : (
                        <p className="text-sm text-neutral-300">
                          {displayInterval(proposal.slot, timeZone)}
                        </p>
                      )}
                      <input
                        value={proposalNote}
                        maxLength={240}
                        onChange={(event) =>
                          setProposalNote(event.target.value)
                        }
                        placeholder="Add a note (optional)"
                        className="field"
                      />
                      <div className="flex gap-2">
                        <button
                          disabled={!sourceSlotId || busy === "proposal"}
                          className={buttonClass}
                        >
                          {busy === "proposal" ? "SENDING..." : "SEND REQUEST"}
                        </button>
                        <button
                          type="button"
                          className={quietButtonClass}
                          onClick={() => setProposal(null)}
                        >
                          CANCEL
                        </button>
                      </div>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
