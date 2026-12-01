import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import FormNovoProfissional from "./form-novo";

type Profissional = { id: string; nome: string; whatsapp: string; ativo: boolean };

async function Conteudo() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: negocio } = await supabase
    .from("negocios").select("id, termos").eq("dono_id", user.id).maybeSingle();
  if (!negocio) redirect("/painel/novo");

  const { data } = await supabase
    .from("profissionais")
    .select("id, nome, whatsapp, ativo")
    .eq("negocio_id", negocio.id)
    .order("nome");
  const equipe = (data ?? []) as Profissional[];
  const rotulo = String(negocio.termos?.profissional ?? "profissional").toLowerCase();

  return (
    <>
      <FormNovoProfissional rotulo={rotulo} />

      <div className="flex flex-col gap-3">
        {equipe.length === 0 && (
          <p className="text-muted-foreground">Ninguém cadastrado ainda. Adicione o primeiro acima.</p>
        )}
        {equipe.map((p) => (
          <Link
            key={p.id}
            href={`/painel/equipe/${p.id}`}
            className={`rounded-xl border bg-card p-4 flex items-center justify-between hover:border-primary ${p.ativo ? "" : "opacity-60"}`}
          >
            <div>
              <b>{p.nome}</b>
              <p className="text-sm text-muted-foreground">
                {p.whatsapp}{p.ativo ? "" : " · inativo"}
              </p>
            </div>
            <span className="text-sm">Serviços e horários →</span>
          </Link>
        ))}
      </div>
    </>
  );
}

export default function EquipePage() {
  return (
    <main className="flex-1 w-full max-w-3xl mx-auto p-6 flex flex-col gap-6">
      <div>
        <Link href="/painel" className="link-voltar">← Voltar ao painel</Link>
        <h1 className="text-4xl font-semibold mt-2">Equipe e horários</h1>
        <p className="text-muted-foreground">Quem atende, o que faz e quando.</p>
      </div>
      <Suspense fallback={<p>Carregando...</p>}>
        <Conteudo />
      </Suspense>
    </main>
  );
}
