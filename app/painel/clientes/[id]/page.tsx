import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { brl, horaDe, linkWhatsapp, rotuloStatus } from "../../agenda/util";
import { dataBR, plural } from "../util";

type Hist = {
  id: string;
  inicio: string;
  status: string;
  preco_centavos: number;
  servicos: { nome: string } | null;
  profissionais: { nome: string } | null;
};

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: negocio } = await supabase
    .from("negocios").select("id, fuso").eq("dono_id", user.id).maybeSingle();
  if (!negocio) redirect("/painel/novo");
  const fuso: string = negocio.fuso;

  const [{ data: cliente }, { data: dadosHist }] = await Promise.all([
    supabase
      .from("clientes_resumo")
      .select("id, nome, whatsapp, criado_em, visitas, faltas, gasto_centavos, ultima_visita, proximo")
      .eq("id", id).eq("negocio_id", negocio.id).maybeSingle(),
    supabase
      .from("agendamentos")
      .select("id, inicio, status, preco_centavos, servicos(nome), profissionais(nome)")
      .eq("cliente_id", id).eq("negocio_id", negocio.id)
      .order("inicio", { ascending: false })
      .limit(100),
  ]);

  if (!cliente) notFound();
  const historico = (dadosHist ?? []) as unknown as Hist[];

  return (
    <>
      <div className="flex flex-col gap-3">
        <div>
          <h1 className="text-4xl font-semibold">{cliente.nome}</h1>
          <p className="text-muted-foreground">
            {cliente.whatsapp} · cliente desde {dataBR(cliente.criado_em, fuso)}
          </p>
        </div>
        <a
          href={linkWhatsapp(cliente.whatsapp)}
          target="_blank"
          rel="noreferrer"
          className="btn btn-outline btn-sm self-start"
        >
          Chamar no WhatsApp ↗
        </a>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <span className="text-sm text-muted-foreground">Visitas</span>
          <b className="block font-serif text-4xl text-primary">{cliente.visitas}</b>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <span className="text-sm text-muted-foreground">Faltas</span>
          <b className="block font-serif text-4xl text-primary">{cliente.faltas}</b>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <span className="text-sm text-muted-foreground">Total gasto</span>
          <b className="block font-serif text-4xl text-primary">{brl(Number(cliente.gasto_centavos))}</b>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4 flex flex-col gap-3">
        <b>Histórico ({plural(historico.length, "agendamento", "agendamentos")})</b>
        {historico.length === 0 && <p className="text-sm text-muted-foreground">Nenhum agendamento.</p>}
        {historico.map((h) => (
          <div
            key={h.id}
            className={`flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm ${h.status === "cancelado" ? "opacity-50" : ""}`}
          >
            <span>
              <b>{dataBR(h.inicio, fuso)} às {horaDe(h.inicio, fuso)}</b>
              <span className="text-muted-foreground">
                {" "}— {h.servicos?.nome ?? "Serviço"} com {h.profissionais?.nome ?? "profissional"} · {brl(h.preco_centavos)}
              </span>
            </span>
            <span className="text-xs border rounded-full px-2 py-1">{rotuloStatus[h.status] ?? h.status}</span>
          </div>
        ))}
      </div>
    </>
  );
}

export default function ClientePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="flex-1 w-full max-w-3xl mx-auto p-6 flex flex-col gap-6">
      <Link href="/painel/clientes" className="link-voltar">← Voltar aos clientes</Link>
      <Suspense fallback={<p>Carregando...</p>}>
        <Conteudo params={params} />
      </Suspense>
    </main>
  );
}
