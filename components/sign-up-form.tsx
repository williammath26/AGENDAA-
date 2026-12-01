"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const campo =
  "h-12 w-full rounded-xl border bg-card px-4 text-sm placeholder:text-muted-foreground/70";
const atraso = (ms: number) => ({ "--atraso": `${ms}ms` }) as React.CSSProperties;

const rotulosForca = ["", "Fraca", "Razoável", "Boa", "Forte"];

function forca(s: string) {
  if (!s) return 0;
  let n = 0;
  if (s.length >= 8) n++;
  if (/[A-Z]/.test(s) && /[a-z]/.test(s)) n++;
  if (/\d/.test(s)) n++;
  if (/[^A-Za-z0-9]/.test(s)) n++;
  return Math.max(n, 1);
}

function traduzir(msg: string) {
  if (msg.includes("already registered")) return "Este e-mail já está cadastrado. Tente entrar.";
  if (msg.includes("at least 6")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (msg.toLowerCase().includes("rate limit")) return "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
  if (msg.toLowerCase().includes("invalid") && msg.toLowerCase().includes("email")) return "Informe um e-mail válido.";
  return "Não foi possível criar a conta. Tente novamente.";
}

export function SignUpForm() {
  const [empresa, setEmpresa] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [repetir, setRepetir] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const router = useRouter();

  const nivel = forca(senha);

  async function registrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);

    if (empresa.trim().length < 2) return setErro("Informe o nome da sua empresa.");
    if (senha.length < 6) return setErro("A senha precisa ter pelo menos 6 caracteres.");
    if (senha !== repetir) return setErro("As senhas não são iguais.");

    setCarregando(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password: senha,
      options: {
        emailRedirectTo: `${window.location.origin}/painel`,
        // o nome da empresa já vem preenchido no próximo passo
        data: { nome_negocio: empresa.trim() },
      },
    });

    if (error) {
      setErro(traduzir(error.message));
      setCarregando(false);
      return;
    }

    // Se a confirmação por e-mail estiver desligada, o usuário já entra direto
    router.push(data.session ? "/painel" : "/auth/sign-up-success");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="anim-subir">
        <h1 className="text-5xl font-semibold">Registre sua empresa</h1>
        <p className="mt-2 text-muted-foreground">
          Crie sua conta e comece a receber agendamentos online.
        </p>
      </div>

      <form onSubmit={registrar} className="flex flex-col gap-5">
        <div className="anim-subir grid gap-2 text-sm" style={atraso(100)}>
          <label htmlFor="empresa">Nome da empresa</label>
          <input
            id="empresa"
            required
            autoComplete="organization"
            placeholder="Barbearia Navalha"
            value={empresa}
            onChange={(e) => setEmpresa(e.target.value)}
            className={campo}
          />
        </div>

        <div className="anim-subir grid gap-2 text-sm" style={atraso(170)}>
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

        <div className="anim-subir grid gap-2 text-sm" style={atraso(240)}>
          <label htmlFor="senha">Senha</label>
          <div className="relative">
            <input
              id="senha"
              type={mostrar ? "text" : "password"}
              required
              autoComplete="new-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className={`${campo} pr-12`}
            />
            <button
              type="button"
              onClick={() => setMostrar(!mostrar)}
              aria-label={mostrar ? "Ocultar senhas" : "Mostrar senhas"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
            >
              {mostrar ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {/* Medidor de força da senha */}
          <div className="flex items-center gap-2" aria-live="polite">
            <div className="flex flex-1 gap-1.5">
              {[1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className={`h-1 flex-1 rounded-full transition-all duration-500 ${i <= nivel ? "bg-primary" : "bg-border"}`}
                />
              ))}
            </div>
            <span className="w-16 text-right text-xs text-muted-foreground">{rotulosForca[nivel]}</span>
          </div>
        </div>

        <div className="anim-subir grid gap-2 text-sm" style={atraso(310)}>
          <label htmlFor="repetir">Repita a senha</label>
          <input
            id="repetir"
            type={mostrar ? "text" : "password"}
            required
            autoComplete="new-password"
            value={repetir}
            onChange={(e) => setRepetir(e.target.value)}
            className={campo}
          />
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
          style={atraso(380)}
        >
          {carregando ? (
            <>
              <Loader2 size={18} className="animate-spin" /> Criando sua conta...
            </>
          ) : (
            "Registrar minha empresa"
          )}
        </button>
      </form>

      <p className="anim-subir text-center text-sm text-muted-foreground" style={atraso(450)}>
        Já tem conta?{" "}
        <Link href="/auth/login" className="link-acao font-medium">
          Entrar
        </Link>
      </p>
    </div>
  );
}
