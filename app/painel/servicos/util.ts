// Funções e constantes compartilhadas (NÃO é um arquivo "use server")

export const DURACOES = [15, 30, 45, 60, 75, 90, 105, 120, 150, 180];

export function opcoesDuracao(atual?: number) {
  const todas = atual ? [...DURACOES, atual] : DURACOES;
  return Array.from(new Set(todas)).sort((a, b) => a - b);
}

export function centavosParaReais(centavos: number) {
  return (centavos / 100).toFixed(2).replace(".", ",");
}

// Aceita "45", "45,50", "45.5" e "1.234,50". Devolve centavos ou null se inválido.
export function reaisParaCentavos(texto: string): number | null {
  const s = texto.trim().replace(/[^\d,.]/g, "");
  if (!s) return null;
  const n = s.includes(",")
    ? parseFloat(s.replace(/\./g, "").replace(",", "."))
    : parseFloat(s);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}
