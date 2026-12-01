import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Reserva, { type DadosNegocio } from "./reserva";

async function Conteudo({ params }: { params: Promise<{ slug: string }> }) {
  const { slug: bruto } = await params;
  const slug = bruto.toLowerCase();

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("negocio_publico", { p_slug: slug });
  if (error) console.error("Erro ao carregar negócio:", error);
  if (!data) notFound();

  return <Reserva slug={slug} negocio={data as DadosNegocio} />;
}

export default function PaginaDoCliente({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main className="flex-1 w-full max-w-xl mx-auto p-5">
      <Suspense fallback={<p>Carregando...</p>}>
        <Conteudo params={params} />
      </Suspense>
    </main>
  );
}
