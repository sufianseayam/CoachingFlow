import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { randomUUID } from "node:crypto";
import { fixture } from "./support.js";

function cookies(response: Response) {
  const values = response.headers.getSetCookie();
  assert.equal(values.length, 2);
  assert.ok(values.every(value => value.includes("HttpOnly") && value.includes("SameSite=Lax")));
  return values.map(value => value.split(";")[0]).join("; ");
}

async function setup(t: TestContext) {
  const ctx = await fixture(t);
  const { api, a, b, password } = ctx;
  async function owner(data: typeof a) {
    const registration = await api("/auth/register",data);
    assert.equal(registration.status,201);
    const { centerId, userId } = await registration.json();
    const signed = await api("/auth/login",{ email:data.email,password });
    assert.equal(signed.status,200);
    assert.deepEqual(await signed.json(),{ ok:true });
    return { centerId: centerId as string, userId: userId as string, cookie:cookies(signed) };
  }
  const first = await owner(a);
  const second = await owner(b);
  const invite = (email: string, by = first) =>
    api("/centers/"+by.centerId+"/invitations", {email,role:"teacher"}, by.cookie);
  const team = (id: string, cookie: string) => api("/centers/"+id+"/members", undefined, cookie);
  const me = (cookie: string) => api("/auth/me", undefined, cookie);
  return { ...ctx, first, second, invite, team, me };
}

test("anonymous, cross-center, unknown ID and CSRF requests cannot read or write another team", async t => {
  const {first,second,team,me,api,base,a,b,password} = await setup(t);
  assert.equal((await me("")).status,401);
  assert.equal((await team(first.centerId,"")).status,401);
  const user = await (await me(first.cookie)).json();
  assert.deepEqual(user.centers,[{id:first.centerId,name:a.centerName,role:"owner"}]);
  assert.deepEqual((await (await team(second.centerId,second.cookie)).json()).map((m: {email:string}) => m.email),[b.email]);
  const denied = await team(second.centerId,first.cookie);
  const missing = await team(randomUUID(),first.cookie);
  assert.equal(denied.status,403);
  assert.equal(missing.status,403);
  assert.deepEqual(await denied.json(),await missing.json());
  assert.equal((await api("/auth/select-center",{centerId:second.centerId},first.cookie)).status,403);
  assert.equal((await api("/centers/"+second.centerId+"/invitations",{email:a.email,role:"teacher"},first.cookie)).status,403);
  assert.equal((await api("/auth/logout",{},first.cookie,"https://other.example")).status,403);
  const noHeader = await fetch(base+"/auth/logout",{method:"POST",headers:{cookie:first.cookie,origin:"http://127.0.0.1:3000"}});
  assert.equal(noHeader.status,403);
  assert.equal((await me(first.cookie)).status,200);
  assert.equal((await api("/auth/login",{email:a.email,password:password+"x"})).status,401);
});

test("only one concurrent refresh succeeds, and logout revokes outstanding access", async t => {
  const {first,api,me} = await setup(t);
  const rotate = () => api("/auth/refresh",{},first.cookie);
  const results = await Promise.all([rotate(),rotate()]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,401]);
  const winner = results.find(r=>r.ok);
  assert.ok(winner);
  const next = cookies(winner);
  assert.ok(next!==first.cookie);
  assert.equal((await rotate()).status,401);
  assert.equal((await me(next)).status,200);
  assert.equal((await api("/auth/logout",{},next)).status,200);
  assert.equal((await me(next)).status,401);
  assert.equal((await me(first.cookie)).status,401);
  assert.equal((await api("/auth/refresh",{},next)).status,401);
});

test("single-use teacher invite binds role, email and center and honors revocation", async t => {
  const {first,second,api,pool,me,team,invite,password} = await setup(t);
  const email = "teacher@example.test";
  const issued = await invite(email);
  assert.equal(issued.status,201);
  const {token} = await issued.json();
  const input = { email,token,password,name:"Teacher" };
  const accept = (data: unknown) => api("/auth/accept-invitation",data);
  assert.equal((await accept({...input,email:"other@example.test"})).status,410);
  assert.equal((await accept({...input,role:"owner"})).status,400);
  const results = await Promise.all([accept(input),accept(input)]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,410]);
  const success = results.find(r=>r.ok);
  assert.ok(success);
  const teacher = cookies(success);
  assert.equal((await accept(input)).status,410);
  const account = await (await me(teacher)).json();
  assert.equal(account.centerId,first.centerId);
  assert.equal(account.centers[0].role,"teacher");
  assert.equal((await team(first.centerId,teacher)).status,403);
  assert.equal((await api("/centers/"+first.centerId+"/invitations",{email,role:"teacher"},teacher)).status,403);
  assert.equal((await (await team(first.centerId,first.cookie)).json()).length,2);
  assert.equal((await (await team(second.centerId,second.cookie)).json()).length,1);
  await pool.query("UPDATE memberships SET revoked_at=now() WHERE user_id=$1 AND center_id=$2",[account.user.id,first.centerId]);
  assert.equal((await me(teacher)).status,403);
  assert.equal((await api("/auth/refresh",{},teacher)).status,401);
  assert.equal((await api("/auth/login",{email,password})).status,403);
});

test("expired invitations fail, existing accounts must authenticate and can switch roles", async t => {
  const {first,second,api,pool,me,team,invite,password,b} = await setup(t);
  const expired = await (await invite("expired@example.test")).json();
  await pool.query("UPDATE invitations SET expires_at=now()-interval '1 second'");
  const accept = (data: unknown) => api("/auth/accept-invitation",data);
  assert.equal((await accept({email:"expired@example.test",name:"Past",password,token:expired.token})).status,410);
  const {token} = await (await invite(b.email)).json();
  const data = {email:b.email,name:"Different",password,token};
  assert.equal((await accept({...data,password:password+"x"})).status,401);
  const joined = await accept(data);
  assert.equal(joined.status,200);
  const session = cookies(joined);
  const account = await (await me(session)).json();
  assert.equal(account.user.name,b.name);
  assert.equal(account.centers.length,2);
  assert.equal(account.centerId,first.centerId);
  assert.equal((await team(second.centerId,session)).status,403);
  assert.equal((await api("/auth/select-center",{centerId:second.centerId},session)).status,200);
  assert.equal((await team(second.centerId,session)).status,200);
  assert.equal((await team(first.centerId,session)).status,403);
  await pool.query("UPDATE refresh_sessions SET expires_at=now()-interval '1 second'");
  assert.equal((await me(session)).status,401);
  assert.equal((await api("/auth/refresh",{},session)).status,401);
});
