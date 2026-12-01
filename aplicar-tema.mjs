// Aplica o novo visual (escuro e dourado) nas telas que já existem.
// Rode na pasta do projeto:  node aplicar-tema.mjs
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const pastas = ["app/painel", "app/[slug]"];

const trocas = [
  ["bg-foreground text-background", "bg-primary text-primary-foreground font-medium hover:opacity-90"],
  ["hover:border-foreground", "hover:border-primary"],
  ["border rounded-lg", "rounded-xl border bg-card"],
  ['<h1 className="text-2xl font-bold', '<h1 className="text-4xl font-semibold'],
  ['<h2 className="text-xl font-bold', '<h2 className="text-3xl font-semibold'],
  ['<b className="block text-2xl">', '<b className="block font-serif text-4xl text-primary">'],
  ["sticky bottom-0 -mx-6", "sticky bottom-16 md:bottom-0 -mx-6"],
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
