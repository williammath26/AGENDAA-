import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import FormNegocio from "./form";

// Traz o nome da empresa informado no cadastro, para o dono não digitar de novo
async function Formulario() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const meta = user.user_metadata?.nome_negocio;
  return <FormNegocio nomeInicial={typeof meta === "string" ? meta : ""} />;
}

export default function NovoNegocio() {
  return (
    <main className="flex-1 w-full max-w-xl mx-auto p-6 flex flex-col gap-6">
      <div>
        <h1 className="text-4xl font-semibold">Crie o seu negócio</h1>
        <p className="text-muted-foreground">
          Esse será o link único que seus clientes usam para agendar.
        </p>
      </div>
      <Suspense fallback={<p>Carregando...</p>}>
        <Formulario />
      </Suspense>
    </main>
  );
}
