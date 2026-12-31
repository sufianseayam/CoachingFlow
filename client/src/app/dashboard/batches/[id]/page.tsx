"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { authorized, ok } from "../../../api";
import { Dashboard, Resource, useAction } from "../../shared";
import { roster, Seats } from "../batch";
import { Assignments, Enroll, type Props } from "../manage";

const date = new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Dhaka"});

function Roster({data, centerId, reload, owner}:Props & {owner:boolean}) {
  const [confirm,setConfirm] = useState("");
  const action = useAction();
  function withdraw(id:string) {
    action.run(async()=>{
      await authorized("/batches/"+data.id+"/enrollments/"+id+"/withdraw",ok,{},{centerId});
      reload();
    });
  }

  return <>
    <section className="panel diagram mb-5 [overflow-wrap:anywhere]">
      <p className="font-semibold text-[#0b6156]">{data.subject}</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight">{data.name}</h1>
      <Seats data={data}/>
    </section>
    <div className={owner ? "grid items-start gap-5 md:grid-cols-[1.5fr_1fr]" : ""}>
      <section className="panel">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Class roster</h2>
          <button className="text-sm font-semibold text-[#0b6156]" onClick={reload}>Refresh</button>
        </div>
        {!data.students.length && <p className="text-[#506862]">No students enrolled yet.</p>}
        {action.alert}
        <ul className="divide-y divide-[#dfe7e1]">
          {data.students.map(student=><li key={student.enrollmentId} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <p className="text-sm font-semibold text-[#0b6156]">{student.code}</p>
              <h3 className="font-bold">{owner ? <Link href={"/dashboard/students/"+student.id}>{student.name}</Link> : student.name}</h3>
              <p className="text-sm text-[#506862]">Joined {date.format(new Date(student.enrolledAt))}</p>
            </div>
            {owner && (confirm===student.enrollmentId ?
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <button className="secondary text-red-800" disabled={action.busy} onClick={()=>withdraw(student.enrollmentId)}>Confirm withdrawal</button>
                <button onClick={()=>setConfirm("")}>Cancel</button>
              </div> :
              <button className="secondary text-sm" onClick={()=>setConfirm(student.enrollmentId)}>Withdraw</button>)}
          </li>)}
        </ul>
      </section>
      {owner && <aside className="grid min-w-0 gap-5">
        <Enroll data={data} centerId={centerId} reload={reload}/>
        <Assignments data={data} centerId={centerId} reload={reload}/>
      </aside>}
    </div>
  </>;
}

export default function RosterPage() {
  const { id } = useParams<{id:string}>();
  return <Dashboard>{center=>
    <Resource path={"/batches/"+encodeURIComponent(id)+"/roster"} centerId={center.id} schema={roster}>
      {(data,reload)=><Roster data={data} centerId={center.id} reload={reload} owner={center.role==="owner"}/>}
    </Resource>
  }</Dashboard>;
}
