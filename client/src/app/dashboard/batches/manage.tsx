import Link from "next/link";
import { useState, type FormEvent } from "react";
import { authorized, ok } from "../../api";
import { Resource, useAction } from "../shared";
import { directorySchema } from "../students/student";
import { created, teams, type Roster } from "./batch";

export type Props = { data:Roster; centerId:string; reload:()=>void };

export function Assignments({ data,centerId,reload }:Props) {
  const action = useAction();
  const path = "/batches/"+data.id+"/teachers";
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const teacherId = new FormData(event.currentTarget).get("teacherId");
    action.run(async()=>{
      await authorized(path,ok,{teacherId},{centerId});
      reload();
    });
  }
  return <section className="panel">
    <h2 className="text-xl font-bold">Teachers</h2>
    <ul className="mt-2 divide-y divide-[#dfe7e1]">
      {data.teachers.map(person=><li className="flex items-center justify-between gap-3 py-2" key={person.id}>
        <span className="min-w-0 [overflow-wrap:anywhere]">{person.name}</span>
        <button className="text-sm font-semibold text-red-800" disabled={action.busy} onClick={()=>action.run(async()=>{
          await authorized(path+"/"+person.id,ok,undefined,{centerId,method:"DELETE"});
          reload();
        })}>Unassign</button>
      </li>)}
    </ul>
    <Resource path={"/centers/"+centerId+"/members"} schema={teams}>
      {members=>{
        const teachers = members.filter(user=>user.role==="teacher" && !data.teachers.some(p=>p.id===user.id));
        return teachers.length ? <form className="account-form mt-3" onSubmit={submit}>
          <label className="field min-w-0">Select teacher<select name="teacherId" required defaultValue="">
            <option value="" disabled>Choose a teacher</option>
            {teachers.map(user=><option key={user.id} value={user.id}>{user.name} · {user.email}</option>)}
          </select></label>
          <button className="primary" disabled={action.busy}>Assign teacher</button>
        </form> : <Link href="/workspace" className="account-link">Invite a teacher →</Link>;
      }}
    </Resource>
    {action.alert}
  </section>;
}

export function Enroll({data,centerId,reload}:Props) {
  const action = useAction();
  const [q,setQ] = useState("");
  const [page,setPage] = useState(1);
  const params = new URLSearchParams({q,page:String(page),limit:"5"});
  function add(studentId:string) {
    action.run(async()=>{
      await authorized("/batches/"+data.id+"/enrollments",created,{studentId},{centerId});
      reload();
    });
  }
  return <section className="panel">
    <h2 className="mb-3 text-xl font-bold">Enroll students</h2>
    {data.enrolled>=data.capacity ? <p>All seats are taken.</p> : <>
      <label className="field">Find a student<input type="search" placeholder="Name or code" maxLength={100}
        value={q} onChange={event=>{setQ(event.target.value);setPage(1);}}/></label>
      <Resource path={"/students?"+params} centerId={centerId} schema={directorySchema}>
        {result=><>
          <ul className="mt-2 divide-y divide-[#dfe7e1]">
            {result.students.map(student=><li key={student.id} className="flex items-center justify-between gap-2 py-3">
              <span className="min-w-0 [overflow-wrap:anywhere]">{student.name}
                <span className="block text-sm text-[#506862]">{student.code}</span>
              </span>
              {data.students.some(person=>person.id===student.id)
                ? <span className="text-sm text-[#506862]">Enrolled</span>
                : <button className="secondary" disabled={action.busy} onClick={()=>add(student.id)}>Enroll</button>}
            </li>)}
          </ul>
          {!result.total && <p className="py-2 text-sm">No matching students.</p>}
          {result.total>result.limit && <div className="flex justify-between text-sm">
            <button disabled={page===1} className="secondary" onClick={()=>setPage(page-1)}>Previous</button>
            <button disabled={page*result.limit>=result.total} className="secondary" onClick={()=>setPage(page+1)}>Next</button>
          </div>}
        </>}
      </Resource>
      {action.alert}
      <Link className="account-link" href="/dashboard/students">Add a student →</Link>
    </>}
  </section>;
}
