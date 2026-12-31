import { useState, type FormEvent } from "react";
import { z } from "zod";
import { authorized, message } from "../api";

const result = z.object({ token: z.string().length(43), expiresAt: z.iso.datetime() });
const expiry = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka", day:"numeric", month:"short", hour:"numeric", minute:"2-digit",
});

export function Invite({ centerId, studentId }: { centerId: string; studentId?: string }) {
  const role = studentId ? "student" : "teacher";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [invite, setInvite] = useState<{ link: string; email: string; expires: string }>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setError("");
    setBusy(true);
    try {
      const { token, expiresAt } = await authorized("/centers/" + centerId + "/invitations",
        result, { email, role, studentId });
      setInvite({ link: window.location.origin + "/join#" + token, email, expires: expiry.format(new Date(expiresAt)) });
      setStatus("");
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!invite) return;
    try {
      await navigator.clipboard.writeText(invite.link);
      setStatus("Link copied");
    } catch {
      setStatus("Select the link and copy it manually.");
    }
  }

  return <section className="panel self-start">
    <h2 className="text-xl font-bold">Invite a {role}</h2>
    {invite ? <div className="mt-3 grid min-w-0 gap-3 text-sm">
      <p className="break-all">Share privately with <strong>{invite.email}</strong>.</p>
      <p>Expires {invite.expires} (Dhaka).</p>
      <label className="field min-w-0">Invitation link
        <input type="text" readOnly value={invite.link} onFocus={e => e.target.select()} />
      </label>
      <button type="button" className="primary" onClick={copy}>Copy link</button>
      <p className="text-center" role="status">{status}</p>
      <button type="button" className="font-semibold text-[#0b6156]" onClick={() => setInvite(undefined)}>{studentId ? "Replace link" : "Invite another teacher"}</button>
    </div> : <form className="account-form mt-2" onSubmit={submit}>
      <p className="text-sm leading-relaxed text-[#506862]">Create a single-use link valid for 48 hours. {studentId ? "A new link replaces any previous link for this student." : "Share it directly with your teacher."}</p>
      <label>{studentId ? "Student" : "Teacher"} email<input type="email" name="email" autoComplete="off" required maxLength={254} /></label>
      {error && <p className="notice" role="alert">{error}</p>}
      <button disabled={busy} className="primary">{busy ? "Creating…" : "Create invite link"}</button>
    </form>}
  </section>;
}
