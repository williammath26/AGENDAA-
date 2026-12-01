"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { reaisParaCentavos } from "./util";

export type EstadoServico =
  | { erro?: string; valores?: Record<string, string> }
  | undefined;

// Descobre o usuário logado e o negócio dele
async function contexto() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: negocio } = await supabase
    .from("negocios").select("id").eq("dono_id", user.id).maybeSingle();
  if (!negocio) redirect("/painel/novo");

  return { supabase, negocioId: negocio.id as string };
}

// Lê e valida os campos do formulário
function ler(formData: FormData) {
  const nome = String(formData.get("nome") ?? "").trim();
  const duracao = Number(formData.get("duracao"));
  const precoTexto = String(formData.get("preco") ?? "");
  const preco = reaisParaCentavos(precoTexto);
  const valores = { nome, duracao: String(duracao), preco: precoTexto };

  if (nome.length < 2) return { erro: "Informe o nome do serviço.", valores };
  if (!Number.isInteger(duracao) || duracao < 5 || duracao > 480)
    return { erro: "Duração inválida.", valores };
  if (preco === null) return { erro: "Preço inválido.", valores };
  return { nome, duracao, preco };
}

export async function criarServico(_anterior: EstadoServico, formData: FormData): Promise<EstadoServico> {
  const d = ler(formData);
  if ("erro" in d) return { erro: d.erro, valores: d.valores };

  const { supabase, negocioId } = await contexto();
  const { error } = await supabase.from("servicos").insert({
    negocio_id: negocioId,
    nome: d.nome,
    duracao_min: d.duracao,
    preco_centavos: d.preco,
  });

  if (error) {
    console.error("Erro ao criar serviço:", error);
    return { erro: "Não foi possível salvar o serviço.", valores: { nome: d.nome, duracao: String(d.duracao), preco: String(d.preco / 100) } };
  }
  revalidatePath("/painel/servicos");
  return undefined;
}

export async function atualizarServico(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const d = ler(formData);
  if ("erro" in d || !id) return;

  const { supabase, negocioId } = await contexto();
  const { error } = await supabase.from("servicos")
    .update({ nome: d.nome, duracao_min: d.duracao, preco_centavos: d.preco })
    .eq("id", id).eq("negocio_id", negocioId);
  if (error) console.error("Erro ao atualizar serviço:", error);
  revalidatePath("/painel/servicos");
}

export async function alternarServico(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const ativo = formData.get("ativo") === "1";
  if (!id) return;

  const { supabase, negocioId } = await contexto();
  const { error } = await supabase.from("servicos")
    .update({ ativo }).eq("id", id).eq("negocio_id", negocioId);
  if (error) console.error("Erro ao alterar serviço:", error);
  revalidatePath("/painel/servicos");
}
