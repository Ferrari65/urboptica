import chart from "./icons/chart-column.svg?raw";
import eyeOff from "./icons/eye-off.svg?raw";
import eye from "./icons/eye.svg?raw";
import info from "./icons/info.svg?raw";
import layers from "./icons/layers.svg?raw";
import map from "./icons/map.svg?raw";
import scan from "./icons/scan.svg?raw";
import shield from "./icons/shield-check.svg?raw";
import sliders from "./icons/sliders-horizontal.svg?raw";
import x from "./icons/x.svg?raw";

// ícones Lucide (licença em src/icons/LICENSE), arquivos locais e fixos
const set = { chart, eye, eyeOff, info, layers, map, scan, shield, sliders, x };

export function Icon({ name }: { name: keyof typeof set }) {
  return <span className="ic" aria-hidden dangerouslySetInnerHTML={{ __html: set[name] }} />;
}

export function Marca() {
  return (
    <svg className="logo" viewBox="0 0 32 32" aria-hidden>
      <path d="M16 2 28 9v14L16 30 4 23V9z" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M16 9a5 5 0 0 1 5 5c0 4-5 9-5 9s-5-5-5-9a5 5 0 0 1 5-5z" fill="currentColor" />
      <circle cx="16" cy="14" r="1.8" fill="var(--painel-solido)" />
    </svg>
  );
}

export function Spark({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  return (
    <svg className="spark" viewBox={`0 0 ${values.length * 4} 24`} preserveAspectRatio="none" aria-hidden>
      {values.map((v, i) => (
        <rect key={i} x={i * 4} width="2.6" y={24 - (v / max) * 22} height={(v / max) * 22} rx="1" />
      ))}
    </svg>
  );
}
