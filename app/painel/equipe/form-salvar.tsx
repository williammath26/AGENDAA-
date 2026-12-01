"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { salvarTudo } from "./actions";

export default function FormSalvarTudo({
  profissionalId,
  children,
}: {
  profissionalId: string;
  children: ReactNode;
}) {
  const [estado, acao, pendente] = useActionState(salvarTudo, undefined);
  const [sujo, setSujo] = useState(false);

  // Depois de salvar com sucesso, some o aviso de "alterações não salvas"
  useEffect(() => {
    if (estado?.ok) setSujo(false);
  }, [estado]);

  let mensagem = <span className="text-sm text-muted-foreground"> </span>;
  if (pendente) mensagem = <span className="text-sm text-muted-foreground">Salvando...</span>;
  else if (estado?.erro) mensagem = <span className="text-sm text-red-500">{estado.erro}</span>;
  else if (sujo) mensagem = <span className="text-sm text-amber-500">Alterações não salvas</span>;
  else if (estado?.ok) mensagem = <span className="text-sm">Salvo ✓</span>;

  return (
    <form action={acao} onChange={() => setSujo(true)} className="flex flex-col gap-6">
      <input type="hidden" name="id" value={profissionalId} />
      {children}
      <div className="sticky bottom-0 -mx-6 px-6 py-3 bg-background border-t flex items-center justify-between gap-3">
        {mensagem}
        <button
          type="submit"
          disabled={pendente}
          className="rounded-md bg-foreground text-background px-5 py-2 disabled:opacity-60"
        >
          {pendente ? "Salvando..." : "Salvar tudo"}
        </button>
      </div>
    </form>
  );
}
