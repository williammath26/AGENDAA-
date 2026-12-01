import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { removerBloqueio } from "../actions";
import FormSalvarTudo from "../form-salvar";
import FormBloqueio from "../form-bloqueio";
import { DIAS, PADRAO, hhmm, fmtDia } from "../util";
import { dataDe, horaDe, somarDias } from "../../agenda/util";

type Intervalo = { dia_semana: number; inicio: string; fim: string };

const campo = "border rounded-md p-2 bg-background";
const cartao = "rounded-xl border bg-card p-4 flex flex-col gap-3";

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: negocio } = await supabase
    .from("negocios").select("id, fuso").eq("dono_id", user.id).maybeSingle();
  if (!negocio) redirect("/painel/novo");

  const { data: pro } = await supabase
    .from("profissionais").select("id, nome, whatsapp, ativo")
    .eq("id", id).eq("negocio_id", negocio.id).maybeSingle();
  if (!pro) notFound();

  const [{ data: servicos }, { data: feitos }, { data: horarios }, { data: blq }] = await Promise.all([
    supabase.from("servicos").select("id, nome").eq("negocio_id", negocio.id).eq("ativo", true).order("nome"),
    supabase.from("profissional_servicos").select("servico_id").eq("profissional_id", id),
    supabase.from("horarios_trabalho").select("dia_semana, inicio, fim").eq("profissional_id", id).order("inicio"),
    supabase.from("bloqueios").select("id, inicio, fim, motivo").eq("profissional_id", id).gt("fim", new Date().toISOString()).order("inicio"),
  ]);

  const marcados = new Set((feitos ?? []).map((f: { servico_id: string }) => f.servico_id));
  const intervalos = (horarios ?? []) as Intervalo[];
  const semHorarios = intervalos.length === 0;

  const fuso: string = negocio.fuso;
  const bloqueios = (blq ?? []) as { id: string; inicio: string; fim: string; motivo: string | null }[];
  const descrever = (b: { inicio: string; fim: string }) => {
    const inteiro = horaDe(b.inicio, fuso) === "00:00" && horaDe(b.fim, fuso) === "00:00";
    const d1 = dataDe(b.inicio, fuso);
    if (inteiro) {
      const d2 = somarDias(dataDe(b.fim, fuso), -1);
      return d1 === d2 ? `${fmtDia(d1)} · dia inteiro` : `${fmtDia(d1)} a ${fmtDia(d2)} · dia inteiro`;
    }
    const d2 = dataDe(b.fim, fuso);
    return d1 === d2
      ? `${fmtDia(d1)} · ${horaDe(b.inicio, fuso)}–${horaDe(b.fim, fuso)}`
      : `${fmtDia(d1)} ${horaDe(b.inicio, fuso)} a ${fmtDia(d2)} ${horaDe(b.fim, fuso)}`;
  };

  // Valores iniciais de cada dia (até dois períodos: manhã/tarde)
  const valorDia = (n: number) => {
    const lista = intervalos.filter((i) => i.dia_semana === n);
    if (semHorarios) {
      return n === 0 ? { i1: "", f1: "", i2: "", f2: "" } : { ...PADRAO };
    }
    return {
      i1: lista[0] ? hhmm(lista[0].inicio) : "",
      f1: lista[0] ? hhmm(lista[0].fim) : "",
      i2: lista[1] ? hhmm(lista[1].inicio) : "",
      f2: lista[1] ? hhmm(lista[1].fim) : "",
    };
  };

  return (
    <>
      {/* Dados, serviços e horários: um único botão "Salvar tudo" */}
      <FormSalvarTudo profissionalId={pro.id}>
        <div className={cartao}>
          <b>Dados</b>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              Nome
              <input name="nome" required defaultValue={pro.nome} className={campo} />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              WhatsApp (recebe os avisos)
              <input name="whatsapp" type="tel" required defaultValue={pro.whatsapp} className={campo} />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="ativo" defaultChecked={pro.ativo} />
            Ativo (aparece para os clientes)
          </label>
        </div>

        <div className={cartao}>
          <b>Serviços que realiza</b>
          {(servicos ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum serviço ativo. <Link href="/painel/servicos" className="link-acao">Cadastre serviços primeiro</Link>.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {(servicos ?? []).map((s: { id: string; nome: string }) => (
                <label key={s.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="servico" value={s.id} defaultChecked={marcados.has(s.id)} />
                  {s.nome}
                </label>
              ))}
            </div>
          )}
        </div>

        <div className={cartao}>
          <b>Horário de atendimento</b>
          <p className="text-sm text-muted-foreground">
            Use dois períodos para marcar o intervalo de almoço. Deixe em branco os dias de folga.
            {semHorarios && " Os horários abaixo são uma sugestão: clique em Salvar tudo para confirmar."}
          </p>
          <div className="flex flex-col gap-2">
            {DIAS.map((d) => {
              const v = valorDia(d.n);
              return (
                <div key={d.n} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="w-20">{d.nome}</span>
                  <input type="time" name={`d${d.n}_i1`} defaultValue={v.i1} className={campo} aria-label={`${d.nome} início manhã`} />
                  <span>às</span>
                  <input type="time" name={`d${d.n}_f1`} defaultValue={v.f1} className={campo} aria-label={`${d.nome} fim manhã`} />
                  <span className="text-muted-foreground">e</span>
                  <input type="time" name={`d${d.n}_i2`} defaultValue={v.i2} className={campo} aria-label={`${d.nome} início tarde`} />
                  <span>às</span>
                  <input type="time" name={`d${d.n}_f2`} defaultValue={v.f2} className={campo} aria-label={`${d.nome} fim tarde`} />
                </div>
              );
            })}
          </div>
        </div>
      </FormSalvarTudo>

      {/* Folgas, férias e bloqueios (têm botão próprio: cada um cria um registro novo) */}
      <div className={cartao}>
        <b>Folgas, férias e bloqueios</b>
        <p className="text-sm text-muted-foreground">
          Nesses períodos o cliente não consegue marcar com este profissional.
          Agendamentos que já estavam marcados não são cancelados automaticamente.
        </p>
        <FormBloqueio profissionalId={pro.id} />
        {bloqueios.length > 0 && (
          <div className="flex flex-col gap-2 border-t pt-3">
            {bloqueios.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>
                  <b>{descrever(b)}</b>
                  {b.motivo && <span className="text-muted-foreground"> — {b.motivo}</span>}
                </span>
                <form action={removerBloqueio}>
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="profissional" value={pro.id} />
                  <button type="submit" className="btn btn-danger btn-sm">Remover</button>
                </form>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export default function ProfissionalPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="flex-1 w-full max-w-3xl mx-auto p-6 flex flex-col gap-6">
      <div>
        <Link href="/painel/equipe" className="link-voltar">← Voltar à equipe</Link>
        <h1 className="text-4xl font-semibold mt-2">Configurar atendimento</h1>
      </div>
      <Suspense fallback={<p>Carregando...</p>}>
        <Conteudo params={params} />
      </Suspense>
    </main>
  );
}
