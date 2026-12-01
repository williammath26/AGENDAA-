"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DIAS, localParaUtc, somarDias, telefoneValido } from "./util";

export type EstadoEquipe =
  | { erro?: string; valores?: Record<string, string> }
  | undefined;

type Cliente = Awaited<ReturnType<typeof createClient>>;

async function contexto() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: negocio } = await supabase
    .from("negocios").select("id").eq("dono_id", user.id).maybeSingle();
  if (!negocio) redirect("/painel/novo");

  return { supabase, negocioId: negocio.id as string };
}

// Garante que o profissional pertence ao negócio do usuário logado
async function profissionalDoNegocio(supabase: Cliente, negocioId: string, id: string) {
  if (!id) return false;
  const { data } = await supabase
    .from("profissionais").select("id")
    .eq("id", id).eq("negocio_id", negocioId).maybeSingle();
  return !!data;
}

export async function criarProfissional(_anterior: EstadoEquipe, formData: FormData): Promise<EstadoEquipe> {
  const nome = String(formData.get("nome") ?? "").trim();
  const whatsapp = String(formData.get("whatsapp") ?? "").trim();
  const valores = { nome, whatsapp };

  if (nome.length < 2) return { erro: "Informe o nome.", valores };
  if (!telefoneValido(whatsapp)) return { erro: "Informe um WhatsApp válido, com DDD.", valores };

  const { supabase, negocioId } = await contexto();
  const { data, error } = await supabase
    .from("profissionais")
    .insert({ negocio_id: negocioId, nome, whatsapp })
    .select("id")
    .single();

  if (error || !data) {
    console.error("Erro ao criar profissional:", error);
    return { erro: "Não foi possível salvar. Tente novamente.", valores };
  }

  revalidatePath("/painel/equipe");
  redirect(`/painel/equipe/${data.id}`);
}

export async function salvarDados(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const nome = String(formData.get("nome") ?? "").trim();
  const whatsapp = String(formData.get("whatsapp") ?? "").trim();
  const ativo = formData.get("ativo") === "on";
  if (!id || nome.length < 2 || !telefoneValido(whatsapp)) return;

  const { supabase, negocioId } = await contexto();
  const { error } = await supabase
    .from("profissionais").update({ nome, whatsapp, ativo })
    .eq("id", id).eq("negocio_id", negocioId);
  if (error) console.error("Erro ao salvar dados:", error);
  revalidatePath("/painel/equipe");
  revalidatePath(`/painel/equipe/${id}`);
}

export async function salvarServicos(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const escolhidos = formData.getAll("servico").map(String);

  const { supabase, negocioId } = await contexto();
  if (!(await profissionalDoNegocio(supabase, negocioId, id))) return;

  // Só aceita serviços que pertencem a este negócio
  let validos: string[] = [];
  if (escolhidos.length) {
    const { data } = await supabase
      .from("servicos").select("id")
      .eq("negocio_id", negocioId).in("id", escolhidos);
    validos = (data ?? []).map((s: { id: string }) => s.id);
  }

  await supabase.from("profissional_servicos").delete().eq("profissional_id", id);
  if (validos.length) {
    const { error } = await supabase.from("profissional_servicos")
      .insert(validos.map((servico_id) => ({ profissional_id: id, servico_id })));
    if (error) console.error("Erro ao salvar serviços:", error);
  }
  revalidatePath(`/painel/equipe/${id}`);
}

type Linha = {
  negocio_id: string;
  profissional_id: string;
  dia_semana: number;
  inicio: string;
  fim: string;
};

export async function salvarHorarios(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const { supabase, negocioId } = await contexto();
  if (!(await profissionalDoNegocio(supabase, negocioId, id))) return;

  const linhas: Linha[] = [];
  for (const d of DIAS) {
    for (const k of ["1", "2"]) {
      const inicio = String(formData.get(`d${d.n}_i${k}`) ?? "");
      const fim = String(formData.get(`d${d.n}_f${k}`) ?? "");
      // Período vazio ou inválido (fim antes do início) é ignorado
      if (inicio && fim && fim > inicio) {
        linhas.push({ negocio_id: negocioId, profissional_id: id, dia_semana: d.n, inicio, fim });
      }
    }
  }

  await supabase.from("horarios_trabalho").delete().eq("profissional_id", id);
  if (linhas.length) {
    const { error } = await supabase.from("horarios_trabalho").insert(linhas);
    if (error) console.error("Erro ao salvar horários:", error);
  }
  revalidatePath(`/painel/equipe/${id}`);
}

export type EstadoBloqueio = { erro?: string; aviso?: string; ok?: boolean } | undefined;

