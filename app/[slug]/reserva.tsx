"use client";

import { useEffect, useState, useTransition } from "react";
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

type Dia = { iso: string; rotulo: string };

const brl = (c: number) => "R$ " + (c / 100).toFixed(2).replace(".", ",");
const campo = "border rounded-md p-2 bg-background w-full";
const opcao = "border rounded-lg p-4 text-left hover:border-foreground flex flex-col gap-1";
const chip = "border rounded-md px-3 py-2 text-sm";

export default function Reserva({ slug, negocio }: { slug: string; negocio: DadosNegocio }) {
  const { fuso, termos } = negocio;

  const [passo, setPasso] = useState(0);
  const [servico, setServico] = useState<Servico | null>(null);
  const [prof, setProf] = useState<string | null>(null); // "qualquer" ou o id do profissional
  const [dias, setDias] = useState<Dia[]>([]);
  const [dia, setDia] = useState<string | null>(null);
  const [horarios, setHorarios] = useState<Horario[] | null>(null);
  const [horario, setHorario] = useState<Horario | null>(null);
  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [erro, setErro] = useState("");
  const [profFinal, setProfFinal] = useState("");
  const [ocupado, iniciar] = useTransition();

  // Próximos 14 dias, no fuso do negócio (calculado no navegador)
  useEffect(() => {
    const fData = new Intl.DateTimeFormat("en-CA", { timeZone: fuso });
    const fRotulo = new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, weekday: "short", day: "2-digit", month: "2-digit" });
    setDias(
      Array.from({ length: 14 }, (_, i) => {
        const d = new Date(Date.now() + i * 864e5);
        return { iso: fData.format(d), rotulo: fRotulo.format(d).replace(".", "") };
      })
    );
  }, [fuso]);

  const hora = (iso: string) =>
    new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  const dataLonga = (iso: string) =>
    new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, weekday: "long", day: "2-digit", month: "long" }).format(new Date(iso));
  const nomeProf = (id: string) => negocio.profissionais.find((p) => p.id === id)?.nome ?? "";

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
    if (passo === 2) {
      const quem = servico ? negocio.profissionais.filter((p) => p.servicos.includes(servico.id)) : [];
      setPasso(quem.length === 1 ? 0 : 1);
    } else {
      setPasso(passo - 1);
    }
  }

  function novo() {
    setPasso(0);
    setServico(null);
    setProf(null);
    reiniciarHorarios();
    setNome("");
    setWhatsapp("");
  }

  const quemFaz = servico ? negocio.profissionais.filter((p) => p.servicos.includes(servico.id)) : [];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold">{negocio.nome}</h1>
        <p className="text-muted-foreground">
          Agende seu {termos.atendimento.toLowerCase()} online
        </p>
      </div>

      {passo > 0 && passo < 4 && (
        <button onClick={voltar} className="text-sm underline self-start">← Voltar</button>
      )}

      {/* 0. Serviço */}
      {passo === 0 && (
        <div className="flex flex-col gap-3">
          <b>Escolha o serviço</b>
          {negocio.servicos.length === 0 && (
            <p className="text-muted-foreground">Nenhum serviço disponível no momento.</p>
          )}
          {negocio.servicos.map((s) => (
            <button key={s.id} onClick={() => escolherServico(s)} className={opcao}>
              <b>{s.nome}</b>
              <span className="text-sm text-muted-foreground">{s.duracao_min} min · {brl(s.preco_centavos)}</span>
            </button>
          ))}
        </div>
      )}

      {/* 1. Profissional */}
      {passo === 1 && (
        <div className="flex flex-col gap-3">
          <b>Com quem?</b>
          <button onClick={() => escolherProf("qualquer")} className={opcao}>
            <b>Qualquer disponível</b>
            <span className="text-sm text-muted-foreground">Mais opções de horário</span>
          </button>
          {quemFaz.map((p) => (
            <button key={p.id} onClick={() => escolherProf(p.id)} className={opcao}>
              <b>{p.nome}</b>
              <span className="text-sm text-muted-foreground">{termos.profissional}</span>
            </button>
          ))}
        </div>
      )}

      {/* 2. Dia e horário */}
      {passo === 2 && (
        <div className="flex flex-col gap-3">
          <b>Escolha o dia</b>
          <div className="flex flex-wrap gap-2">
            {dias.map((d) => (
              <button
                key={d.iso}
                onClick={() => carregarHorarios(d.iso)}
                className={`${chip} ${dia === d.iso ? "bg-foreground text-background" : ""}`}
              >
                {d.rotulo}
              </button>
            ))}
          </div>

          {dia && (
            <>
              <b>Horários livres</b>
              {horarios === null && <p className="text-muted-foreground text-sm">Buscando horários...</p>}
              {horarios && horarios.length === 0 && (
                <p className="text-muted-foreground text-sm">Sem horários livres neste dia. Tente outro.</p>
              )}
              {horarios && horarios.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {horarios.map((h) => (
                    <button
                      key={h.inicio}
                      onClick={() => { setHorario(h); setPasso(3); }}
                      className={chip}
                    >
                      {hora(h.inicio)}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          {erro && <p className="text-sm text-red-500">{erro}</p>}
        </div>
      )}

      {/* 3. Dados */}
      {passo === 3 && servico && horario && (
        <div className="flex flex-col gap-3">
          <div className="border rounded-lg p-4">
            <b>{servico.nome}</b>
            <p className="text-sm text-muted-foreground">
              {nomeProf(horario.profissional_id)} · {dataLonga(horario.inicio)} às {hora(horario.inicio)} · {brl(servico.preco_centavos)}
            </p>
          </div>
          <label className="flex flex-col gap-1 text-sm">
            Seu nome
            <input value={nome} onChange={(e) => setNome(e.target.value)} className={campo} autoComplete="name" />
          </label>
          <label className="flex flex-col gap-1 text-sm">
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
          {erro && <p className="text-sm text-red-500">{erro}</p>}
          <button
            onClick={confirmar}
            disabled={ocupado}
            className="rounded-md bg-foreground text-background p-3 disabled:opacity-60"
          >
            {ocupado ? "Agendando..." : "Confirmar agendamento"}
          </button>
        </div>
      )}

      {/* 4. Pronto */}
      {passo === 4 && servico && horario && (
        <div className="flex flex-col gap-3">
          <div className="border rounded-lg p-4">
            <h2 className="text-xl font-bold">Agendamento confirmado ✓</h2>
            <p className="text-muted-foreground mt-1">
              {servico.nome} com {profFinal}, {dataLonga(horario.inicio)} às {hora(horario.inicio)}.
            </p>
            <p className="mt-2">Seu horário está reservado. Te esperamos!</p>
          </div>
          <button onClick={novo} className="rounded-md border p-3">Fazer outro agendamento</button>
        </div>
      )}
    </div>
  );
}
