"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, Contact, LayoutDashboard, LogOut, Sparkles, UsersRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const itens = [
  { href: "/painel", rotulo: "Início", Icone: LayoutDashboard },
  { href: "/painel/agenda", rotulo: "Agenda", Icone: CalendarDays },
  { href: "/painel/clientes", rotulo: "Clientes", Icone: Contact },
  { href: "/painel/servicos", rotulo: "Serviços", Icone: Sparkles },
  { href: "/painel/equipe", rotulo: "Equipe", Icone: UsersRound },
];

function Logo() {
  return (
    <Link href="/painel" className="font-serif text-2xl font-semibold tracking-wide text-primary">
      AGENDAAÊ
    </Link>
  );
}

export default function PainelNav() {
  const pathname = usePathname();
  const router = useRouter();

  const ativo = (href: string) =>
    href === "/painel" ? pathname === "/painel" : pathname.startsWith(href);

  async function sair() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
  }

  return (
    <>
      {/* Computador: menu lateral */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:sticky md:top-0 md:h-screen flex-col border-r bg-card px-4 py-6">
        <Logo />
        <nav className="mt-8 flex flex-col gap-1">
          {itens.map(({ href, rotulo, Icone }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                ativo(href)
                  ? "bg-accent text-primary font-medium"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              <Icone size={18} />
              {rotulo}
            </Link>
          ))}
        </nav>
        <button
          onClick={sair}
          className="mt-auto flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <LogOut size={18} />
          Sair
        </button>
      </aside>

      {/* Celular: barra superior */}
      <header className="md:hidden sticky top-0 z-20 flex items-center justify-between border-b bg-card px-4 py-3">
        <Logo />
        <button onClick={sair} aria-label="Sair" className="text-muted-foreground">
          <LogOut size={20} />
        </button>
      </header>

      {/* Celular: barra inferior */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 grid grid-cols-5 border-t bg-card pb-[env(safe-area-inset-bottom)]">
        {itens.map(({ href, rotulo, Icone }) => (
          <Link
            key={href}
            href={href}
            className={`flex flex-col items-center gap-1 py-2 text-[11px] ${
              ativo(href) ? "text-primary" : "text-muted-foreground"
            }`}
          >
            <Icone size={20} />
            {rotulo}
          </Link>
        ))}
      </nav>
    </>
  );
}
