/** Onde a pessoa está no caminho. O editor tem o seu próprio "voltar". */
const P = ["Conte", "Escolha", "Ajuste e baixe"];
export function Passos({ n }: { n: 1 | 2 | 3 }) {
  return <ol className="passos" aria-label="Etapas">{P.map((t, i) => <li key={t} aria-current={i + 1 === n ? "step" : undefined} className={i + 1 < n ? "feito" : ""}><b aria-hidden="true">{i + 1}</b>{t}</li>)}</ol>;
}
