"use client";

import { useActionState } from "react";
import { criarServico } from "./actions";
import { opcoesDuracao } from "./util";

const campo = "border rounded-md p-2 bg-background w-full";

export default function FormNovoServico() {
  const [estado, acao, pendente] = useActionState(criarServico, undefined);
  const v = estado?.valores ?? {};

  return (
    <form action={acao} className="border rounded-lg p-4 flex flex-col gap-3">
      <b>Novo serviço</b>
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto] items-end">
        <label className="flex flex-col gap-1 text-sm">
          Nome
          <input name="nome" required defaultValue={v.nome} placeholder="Corte masculino" className={campo} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Duração
          <select name="duracao" defaultValue={v.duracao ?? "30"} className={campo}>
            {opcoesDuracao().map((m) => (
              <option key={m} value={m}>{m} min</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Preço (R$)
          <input name="preco" required inputMode="decimal" defaultValue={v.preco} placeholder="45,00" className={campo} />
        </label>
        <button type="submit" disabled={pendente} className="rounded-md bg-foreground text-background px-4 py-2 disabled:opacity-60">
          {pendente ? "Salvando..." : "Adicionar"}
        </button>
      </div>
      {estado?.erro && <p className="text-sm text-red-500">{estado.erro}</p>}
    </form>
  );
}
