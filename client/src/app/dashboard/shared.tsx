"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { z } from "zod";
import { Header } from "../account";
import { authorized, message, RequestError } from "../api";

const centerSchema = z.object({ id:z.uuid(), name:z.string(), role:z.enum(["owner","teacher","student"]) });
const session = z.object({centerId:z.uuid(), centers:z.array(centerSchema)});
export type Center = z.infer<typeof centerSchema>;

export function Resource<T>({ path, schema, centerId, children }: {
  path:string; schema:z.ZodType<T>; centerId?:string;
  children:(data:T, reload:()=>void)=>ReactNode;
}) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<{key:string; data:T} | {key:string; error:string}>();
  const key = JSON.stringify([path,centerId,version]);
  function reload() { setVersion(n => n+1); }

  useEffect(() => {
    let active = true;
    authorized(path, schema, undefined, {centerId}).then(data => {
      if (active) setResult({ key, data });
    }).catch(error => {
      if (!active) return;
      if (error instanceof RequestError && error.status === 401) window.location.replace("/login");
      else setResult({ key, error:message(error) });
    });
    return () => { active = false; };
  }, [key,path,schema,centerId]);

  if (result?.key !== key) return <p role="status" className="py-5">Loading…</p>;
  if ("error" in result) return <div className="panel">
    <p role="alert" className="notice">{result.error}</p>
    <button className="secondary mt-3" onClick={reload}>Retry</button>
  </div>;
  return children(result.data, reload);
}

export function Dashboard({ children }: {children:(center:Center)=>ReactNode}) {
  return <>
    <Header><Link href="/workspace">My center</Link></Header>
    <main className="mx-auto max-w-5xl px-4 py-7 sm:px-10 sm:py-12">
      <Resource path="/auth/me" schema={session}>{me => {
        const center = me.centers.find(item => item.id === me.centerId);
        if (!center) return <p role="alert">Select an active center.</p>;
        return <>
          <nav className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-[#0b6156]">
            <Link href="/workspace" className="mr-auto [overflow-wrap:anywhere]">{center.name}</Link>
            {center.role === "owner" && <Link href="/dashboard/students">Students</Link>}
            {center.role !== "student" && <Link href="/dashboard/batches">Batches</Link>}
          </nav>
          {children(center)}
        </>;
      }}</Resource>
    </main>
  </>;
}

export function useAction() {
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  async function run(action:()=>Promise<void>) {
    setBusy(true);
    setError("");
    try { await action(); }
    catch (err) { setError(message(err)); }
    finally { setBusy(false); }
  }
  return {busy,run,alert:error && <p className="notice" role="alert">{error}</p>};
}
