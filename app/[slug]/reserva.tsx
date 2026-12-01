"use client";

import { useEffect, useState, useTransition } from "react";
import { CalendarPlus, ChevronRight, Clock, Loader2, Sparkles } from "lucide-react";
import { buscarHorarios, agendar, type Horario } from "./actions";

type Servico = { id: string; nome: string; duracao_min: number; preco_centavos: number };
type Profissional = { id: string; nome: string; servicos: string[] };

export type DadosNegocio = {
  nome: string;
  fuso: string;
  termos: { cliente: string; profissional: string; atendimento: string };
  servicos: Servico[];
  profissionais: Profissional[];
};

type Dia = { iso: string; sem: string; dia: string; mes: string };

const brl = (c: number) => "R$ " + (c / 100).toFixed(2).replace(".", ",");
const atraso = (ms: number) => ({ "--atraso": `${ms}ms` }) as React.CSSProperties;
const campo = "h-12 w-full rounded-xl border bg-card px-4 text-sm placeholder:text-muted-foreground/70";
const cartao =
  "anim-subir group flex w-full items-center justify-between gap-4 rounded-2xl border bg-card p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary";

export default function Reserva({ slug, negocio }: { slug: string; negocio: DadosNegocio }) {
  const { fuso, termos } = negocio;

  const [passo, setPasso] = useState(0); // 0 serviço · 1 profissional · 2 horário · 3 dados · 4 pronto
  const [servico, setServico] = useState<Servico | null>(null);
  const [prof, setProf] = useState<string | null>(null); // "qualquer" ou o id
  const [dias, setDias] = useState<Dia[]>([]);
  const [dia, setDia] = useState<string | null>(null);
  const [horarios, setHorarios] = useState<Horario[] | null>(null);
  const [horario, setHorario] = useState<Horario | null>(null);
  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [erro, setErro] = useState("");
  const [profFinal, setProfFinal] = useState("");
  const [ocupado, iniciar] = useTransition();

  // Próximos 14 dias no fuso do negócio (calculado no navegador)
  useEffect(() => {
    const fData = new Intl.DateTimeFormat("en-CA", { timeZone: fuso });
    const fSem = new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, weekday: "short" });
    const fDia = new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, day: "2-digit" });
    const fMes = new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, month: "short" });
    setDias(
      Array.from({ length: 14 }, (_, i) => {
        const d = new Date(Date.now() + i * 864e5);
        return {
          iso: fData.format(d),
          sem: i === 0 ? "Hoje" : fSem.format(d).replace(".", ""),
          dia: fDia.format(d),
          mes: fMes.format(d).replace(".", ""),
        };
      })
    );
  }, [fuso]);

  const fHora = new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const hora = (iso: string) => fHora.format(new Date(iso));
  const horaNum = (iso: string) =>
    Number(new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, hour: "2-digit", hourCycle: "h23" }).format(new Date(iso)));
  const dataLonga = (iso: string) =>
    new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, weekday: "long", day: "2-digit", month: "long" }).format(new Date(iso));
  const nomeProf = (id: string) => negocio.profissionais.find((p) => p.id === id)?.nome ?? "";

  const quemFaz = servico ? negocio.profissionais.filter((p) => p.servicos.includes(servico.id)) : [];
  const temEtapaProf = !servico || quemFaz.length > 1;

  // Barra de progresso
  const etapas = ["Serviço", ...(temEtapaProf ? [termos.profissional] : []), "Horário", "Seus dados"];
  const atual = passo === 0 ? 0 : passo === 1 ? 1 : passo === 2 ? (temEtapaProf ? 2 : 1) : temEtapaProf ? 3 : 2;

  function reiniciarHorarios() {
    setDia(null);
    setHorarios(null);
    setHorario(null);
    setErro("");
  }

  function escolherServico(s: Servico) {
    setServico(s);
    reiniciarHorarios();
    const quem = negocio.profissionais.filter((p) => p.servicos.includes(s.id));
    if (quem.length === 1) {
      setProf(quem[0].id); // só um profissional faz: pula a escolha
      setPasso(2);
    } else {
      setProf(null);
      setPasso(1);
    }
  }

  function escolherProf(id: string) {
    setProf(id);
    reiniciarHorarios();
    setPasso(2);
  }

  function carregarHorarios(iso: string) {
    if (!servico || !prof) return;
    setDia(iso);
    setHorarios(null);
    setErro("");
    iniciar(async () => {
      setHorarios(await buscarHorarios(slug, servico.id, prof === "qualquer" ? null : prof, iso));
    });
  }

  function confirmar() {
    if (!servico || !prof || !horario) return;
    setErro("");
    iniciar(async () => {
      const r = await agendar({
        slug,
        servicoId: servico.id,
        profissionalId: prof === "qualquer" ? null : prof,
        inicio: horario.inicio,
        nome,
        whatsapp,
      });
      if (r.ok) {
        setProfFinal(r.profissional || nomeProf(horario.profissional_id));
        setPasso(4);
        return;
      }
      setErro(r.erro);
      if (r.indisponivel && dia) {
        setHorario(null);
        setPasso(2);
        setHorarios(await buscarHorarios(slug, servico.id, prof === "qualquer" ? null : prof, dia));
      }
    });
  }

  function voltar() {
    setErro("");
    if (passo === 2) setPasso(temEtapaProf ? 1 : 0);
    else setPasso(passo - 1);
  }

  function novo() {
    setPasso(0);
    setServico(null);
    setProf(null);
    reiniciarHorarios();
    setNome("");
    setWhatsapp("");
  }

  function linkAgenda() {
    if (!servico || !horario) return "#";
    const ini = new Date(horario.inicio);
    const fim = new Date(ini.getTime() + servico.duracao_min * 60000);
    const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const p = new URLSearchParams({
      action: "TEMPLATE",
      text: `${servico.nome} — ${negocio.nome}`,
      dates: `${f(ini)}/${f(fim)}`,
      details: `${servico.nome} com ${profFinal}`,
    });
    return `https://calendar.google.com/calendar/render?${p.toString()}`;
  }

  // Horários agrupados por período do dia
  const periodos = horarios
    ? [
        { nome: "Manhã", itens: horarios.filter((h) => horaNum(h.inicio) < 12) },
        { nome: "Tarde", itens: horarios.filter((h) => horaNum(h.inicio) >= 12 && horaNum(h.inicio) < 18) },
        { nome: "Noite", itens: horarios.filter((h) => horaNum(h.inicio) >= 18) },
      ].filter((p) => p.itens.length > 0)
    : [];

  return (
    <div className="flex flex-col gap-8">
      <header className="anim-subir text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-primary">Agendamento online</p>
        <h1 className="mt-3 text-5xl font-semibold">{negocio.nome}</h1>
        <div
          className="mx-auto mt-5 h-px w-20"
          style={{ background: "linear-gradient(90deg, transparent, hsl(var(--primary)), transparent)" }}
        />
      </header>

      {passo < 4 && (
        <div className="flex flex-col gap-2">
          <div className="flex gap-1.5">
            {etapas.map((e, i) => (
              <span
                key={e}
                className={`h-1 flex-1 rounded-full transition-all duration-500 ${i <= atual ? "bg-primary" : "bg-border"}`}
              />
            ))}
          </div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Passo {atual + 1} de {etapas.length} · {etapas[atual]}
            </p>
            {passo > 0 && (
              <button onClick={voltar} className="link-voltar">
                ← Voltar
              </button>
            )}
          </div>
        </div>
      )}

      {/* 0. Serviço */}
      {passo === 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="anim-subir text-3xl font-semibold">Escolha o serviço</h2>
          {negocio.servicos.length === 0 && (
            <p className="text-muted-foreground">Nenhum serviço disponível no momento.</p>
          )}
          {negocio.servicos.map((s, i) => (
            <button key={s.id} onClick={() => escolherServico(s)} className={cartao} style={atraso(80 + i * 70)}>
              <div>
                <p className="text-lg font-medium">{s.nome}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Clock size={14} /> {s.duracao_min} min
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-serif text-2xl font-semibold text-primary">{brl(s.preco_centavos)}</span>
                <ChevronRight
                  size={18}
                  className="text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary"
                />
              </div>
            </button>
          ))}
        </section>
      )}

      {/* 1. Profissional */}
      {passo === 1 && (
        <section className="flex flex-col gap-3">
          <h2 className="anim-subir text-3xl font-semibold">Com quem você prefere?</h2>
          <button onClick={() => escolherProf("qualquer")} className={cartao} style={atraso(80)}>
            <div className="flex items-center gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border bg-accent text-primary">
                <Sparkles size={20} />
              </span>
              <div>
                <p className="text-lg font-medium">Qualquer disponível</p>
                <p className="text-sm text-muted-foreground">Mais opções de horário</p>
              </div>
            </div>
            <ChevronRight size={18} className="text-muted-foreground group-hover:text-primary" />
          </button>
          {quemFaz.map((p, i) => (
            <button key={p.id} onClick={() => escolherProf(p.id)} className={cartao} style={atraso(150 + i * 70)}>
              <div className="flex items-center gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border bg-accent font-serif text-xl font-semibold text-primary">
                  {p.nome.charAt(0).toUpperCase()}
                </span>
                <div>
                  <p className="text-lg font-medium">{p.nome}</p>
                  <p className="text-sm text-muted-foreground">{termos.profissional}</p>
                </div>
              </div>
              <ChevronRight size={18} className="text-muted-foreground group-hover:text-primary" />
            </button>
          ))}
        </section>
      )}

      {/* 2. Dia e horário */}
      {passo === 2 && (
        <section className="flex flex-col gap-6">
          <h2 className="anim-subir text-3xl font-semibold">Quando fica melhor?</h2>

          <div className="anim-subir -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2" style={atraso(80)}>
            {dias.map((d) => (
              <button
                key={d.iso}
                onClick={() => carregarHorarios(d.iso)}
                className={`flex min-w-[4.5rem] snap-start flex-col items-center rounded-2xl border px-3 py-3 transition-all duration-200 ${
                  dia === d.iso
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card hover:border-primary"
                }`}
              >
                <span className="text-xs capitalize opacity-80">{d.sem}</span>
                <span className="font-serif text-3xl font-semibold leading-tight">{d.dia}</span>
                <span className="text-xs opacity-80">{d.mes}</span>
              </button>
            ))}
          </div>

          {dia && (
            <div className="flex flex-col gap-5">
              {horarios === null && (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="h-11 animate-pulse rounded-xl bg-accent" />
                  ))}
                </div>
              )}

              {horarios && horarios.length === 0 && (
                <p className="rounded-2xl border bg-card p-5 text-center text-sm text-muted-foreground">
                  Sem horários livres neste dia. Tente outro dia.
                </p>
              )}

              {periodos.map((p, pi) => (
                <div key={p.nome} className="anim-subir" style={atraso(pi * 90)}>
                  <p className="mb-2 text-xs uppercase tracking-widest text-muted-foreground">{p.nome}</p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {p.itens.map((h) => (
                      <button
                        key={h.inicio}
                        onClick={() => {
                          setHorario(h);
                          setPasso(3);
                        }}
                        className="rounded-xl border bg-card py-2.5 text-sm transition-all duration-200 hover:border-primary hover:text-primary active:scale-95"
                      >
                        {hora(h.inicio)}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {erro && (
            <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {erro}
            </p>
          )}
        </section>
      )}

      {/* 3. Dados */}
      {passo === 3 && servico && horario && (
        <section className="flex flex-col gap-5">
          <h2 className="anim-subir text-3xl font-semibold">Quase lá</h2>

          <div className="anim-subir rounded-2xl border bg-card p-5" style={atraso(80)}>
            <p className="text-lg font-medium">{servico.nome}</p>
            <div className="mt-3 grid gap-1.5 text-sm text-muted-foreground">
              <p>
                {termos.profissional}: <span className="text-foreground">{nomeProf(horario.profissional_id)}</span>
              </p>
              <p className="capitalize">
                <span className="text-foreground">{dataLonga(horario.inicio)}</span> às{" "}
                <span className="text-foreground">{hora(horario.inicio)}</span>
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t pt-4">
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="font-serif text-2xl font-semibold text-primary">{brl(servico.preco_centavos)}</span>
            </div>
          </div>

          <div className="anim-subir grid gap-4" style={atraso(160)}>
            <label className="grid gap-2 text-sm">
              Seu nome
              <input value={nome} onChange={(e) => setNome(e.target.value)} className={campo} autoComplete="name" />
            </label>
            <label className="grid gap-2 text-sm">
              Seu WhatsApp (com DDD)
              <input
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                type="tel"
                inputMode="tel"
                placeholder="(84) 99999-9999"
                className={campo}
                autoComplete="tel"
              />
            </label>
            <p className="text-xs text-muted-foreground">
              Seu nome e WhatsApp são usados apenas pelo estabelecimento para confirmar o atendimento.
            </p>
          </div>

          {erro && (
            <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {erro}
            </p>
          )}

          <button onClick={confirmar} disabled={ocupado} className="btn btn-primary w-full py-3.5 text-base">
            {ocupado ? (
              <>
                <Loader2 size={18} className="animate-spin" /> Agendando...
              </>
            ) : (
              "Confirmar agendamento"
            )}
          </button>
        </section>
      )}

      {/* 4. Pronto */}
      {passo === 4 && servico && horario && (
        <section className="flex flex-col items-center gap-6 text-center">
          <div className="relative grid h-24 w-24 place-items-center">
            <span className="anim-anel absolute inset-0 rounded-full" style={{ background: "hsl(var(--primary) / 0.25)" }} />
            <svg
              viewBox="0 0 64 64"
              className="relative h-24 w-24"
              fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="32" cy="32" r="30" className="anim-traco-circulo" />
              <path d="M19 33 l9 9 l17 -19" className="anim-traco" />
            </svg>
          </div>

          <div className="anim-subir" style={atraso(500)}>
            <h2 className="text-4xl font-semibold">Agendamento confirmado</h2>
            <p className="mt-3 text-muted-foreground">Seu horário está reservado. Te esperamos!</p>
          </div>

          <div className="anim-subir w-full rounded-2xl border bg-card p-5 text-left" style={atraso(650)}>
            <p className="text-lg font-medium">{servico.nome}</p>
            <p className="mt-1 text-sm text-muted-foreground">com {profFinal}</p>
            <p className="mt-3 capitalize">
              {dataLonga(horario.inicio)} às {hora(horario.inicio)}
            </p>
          </div>

          <div className="anim-subir flex w-full flex-col gap-3" style={atraso(800)}>
            <a href={linkAgenda()} target="_blank" rel="noreferrer" className="btn btn-primary w-full py-3">
              <CalendarPlus size={18} /> Adicionar ao Google Agenda
            </a>
            <button onClick={novo} className="btn btn-outline w-full py-3">
              Fazer outro agendamento
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
