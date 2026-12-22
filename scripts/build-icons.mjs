import fs from "node:fs";
import sharp from "sharp";
fs.mkdirSync("public/icons", { recursive: true });
const mark = (f, b) => `<path fill="${b}" d="M14 4h26a16 16 0 0 1 11 27.600A16 16 0 0 1 42 60H14A10 10 0 0 1 4 50V14A10 10 0 0 1 14 4Z"/><path fill="${f}" d="M20 17h18a6 6 0 0 1 0 12H20zM20 36h20a6 6 0 0 1 0 12H20z"/>`;
fs.writeFileSync("public/icons/icon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${mark("#ffb22e", "#0b3d2e")}</svg>`);
const tile = (p) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-p} ${-p} ${64 + 2 * p} ${64 + 2 * p}" width="1024" height="1024"><rect x="${-p}" y="${-p}" width="200" height="200" fill="#0b3d2e"/>${mark("#0b3d2e", "#ffb22e")}</svg>`);
for (const [n, s, p] of [["192", 192, 14], ["512", 512, 14], ["mask", 512, 26], ["apple", 180, 14]]) await sharp(tile(p)).resize(s).png().toFile(`public/icons/${n}.png`);