export async function criarBloqueio(_anterior: EstadoBloqueio, formData: FormData): Promise<EstadoBloqueio> {
  const id = String(formData.get("id") ?? "");
  const ini = String(formData.get("data_ini") ?? "");
  const fimData = String(formData.get("data_fim") ?? "") || ini;
  const todoDia = formData.get("todo_dia") === "on";
  const horaIni = String(formData.get("hora_ini") ?? "");
  const horaFim = String(formData.get("hora_fim") ?? "");
  const motivo = String(formData.get("motivo") ?? "").trim().slice(0, 80) || null;

  const formatoData = /^\d{4}-\d{2}-\d{2}$/;
  if (!formatoData.test(ini) || !formatoData.test(fimData)) return { erro: "Informe a data." };
  if (fimData < ini) return { erro: "A data final não pode ser antes da inicial." };

  const { supabase, negocioId } = await contexto();
  if (!(await profissionalDoNegocio(supabase, negocioId, id))) return { erro: "Profissional não encontrado." };

  const { data: neg } = await supabase.from("negocios").select("fuso").eq("id", negocioId).single();
  const fuso: string = neg?.fuso ?? "America/Fortaleza";

  let inicio: Date;
  let fim: Date;
  if (todoDia) {
    inicio = localParaUtc(ini, "00:00", fuso);
    fim = localParaUtc(somarDias(fimData, 1), "00:00", fuso);
  } else {
    if (!horaIni || !horaFim) return { erro: "Informe o horário inicial e o final." };
    inicio = localParaUtc(ini, horaIni, fuso);
    fim = localParaUtc(fimData, horaFim, fuso);
    if (fim <= inicio) return { erro: "O horário final precisa ser depois do inicial." };
  }

  const { error } = await supabase.from("bloqueios").insert({
    negocio_id: negocioId,
    profissional_id: id,
    inicio: inicio.toISOString(),
    fim: fim.toISOString(),
    motivo,
  });
  if (error) {
    console.error("Erro ao criar bloqueio:", error);
    return { erro: "Não foi possível salvar o bloqueio." };
  }

  // Bloquear não cancela o que já estava marcado: avisa o dono
  const { count } = await supabase
    .from("agendamentos")
    .select("id", { count: "exact", head: true })
    .eq("profissional_id", id)
    .eq("status", "agendado")
    .lt("inicio", fim.toISOString())
    .gt("fim", inicio.toISOString());

  revalidatePath(`/painel/equipe/${id}`);
  return {
    ok: true,
    aviso: count
      ? `Bloqueio criado. Atenção: ${count} agendamento(s) já marcado(s) nesse período não foram cancelados. Veja na Agenda.`
      : undefined,
  };
}

export async function removerBloqueio(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const profissional = String(formData.get("profissional") ?? "");
  if (!id) return;

  const { supabase, negocioId } = await contexto();
  const { error } = await supabase.from("bloqueios").delete().eq("id", id).eq("negocio_id", negocioId);
  if (error) console.error("Erro ao remover bloqueio:", error);
  revalidatePath(`/painel/equipe/${profissional}`);
}

export type EstadoSalvar = { erro?: string; ok?: boolean } | undefined;

// Grava dados, serviços e horários de uma vez só (botão "Salvar tudo")
export async function salvarTudo(_anterior: EstadoSalvar, formData: FormData): Promise<EstadoSalvar> {
  const nome = String(formData.get("nome") ?? "").trim();
  const whatsapp = String(formData.get("whatsapp") ?? "").trim();
  if (nome.length < 2) return { erro: "Informe o nome." };
  if (!telefoneValido(whatsapp)) return { erro: "Informe um WhatsApp válido, com DDD." };

  // Confere os períodos antes de gravar qualquer coisa
  for (const d of DIAS) {
    const get = (c: string) => String(formData.get(`d${d.n}_${c}`) ?? "");
    const [i1, f1, i2, f2] = [get("i1"), get("f1"), get("i2"), get("f2")];
    if (Boolean(i1) !== Boolean(f1) || Boolean(i2) !== Boolean(f2))
      return { erro: `${d.nome}: preencha o início e o fim do período.` };
    if ((i1 && f1 <= i1) || (i2 && f2 <= i2))
      return { erro: `${d.nome}: o fim do período precisa ser depois do início.` };
    if (i1 && i2 && i2 < f1)
      return { erro: `${d.nome}: os dois períodos não podem se sobrepor.` };
  }

  await salvarDados(formData);
  await salvarServicos(formData);
  await salvarHorarios(formData);
  return { ok: true };
}
