"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { z } from "zod";
import { Header } from "../account";
import { authorized, message, ok, request, RequestError } from "../api";
import { Invite } from "./invite";

const role = z.enum(["owner", "teacher", "student"]);
const user = z.object({ id: z.uuid(), name: z.string(), email: z.email() });
const account = z.object({
  user, centerId: z.uuid(),
  centers: z.array(z.object({ id: z.uuid(), name: z.string(), role })),
});
const team = z.array(user.extend({ role }));

async function load() {
  const me = await authorized("/auth/me", account);
  const center = me.centers.find(center => center.id === me.centerId);
  if (!center) throw new RequestError(403, "This membership is no longer active.");
  const members = center.role === "owner" ?
    await authorized("/centers/" + center.id + "/members", team) : [];
  return { ...me, center, members };
}
type Data = Awaited<ReturnType<typeof load>>;

export function Workspace() {
  const [data, setData] = useState<Data>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    load().then(result => {
      if (active) setData(result);
    }).catch(error => {
      if (!active) return;
      if (error instanceof RequestError && error.status === 401) window.location.replace("/login");
      else setError(message(error));
    });
    return () => { active = false; };
  }, [attempt]);

  function reload() {
    setData(undefined);
    setError("");
    setAttempt(previous => previous + 1);
  }

  async function change(centerId?: string) {
    setBusy(true);
    try {
      if (!centerId) {
        await request("/auth/logout", ok, {});
        window.location.replace("/login");
      } else {
        await authorized("/auth/select-center", ok, { centerId });
        reload();
      }
    } catch (error) {
      setData(undefined);
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <Header><button disabled={busy} onClick={() => change()}>Sign out</button></Header>
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-10 sm:py-14">
      {error ? <section className="panel">
        <p className="notice mb-4" role="alert">{error}</p>
        <button onClick={reload} className="primary">Retry</button>
        <Link className="account-link text-left" href="/login">Sign in again</Link>
      </section> : !data ? <p role="status">Loading your center…</p> :
        <>
          <section className="panel diagram flex flex-wrap items-center justify-between gap-5">
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <p className="mb-2 text-sm font-semibold text-[#0b6156]">My center</p>
              <h1 className="text-3xl font-bold tracking-tight">{data.center.name}</h1>
              <p className="mt-2">{data.user.name} · <span className="capitalize">{data.center.role}</span></p>
            </div>
            {data.centers.length > 1 && <label className="field w-full sm:w-64">Switch center
              <select value={data.centerId} disabled={busy} onChange={event => change(event.target.value)}>
                {data.centers.map(center => <option key={center.id} value={center.id}>{center.name} · {center.role}</option>)}
              </select>
            </label>}
          </section>
          <nav className="mt-5 flex flex-wrap gap-3">
            {data.center.role === "owner" && <Link className="primary" href="/dashboard/students">Students</Link>}
            {data.center.role !== "student" && <Link className="primary" href="/dashboard/batches">Batches</Link>}
            {data.center.role === "student" && <Link className="primary" href="/dashboard/students/me">My student record</Link>}
          </nav>
          {data.center.role === "owner" ?
            <div className="mt-5 grid gap-5 md:grid-cols-[1.5fr_1fr]">
              <section className="panel">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h2 className="text-xl font-bold">Center team</h2>
                  <button type="button" onClick={reload} className="text-sm font-semibold text-[#0b6156]">Refresh</button>
                </div>
                <ul className="divide-y divide-[#dfe7e1]">
                  {data.members.map(person => <li className="flex items-center gap-3 py-4" key={person.id}>
                    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-[#def4e9] font-bold text-[#0b6156]">{Array.from(person.name)[0]}</span>
                    <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                      <p className="font-semibold">{person.name}</p>
                      <p className="text-sm text-[#506862]">{person.email}</p>
                    </div>
                    <span className="text-sm capitalize">{person.role}</span>
                  </li>)}
                </ul>
                {data.members.length === 1 && <p className="text-sm text-[#506862]">Teachers will appear here after they join.</p>}
              </section>
              <Invite key={data.centerId} centerId={data.centerId} />
            </div> :
            <section className="panel mt-5">
              <h2 className="text-xl font-bold">Membership active</h2>
              <p className="mt-2 text-[#506862]">You have joined this center as a {data.center.role}.</p>
            </section>}
          <Link href="/" className="account-link">System status</Link>
        </>}
    </main>
  </>;
}
