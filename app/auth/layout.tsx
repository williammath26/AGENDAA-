import Marca from "./marca";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <Marca />
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          {/* Logo no celular (no computador ela aparece no painel da esquerda) */}
          <div className="anim-subir mb-10 text-center lg:hidden">
            <span className="font-serif text-4xl font-semibold tracking-wide text-primary">AGENDAAÊ</span>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
