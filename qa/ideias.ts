/** Lista as ideias de nome de cada ramo para ler: QA=1 npx vitest run qa/ideias.ts */
import fs from "node:fs";
import { it } from "vitest";
import { NICHES } from "@/engine/niches";
import { nameIdeas } from "@/engine/nomes";
it("ideias de nome", () => {
  const l = NICHES.map((n) => { const t = n.words[0].replace("*", ""); return `${n.purpose}/${t}: ${nameIdeas(n.purpose, t).join(" · ")}\n    Ana: ${nameIdeas(n.purpose, t, "ana").slice(0, 3).join(" · ")}`; });
  fs.mkdirSync("qa/out", { recursive: true }); fs.writeFileSync("qa/out/ideias.txt", l.join("\n"));
});
