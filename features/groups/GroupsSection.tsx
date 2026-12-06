"use client";

import { FormEvent } from "react";
import { displayInterval, groupInviteLink } from "@/lib/format";
import { buttonClass, quietButtonClass, SectionTitle } from "@/components/ui";
import type { Group, GroupMatches } from "@/types";

type Props = {
  groups: Group[];
  busy: string;
  groupName: string;
  groupCode: string;
  matches: Record<string, GroupMatches>;
  timeZone: string;
  onGroupNameChange: (value: string) => void;
  onGroupCodeChange: (value: string) => void;
  onCreate: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  onJoin: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  onLoadMatches: (groupId: string) => Promise<void>;
  onCopy: (value: string, label: string) => Promise<void>;
};

export default function GroupsSection({
  groups, busy, groupName, groupCode, matches, timeZone, onGroupNameChange,
  onGroupCodeChange, onCreate, onJoin, onLoadMatches, onCopy
}: Props) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return (
    <section>
      <SectionTitle kicker="NO ONE LEFT BEHIND" title="Your groups" detail="Make a group, invite everyone, and find a time that works for the whole crew." />
      <div className="grid items-start gap-6 lg:grid-cols-[0.75fr_1.25fr]">
        <div className="space-y-4">
          <form onSubmit={onCreate} className="panel p-5">
            <p className="font-mono text-xs font-bold tracking-[0.14em]">START A GROUP</p>
            <p className="mb-4 mt-2 text-sm text-neutral-500">Give your crew a name. Share an invite right away.</p>
            <input required maxLength={60} value={groupName} onChange={(event) => onGroupNameChange(event.target.value)} placeholder="e.g. Tuesday study crew" className="field" />
            <button disabled={busy === "create-group"} className={`${buttonClass} mt-3 w-full`}>{busy === "create-group" ? "CREATING..." : "CREATE GROUP"}</button>
          </form>
          <form onSubmit={onJoin} className="panel p-5">
            <p className="font-mono text-xs font-bold tracking-[0.14em]">JOIN A GROUP</p>
            <p className="mb-4 mt-2 text-sm text-neutral-500">Paste an invite code or join from a shared link.</p>
            <div className="flex gap-2">
              <input value={groupCode} onChange={(event) => onGroupCodeChange(event.target.value)} placeholder="Group invite code" className="field min-w-0 flex-1 uppercase" />
              <button disabled={!groupCode.trim() || busy === "join-group"} className={buttonClass}>JOIN</button>
            </div>
          </form>
        </div>
        <div className="space-y-4">
          {groups.length === 0 ? (
            <div className="panel border-dashed p-8 text-center">
              <p className="font-mono text-sm font-bold">YOUR GROUPS WILL SHOW UP HERE</p>
              <p className="mt-2 text-sm text-neutral-500">Create a new group or join with an invite code.</p>
            </div>
          ) : groups.map((group) => {
            const result = matches[group._id];
            const link = groupInviteLink(origin, group.inviteCode);
            return (
              <article key={group._id} className="panel p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-[10px] font-bold tracking-[0.16em] text-neutral-500">GROUP · {group.members.length} {group.members.length === 1 ? "MEMBER" : "MEMBERS"}</p>
                    <h3 className="mt-1 text-xl font-black">{group.name}</h3>
                    <p className="mt-1 text-xs text-neutral-500">Started by {group.owner.displayName}</p>
                  </div>
                  <button className={quietButtonClass} onClick={() => onCopy(link, "Group invite link")}>COPY INVITE LINK</button>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-neutral-800 bg-neutral-950 p-3">
                  <div>
                    <p className="font-mono text-[9px] font-bold tracking-[0.15em] text-neutral-600">SHARE THIS CODE</p>
                    <p className="mt-1 font-mono text-lg font-black tracking-[0.17em]">{group.inviteCode}</p>
                  </div>
                  <button className={quietButtonClass} onClick={() => onCopy(group.inviteCode, "Group code")}>COPY CODE</button>
                </div>
                <div className="mt-4">
                  <p className="mb-2 font-mono text-[9px] font-bold tracking-[0.15em] text-neutral-600">IN THE GROUP</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    {group.members.map((member) => <p key={member._id} className="text-xs text-neutral-300">{member.displayName}<span className="text-neutral-600"> · {member.role}</span></p>)}
                  </div>
                </div>
                <div className="mt-4 border-t border-neutral-800 pt-4">
                  <button className={quietButtonClass} disabled={busy === `group-${group._id}`} onClick={() => onLoadMatches(group._id)}>
                    {busy === `group-${group._id}` ? "CHECKING..." : result ? "REFRESH GROUP TIMES" : "FIND A TIME FOR EVERYONE"}
                  </button>
                  {result && (
                    <div className="mt-3 space-y-2">
                      {result.missingAvailability.length > 0 && <p className="text-sm text-neutral-500">Waiting for availability from: {group.members.filter((member) => result.missingAvailability.includes(member._id)).map((member) => member.displayName).join(", ")}.</p>}
                      {result.missingAvailability.length === 0 && result.matches.length === 0 && <p className="text-sm text-neutral-500">No time overlaps for everyone yet.</p>}
                      {result.matches.slice(0, 10).map((slot, index) => <p key={`${slot.startAt}-${index}`} className="border border-neutral-800 px-3 py-2 text-sm">{displayInterval(slot, timeZone)}</p>)}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
