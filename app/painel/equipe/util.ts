import { somarDias } from "../agenda/util";

// Constantes e funções compartilhadas da equipe (NÃO é um arquivo "use server")

export const DIAS = [
  { n: 1, nome: "Segunda" },
  { n: 2, nome: "Terça" },
  { n: 3, nome: "Quarta" },
  { n: 4, nome: "Quinta" },
  { n: 5, nome: "Sexta" },
  { n: 6, nome: "Sábado" },
  { n: 0, nome: "Domingo" },
];

// Sugestão inicial para quem ainda não tem horário cadastrado (segunda a sábado)
export const PADRAO = { i1: "09:00", f1: "12:00", i2: "13:00", f2: "18:00" };

export const hhmm = (t: string) => t.slice(0, 5);

export const telefoneValido = (t: string) => t.replace(/\D/g, "").length >= 10;

// "2026-12-05" -> "05/12"
export const fmtDia = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

// Converte data + hora locais do negócio (ex.: 2026-12-05 e 14:00) para um instante UTC
export function localParaUtc(data: string, hora: string, fuso: string): Date {
  const [y, m, d] = data.split("-").map(Number);
  const [h, mi] = hora.split(":").map(Number);
  const alvo = Date.UTC(y, m - 1, d, h, mi);

  const deslocamento = (t: number) => {
    const partes = new Intl.DateTimeFormat("en-US", {
      timeZone: fuso, hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(new Date(t));
    const g = (k: string) => Number(partes.find((x) => x.type === k)!.value);
    return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second")) - t;
  };

  let t = alvo - deslocamento(alvo);
  t = alvo - deslocamento(t);
  return new Date(t);
}

export { somarDias };
