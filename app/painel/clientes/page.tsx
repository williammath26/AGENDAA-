import { Suspense } from "react";
import Link from "next/link";
import Form from "next/form";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { horaDe } from "../agenda/util";
import { dataBR, plural } from "./util";

type Resumo = {
  id: string;
  nome: string;
  whatsapp: string;
  visitas: number;
  faltas: number;
  ultima_visita: string | null;
  proximo: string | null;
};

type Busca = { q?: string; ordem?: string };

async function Conteudo({ searchParams }: { searchParams: Promise<Busca> }) {
  const busca = await searchParams;
  const ordem = busca.ordem === "nome" ? "nome" : "recentes";
  // Remove caracteres que quebrariam o filtro da consulta
  const termo = (busca.q ?? "").trim().slice(0, 40).replace(/[,()%*\\"':]/g, "");
  const digitos = termo.replace(/\D/g, "");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: negocio } = await supabase
    .from("negocios").select("id, fuso").eq("dono_id", user.id).maybeSingle();
  if (!negocio) redirect("/painel/novo");
  const fuso: string = negocio.fuso;

  let consulta = supabase
    .from("clientes_resumo")
    .select("id, nome, whatsapp, visitas, faltas, ultima_visita, proximo", { count: "exact" })
    .eq("negocio_id", negocio.id);

  if (termo) {
    const filtros = [`nome.ilike.%${termo}%`];
    if (digitos.length >= 3) filtros.push(`whatsapp.ilike.%${digitos}%`);
    consulta = consulta.or(filtros.join(","));
  }

  consulta =
    ordem === "nome"
      ? consulta.order("nome")
      : consulta.order("ultimo_agendamento", { ascending: false, nullsFirst: false });

  const { data, count, error } = await consulta.limit(200);
  if (error) console.error("Erro ao listar clientes:", error);
  const clientes = (data ?? []) as Resumo[];

  const link = (o: string) => `/painel/clientes?ordem=${o}${termo ? `&q=${encodeURIComponent(termo)}` : ""}`;

  return (
    <>
      <Form action="/painel/clientes" className="flex flex-wrap gap-2">
        <input type="hidden" name="ordem" value={ordem} />
        <input
          name="q"
          defaultValue={termo}
          placeholder="Buscar por nome ou WhatsApp"
          className="border rounded-md p-2 bg-background flex-1 min-w-48"
        />
        <button type="submit" className="btn btn-outline">Buscar</button>
        {termo && <Link href="/painel/clientes" className="btn btn-outline">Limpar</Link>}
      </Form>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">
          {plural(count ?? clientes.length, "cliente", "clientes")}
          {termo && ` para "${termo}"`}
        </span>
        <span className="flex gap-3">
          <Link href={link("recentes")} className={ordem === "recentes" ? "text-primary font-semibold" : "text-muted-foreground hover:text-primary"}>
            Mais recentes
          </Link>
          <Link href={link("nome")} className={ordem === "nome" ? "text-primary font-semibold" : "text-muted-foreground hover:text-primary"}>
            A–Z
          </Link>
        </span>
      </div>

      {clientes.length === 0 && (
        <p className="text-muted-foreground">
          {termo
            ? "Nenhum cliente encontrado."
            : "Nenhum cliente ainda. Eles aparecem aqui assim que fizerem o primeiro agendamento."}
        </p>
      )}

      <div className="flex flex-col gap-3">
        {clientes.map((c) => (
          <Link
            key={c.id}
            href={`/painel/clientes/${c.id}`}
            className="rounded-xl border bg-card p-4 flex flex-wrap items-center justify-between gap-2 hover:border-primary"
          >
            <div>
              <b>{c.nome}</b>
              <div className="text-sm text-muted-foreground">{c.whatsapp}</div>
            </div>
            <div className="text-sm text-muted-foreground sm:text-right">
              <div>
                {plural(c.visitas, "visita", "visitas")}
                {c.faltas > 0 && ` · ${plural(c.faltas, "falta", "faltas")}`}
              </div>
              <div>
                {c.proximo
                  ? `Próximo: ${dataBR(c.proximo, fuso)} às ${horaDe(c.proximo, fuso)}`
                  : c.ultima_visita
                  ? `Última visita: ${dataBR(c.ultima_visita, fuso)}`
                  : "Ainda sem visitas"}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}

export default function ClientesPage({ searchParams }: { searchParams: Promise<Busca> }) {
  return (
    <main className="flex-1 w-full max-w-3xl mx-auto p-6 flex flex-col gap-6">
      <div>
        <Link href="/painel" className="link-voltar">← Voltar ao painel</Link>
        <h1 className="text-4xl font-semibold mt-2">Clientes</h1>
        <p className="text-muted-foreground">Quem já agendou com você.</p>
      </div>
      <Suspense fallback={<p>Carregando...</p>}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
