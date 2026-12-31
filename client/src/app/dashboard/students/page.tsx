"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dashboard, Resource } from "../shared";
import { directorySchema, StudentForm } from "./student";

export default function StudentsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("active");
  const params = new URLSearchParams({page:String(page), q, status});
  return <Dashboard>{center => center.role !== "owner" ?
    <p role="alert">Only owners can open the directory.</p> : <>
    <h1 className="mb-6 text-3xl font-bold tracking-tight">Students</h1>
    <div className="grid items-start gap-5 md:grid-cols-[1.6fr_1fr]">
      <section className="panel">
        <div className="mb-5 flex gap-5">
          {["active","archived"].map(tab =>
            <button key={tab} aria-pressed={status===tab} className="tab"
              onClick={()=>{setStatus(tab);setPage(1);}}>{tab}</button>)}
        </div>
        <label className="field">Search students<input type="search" placeholder="Name or code"
          value={q} maxLength={100} onChange={e=>{setQ(e.target.value);setPage(1);}}/></label>
        <Resource centerId={center.id} path={"/students?"+params} schema={directorySchema}>
          {data => <>
            <ul className="mt-4 divide-y divide-[#dfe7e1]">
              {data.students.map(student => <li key={student.id}>
                <Link className="flex items-center justify-between gap-3 py-4" href={"/dashboard/students/"+student.id}>
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    <strong>{student.name}</strong><span className="block text-sm text-[#506862]">{student.code}</span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-[#0b6156]">{student.linked ? "Linked" : "View"} →</span>
                </Link>
              </li>)}
            </ul>
            {!data.total && <p className="py-4 text-[#506862]">{q ? "No matching students." : status === "active" ? "Add a student to start your directory." : "No archived students."}</p>}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#dfe7e1] pt-4 text-sm">
              <span>{data.total} {data.total===1?"student":"students"}</span>
              {data.total>data.limit && <div className="flex items-center gap-3">
                <button className="secondary" disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button>
                {page}
                <button className="secondary" disabled={page*data.limit>=data.total} onClick={()=>setPage(page+1)}>Next</button>
              </div>}
            </div>
          </>}
        </Resource>
      </section>
      <aside className="panel"><StudentForm centerId={center.id} saved={item=>router.push("/dashboard/students/"+item.id)}/></aside>
    </div>
  </>}</Dashboard>;
}
