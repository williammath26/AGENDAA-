export default function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center px-6 text-center">
      <div className="flex flex-col items-center gap-4">
        <p className="font-serif text-8xl font-semibold text-primary">404</p>
        <h1 className="text-4xl font-semibold">Link não encontrado</h1>
        <p className="max-w-sm text-muted-foreground">
          Confira o endereço digitado ou peça o link atualizado ao estabelecimento.
        </p>
      </div>
    </main>
  );
}
