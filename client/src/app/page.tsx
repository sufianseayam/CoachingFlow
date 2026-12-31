"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { ConnectionPath } from "./connection-path";
import { checkHealth, type Health } from "./health";

const messages = {
  checking: ["Checking connection", "Waiting for the API to reach PostgreSQL."],
  connected: ["Database connected", "PostgreSQL responded to the API."],
  unavailable: ["Database unavailable", "Check the PostgreSQL connection, then retry."],
  unreachable: ["Health check failed", "Check that the API is running, then retry."],
};

const dhakaTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Dhaka",
  timeStyle: "medium",
});

function StatusIcon({ status }: { status: Health | "checking" }) {
  const checking = status === "checking";
  const success = status === "connected";
  const color = checking ? "text-slate-600 bg-slate-100" : success
    ? "bg-[#ddf7eb] text-[#097151]"
    : "bg-[#ffeddf] text-[#a13e14]";

  return (
    <span aria-hidden="true" className={`grid size-12 shrink-0 place-items-center rounded-full sm:size-14 ${color}`}>
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {checking ? (
          <path className="origin-center motion-safe:animate-spin" d="M21 12a9 9 0 1 1-9-9" />
        ) : (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d={success ? "m8 12 3 3 5-6" : "M12 8v5m0 3h.01"} />
          </>
        )}
      </svg>
    </span>
  );
}

export default function Home() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ status: Health; time: Date } | null>(null);
  const status = result?.status ?? "checking";
  const [title, description] = messages[status];

  useEffect(() => {
    const controller = new AbortController();
    checkHealth(controller.signal).then((status) => {
      if (!controller.signal.aborted) setResult({ status, time: new Date() });
    });
    return () => controller.abort();
  }, [attempt]);

  return (
    <>
      <header className="border-b border-[#dfe7e1] bg-white">
        <div className="mx-auto flex h-18 max-w-5xl items-center justify-between px-5 sm:h-21 sm:px-10">
          <div className="flex items-center gap-2 text-xl font-bold tracking-tight sm:gap-3 sm:text-2xl">
            <Image src="/icon.svg" alt="" width={40} height={40} className="size-8 sm:size-10" />
            <span>Coaching<span className="text-[#117463]">Flow</span></span>
          </div>
          <span className="flex items-center gap-2 text-xs font-medium text-[#47605c] sm:text-sm">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <rect x="3" y="4" width="18" height="13" rx="2" />
              <path d="M12 17v3m-4 0h8" />
            </svg>
            <span>Local<span className="hidden sm:inline"> development</span></span>
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[856px] px-5 pt-12 pb-16 sm:px-10 sm:pt-[clamp(4rem,11vh,8rem)]">
        <div className="mb-5 flex flex-col items-baseline justify-between gap-2 sm:mb-6 sm:flex-row">
          <h1 className="text-[1.75rem] font-bold tracking-tight sm:text-4xl">System status</h1>
          <span className="text-sm text-[#506862] tabular-nums">
            {result ? (
              <>Last checked <time dateTime={result.time.toISOString()}>{dhakaTime.format(result.time)} Dhaka</time></>
            ) : "Checking now…"}
          </span>
        </div>

        <section aria-label="Database connection" className="overflow-hidden rounded-3xl border border-[#cfdfd8] bg-white shadow-[0_8px_32px_-12px_#164c4821]">
          <ConnectionPath connected={status === "connected"} />
          <div className="flex flex-col items-stretch justify-between gap-6 border-t border-[#dceae5] p-5 sm:flex-row sm:items-center sm:p-8">
            <div role="status" aria-atomic="true" className="flex items-start gap-3 sm:items-center sm:gap-4">
              <StatusIcon status={status} />
              <div>
                <h2 className="text-xl leading-tight font-bold tracking-tight sm:text-2xl">{title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-[#506862] sm:text-base">{description}</p>
              </div>
            </div>
            <button
              type="button"
              aria-disabled={!result}
              onClick={() => {
                if (!result) return;
                setResult(null);
                setAttempt((previous) => previous + 1);
              }}
              className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0b6156] px-6 font-semibold text-white transition-colors hover:bg-[#084b42] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#0b6156] aria-disabled:cursor-wait aria-disabled:opacity-70"
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 11a8 8 0 1 0-1.6 6M20 4v7h-7" />
              </svg>
              Retry
            </button>
          </div>
        </section>
        <nav className="mt-6 flex flex-wrap justify-center gap-4 text-sm font-semibold text-[#0b6156]">
          <Link href="/login">Sign in</Link>
          <Link href="/register">Create a center</Link>
          <Link href="/workspace">My centers</Link>
        </nav>
      </main>
    </>
  );
}
