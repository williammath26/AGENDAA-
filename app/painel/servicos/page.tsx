import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import FormNovoServico from "./form-novo";
import { atualizarServico, alternarServico } from "./actions";
import { opcoesDuracao, centavosParaReais } from "./util";

type Servico = {
  id: string;
  nome: string;
  duracao_min: number;
  preco_centavos: number;
  ativo: boolean;
};

const campo = "border rounded-md p-2 bg-background w-full";

async function Conteudo() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: negocio } = await supabase
    .from("negocios").select("id").eq("dono_id", user.id).maybeSingle();
  if (!negocio) redirect("/painel/novo");

  const { data } = await supabase
    .from("servicos")
    .select("id, nome, duracao_min, preco_centavos, ativo")
    .eq("negocio_id", negocio.id)
    .order("nome");
  const servicos = (data ?? []) as Servico[];

  return (
    <>
      <FormNovoServico />

      <div className="flex flex-col gap-3">
        {servicos.length === 0 && (
          <p className="text-muted-foreground">Nenhum serviço ainda. Cadastre o primeiro acima.</p>
        )}

        {servicos.map((s) => (
          <div key={s.id} className={`border rounded-lg p-4 flex flex-col gap-3 ${s.ativo ? "" : "opacity-60"}`}>
            <form action={atualizarServico} className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto] items-end">
              <input type="hidden" name="id" value={s.id} />
              <input name="nome" aria-label="Nome" required defaultValue={s.nome} className={campo} />
              <select name="duracao" aria-label="Duração" defaultValue={String(s.duracao_min)} className={campo}>
                {opcoesDuracao(s.duracao_min).map((m) => (
                  <option key={m} value={m}>{m} min</option>
                ))}
              </select>
              <input name="preco" aria-label="Preço" required inputMode="decimal"
                defaultValue={centavosParaReais(s.preco_centavos)} className={campo} />
              <button type="submit" className="rounded-md border px-4 py-2">Salvar</button>
            </form>

            <form action={alternarServico} className="flex items-center gap-3">
              <input type="hidden" name="id" value={s.id} />
              <input type="hidden" name="ativo" value={s.ativo ? "0" : "1"} />
              <button type="submit" className="text-sm underline">
                {s.ativo ? "Desativar" : "Ativar"}
              </button>
              <span className="text-sm text-muted-foreground">
                {s.ativo ? "Aparece para os clientes" : "Oculto para os clientes"}
              </span>
            </form>
          </div>
        ))}
      </div>
    </>
  );
}

export default function ServicosPage() {
  return (
    <main className="flex-1 w-full max-w-3xl mx-auto p-6 flex flex-col gap-6">
      <div>
        <Link href="/painel" className="text-sm underline">← Voltar ao painel</Link>
        <h1 className="text-2xl font-bold mt-2">Serviços</h1>
        <p className="text-muted-foreground">O que o seu cliente pode agendar.</p>
      </div>
      <Suspense fallback={<p>Carregando...</p>}>
        <Conteudo />
      </Suspense>
    </main>
  );
}
