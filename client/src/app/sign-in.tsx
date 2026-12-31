"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AccountCard, Fields } from "./account";
import { request, message, ok } from "./api";

export function SignIn({ joining = false }: { joining?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (joining) {
      // The fragment stays in the browser, out of the web server's request log.
      const token = window.location.hash.slice(1);
      if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
        setError("Open the full invitation link from your center owner.");
        return;
      }
      data.token = token;
    }
    setBusy(true);
    setError("");
    try {
      await request(joining ? "/auth/accept-invitation" : "/auth/login", ok, data);
      window.location.replace("/workspace");
    } catch (error) {
      setBusy(false);
      setError(message(error));
    }
  }

  return <AccountCard title={joining ? "Join as a teacher" : "Welcome back"}
    intro={joining ? "Use the invited email. If you already have an account, use its password to keep your existing profile." : "Sign in to your coaching center."}>
    <form onSubmit={submit} className="account-form">
      <Fields mode={joining ? "join" : "login"} />
      {error && <p role="alert" className="notice">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? "Please wait…" : joining ? "Join center" : "Sign in"}</button>
    </form>
    {joining ? <Link className="account-link" href="/login">Return to sign in</Link>
      : <Link className="account-link" href="/register">Create a center</Link>}
  </AccountCard>;
}
