"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Estado =
  | { erro?: string; valores?: Record<string, string> }
  | undefined;

// Apelidos que não podem virar link de cliente (são páginas do sistema)
const RESERVADOS = [
  "painel", "login", "auth", "api", "admin", "protected", "sign-up",
  "forgot-password", "update-password", "error", "app", "www", "suporte", "agendaae",
];

// Termos que mudam conforme o tipo de negócio
const TERMOS: Record<string, { cliente: string; profissional: string; atendimento: string }> = {
  barbearia: { cliente: "Cliente", profissional: "Barbeiro", atendimento: "Atendimento" },
  estetica: { cliente: "Cliente", profissional: "Esteticista", atendimento: "Procedimento" },
  fisioterapia: { cliente: "Paciente", profissional: "Fisioterapeuta", atendimento: "Sessão" },
  massagem: { cliente: "Cliente", profissional: "Massoterapeuta", atendimento: "Sessão" },
  outro: { cliente: "Cliente", profissional: "Profissional", atendimento: "Atendimento" },
};

export async function criarNegocio(_anterior: Estado, formData: FormData): Promise<Estado> {
  const nome = String(formData.get("nome") ?? "").trim();
  const nicho = String(formData.get("nicho") ?? "");
  const whatsapp = String(formData.get("whatsapp") ?? "").trim();
  const slug = String(formData.get("slug") ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const falha = (erro: string): Estado => ({ erro, valores: { nome, nicho, slug, whatsapp } });

  if (nome.length < 2) return falha("Informe o nome do negócio.");
  if (!TERMOS[nicho]) return falha("Escolha o tipo de negócio.");
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return falha("O link deve ter de 3 a 40 letras, números ou hífens.");
  if (RESERVADOS.includes(slug)) return falha("Esse link é reservado. Escolha outro.");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  // Por enquanto: um negócio por conta
  const { data: existente } = await supabase
    .from("negocios").select("id").eq("dono_id", user.id).limit(1);
  if (existente?.length) redirect("/painel");

  const { error } = await supabase.from("negocios").insert({
    dono_id: user.id,
    nome,
    slug,
    nicho,
    termos: TERMOS[nicho],
    whatsapp: whatsapp || null,
  });

  if (error) {
    console.error("Erro ao criar negócio:", error);
    return falha(
      error.code === "23505"
        ? "Esse link já está em uso. Escolha outro."
        : "Não foi possível salvar. Tente novamente.");
  }

  redirect("/painel");
}
