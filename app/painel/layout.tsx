import PainelNav from "./painel-nav";

export default function PainelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen md:flex">
      <PainelNav />
      {/* pb-24: espaço para a barra inferior no celular */}
      <div className="flex-1 min-w-0 pb-24 md:pb-0">{children}</div>
    </div>
  );
}
