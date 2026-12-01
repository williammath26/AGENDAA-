"use client";

import { useActionState } from "react";
import { criarNegocio } from "./actions";

const campo = "border rounded-md p-2 bg-background w-full";

export default function FormNegocio({ nomeInicial = "" }: { nomeInicial?: string }) {
  const [estado, acao, pendente] = useActionState(criarNegocio, undefined);
  const v = estado?.valores ?? {};

  return (
    <form action={acao} className="flex flex-col gap-4 max-w-md">
      <label className="flex flex-col gap-1 text-sm">
        Nome do negócio
        <input name="nome" required defaultValue={v.nome ?? nomeInicial} placeholder="Barbearia Navalha" className={campo} />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Tipo de negócio
        <select name="nicho" required defaultValue={v.nicho ?? ""} className={campo}>
          <option value="" disabled>Selecione...</option>
          <option value="barbearia">Barbearia</option>
          <option value="estetica">Clínica de estética</option>
          <option value="fisioterapia">Fisioterapia</option>
          <option value="massagem">Massagem</option>
          <option value="outro">Outro</option>
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Link do seu cliente
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground whitespace-nowrap">agendaae.com/</span>
          <input name="slug" required defaultValue={v.slug} placeholder="barbearia-navalha" className={campo} />
        </div>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        WhatsApp do negócio (opcional)
        <input name="whatsapp" type="tel" defaultValue={v.whatsapp} placeholder="(84) 99999-9999" className={campo} />
      </label>

      {estado?.erro && <p className="text-sm text-red-500">{estado.erro}</p>}

      <button
        type="submit"
        disabled={pendente}
        className="btn btn-primary p-2 disabled:opacity-60"
      >
        {pendente ? "Salvando..." : "Criar meu negócio"}
      </button>
    </form>
  );
}
