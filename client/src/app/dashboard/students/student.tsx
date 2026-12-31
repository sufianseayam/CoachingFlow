import { z } from "zod";
import type { FormEvent } from "react";
import { authorized } from "../../api";
import { useAction } from "../shared";

export const studentSchema = z.object({
  id:z.uuid(), name:z.string(), code:z.string(), archivedAt:z.string().nullable(), linked:z.boolean(),
});
export type Student = z.infer<typeof studentSchema>;
export const directorySchema = z.object({
  students:z.array(studentSchema), total:z.number(), page:z.number(), limit:z.number(),
});

export function StudentForm({ centerId, student, saved }: {
  centerId:string; student?:Student; saved:(student:Student)=>void
}) {
  const action = useAction();
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    action.run(async () => {
      const record = await authorized(student ? "/students/"+student.id : "/students",
        studentSchema,data,{centerId,method:student ? "PATCH" : undefined});
      saved(record);
    });
  }
  return <form className="account-form" onSubmit={submit}>
    <h2 className="text-xl font-bold">{student ? "Edit student" : "Add student"}</h2>
    <label>Student name<input name="name" defaultValue={student?.name} required maxLength={100}/></label>
    <label>Student code<input name="code" className="uppercase" defaultValue={student?.code}
      required pattern={"[a-zA-Z0-9_\\-]+"} maxLength={32} placeholder="ST-001"/>
      <span className="text-xs font-normal text-[#506862]">Letters A–Z, numbers, hyphens or underscores.</span></label>
    {action.alert}
    <button disabled={action.busy} className="primary">{action.busy ? "Saving…" : student ? "Save changes" : "Add student"}</button>
  </form>;
}
