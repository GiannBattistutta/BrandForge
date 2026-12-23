import { semLetra } from "@/engine/text";
/** Avisa na hora que um sinal não vai aparecer, antes de a pessoa estranhar o desenho. */
export function SemLetra({ t }: { t: string }) {
  const fora = semLetra(t);
  return <p role="status" className={fora.length ? "suave pequeno" : "sr"}>{fora.length > 0 && <>{fora.slice(0, 3).join(" ")} não aparece no logo. Use letras e números; o desenho você escolhe depois.</>}</p>;
}
