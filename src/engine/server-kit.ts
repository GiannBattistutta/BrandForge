import "server-only";
import fs from "node:fs";
import path from "node:path";
import { parseFont, type Kit } from "./kit";
import { FONTS } from "./types";

let kit: Kit | null = null;
export function serverKit(): Kit {
  if (kit) return kit;
  const pub = path.join(process.cwd(), "public");
  const fonts = new Map(FONTS.map((f) => {
    const b = fs.readFileSync(path.join(pub, "fonts", `${f.id}.woff`));
    return [f.id, parseFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)] as const;
  }));
  return (kit = { fonts, icons: JSON.parse(fs.readFileSync(path.join(pub, "kit/icons.json"), "utf8")) });
}
