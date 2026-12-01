// Funções compartilhadas da área de clientes (NÃO é um arquivo "use server")

// "02/12/2026" no fuso do negócio
export const dataBR = (iso: string, fuso: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: fuso }).format(new Date(iso));

export const plural = (n: number, um: string, varios: string) =>
  `${n} ${n === 1 ? um : varios}`;
