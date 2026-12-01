// Funções compartilhadas da agenda (NÃO é um arquivo "use server")

export const rotuloStatus: Record<string, string> = {
  agendado: "Agendado",
  concluido: "Concluído",
  cancelado: "Cancelado",
  faltou: "Faltou",
};

export const brl = (centavos: number) =>
  "R$ " + (centavos / 100).toFixed(2).replace(".", ",");

// Data de hoje (AAAA-MM-DD) no fuso do negócio
export const dataHoje = (fuso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: fuso }).format(new Date());

// Data (AAAA-MM-DD) de um instante, no fuso do negócio
export const dataDe = (iso: string, fuso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: fuso }).format(new Date(iso));

export const horaDe = (iso: string, fuso: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .format(new Date(iso));

// "02/12 às 14:30"
export function dataHoraDe(iso: string, fuso: string) {
  const partes = new Intl.DateTimeFormat("pt-BR", {
    timeZone: fuso, day: "2-digit", month: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const p = (t: string) => partes.find((x) => x.type === t)?.value ?? "";
  return `${p("day")}/${p("month")} às ${p("hour")}:${p("minute")}`;
}

export function somarDias(dia: string, n: number) {
  const d = new Date(dia + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const rotuloDia = (dia: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long", day: "2-digit", month: "long" })
    .format(new Date(dia + "T12:00:00Z"));

export function linkWhatsapp(telefone: string) {
  const d = telefone.replace(/\D/g, "");
  return "https://wa.me/" + (d.startsWith("55") && d.length > 11 ? d : "55" + d);
}

// "qua 02/12"
export const rotuloCurto = (dia: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "short", day: "2-digit", month: "2-digit" })
    .format(new Date(dia + "T12:00:00Z"))
    .replace(".", "")
    .replace(",", "");

// Só a primeira letra maiúscula: "Segunda-feira, 30 de novembro"
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
