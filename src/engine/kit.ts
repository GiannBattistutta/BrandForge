import * as opentype from "opentype.js";
import type { IconData } from "./types";

/** Recursos para desenhar. O navegador carrega por fetch; o servidor, do disco. O desenho é o mesmo. */
export type Kit = { fonts: Map<string, opentype.Font>; icons: IconData };
export const parseFont = (buf: ArrayBuffer) => opentype.parse(buf);
