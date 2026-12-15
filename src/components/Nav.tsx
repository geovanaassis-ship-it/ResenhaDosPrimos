"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LayoutGrid, LockKeyhole, ShieldCheck, X } from "lucide-react";
import { NAV_ITEMS } from "./nav-items";

const BOTTOM = ["/", "/chacara", "/financeiro", "/programacao"];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function Nav({ admin, tripName }: { admin: boolean; tripName: string }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  const bottomItems = NAV_ITEMS.filter((i) => BOTTOM.includes(i.href));
  const moreActive = !BOTTOM.some((h) => isActive(pathname, h));

  return (
    <>
      {/* Desktop / tablet: menu lateral */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-beige-soft px-4 py-6 lg:flex">
        <Link href="/" className="mb-8 px-3">
          <span className="font-display text-2xl font-extrabold leading-none text-sage-dark">{tripName}</span>
        </Link>
        <nav aria-label="Seções" className="flex flex-1 flex-col gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.95rem] font-medium transition-colors ${
                  active ? "bg-sage-dark text-white" : "text-ink hover:bg-sage-light"
                }`}
              >
                <Icon size={19} strokeWidth={active ? 2.25 : 1.9} />
                {label}
              </Link>
            );
          })}
        </nav>
        <Link
          href="/admin"
          className={`mt-4 flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium ${
            isActive(pathname, "/admin") ? "bg-sage-dark text-white" : "text-ink-soft hover:bg-sage-light"
          }`}
        >
          {admin ? <ShieldCheck size={18} /> : <LockKeyhole size={18} />}
          {admin ? "Administração" : "Área da administradora"}
        </Link>
      </aside>

      {/* Celular: barra superior simples */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line/70 bg-offwhite/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/" className="font-display text-xl font-extrabold text-sage-dark">{tripName}</Link>
        <Link href="/admin" className="btn-ghost min-h-10 px-2 text-sm" aria-label={admin ? "Administração" : "Área da administradora"}>
          {admin ? <ShieldCheck size={20} /> : <LockKeyhole size={18} />}
          {admin ? <span>Admin</span> : null}
        </Link>
      </header>

      {/* Celular: menu inferior */}
      <nav
        aria-label="Seções principais"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {bottomItems.map(({ href, label, icon: Icon, ...rest }) => {
            const active = isActive(pathname, href);
            const short = "short" in rest ? (rest.short as string) : label.replace("A Chácara", "Chácara");
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[0.72rem] font-semibold ${
                    active ? "text-sage-dark" : "text-ink-soft"
                  }`}
                >
                  <span className={`rounded-full px-4 py-1 ${active ? "bg-sage-light" : ""}`}>
                    <Icon size={21} strokeWidth={active ? 2.3 : 1.9} />
                  </span>
                  {short}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-expanded={moreOpen}
              className={`flex min-h-16 w-full flex-col items-center justify-center gap-1 text-[0.72rem] font-semibold ${
                moreActive ? "text-sage-dark" : "text-ink-soft"
              }`}
            >
              <span className={`rounded-full px-4 py-1 ${moreActive ? "bg-sage-light" : ""}`}>
                <LayoutGrid size={21} />
              </span>
              Mais
            </button>
          </li>
        </ul>
      </nav>

      {moreOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Todas as seções">
          <button type="button" className="absolute inset-0 bg-ink/40" aria-label="Fechar menu" onClick={() => setMoreOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-offwhite px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
            <div className="mb-3 flex items-center justify-between px-1">
              <p className="font-display text-lg font-bold">Todas as seções</p>
              <button type="button" onClick={() => setMoreOpen(false)} className="btn-ghost min-h-10 px-2" aria-label="Fechar">
                <X size={20} />
              </button>
            </div>
            <ul className="grid grid-cols-3 gap-2">
              {NAV_ITEMS.map(({ href, label, icon: Icon, ...rest }) => {
                const active = isActive(pathname, href);
                const short = "short" in rest ? (rest.short as string) : label;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={() => setMoreOpen(false)}
                      className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl px-1 text-center text-[0.8rem] font-semibold ${
                        active ? "bg-sage-dark text-white" : "bg-white text-ink"
                      }`}
                    >
                      <Icon size={22} />
                      {short}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ) : null}
    </>
  );
}
