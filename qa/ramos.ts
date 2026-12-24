// Mostra que símbolos cada negócio comum recebe. Uso: QA=1 npx vitest run qa/ramos.ts (saída em qa/out/ramos.txt)
import fs from "node:fs";
import { it } from "vitest";
import { nicheOf } from "@/engine/niches";
import { propose, emptyBrief } from "@/engine/propose";
import { matchIcons, noSentido } from "@/engine/search";
const T = `loja|Presentes Mimo Meu|presentes personalizados
loja|Loja Passo Certo|loja de tênis
loja|Bella Shop|
loja|Caixa de Mimos|
loja|Mundo Rosa|
loja|Gráfica Rápida Centro|
loja|Tavares e Filhos|serviços elétricos
loja|Floresta Encantada|brinquedos
loja|Casa Nova|cama mesa e banho
loja|Bela Vista|
loja|Agro Sul|ração e sementes
loja|Vidraçaria Cristal|
loja|JM Transportes|fretes e mudanças
comida|Espaço Gourmet|
comida|Caldo de Cana do Zé|
comida|Pastel da Praça|pastel da feira
comida|Tapioca da Lu|
comida|Dona Lurdes|feito em casa
comida|Frango do Ari|frango assado
beleza|Espaço Bela Flor|
beleza|Ana Lash Designer|design de sobrancelhas
beleza|Pele Viva|limpeza de pele
beleza|Depil Center|depilação a laser
beleza|Studio Aline Prado|
pet|Peixe Vivo|peixes ornamentais
pet|Hotel dos Bichos|hotel para cães
pet|Patas da Vila|banho e tosa
pet|Espaço Animal|
ong|Mãos Dadas|projeto social
ong|SOS Rio Limpo|proteção das águas
ong|Associação dos Moradores|
ong|Obra Social Bom Pastor|
evento|Lara 15 anos|15 anos da Lara
evento|Feira de Ciências|
evento|Congresso Verde|sustentabilidade em pauta
musica|DJ Marola|house e brasilidades
musica|Os Vizinhos|
canal|Cozinha de Garagem|
canal|Rafa Explica|
app|Entrega Já|entregas no bairro
app|Contaí|finanças sem susto
profissional|Marina Couto|
profissional|Tavares e Filhos|serviços elétricos
pessoal|Júlia e Caio|
escola|Oficina do Saber|reforço escolar
igreja|Comunidade Farol|fé e acolhimento
saude|Clínica Respirar|psicologia e terapia
time|Unidos da Pracinha|futebol de várzea`;
it.skipIf(!process.env.QA)("ramos", () => {
  const out: string[] = [];
  for (const l of T.split("\n")) {
    const [purpose, name, tagline] = l.split("|"), n = nicheOf(`${tagline} ${name}`, purpose);
    const ics = propose({ ...emptyBrief(), name, tagline, purpose }, 12).flatMap((s) => (s.mark.type === "icon" ? [s.mark.id] : []));
    out.push(`${purpose} | ${name} / ${tagline} => ${n ? n.tags[0] : "-"} | busca: ${matchIcons(noSentido(`${tagline} ${name}`, purpose), 4)} | ${ics.join(", ")}`);
  }
  fs.mkdirSync("qa/out", { recursive: true }); fs.writeFileSync("qa/out/ramos.txt", out.join("\n"));
});
