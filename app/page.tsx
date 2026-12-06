"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import type { AvailabilityItem } from "@/components/AvailabilityForm";
import { api, ApiError } from "@/lib/api";
import AuthScreen, { AuthMode, AuthValues } from "@/features/auth/AuthScreen";
import AppHeader from "@/features/dashboard/AppHeader";
import OverviewSection from "@/features/dashboard/OverviewSection";
import ScheduleSection from "@/features/schedule/ScheduleSection";
import PeopleSection from "@/features/people/PeopleSection";
import GroupsSection from "@/features/groups/GroupsSection";
import type {
  AuthResponse,
  Dashboard,
  GroupMatches,
  MatchResponse,
  Slot,
  Tab
} from "@/types";

async function useSharedInvite(authToken: string) {
  const url = new URL(window.location.href);
  const joinCode = url.searchParams.get("join");
  const connectCode = url.searchParams.get("connect");
  if (!joinCode && !connectCode) return "";
  try {
    if (joinCode) {
      await api("/groups/join", authToken, {
        method: "POST",
        body: JSON.stringify({ code: joinCode })
      });
    } else if (connectCode) {
      await api("/connections", authToken, {
        method: "POST",
        body: JSON.stringify({ shareCode: connectCode })
      });
    }
    url.searchParams.delete("join");
    url.searchParams.delete("connect");
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    return joinCode ? "You joined the group." : "Connection request sent.";
  } catch (error) {
    return error instanceof Error ? error.message : "Could not use this invite link.";
  }
}

