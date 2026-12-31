import { z } from "zod";

const person = z.object({ id:z.uuid(), name:z.string() });
const batch = person.extend({
  subject:z.string(), capacity:z.number().positive(), monthlyFee:z.string().nullable(), enrolled:z.number(),
});
export const teams = z.array(person.extend({role:z.string(),email:z.email()}));
export const batches = z.array(batch);
export const roster = batch.extend({
  teachers:z.array(person),
  students:z.array(person.extend({code:z.string(),enrollmentId:z.uuid(),enrolledAt:z.iso.datetime()})),
});
export type Roster = z.infer<typeof roster>;
export const created = z.object({id:z.uuid()});

export function Seats({data}:{data:z.infer<typeof batch>}) {
  const [whole, fraction] = data.monthlyFee?.split(".") ?? [];
  const fee = whole && Number(whole).toLocaleString("en-BD") + (fraction==="00" ? "" : "."+fraction);
  return <div className="mt-3">
    <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm font-medium text-[#365650]">
      <span>{data.enrolled} of {data.capacity} seats{data.enrolled>=data.capacity ? " · Full" : ""}</span>
      {fee && <span>৳{fee} / month</span>}
    </div>
    <div className="h-2 overflow-hidden rounded-full bg-[#d4e8e0]" aria-hidden="true">
      <div className="h-full rounded-full bg-[#13846c]" style={{width:(100*data.enrolled/data.capacity)+"%"}}/>
    </div>
  </div>;
}
