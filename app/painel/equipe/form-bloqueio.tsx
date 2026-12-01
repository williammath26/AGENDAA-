"use client";

import { useActionState, useState } from "react";
import { criarBloqueio } from "./actions";

const campo = "border rounded-md p-2 bg-background";

export default function FormBloqueio({ profissionalId }: { profissionalId: string }) {
  const [estado, acao, pendente] = useActionState(criarBloqueio, undefined);
  const [todoDia, setTodoDia] = useState(true);

  return (
    <form action={acao} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={profissionalId} />

      <div className="flex flex-wrap gap-3">
        <label className="flex flex-col gap-1 text-sm">
          De
          <input type="date" name="data_ini" required className={campo} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Até (opcional)
          <input type="date" name="data_fim" className={campo} />
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="todo_dia" checked={todoDia} onChange={(e) => setTodoDia(e.target.checked)} />
        Dia inteiro
      </label>

      {!todoDia && (
        <div className="flex flex-wrap gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Das
            <input type="time" name="hora_ini" required className={campo} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Às
            <input type="time" name="hora_fim" required className={campo} />
          </label>
        </div>
      )}

      <label className="flex flex-col gap-1 text-sm">
        Motivo (opcional)
        <input name="motivo" maxLength={80} placeholder="Férias, consulta médica..." className={`${campo} w-full`} />
      </label>

      {estado?.erro && <p className="text-sm text-red-500">{estado.erro}</p>}
      {estado?.ok && !estado.aviso && <p className="text-sm">Bloqueio criado ✓</p>}
      {estado?.aviso && <p className="text-sm text-amber-500">{estado.aviso}</p>}

      <button type="submit" disabled={pendente} className="rounded-md border px-4 py-2 self-start disabled:opacity-60">
        {pendente ? "Salvando..." : "Bloquear período"}
      </button>
    </form>
  );
}