export default function Home() {
  const [token, setToken] = useState("");
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [booting, setBooting] = useState(true);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [localTimeZone, setLocalTimeZone] = useState("UTC");
  const [activeTab, setActiveTab] = useState<Tab>("home");
  const [scheduleEditor, setScheduleEditor] = useState<AvailabilityItem | null | "new">(null);
  const [shareCode, setShareCode] = useState("");
  const [groupName, setGroupName] = useState("");
  const [groupCode, setGroupCode] = useState("");
  const [activeMatches, setActiveMatches] = useState("");
  const [matches, setMatches] = useState<Record<string, MatchResponse>>({});
  const [groupMatches, setGroupMatches] = useState<Record<string, GroupMatches>>({});
  const [proposing, setProposing] = useState<{ connectionId: string; to: string; slot: Slot } | null>(null);
  const [proposalNote, setProposalNote] = useState("");

  const reload = useCallback(async (authToken: string) => {
    const data = await api<Dashboard>("/dashboard", authToken);
    setDashboard(data);
    return data;
  }, []);

  useEffect(() => {
    setLocalTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
    const savedToken = window.localStorage.getItem("timebridge-token") || "";
    if (!savedToken) {
      setBooting(false);
      return;
    }
    setToken(savedToken);
    (async () => {
      const inviteNotice = await useSharedInvite(savedToken);
      if (inviteNotice) setNotice(inviteNotice);
      await reload(savedToken);
    })()
      .catch((error: unknown) => {
        window.localStorage.removeItem("timebridge-token");
        setToken("");
        setNotice(error instanceof Error ? error.message : "Could not load your account.");
      })
      .finally(() => setBooting(false));
  }, [reload]);

  const pendingCount = useMemo(
    () => (dashboard?.incomingConnections.length || 0) + (dashboard?.incomingTimeRequests.length || 0),
    [dashboard]
  );

  async function authenticate(mode: AuthMode, values: AuthValues) {
    setBusy("auth");
    try {
      return await api<AuthResponse>(mode === "register" ? "/auth/register" : "/auth/login", undefined, {
        method: "POST",
        body: JSON.stringify(values)
      });
    } finally {
      setBusy("");
    }
  }

  async function completeSignIn(response: AuthResponse) {
    window.localStorage.setItem("timebridge-token", response.token);
    setToken(response.token);
    const inviteNotice = await useSharedInvite(response.token);
    if (inviteNotice) setNotice(inviteNotice);
    await reload(response.token);
  }

  async function runAction(key: string, action: () => Promise<unknown>, success?: string) {
    setBusy(key);
    setNotice("");
    try {
      await action();
      if (token) await reload(token);
      if (success) setNotice(success);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        window.localStorage.removeItem("timebridge-token");
        setToken("");
        setDashboard(null);
      }
      setNotice(error instanceof Error ? error.message : "That didn't work. Please try again.");
    } finally {
      setBusy("");
    }
  }

  async function copyText(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(`${label} copied.`);
    } catch {
      setNotice(`Copy isn't available in this browser. You can select and copy: ${value}`);
    }
  }

  function signOut() {
    window.localStorage.removeItem("timebridge-token");
    setToken("");
    setDashboard(null);
    setActiveTab("home");
    setNotice("");
  }

  async function saveAvailability(value: { title: string; startAt: string; endAt: string }) {
    if (scheduleEditor && scheduleEditor !== "new") {
      await api(`/availability/${scheduleEditor._id}`, token, { method: "PATCH", body: JSON.stringify(value) });
      setNotice("Your free time was updated.");
    } else {
      await api("/availability", token, { method: "POST", body: JSON.stringify(value) });
      setNotice("Your free time was added.");
    }
    setScheduleEditor(null);
    setMatches({});
    setGroupMatches({});
    await reload(token);
  }

  async function loadMatches(connectionId: string) {
    if (activeMatches === connectionId) {
      setActiveMatches("");
      return;
    }
    setActiveMatches(connectionId);
    if (matches[connectionId]) return;
    setBusy(`matches-${connectionId}`);
    try {
      const result = await api<MatchResponse>(`/connections/${connectionId}/matches`, token);
      setMatches((current) => ({ ...current, [connectionId]: result }));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not find shared time.");
    } finally {
      setBusy("");
    }
  }

  async function loadGroupMatches(groupId: string) {
    setBusy(`group-${groupId}`);
    try {
      const result = await api<GroupMatches>(`/groups/${groupId}/matches`, token);
      setGroupMatches((current) => ({ ...current, [groupId]: result }));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not find a time for everyone.");
    } finally {
      setBusy("");
    }
  }

  async function createGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = groupName.trim();
    if (!name) return;
    await runAction("create-group", () => api("/groups", token, {
      method: "POST",
      body: JSON.stringify({ name })
    }), "Your group is ready. Share its invite code.");
    setGroupName("");
  }

  async function joinGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = groupCode.trim();
    if (!code) return;
    await runAction("join-group", () => api("/groups/join", token, {
      method: "POST",
      body: JSON.stringify({ code })
    }), "You've joined the group.");
    setGroupCode("");
  }

  async function sendProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!proposing) return;
    await runAction("proposal", () => api("/time-requests", token, {
      method: "POST",
      body: JSON.stringify({
        connectionId: proposing.connectionId,
        to: proposing.to,
        startAt: proposing.slot.startAt,
        endAt: proposing.slot.endAt,
        note: proposalNote
      })
    }), "Time suggestion sent.");
    setProposing(null);
    setProposalNote("");
  }

  if (booting) {
    return (
      <main className="grid min-h-screen place-items-center bg-neutral-950 p-6">
        <p className="font-mono text-xs font-bold tracking-[0.25em] text-neutral-400">TIMEBRIDGE · LOADING</p>
      </main>
    );
  }

  if (!token || !dashboard) {
    const sharedUrl = new URLSearchParams(window.location.search);
    return (
      <AuthScreen
        hasGroupInvite={Boolean(sharedUrl.get("join"))}
        hasConnectionInvite={Boolean(sharedUrl.get("connect"))}
        busy={busy === "auth"}
        initialTimeZone={localTimeZone}
        onAuthenticate={authenticate}
        onComplete={completeSignIn}
      />
    );
  }

  const timezone = dashboard.user.timeZone || "UTC";

  return (
    <main className="min-h-screen bg-neutral-950">
      <AppHeader
        dashboard={dashboard}
        activeTab={activeTab}
        pendingCount={pendingCount}
        onSelectTab={setActiveTab}
        onSignOut={signOut}
      />
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-7 sm:py-10">
        {notice && (
          <div role="status" className="mb-5 flex items-start justify-between gap-3 border border-neutral-700 bg-neutral-900 px-4 py-3 text-sm text-neutral-200">
            <span>{notice}</span>
            <button aria-label="Dismiss message" onClick={() => setNotice("")} className="font-mono text-neutral-500 hover:text-white">×</button>
          </div>
        )}
        {activeTab === "home" && (
          <OverviewSection
            dashboard={dashboard}
            token={token}
            busy={busy}
            onRunAction={runAction}
            onCopyText={copyText}
            onSelectTab={setActiveTab}
            onAddAvailability={() => { setActiveTab("schedule"); setScheduleEditor("new"); }}
          />
        )}
        {activeTab === "schedule" && (
          <ScheduleSection
            availability={dashboard.availability}
            timeZone={timezone}
            token={token}
            busy={busy}
            editor={scheduleEditor}
            onSetEditor={setScheduleEditor}
            onRunAction={runAction}
            onSave={saveAvailability}
          />
        )}
        {activeTab === "people" && (
          <PeopleSection
            user={dashboard.user}
            connections={dashboard.connections}
            outgoingConnections={dashboard.outgoingConnections}
            token={token}
            busy={busy}
            shareCode={shareCode}
            matches={matches}
            activeMatches={activeMatches}
            proposing={proposing}
            proposalNote={proposalNote}
            timeZone={timezone}
            onShareCodeChange={setShareCode}
            onLoadMatches={loadMatches}
            onSetProposing={(value) => { setProposing(value); setProposalNote(""); }}
            onProposalNoteChange={setProposalNote}
            onSendProposal={sendProposal}
            onCopyText={copyText}
            onRunAction={runAction}
          />
        )}
        {activeTab === "groups" && (
          <GroupsSection
            groups={dashboard.groups}
            busy={busy}
            groupName={groupName}
            groupCode={groupCode}
            matches={groupMatches}
            timeZone={timezone}
            onGroupNameChange={setGroupName}
            onGroupCodeChange={setGroupCode}
            onCreate={createGroup}
            onJoin={joinGroup}
            onLoadMatches={loadGroupMatches}
            onCopy={copyText}
          />
        )}
        <footer className="mt-12 border-t border-neutral-900 pt-5 text-center font-mono text-[9px] tracking-[0.15em] text-neutral-700">
          TIMEBRIDGE · MADE FOR EVERY KIND OF TEAM
        </footer>
      </div>
    </main>
  );
}
