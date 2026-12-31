import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { setup, cookies } from "./support.js";

async function batches(t:TestContext) {
  const context = await setup(t);
  const {api, first, second, scope, lastSeat} = context;
  const data = {name:scope.teacherAssignedTo,subject:"Mathematics",capacity:lastSeat.capacity,monthlyFee:"1500.00"};
  const post = (path:string, body:unknown, cookie=first.cookie) => api(path,body,cookie);
  const get = (path:string, cookie=first.cookie) => api(path,undefined,cookie);
  async function make(path:string, body:unknown, cookie=first.cookie):Promise<string> {
    const result = await post(path,body,cookie);
    assert.equal(result.status,201);
    return (await result.json()).id;
  }
  const math = await make("/batches",data);
  const physics = await make("/batches",{...data,name:scope.teacherDeniedBatch,subject:"Physics",monthlyFee:"0"});
  const student = {name:scope.nameInA,code:scope.localStudentCodeInBothCenters};
  const rafi = await make("/students",student);
  const mira = await make("/students",{...student,name:scope.nameInB},second.cookie);
  const enroll = (id:string,batch=math,cookie=first.cookie)=>post("/batches/"+batch+"/enrollments",{studentId:id},cookie);
  const roster = (id:string,cookie=first.cookie)=>get("/batches/"+id+"/roster",cookie);
  return {...context, math, physics, rafi, mira, get, post, data, enroll, roster};
}

test("only assigned teachers can read a roster, and only owners can change it", async t => {
  const {math,physics,rafi,mira,post,get,roster,enroll,first,second,invite,api,me,password,base,scope} = await batches(t);
  const teacher = async (email:string,owner=first) => {
    const {token} = await (await invite(email,owner)).json();
    const cookie = cookies(await api("/auth/accept-invitation",{name:"Teacher",password,email,token}));
    return {cookie, id:(await (await me(cookie)).json()).user.id};
  };
  const staff = await teacher("teach@example.test");
  const foreign = await teacher("other@example.test",second);
  const assign = (teacherId:string,cookie=first.cookie)=>post("/batches/"+math+"/teachers",{teacherId},cookie);
  assert.equal((await assign(foreign.id)).status,409);
  assert.equal((await assign(first.userId)).status,409);
  assert.equal((await assign(staff.id,staff.cookie)).status,403);
  assert.equal((await assign(staff.id)).status,201);
  assert.equal((await assign(staff.id)).status,409);
  assert.equal((await enroll(mira)).status,404);
  assert.equal((await enroll(rafi,math,staff.cookie)).status,403);
  assert.equal((await enroll(rafi)).status,201);
  assert.equal((await get("/students",staff.cookie)).status,403);
  assert.equal((await roster(math,second.cookie)).status,404);
  assert.equal((await roster(physics,staff.cookie)).status,404);
  const choices = await (await get("/batches",staff.cookie)).json();
  assert.deepEqual(choices.map((b:{id:string})=>b.id),[math]);
  const view = await (await roster(math,staff.cookie)).json();
  assert.equal(view.monthlyFee,null);
  assert.equal(view.students[0].name,scope.nameInA);
  assert.equal(view.teachers[0].id,staff.id);
  const removed = await fetch(base+"/batches/"+math+"/teachers/"+staff.id,{
    method:"DELETE",headers:{origin:"http://127.0.0.1:3000",cookie:first.cookie,"X-CoachingFlow":"1"},
  });
  assert.equal(removed.status,200);
  assert.equal((await roster(math,staff.cookie)).status,404);
});

