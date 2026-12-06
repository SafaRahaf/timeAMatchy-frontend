"use client";

import { FormEvent, useState } from "react";
import { buttonClass } from "@/components/ui";
import type { AuthResponse } from "@/types";

export type AuthMode = "login" | "register";
export type AuthValues = {
  username: string;
  password: string;
  displayName: string;
  role: string;
  timeZone: string;
};

type Props = {
  hasGroupInvite: boolean;
  hasConnectionInvite: boolean;
  busy: boolean;
  initialTimeZone: string;
  onAuthenticate: (mode: AuthMode, values: AuthValues) => Promise<AuthResponse>;
  onComplete: (response: AuthResponse) => Promise<void>;
};

const timeZones = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Dhaka",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney"
];

export default function AuthScreen({
  hasGroupInvite,
  hasConnectionInvite,
  busy,
  initialTimeZone,
  onAuthenticate,
  onComplete
}: Props) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [values, setValues] = useState<AuthValues>({
    username: "",
    password: "",
    displayName: "",
    role: "",
    timeZone: initialTimeZone
  });
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const response = await onAuthenticate(mode, values);
      await onComplete(response);
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Could not sign in.");
    }
  }

  return (
    <main className="min-h-screen bg-neutral-950 px-4 py-8 sm:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="space-y-7">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center border-2 border-neutral-200 font-mono text-lg font-black">T.</span>
            <span className="font-mono text-sm font-bold tracking-[0.16em]">TIMEBRIDGE</span>
          </div>
          <div>
            <p className="mb-4 font-mono text-xs font-bold tracking-[0.2em] text-neutral-500">
              LESS BACK-AND-FORTH. MORE TIME TOGETHER.
            </p>
            <h1 className="max-w-2xl text-4xl font-black leading-[1.08] tracking-tight sm:text-6xl">
              Find a time that works for <span className="text-neutral-500">everyone.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-neutral-400">
              Share when you&apos;re free, connect with people by code, and let the overlap do the hard part. For classmates, teams, families, and everyone in between.
            </p>
          </div>
          <div className="grid max-w-xl gap-3 sm:grid-cols-3">
            {[
              ["01", "Set your free time"],
              ["02", "Connect by invite"],
              ["03", "Pick a shared slot"]
            ].map(([number, text]) => (
              <div key={number} className="border border-neutral-800 bg-neutral-900/70 p-3">
                <p className="font-mono text-xs text-neutral-500">{number}</p>
                <p className="mt-2 text-sm font-semibold">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="w-full max-w-md justify-self-center">
          <div className="border border-neutral-700 bg-neutral-900 p-5 shadow-pixel sm:p-7">
            <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-neutral-500">
              {mode === "login" ? "WELCOME BACK" : "YOUR SPACE STARTS HERE"}
            </p>
            <h2 className="mt-2 text-2xl font-black">
              {mode === "login" ? "Sign in" : "Create account"}
            </h2>
            {(hasGroupInvite || hasConnectionInvite) && (
              <p className="mt-3 border border-neutral-700 bg-neutral-800 p-3 text-sm text-neutral-200">
                {hasGroupInvite
                  ? "You have a group invite. Sign in or create an account to join."
                  : "Sign in or create an account to send a connection request."}
              </p>
            )}
            <form className="mt-5 space-y-3" onSubmit={submit}>
              {mode === "register" && (
                <>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-neutral-400">YOUR NAME</span>
                    <input required maxLength={60} value={values.displayName} onChange={(event) => setValues({ ...values, displayName: event.target.value })} placeholder="What should people call you?" className="field" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-neutral-400">YOUR ROLE</span>
                    <input required maxLength={40} value={values.role} onChange={(event) => setValues({ ...values, role: event.target.value })} placeholder="Student, teacher, teammate..." className="field" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-neutral-400">TIME ZONE</span>
                    <select value={values.timeZone} onChange={(event) => setValues({ ...values, timeZone: event.target.value })} className="field">
                      {Array.from(new Set([values.timeZone, ...timeZones])).map((zone) => (
                        <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-neutral-400">UNIQUE USERNAME</span>
                <input required minLength={3} maxLength={24} autoComplete="username" value={values.username} onChange={(event) => setValues({ ...values, username: event.target.value })} placeholder="e.g. sam_times" className="field" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-neutral-400">PASSWORD</span>
                <input required minLength={mode === "register" ? 8 : undefined} type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} placeholder={mode === "register" ? "At least 8 characters" : "Your password"} className="field" />
              </label>
              {error && <p role="alert" className="border border-neutral-600 bg-neutral-800 px-3 py-2 text-sm text-neutral-100">{error}</p>}
              <button disabled={busy} className={`${buttonClass} w-full disabled:opacity-50`}>
                {busy ? "ONE MOMENT..." : mode === "login" ? "SIGN IN" : "MAKE MY ACCOUNT"}
              </button>
            </form>
            <p className="mt-5 text-center text-sm text-neutral-400">
              {mode === "login" ? "New to Timebridge?" : "Already have an account?"}{" "}
              <button className="font-bold text-white underline decoration-neutral-600 underline-offset-4 hover:decoration-white" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
                {mode === "login" ? "Create an account" : "Sign in"}
              </button>
            </p>
            <p className="mt-4 text-center text-[11px] leading-5 text-neutral-600">
              One username per person · Your password is private · No titles required
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
