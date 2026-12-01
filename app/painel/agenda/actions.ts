"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { dataHoraDe } from "./util";

const PERMITIDOS = ["concluido", "cancelado", "faltou"];

// Supabase devolve relações como objeto (ou lista de um item, dependendo da consulta)
const um = <T,>(v: unknown): T | null => (Array.isArray(v) ? (v[0] ?? null) : ((v as T) ?? null));

export async function mudarStatus(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !PERMITIDOS.includes(status)) return;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: negocio } = await supabase
    .from("negocios").select("id, fuso").eq("dono_id", user.id).maybeSingle();
  if (!negocio) redirect("/painel/novo");

  const { data: ag } = await supabase
    .from("agendamentos")
    .select("id, inicio, status, profissionais(whatsapp), clientes(nome), servicos(nome)")
    .eq("id", id).eq("negocio_id", negocio.id).maybeSingle();

  // Só mexe em agendamentos que ainda estão "agendado"
  if (!ag || ag.status !== "agendado") return;

  const { error } = await supabase
    .from("agendamentos").update({ status })
    .eq("id", id).eq("negocio_id", negocio.id);
  if (error) {
    console.error("Erro ao mudar status:", error);
    return;
  }

  // Cancelou: avisa o profissional (fica na fila de notificações)
  if (status === "cancelado") {
    const pro = um<{ whatsapp: string }>(ag.profissionais);
    const cli = um<{ nome: string }>(ag.clientes);
    const srv = um<{ nome: string }>(ag.servicos);
    if (pro?.whatsapp) {
      const { error: erroAviso } = await supabase.from("notificacoes").insert({
        negocio_id: negocio.id,
        agendamento_id: id,
        destinatario: "profissional",
        telefone: pro.whatsapp,
        tipo: "cancelado",
        mensagem: `Cancelado: ${cli?.nome ?? "Cliente"} · ${srv?.nome ?? "Serviço"} · ${dataHoraDe(ag.inicio, negocio.fuso)}.`,
      });
      if (erroAviso) console.error("Erro ao criar aviso:", erroAviso);
    }
  }

  revalidatePath("/painel/agenda");
}
