import FormNegocio from "./form";

export default function NovoNegocio() {
  return (
    <main className="flex-1 w-full max-w-xl mx-auto p-6 flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Crie o seu negócio</h1>
        <p className="text-muted-foreground">
          Esse será o link único que seus clientes usam para agendar.
        </p>
      </div>
      <FormNegocio />
    </main>
  );
}
