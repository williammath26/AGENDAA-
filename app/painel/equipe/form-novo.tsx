"use client";

import { useActionState } from "react";
import { criarProfissional } from "./actions";

const campo = "border rounded-md p-2 bg-background w-full";

export default function FormNovoProfissional({ rotulo }: { rotulo: string }) {
  const [estado, acao, pendente] = useActionState(criarProfissional, undefined);
  const v = estado?.valores ?? {};

  return (
    <form action={acao} className="border rounded-lg p-4 flex flex-col gap-3">
      <b>Novo {rotulo}</b>
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] items-end">
        <label className="flex flex-col gap-1 text-sm">
          Nome
          <input name="nome" required defaultValue={v.nome} placeholder="Rafa" className={campo} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          WhatsApp (recebe os avisos)
          <input name="whatsapp" type="tel" required defaultValue={v.whatsapp} placeholder="(84) 99999-9999" className={campo} />
        </label>
        <button type="submit" disabled={pendente} className="rounded-md bg-foreground text-background px-4 py-2 disabled:opacity-60">
          {pendente ? "Salvando..." : "Adicionar"}
        </button>
      </div>
      {estado?.erro && <p className="text-sm text-red-500">{estado.erro}</p>}
    </form>
  );
}
