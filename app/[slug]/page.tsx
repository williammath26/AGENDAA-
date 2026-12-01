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
    <main className="relative min-h-svh overflow-hidden">
      {/* Brilho dourado suave ao fundo */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div
          className="anim-flutuar absolute -top-40 left-1/2 h-[32rem] w-[32rem] -translate-x-1/2 rounded-full"
          style={{ background: "radial-gradient(closest-side, hsl(43 50% 57% / 0.16), transparent)" }}
        />
      </div>

      <div className="relative mx-auto flex w-full max-w-xl flex-col gap-10 px-5 py-12">
        <Suspense fallback={<p className="text-center text-muted-foreground">Carregando...</p>}>
          <Conteudo params={params} />
        </Suspense>
        <p className="text-center text-xs text-muted-foreground">
          Agendamento por <span className="font-serif text-sm text-primary">AGENDAAÊ</span>
        </p>
      </div>
    </main>
  );
}
