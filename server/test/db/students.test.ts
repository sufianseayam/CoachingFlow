import assert from "node:assert/strict";
import test from "node:test";
import { cookies, setup } from "./support.js";

test("owners manage independent directories, search, page and retain archived records", async t => {
  const { first, second, api, scope, base } = await setup(t);
  const code = scope.localStudentCodeInBothCenters;
  const add = (name: string, cookie: string, value = code) => api("/students", { code:value, name }, cookie);
  const list = async (cookie: string, query = "") => (await api("/students"+query, undefined, cookie)).json();
  assert.equal((await api("/students")).status,401);
  const a = await add(scope.nameInA,first.cookie);
  assert.equal(a.status,201);
  const { id } = await a.json();
  assert.equal((await add(scope.nameInB,second.cookie)).status,201);
  assert.equal((await add("Duplicate",first.cookie," st-001 ")).status,409);
  assert.equal((await list(first.cookie)).students[0].name,scope.nameInA);
  assert.equal((await list(second.cookie)).students[0].name,scope.nameInB);
  assert.equal((await list(first.cookie,"?q=Mira")).total,0);
  assert.equal((await list(second.cookie,"?q=st-00")).total,1);
  assert.equal((await api("/students/"+id,undefined,second.cookie)).status,404);
  assert.equal((await add("Asha",first.cookie,"ST-002")).status,201);
  const page = await list(first.cookie,"?limit=1&page=2");
  assert.equal(page.total,2);
  assert.equal(page.students[0].id,id);
  const edit = (cookie:string) => fetch(base+"/students/"+id,{
    method:"PATCH", headers: {cookie,origin:"http://127.0.0.1:3000","X-CoachingFlow":"1","Content-Type":"application/json"},
    body:JSON.stringify({code, name:"Updated"}),
  });
  assert.equal((await edit(second.cookie)).status,404);
  assert.equal((await (await edit(first.cookie)).json()).name,"Updated");
  assert.equal((await api("/students/"+id+"/archive",{},second.cookie)).status,404);
  assert.equal((await api("/students/"+id+"/archive",{},first.cookie)).status,200);
  assert.equal((await list(first.cookie)).total,1);
  assert.equal((await list(first.cookie,"?status=archived")).students[0].id,id);
  assert.equal((await edit(first.cookie)).status,404);
});

test("only the intended active record is linked and visible to a student", async t => {
  const { first,second,api,password,scope } = await setup(t);
  const add = async (code:string,cookie:string) =>
    (await api("/students",{code,name:scope.nameInA},cookie)).json();
  const student = await add("A",first.cookie);
  const other = await add("B",first.cookie);
  const foreign = await add("A",second.cookie);
  const email = "learner@example.test";
  const invite = (studentId:string) => api("/centers/"+first.centerId+"/invitations",
    {email,role:"student",studentId},first.cookie);
  assert.equal((await invite(foreign.id)).status,404);
  const accept = (token:string, extra = {}) => api("/auth/accept-invitation",{email,name:"Learner",password,token,...extra});
  const firstLink = await (await invite(student.id)).json();
  const { token } = await (await invite(student.id)).json();
  assert.equal((await accept(firstLink.token)).status,410);
  assert.equal((await accept(token,{studentId:other.id})).status,400);
  const joined = await accept(token);
  assert.equal(joined.status,200);
  const session = cookies(joined);
  const get = (id: string) => api("/students/"+id,undefined,session);
  assert.equal((await api("/students",undefined,session)).status,403);
  assert.equal((await (await get("me")).json()).id,student.id);
  assert.equal((await get(student.id)).status,200);
  assert.equal((await get(other.id)).status,404);
  assert.equal((await get(foreign.id)).status,404);
  assert.equal((await api("/students/"+student.id+"/archive",{},session)).status,403);
  assert.equal((await accept(token)).status,410);
  await api("/students/"+student.id+"/archive",{},first.cookie);
  assert.equal((await get("me")).status,404);
});
