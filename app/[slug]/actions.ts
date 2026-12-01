"use server";

import { createClient } from "@/lib/supabase/server";

export type Horario = { inicio: string; profissional_id: string };

export type Resultado =
  | { ok: true; profissional: string }
  | { ok: false; erro: string; indisponivel?: boolean };

export async function buscarHorarios(
  slug: string,
  servicoId: string,
  profissionalId: string | null,
  dia: string
): Promise<Horario[]> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return [];

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("horarios_livres", {
    p_slug: slug,
    p_servico: servicoId,
    p_profissional: profissionalId,
    p_dia: dia,
  });

  if (error) {
    console.error("Erro ao buscar horários:", error);
    return [];
  }
  return (data ?? []) as Horario[];
}

export async function agendar(dados: {
  slug: string;
  servicoId: string;
  profissionalId: string | null;
  inicio: string;
  nome: string;
  whatsapp: string;
}): Promise<Resultado> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("criar_agendamento", {
    p_slug: dados.slug,
    p_servico: dados.servicoId,
    p_profissional: dados.profissionalId,
    p_inicio: dados.inicio,
    p_nome: dados.nome,
    p_whatsapp: dados.whatsapp,
  });

  if (error) {
    const msg = error.message ?? "";
    if (msg.includes("horario_indisponivel")) {
      return { ok: false, indisponivel: true, erro: "Esse horário acabou de ser ocupado. Escolha outro, por favor." };
    }
    if (msg.includes("dados_invalidos")) {
      return { ok: false, erro: "Confira seu nome e seu WhatsApp (com DDD)." };
    }
    console.error("Erro ao criar agendamento:", error);
    return { ok: false, erro: "Não foi possível agendar agora. Tente novamente." };
  }

  return { ok: true, profissional: String((data as { profissional?: string })?.profissional ?? "") };
}
