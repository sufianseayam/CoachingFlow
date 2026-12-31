"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, CircleHelp, GraduationCap, Layers, RefreshCw, UsersRound, X } from "lucide-react";
import { Header } from "./account";
import { ConnectionPath } from "./connection-path";
import { checkHealth, type Health } from "./health";

const shortcuts = [
  { title:"Students", icon:GraduationCap, href:"/dashboard/students", text:"Manage profiles, records, and student accounts.", tone:"lilac" },
  { title:"Batches", icon:Layers, href:"/dashboard/batches", text:"Organize classes, assign teachers, and track seats.", tone:"peach" },
  { title:"Teaching team", icon:UsersRound, href:"/workspace", text:"Invite teachers and manage your center’s team.", tone:"mint" },
];
const messages = {
  checking:"Checking connection", connected:"Database connected",
  unavailable:"Database unavailable", unreachable:"Health check failed",
};
const dhakaTime = new Intl.DateTimeFormat("en-US", { timeZone:"Asia/Dhaka", timeStyle:"medium" });

export default function Home() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ status: Health; time: Date } | null>(null);
  const status = result?.status ?? "checking";
  const guide = useRef<HTMLDialogElement>(null);
  const diagnostic = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    checkHealth(controller.signal).then((status) => {
      if (!controller.signal.aborted) setResult({ status, time: new Date() });
    });
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    if (!result) return;
    setResult(null);
    setAttempt(previous => previous + 1);
  }

  return <>
    <Header>
      <button className="status-link" onClick={()=>diagnostic.current?.showModal()}>
        <span className={"dot "+status}/>System status
      </button>
      <Link href="/login" className="login-link">Sign in</Link>
      <Link className="primary workspace-link" href="/workspace">My workspace <ArrowUpRight size={17}/></Link>
    </Header>
    <main className="wrap landing">
      <section className="hero">
        <Image src="/campus.webp" alt="" className="campus" width={1536} height={1024} unoptimized priority />
        <div className="hero-copy">
          <h1>Your coaching center,<br/><span>all in one place.<svg viewBox="0 0 300 22" preserveAspectRatio="none" aria-hidden="true">
            <path fill="#ffb743" d="M0 14Q137-7 295 8Q306 11 294 14Q165 6 3 19Z"/>
          </svg></span></h1>
          <p>Manage students, organize batches, and bring your teaching team together in one workspace.</p>
          <div className="hero-actions">
            <Link href="/register" className="primary">Create a center <ArrowRight size={18}/></Link>
            <button className="secondary" onClick={()=>guide.current?.showModal()}><CircleHelp size={18}/> How it works</button>
          </div>
        </div>
      </section>
      <section aria-labelledby="access-title" className="quick">
        <h2 id="access-title">Quick access</h2>
        <div className="quick-grid">
          {shortcuts.map(({title, text, icon:Icon, tone, href}) =>
            <Link key={title} href={href} className={"shortcut "+tone}>
              <span className="spot"><Icon size={27} strokeWidth={1.9} /></span>
              <ArrowUpRight aria-hidden="true" className="shortcut-arrow" size={21}/>
              <h3>{title}</h3>
              <p>{text}</p>
            </Link>)}
        </div>
      </section>
      <footer className="health">
        <button onClick={()=>diagnostic.current?.showModal()} className="inline-link">
          <span className={"dot "+status}/><span role="status">{messages[status]}</span>
        </button>
        {result && <time dateTime={result.time.toISOString()}>Last checked {dhakaTime.format(result.time)} Dhaka</time>}
        <button onClick={retry} disabled={!result} className="inline-link"><RefreshCw size={14}/> Retry</button>
      </footer>
    </main>
    <dialog ref={guide} className="overlay" aria-labelledby="guide-title">
      <button className="close" aria-label="Close guide" onClick={()=>guide.current?.close()}><X size={20}/></button>
      <span className="spot lilac"><BookOpen size={25}/></span>
      <h2 id="guide-title">How it works</h2>
      <ol className="guide">
        <li><strong>Create your center</strong>Register as an owner, then sign in to your workspace.</li>
        <li><strong>Bring your team together</strong>Invite teachers by link and add students to your directory.</li>
        <li><strong>Build your first batch</strong>Set a fee and capacity, assign a teacher, and enroll students.</li>
      </ol>
      <Link href="/register" className="primary">Create a center <ArrowRight size={17}/></Link>
      <Link href="/login" className="account-link">Already a member? Sign in</Link>
    </dialog>
    <dialog ref={diagnostic} className="overlay" aria-labelledby="health-title">
      <button className="close" aria-label="Close status" onClick={()=>diagnostic.current?.close()}><X size={20}/></button>
      <h2 id="health-title">System status</h2>
      <ConnectionPath connected={status==="connected"}/>
      <p role="status" className="my-5 flex items-center gap-3 font-semibold">
        <span className={"dot "+status}/>{status==="connected" ? "PostgreSQL responded to the API." : status==="checking" ? "Checking PostgreSQL…" : "Connection failed"}
      </p>
      {status==="unavailable" && <p className="mb-4">Check the PostgreSQL connection, then retry.</p>}
      {status==="unreachable" && <p className="mb-4">Check that the API is running, then retry.</p>}
      <button onClick={retry} disabled={!result} className="primary w-full"><RefreshCw size={16}/> Retry</button>
    </dialog>
  </>;
}
