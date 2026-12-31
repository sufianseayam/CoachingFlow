import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, Building2, LockKeyhole, Mail, UserRound } from "lucide-react";

export function Header({ children }: { children?: ReactNode }) {
  return <header className="site-header">
    <div className="wrap header-inner">
      <Link href="/" className="brand">
        <Image src="/icon.svg" alt="" width={39} height={39} />
        <span>Coaching<span>Flow</span></span>
      </Link>
      <nav aria-label="Main">{children ?? <Link className="inline-link" href="/"><ArrowLeft size={17}/> Home</Link>}</nav>
    </div>
  </header>;
}

export function AccountCard({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return <>
    <Header />
    <main className="account-shell wrap">
      <section className="auth-panel">
        <div className="auth-image" aria-hidden="true" />
        <div className="auth-body">
          <h1>{title}</h1>
          <p>{intro}</p>
          {children}
        </div>
      </section>
    </main>
  </>;
}

export function Fields({ mode }: { mode: "register" | "login" | "join" }) {
  return <>
    {mode === "register" && <label>Center name<span className="input-icon"><Building2/><input name="centerName" placeholder="Your coaching center" autoComplete="organization" required maxLength={100} /></span></label>}
    {mode !== "login" && <label>Your name<span className="input-icon"><UserRound/><input name="name" placeholder="Full name" autoComplete="name" required maxLength={100} /></span></label>}
    <label>Email address<span className="input-icon"><Mail/><input name="email" type="email" placeholder="you@example.com" autoComplete="email" required maxLength={254} /></span></label>
    <label>Password<span className="input-icon"><LockKeyhole/><input name="password" type="password" placeholder="Your password" minLength={12} maxLength={128} required
      autoComplete={mode === "login" ? "current-password" : "new-password"} /></span>
      {mode !== "login" && <span className="mt-1 block text-xs font-normal text-[#67627c]">Use at least 12 characters.</span>}
    </label>
  </>;
}
