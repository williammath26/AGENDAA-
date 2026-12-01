import { CalendarCheck, CircleCheck, TrendingUp } from "lucide-react";

const cartoes = [
  { Icone: CalendarCheck, titulo: "Novo agendamento", texto: "Carlos S. · Corte + barba · hoje, 14:30", atraso: "0s" },
  { Icone: CircleCheck, titulo: "Horário confirmado", texto: "Ana L. · Limpeza de pele · amanhã, 10:00", atraso: "1.8s" },
  { Icone: TrendingUp, titulo: "Resumo do dia", texto: "8 atendimentos · R$ 940 previstos", atraso: "3.6s" },
];

export default function Marca() {
  return (
    <aside className="relative hidden overflow-hidden border-r bg-card lg:flex lg:flex-col lg:justify-between lg:p-12">
      {/* Brilhos dourados em movimento e grade suave ao fundo */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div
          className="anim-flutuar absolute -left-24 -top-24 h-96 w-96 rounded-full"
          style={{ background: "radial-gradient(closest-side, hsl(43 50% 57% / 0.28), transparent)" }}
        />
        <div
          className="anim-flutuar absolute -bottom-32 -right-20 h-[28rem] w-[28rem] rounded-full"
          style={{
            background: "radial-gradient(closest-side, hsl(43 50% 57% / 0.18), transparent)",
            animationDelay: "-7s",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            WebkitMaskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
            maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          }}
        />
      </div>

      <div className="anim-subir relative">
        <span className="font-serif text-3xl font-semibold tracking-wide text-primary">AGENDAAÊ</span>
      </div>

      <div className="relative flex flex-col gap-10">
        <div className="anim-subir" style={{ "--atraso": "150ms" } as React.CSSProperties}>
          <h2 className="font-serif text-6xl font-semibold leading-[1.05]">
            Sua agenda cheia, <span className="texto-ouro">sem esforço.</span>
          </h2>
          <p className="mt-5 max-w-md text-lg text-muted-foreground">
            Agendamento online para barbearias, clínicas de estética, fisioterapia e massagem.
            Um link, e seus clientes marcam sozinhos.
          </p>
        </div>

        <div className="flex max-w-sm flex-col gap-3" aria-hidden>
          {cartoes.map(({ Icone, titulo, texto, atraso }) => (
            <div
              key={titulo}
              className="anim-cartao flex items-center gap-3 rounded-2xl border bg-background p-4"
              style={{ animationDelay: atraso }}
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent text-primary">
                <Icone size={20} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium">{titulo}</p>
                <p className="truncate text-xs text-muted-foreground">{texto}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="relative text-xs text-muted-foreground">© AGENDAAÊ</p>
    </aside>
  );
}
