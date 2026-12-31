"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { authorized } from "../../../api";
import { Invite } from "../../../workspace/invite";
import { Dashboard, Resource, useAction } from "../../shared";
import { studentSchema, StudentForm } from "../student";

export default function StudentPage() {
  const { id } = useParams<{id:string}>();
  const [confirm, setConfirm] = useState(false);
  const action = useAction();
  return <Dashboard>{center =>
    <Resource path={"/students/"+encodeURIComponent(id)} centerId={center.id} schema={studentSchema}>
      {(student,reload) => <>
        <section className="panel diagram mb-5 [overflow-wrap:anywhere]">
          <p className="mb-1 font-semibold text-[#0b6156]">{student.code}</p>
          <h1 className="text-3xl font-bold tracking-tight">{student.name}</h1>
          <p className="mt-2">{student.archivedAt ? "Archived" : student.linked ? "Account linked" : "No account linked"}</p>
        </section>
        {center.role==="owner" && !student.archivedAt &&
          <div className="grid items-start gap-5 md:grid-cols-2">
            <section className="panel"><StudentForm centerId={center.id} student={student} saved={reload}/></section>
            <div className="grid min-w-0 gap-5">
              {!student.linked && <Invite centerId={center.id} studentId={student.id}/>}
              <section className="panel">
                {confirm ? <>
                  <p>Archive this student and withdraw them from active batches? Their history will be kept.</p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button className="secondary text-red-800" disabled={action.busy} onClick={()=>action.run(async()=>{
                      await authorized("/students/"+student.id+"/archive",studentSchema,{},{centerId:center.id});
                      setConfirm(false);
                      reload();
                    })}>Confirm archive</button>
                    <button onClick={()=>setConfirm(false)}>Cancel</button>
                  </div>{action.alert}
                </> : <button className="font-semibold text-red-800" onClick={()=>setConfirm(true)}>Archive student</button>}
              </section>
            </div>
          </div>}
      </>}
    </Resource>
  }</Dashboard>;
}
