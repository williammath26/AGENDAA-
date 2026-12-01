// Troca os botões e links antigos pelos novos estilos (.btn, .link-voltar, .link-acao).
// Rode na pasta do projeto:  node refinar-botoes.mjs
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const pastas = ["app/painel", "app/[slug]"];

// A ordem importa: do mais específico para o mais geral
const trocas = [
  // faixa de dias da agenda
  ["border rounded-md px-3 py-2 text-sm flex flex-col items-center min-w-16",
   "rounded-xl border px-3 py-2 text-sm flex flex-col items-center min-w-16 transition-colors hover:border-primary"],
  // botões de contorno e de perigo
  ["border rounded-md px-3 py-1 text-sm text-red-500", "btn btn-danger btn-sm"],
  ["border rounded-md px-3 py-1 text-sm", "btn btn-outline btn-sm"],
  ["border rounded-md px-3 py-2 text-sm", "btn btn-outline btn-sm"],
  ["border rounded-md px-4 py-2 text-sm self-start", "btn btn-outline btn-sm self-start"],
  ["border rounded-md px-4 py-2", "btn btn-outline"],
  ["rounded-md border px-4 py-2", "btn btn-outline"],
  ["rounded-md border p-3", "btn btn-outline p-3"],
  // botão principal (dourado)
  ["rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90", "btn btn-primary"],
  // links de voltar
  ['className="text-sm underline self-start">← Voltar', 'className="link-voltar self-start">← Voltar'],
  ['className="text-sm underline">← Voltar', 'className="link-voltar">← Voltar'],
  // links de ação
  ['className="underline text-red-500"', 'className="btn btn-danger btn-sm"'],
  ['className="text-sm underline"', 'className="link-acao"'],
  ['className="underline text-sm"', 'className="link-acao"'],
  ['className="underline"', 'className="link-acao"'],
  // ordenação da lista de clientes
  ['"font-bold underline" : "underline"', '"text-primary font-semibold" : "text-muted-foreground hover:text-primary"'],
];

function listar(dir) {
  const achados = [];
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) achados.push(...listar(caminho));
    else if (caminho.endsWith(".tsx")) achados.push(caminho);
  }
  return achados;
}

let alterados = 0;
for (const pasta of pastas) {
  if (!existsSync(pasta)) continue;
  for (const arquivo of listar(pasta)) {
    const original = readFileSync(arquivo, "utf8");
    let texto = original;
    for (const [de, para] of trocas) texto = texto.split(de).join(para);
    if (texto !== original) {
      writeFileSync(arquivo, texto, "utf8");
      alterados++;
      console.log("atualizado:", arquivo);
    }
  }
}
console.log(`\nPronto: ${alterados} arquivo(s) atualizado(s).`);
