"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { z } from "zod";
import { AccountCard, Fields } from "../account";
import { message, request } from "../api";

export default function Register() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const input = Object.fromEntries(new FormData(event.currentTarget));
      await request("/auth/register", z.object({ centerId: z.uuid(), userId: z.uuid() }), input);
      setDone(true);
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }
  if (done) return <AccountCard title="Center created" intro="Your owner account is ready.">
    <Link className="primary" href="/login">Sign in</Link>
  </AccountCard>;

  return <AccountCard title="Create your center" intro="Register as the owner of your coaching center.">
    <form className="account-form" onSubmit={submit}>
      <Fields mode="register" />
      {error && <p className="notice" role="alert">{error}</p>}
      <button disabled={busy} className="primary">{busy ? "Creating…" : "Create center"}</button>
    </form>
    <Link className="account-link" href="/login">Already registered? Sign in</Link>
  </AccountCard>;
}
