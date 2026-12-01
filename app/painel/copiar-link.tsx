"use client";

import { useEffect, useState } from "react";

export default function CopiarLink({ slug }: { slug: string }) {
  const [base, setBase] = useState("");
  const [copiado, setCopiado] = useState(false);

  // O endereço real (hoje localhost; depois, o seu domínio) é lido no navegador
  useEffect(() => setBase(window.location.origin), []);

  async function copiar() {
    const url = `${window.location.origin}/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt("Copie o link:", url);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <code className="text-sm break-all">{base}/{slug}</code>
      <div className="flex flex-wrap gap-2">
        <a href={`/${slug}`} target="_blank" rel="noreferrer" className="border rounded-md px-3 py-2 text-sm">
          Abrir página do cliente ↗
        </a>
        <button onClick={copiar} className="border rounded-md px-3 py-2 text-sm">
          {copiado ? "Link copiado ✓" : "Copiar link"}
        </button>
      </div>
    </div>
  );
}
