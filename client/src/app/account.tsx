import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export function Header({ children }: { children?: ReactNode }) {
  return <header className="border-b border-[#dfe7e1] bg-white">
    <div className="mx-auto flex min-h-18 max-w-5xl items-center justify-between gap-3 px-4 sm:min-h-21 sm:px-10">
      <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight sm:text-2xl">
        <Image src="/icon.svg" alt="" width={40} height={40} className="size-8 sm:size-10" />
        <span>Coaching<span className="text-[#117463]">Flow</span></span>
      </Link>
      <nav className="text-sm font-semibold text-[#0b6156]">{children ?? <Link href="/">System status</Link>}</nav>
    </div>
  </header>;
}

export function AccountCard({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return <>
    <Header />
    <main className="mx-auto max-w-lg px-4 py-7 sm:py-12">
      <section className="overflow-hidden rounded-3xl border border-[#cfdfd8] bg-white shadow-[0_8px_32px_-12px_#164c4821]">
        <div className="diagram px-6 py-6 sm:px-8">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm leading-relaxed text-[#365650]">{intro}</p>
        </div>
        <div className="border-t border-[#dceae5] p-6 sm:p-8">{children}</div>
      </section>
    </main>
  </>;
}

export function Fields({ mode }: { mode: "register" | "login" | "join" }) {
  return <>
    {mode === "register" && <label>Center name<input name="centerName" autoComplete="organization" required maxLength={100} /></label>}
    {mode !== "login" && <label>Your name<input name="name" autoComplete="name" required maxLength={100} /></label>}
    <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
    <label>Password<input name="password" type="password" minLength={12} maxLength={128} required
      autoComplete={mode === "login" ? "current-password" : "new-password"} />
      {mode !== "login" && <span className="mt-1 block text-xs font-normal text-[#506862]">Use at least 12 characters.</span>}
    </label>
  </>;
}
