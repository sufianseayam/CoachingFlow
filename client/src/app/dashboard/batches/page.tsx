"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { authorized } from "../../api";
import { Dashboard, Resource, useAction } from "../shared";
import { batches, created, Seats } from "./batch";

function CreateBatch({centerId}:{centerId:string}) {
  const router = useRouter();
  const action = useAction();
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    action.run(async () => {
      const {id} = await authorized("/batches",created,{...data,capacity:Number(data.capacity)},{centerId});
      router.push("/dashboard/batches/"+id);
    });
  }
  return <form onSubmit={submit} className="account-form panel">
    <h2 className="text-xl font-bold">New batch</h2>
    <label>Batch name<input required name="name" maxLength={100} placeholder="SSC Mathematics A"/></label>
    <label>Subject<input required name="subject" maxLength={100} placeholder="Mathematics"/></label>
    <label>Seats<input name="capacity" type="number" min="1" max="2147483647" step="1" required placeholder="30"/></label>
    <label>Monthly fee (৳)<input name="monthlyFee" inputMode="decimal" required
      pattern={"[0-9]{1,10}([.][0-9]{1,2})?"} placeholder="1500.00" title="Use taka with up to two decimal places"/></label>
    {action.alert}
    <button className="primary" disabled={action.busy}>{action.busy?"Creating…":"Create batch"}</button>
  </form>;
}

export default function BatchPage() {
  return <Dashboard>{center => {
    const owner = center.role==="owner";
    return <>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">{owner ? "Batches" : "My batches"}</h1>
      <div className={owner ? "grid items-start gap-5 md:grid-cols-[1.5fr_1fr]" : ""}>
        <Resource path="/batches" centerId={center.id} schema={batches}>
          {items=>items.length ? <ul className="grid gap-4">
            {items.map(batch=><li key={batch.id}>
              <Link href={"/dashboard/batches/"+batch.id} className="panel block hover:border-[#0b6156]">
                <span className="flex justify-between gap-3 text-sm font-semibold text-[#0b6156]">
                  <span className="min-w-0 [overflow-wrap:anywhere]">{batch.subject}</span>
                  <span className="shrink-0">View roster →</span>
                </span>
                <h2 className="mt-1 text-xl font-bold [overflow-wrap:anywhere]">{batch.name}</h2>
                <Seats data={batch}/>
              </Link>
            </li>)}
          </ul> : <div className="panel diagram">
            <h2 className="mb-2 text-xl font-bold">{owner?"No batches yet":"No assigned batches"}</h2>
            <p>{owner ? "Create a batch, then assign teachers and enroll students." : "Your batches will appear here when the center owner assigns you."}</p>
          </div>}
        </Resource>
        {owner && <CreateBatch centerId={center.id}/>}
      </div>
    </>;
  }}</Dashboard>;
}