test("at 29 of 30 seats simultaneous requests yield exactly one enrollment", async t => {
  const {lastSeat,math,physics,rafi,enroll,roster,pool,first} = await batches(t);
  assert.equal((await enroll(rafi)).status,201);
  assert.equal((await enroll(rafi)).status,409);
  assert.equal((await enroll(rafi,physics)).status,201);
  const students = await pool.query(
    `INSERT INTO students(center_id,name,code)
     SELECT $1, 'Fixture '||i, 'SEAT-'||i FROM generate_series(1,$2::int) i RETURNING id`,
    [first.centerId,lastSeat.activeBefore-1+lastSeat.concurrentNewStudents]);
  const ids:string[] = students.rows.map(row=>row.id);
  const candidates = ids.splice(lastSeat.activeBefore-1);
  for (const id of ids) assert.equal((await enroll(id)).status,201);
  const before = await (await roster(math)).json();
  assert.equal(before.monthlyFee,"1500.00");
  assert.equal(before.enrolled,lastSeat.activeBefore);
  // Hold the actual batch lock until both API transactions are waiting.
  const blocker = await pool.connect();
  let results:Promise<Response[]> | undefined;
  try {
    await blocker.query("BEGIN");
    await blocker.query("SELECT id FROM batches WHERE center_id=$1 AND id=$2 FOR UPDATE",[first.centerId,math]);
    results = Promise.all(candidates.map(id=>enroll(id)));
    let waiting = 0;
    for (let i=0; i<100 && waiting<2; i++) {
      const check = await pool.query(`SELECT count(*)::int AS n FROM pg_stat_activity
        WHERE datname=current_database() AND wait_event_type='Lock'
          AND query LIKE 'SELECT capacity FROM batches%'`);
      waiting = check.rows[0].n;
      if (waiting<2) await new Promise(resolve=>setTimeout(resolve,10));
    }
    assert.ok(waiting>=2,"Both transactions must be queued on the batch");
  } finally {
    await blocker.query("ROLLBACK");
    blocker.release();
  }
  const responses = await results;
  assert.equal(responses.filter(r=>r.status===201).length,lastSeat.expectedSuccessfulEnrollments);
  assert.deepEqual(responses.map(r=>r.status).sort(),[201,409]);
  const after = await (await roster(math)).json();
  assert.equal(after.students.length,lastSeat.expectedActiveAfter);
  assert.equal(after.students.filter((s:{id:string})=>candidates.includes(s.id)).length,1);
});

test("fees, capacity, withdrawals, re-enrollment and archival preserve history", async t=>{
  const {data,math,physics,rafi,post,enroll,roster,pool,first,second} = await batches(t);
  for (const patch of [{capacity:0},{capacity:1.5},{monthlyFee:"-1"},{monthlyFee:"1.111"}]) {
    assert.equal((await post("/batches",{...data,...patch})).status,400);
  }
  const {id} = await (await enroll(rafi)).json();
  const path = "/batches/"+math+"/enrollments/"+id+"/withdraw";
  assert.equal((await post(path,{},second.cookie)).status,404);
  assert.equal((await post(path,{})).status,200);
  assert.equal((await enroll(rafi)).status,201);
  assert.equal((await post(path,{})).status,404);
  assert.equal((await enroll(rafi,physics)).status,201);
  assert.equal((await post("/students/"+rafi+"/archive",{})).status,200);
  assert.equal((await enroll(rafi)).status,404);
  assert.equal((await (await roster(math)).json()).enrolled,0);
  assert.equal((await (await roster(physics)).json()).enrolled,0);
  const {rowCount} = await pool.query("SELECT 1 FROM enrollments WHERE center_id=$1 AND student_id=$2 AND withdrawn_at IS NOT NULL",[first.centerId,rafi]);
  assert.equal(rowCount,3);
});

test("database constraints independently reject duplicate or cross-center enrollment", async t => {
  const {pool,first,math,rafi,mira,enroll} = await batches(t);
  assert.equal((await enroll(rafi)).status,201);
  const insert = (id:string) => pool.query(
    "INSERT INTO enrollments(center_id,batch_id,student_id) VALUES ($1,$2,$3)",[first.centerId,math,id]);
  await assert.rejects(insert(rafi),{code:"23505",constraint:"active_batch_student"});
  await assert.rejects(insert(mira),{code:"23503"});
});
