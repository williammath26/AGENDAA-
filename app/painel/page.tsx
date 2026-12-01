import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CopiarLink from "./copiar-link";
import { brl, cap, dataDe, dataHoje, horaDe, rotuloDia, rotuloStatus, somarDias } from "./agenda/util";

type Ag = {
  id: string;
  inicio: string;
  fim: string;
  status: string;
  preco_centavos: number;
  clientes: { nome: string } | null;
  servicos: { nome: string } | null;
  profissionais: { nome: string } | null;
};

const atalhos = [
  { titulo: "Agenda", texto: "Agendamentos por dia", href: "/painel/agenda" },
  { titulo: "Serviços", texto: "Preços e durações", href: "/painel/servicos" },
  { titulo: "Equipe e horários", texto: "Quem atende e quando", href: "/painel/equipe" },
  { titulo: "Clientes", texto: "Histórico e contatos", href: "/painel/clientes" },
  { titulo: "Avisos" },
];

async function Painel() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: negocio } = await supabase
    .from("negocios").select("id, nome, slug, fuso").eq("dono_id", user.id).maybeSingle();
  if (!negocio) redirect("/painel/novo");

  const fuso: string = negocio.fuso;
  const hoje = dataHoje(fuso);

  const [{ data: dadosAg }, { count: nServ }, { count: nPro }, { count: nVinc }, { count: nHor }] =
    await Promise.all([
      supabase
        .from("agendamentos")
        .select("id, inicio, fim, status, preco_centavos, clientes(nome), servicos(nome), profissionais(nome)")
        .eq("negocio_id", negocio.id)
        .in("status", ["agendado", "concluido"])
        .gte("inicio", somarDias(hoje, -1) + "T00:00:00Z")
        .lt("inicio", somarDias(hoje, 9) + "T00:00:00Z")
        .order("inicio"),
      supabase.from("servicos").select("id", { count: "exact", head: true }).eq("negocio_id", negocio.id).eq("ativo", true),
      supabase.from("profissionais").select("id", { count: "exact", head: true }).eq("negocio_id", negocio.id).eq("ativo", true),
      supabase.from("profissional_servicos").select("servico_id", { count: "exact", head: true }),
      supabase.from("horarios_trabalho").select("id", { count: "exact", head: true }).eq("negocio_id", negocio.id),
    ]);

  const todos = (dadosAg ?? []) as unknown as Ag[];
  const doDia = todos.filter((a) => dataDe(a.inicio, fuso) === hoje);
  const agora = Date.now();
  const proximo = doDia.find((a) => a.status === "agendado" && new Date(a.fim).getTime() > agora);
  const aAtender = doDia.filter((a) => a.status === "agendado" && new Date(a.fim).getTime() > agora).length;
  const previsto = doDia.reduce((t, a) => t + a.preco_centavos, 0);
  const limite7 = somarDias(hoje, 7);
  const proximos7 = todos.filter((a) => {
    const d = dataDe(a.inicio, fuso);
    return d > hoje && d <= limite7;
  }).length;

  const passos = [
    { ok: (nServ ?? 0) > 0, texto: "Cadastre seus serviços", href: "/painel/servicos" },
    { ok: (nPro ?? 0) > 0, texto: "Cadastre a equipe", href: "/painel/equipe" },
    { ok: (nVinc ?? 0) > 0, texto: "Marque quais serviços cada profissional realiza", href: "/painel/equipe" },
    { ok: (nHor ?? 0) > 0, texto: "Defina os horários de atendimento", href: "/painel/equipe" },
  ];
  const faltam = passos.filter((p) => !p.ok);

  return (
    <main className="flex-1 w-full max-w-3xl mx-auto p-6 flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div>
          <h1 className="text-4xl font-semibold">{negocio.nome}</h1>
          <p className="text-muted-foreground">{cap(rotuloDia(hoje))}</p>
        </div>
        <CopiarLink slug={negocio.slug} />
      </div>

      {faltam.length > 0 && (
        <div className="rounded-xl border bg-card p-4 flex flex-col gap-2">
          <b>Falta pouco para o seu link receber agendamentos</b>
          {passos.map((p) => (
            <div key={p.texto} className="text-sm flex items-center gap-2">
              <span>{p.ok ? "✓" : "○"}</span>
              {p.ok ? (
                <span className="text-muted-foreground line-through">{p.texto}</span>
              ) : (
                <Link href={p.href} className="link-acao">{p.texto}</Link>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Resumo de hoje */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <span className="text-sm text-muted-foreground">Hoje</span>
          <b className="block font-serif text-4xl text-primary">{doDia.length}</b>
          <span className="text-sm text-muted-foreground">
            {aAtender > 0 ? `${aAtender} ainda por atender` : "nenhum por atender"}
          </span>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <span className="text-sm text-muted-foreground">Faturamento previsto hoje</span>
          <b className="block font-serif text-4xl text-primary">{brl(previsto)}</b>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <span className="text-sm text-muted-foreground">Próximos 7 dias</span>
          <b className="block font-serif text-4xl text-primary">{proximos7}</b>
          <span className="text-sm text-muted-foreground">agendamentos</span>
        </div>
      </div>

      {/* Próximo cliente */}
      <div className="rounded-xl border bg-card p-4">
        <span className="text-sm text-muted-foreground">
          {proximo && new Date(proximo.inicio).getTime() <= agora ? "Em atendimento agora" : "Próximo cliente"}
        </span>
        {proximo ? (
          <p className="mt-1">
            <b>{horaDe(proximo.inicio, fuso)}</b> · {proximo.clientes?.nome ?? "Cliente"}
            <span className="text-muted-foreground">
              {" "}— {proximo.servicos?.nome ?? "Serviço"} com {proximo.profissionais?.nome ?? "profissional"}
            </span>
          </p>
        ) : (
          <p className="mt-1 text-muted-foreground">Nenhum atendimento pendente para hoje.</p>
        )}
      </div>

      {/* Agenda de hoje */}
      <div className="rounded-xl border bg-card p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <b>Agenda de hoje</b>
          <Link href={`/painel/agenda?dia=${hoje}`} className="link-acao">Abrir agenda →</Link>
        </div>
        {doDia.length === 0 && <p className="text-muted-foreground text-sm">Sem agendamentos para hoje.</p>}
        {doDia.map((a) => (
          <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm">
            <span>
              <b>{horaDe(a.inicio, fuso)}</b> · {a.clientes?.nome ?? "Cliente"}
              <span className="text-muted-foreground">
                {" "}— {a.servicos?.nome ?? "Serviço"} · {a.profissionais?.nome ?? ""}
              </span>
            </span>
            <span className="text-xs border rounded-full px-2 py-1">{rotuloStatus[a.status] ?? a.status}</span>
          </div>
        ))}
      </div>

      {/* Atalhos */}
      <div className="grid gap-3 sm:grid-cols-2">
        {atalhos.map((s) =>
          s.href ? (
            <Link key={s.titulo} href={s.href} className="rounded-xl border bg-card p-4 hover:border-primary">
              <b>{s.titulo}</b>
              <p className="text-sm text-muted-foreground">{s.texto}</p>
            </Link>
          ) : (
            <div key={s.titulo} className="rounded-xl border bg-card p-4 opacity-70">
              <b>{s.titulo}</b>
              <p className="text-sm text-muted-foreground">Em construção</p>
            </div>
          )
        )}
      </div>
    </main>
  );
}

export default function PainelPage() {
  return (
    <Suspense fallback={<p className="p-6">Carregando...</p>}>
      <Painel />
    </Suspense>
  );
}
