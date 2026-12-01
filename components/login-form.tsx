"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const campo =
  "h-12 w-full rounded-xl border bg-card px-4 text-sm placeholder:text-muted-foreground/70";
const atraso = (ms: number) => ({ "--atraso": `${ms}ms` }) as React.CSSProperties;

function traduzir(msg: string) {
  if (msg.includes("Invalid login credentials")) return "E-mail ou senha incorretos.";
  if (msg.includes("Email not confirmed"))
    return "Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.";
  return "Não foi possível entrar. Tente novamente.";
}

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const router = useRouter();

  async function entrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCarregando(true);
    setErro(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });

    if (error) {
      setErro(traduzir(error.message));
      setCarregando(false);
      return;
    }
    router.push("/painel");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="anim-subir">
        <h1 className="text-5xl font-semibold">Bem-vindo de volta</h1>
        <p className="mt-2 text-muted-foreground">Entre para gerenciar a agenda da sua empresa.</p>
      </div>

      <form onSubmit={entrar} className="flex flex-col gap-5">
        <div className="anim-subir grid gap-2 text-sm" style={atraso(100)}>
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="voce@suaempresa.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={campo}
          />
        </div>

        <div className="anim-subir grid gap-2 text-sm" style={atraso(180)}>
          <div className="flex items-center justify-between">
            <label htmlFor="senha">Senha</label>
            <Link href="/auth/forgot-password" className="link-acao text-xs">
              Esqueceu a senha?
            </Link>
          </div>
          <div className="relative">
            <input
              id="senha"
              type={mostrar ? "text" : "password"}
              required
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className={`${campo} pr-12`}
            />
            <button
              type="button"
              onClick={() => setMostrar(!mostrar)}
              aria-label={mostrar ? "Ocultar senha" : "Mostrar senha"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
            >
              {mostrar ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {erro && (
          <p role="alert" className="anim-subir rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {erro}
          </p>
        )}

        <button
          type="submit"
          disabled={carregando}
          className="btn btn-primary anim-subir w-full py-3"
          style={atraso(260)}
        >
          {carregando ? (
            <>
              <Loader2 size={18} className="animate-spin" /> Entrando...
            </>
          ) : (
            "Entrar"
          )}
        </button>
      </form>

      <p className="anim-subir text-center text-sm text-muted-foreground" style={atraso(340)}>
        Ainda não tem conta?{" "}
        <Link href="/auth/sign-up" className="link-acao font-medium">
          Registre sua empresa
        </Link>
      </p>
    </div>
  );
}
