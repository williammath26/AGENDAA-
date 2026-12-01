import Link from "next/link";
import { Mail } from "lucide-react";

export default function Page() {
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <div className="anim-subir relative grid h-24 w-24 place-items-center">
        <span
          className="absolute inset-0 animate-ping rounded-full"
          style={{ background: "hsl(var(--primary) / 0.2)" }}
        />
        <span className="relative grid h-20 w-20 place-items-center rounded-full border bg-card text-primary">
          <Mail size={32} />
        </span>
      </div>

      <div className="anim-subir" style={{ "--atraso": "120ms" } as React.CSSProperties}>
        <h1 className="text-5xl font-semibold">Verifique seu e-mail</h1>
        <p className="mt-3 text-muted-foreground">
          Enviamos um link de confirmação para o seu e-mail. Clique nele para ativar a conta e depois entre
          para cadastrar sua empresa.
        </p>
      </div>

      <Link
        href="/auth/login"
        className="btn btn-outline anim-subir"
        style={{ "--atraso": "240ms" } as React.CSSProperties}
      >
        Ir para o login
      </Link>
    </div>
  );
}
