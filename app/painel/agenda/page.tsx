import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { mudarStatus } from "./actions";
import {
  brl, dataDe, dataHoje, horaDe, linkWhatsapp,
  cap, rotuloCurto, rotuloDia, rotuloStatus, somarDias,
} from "./util";

type Ag = {
  id: string;
  inicio: string;
  fim: string;
  status: string;
  preco_centavos: number;
  profissional_id: string;
  clientes: { nome: string; whatsapp: string } | null;
  servicos: { nome: string } | null;
};
type Pro = { id: string; nome: string; ativo: boolean };

type Busca = { dia?: string; pro?: string };

async function Conteudo({ searchParams }: { searchParams: Promise<Busca> }) {
  const q = await searchParams;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: negocio } = await supabase
    .from("negocios").select("id, fuso").eq("dono_id", user.id).maybeSingle();
  if (!negocio) redirect("/painel/novo");
  const fuso: string = negocio.fuso;

  const hoje = dataHoje(fuso);
  const dia = q.dia && /^\d{4}-\d{2}-\d{2}$/.test(q.dia) ? q.dia : hoje;

  // Janela larga em UTC; o recorte exato do dia é feito no fuso do negócio
  const de = somarDias(dia, -1) + "T00:00:00Z";
  const ate = somarDias(dia, 2) + "T00:00:00Z";

  // Próximos 14 dias (para a faixa de dias com a contagem de agendamentos)
  const proximosDias = Array.from({ length: 14 }, (_, i) => somarDias(hoje, i));
  const limite = somarDias(hoje, 15) + "T00:00:00Z";

  const [{ data: dadosAg }, { data: dadosPro }, { data: dadosProx }] = await Promise.all([
    supabase
      .from("agendamentos")
      .select("id, inicio, fim, status, preco_centavos, profissional_id, clientes(nome, whatsapp), servicos(nome)")
      .eq("negocio_id", negocio.id)
      .gte("inicio", de)
      .lt("inicio", ate)
      .order("inicio"),
    supabase.from("profissionais").select("id, nome, ativo").eq("negocio_id", negocio.id).order("nome"),
    supabase
      .from("agendamentos")
      .select("inicio")
      .eq("negocio_id", negocio.id)
      .in("status", ["agendado", "concluido"])
      .gte("inicio", somarDias(hoje, -1) + "T00:00:00Z")
      .lt("inicio", limite),
  ]);

  const contagem: Record<string, number> = {};
  for (const a of (dadosProx ?? []) as { inicio: string }[]) {
    const d = dataDe(a.inicio, fuso);
    contagem[d] = (contagem[d] ?? 0) + 1;
  }
  const proximoComAgenda = proximosDias.find((d) => contagem[d] && d !== dia);

  const lista = ((dadosAg ?? []) as Ag[]).filter((a) => dataDe(a.inicio, fuso) === dia);
  const pros = (dadosPro ?? []) as Pro[];

  // Modo "mostrar ao profissional": só a agenda dele, sem preços, telefones nem botões
  const modoPro = !!q.pro && pros.some((p) => p.id === q.pro);
  const secoes = modoPro
    ? pros.filter((p) => p.id === q.pro)
    : pros.filter((p) => p.ativo || lista.some((a) => a.profissional_id === p.id));

  const validos = lista.filter((a) => a.status === "agendado" || a.status === "concluido");
  const previsto = validos.reduce((t, a) => t + a.preco_centavos, 0);

  const base = (d: string) => `/painel/agenda?dia=${d}${modoPro ? `&pro=${q.pro}` : ""}`;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Link href={base(somarDias(dia, -1))} className="btn btn-outline btn-sm">← Anterior</Link>
        <Link href={base(hoje)} className="btn btn-outline btn-sm">Hoje</Link>
        <Link href={base(somarDias(dia, 1))} className="btn btn-outline btn-sm">Próximo →</Link>
        <b className="ml-2">{cap(rotuloDia(dia))}</b>
      </div>

      {/* Faixa dos próximos dias, com a quantidade de agendamentos de cada um */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {proximosDias.map((d) => (
          <Link
            key={d}
            href={base(d)}
            className={`rounded-xl border px-3 py-2 text-sm flex flex-col items-center min-w-16 transition-colors hover:border-primary ${d === dia ? "bg-primary text-primary-foreground font-medium hover:opacity-90" : ""}`}
          >
            <span>{rotuloCurto(d)}</span>
            <b>{contagem[d] ? contagem[d] : "–"}</b>
          </Link>
        ))}
      </div>

      {!modoPro && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border bg-card p-4">
            <span className="text-sm text-muted-foreground">Agendamentos</span>
            <b className="block font-serif text-4xl text-primary">{validos.length}</b>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <span className="text-sm text-muted-foreground">Faturamento previsto</span>
            <b className="block font-serif text-4xl text-primary">{brl(previsto)}</b>
          </div>
        </div>
      )}

      {validos.length === 0 && proximoComAgenda && (
        <div className="rounded-xl border bg-card p-4 flex flex-wrap items-center justify-between gap-2">
          <span>
            Nada marcado para este dia. Próximos agendamentos:{" "}
            <b>{cap(rotuloDia(proximoComAgenda))}</b> ({contagem[proximoComAgenda]})
          </span>
          <Link href={base(proximoComAgenda)} className="link-acao">Ver este dia →</Link>
        </div>
      )}

      {secoes.length === 0 && (
        <p className="text-muted-foreground">
          Nenhum profissional cadastrado. <Link href="/painel/equipe" className="link-acao">Cadastre a equipe</Link>.
        </p>
      )}

      {secoes.map((p) => {
        const deles = lista.filter((a) => a.profissional_id === p.id && !(modoPro && a.status === "cancelado"));
        return (
          <section key={p.id} className="rounded-xl border bg-card p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <b className={modoPro ? "text-2xl" : "text-lg"}>{p.nome}</b>
              {!modoPro && (
                <Link href={`/painel/agenda?dia=${dia}&pro=${p.id}`} className="link-acao">
                  Mostrar ao profissional →
                </Link>
              )}
            </div>

            {deles.length === 0 && <p className="text-muted-foreground">Sem agendamentos neste dia.</p>}

            {deles.map((a) => (
              <div
                key={a.id}
                className={`flex flex-wrap items-center justify-between gap-3 border-t pt-3 ${a.status === "cancelado" ? "opacity-50" : ""}`}
              >
                <div className={modoPro ? "text-xl" : ""}>
                  <b>{horaDe(a.inicio, fuso)}–{horaDe(a.fim, fuso)}</b> · {a.clientes?.nome ?? "Cliente"}
                  <div className="text-sm text-muted-foreground">
                    {a.servicos?.nome ?? "Serviço"}
                    {!modoPro && (
                      <>
                        {" · "}{brl(a.preco_centavos)}
                        {a.clientes?.whatsapp && (
                          <>
                            {" · "}
                            <a href={linkWhatsapp(a.clientes.whatsapp)} target="_blank" rel="noreferrer" className="link-acao">
                              {a.clientes.whatsapp}
                            </a>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {!modoPro && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs border rounded-full px-2 py-1">{rotuloStatus[a.status] ?? a.status}</span>
                    {a.status === "agendado" && (
                      <form action={mudarStatus} className="flex gap-2">
                        <input type="hidden" name="id" value={a.id} />
                        <button name="status" value="concluido" className="btn btn-outline btn-sm">Concluir</button>
                        <button name="status" value="faltou" className="btn btn-outline btn-sm">Faltou</button>
                        <button name="status" value="cancelado" className="btn btn-danger btn-sm">Cancelar</button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            ))}
          </section>
        );
      })}
    </>
  );
}

export default function AgendaPage({ searchParams }: { searchParams: Promise<Busca> }) {
  return (
    <main className="flex-1 w-full max-w-3xl mx-auto p-6 flex flex-col gap-6">
      <div>
        <Link href="/painel" className="link-voltar">← Voltar ao painel</Link>
        <h1 className="text-4xl font-semibold mt-2">Agenda</h1>
      </div>
      <Suspense fallback={<p>Carregando...</p>}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
