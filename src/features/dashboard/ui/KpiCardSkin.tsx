import { useId, useMemo } from 'react';
import { AccentPattern } from '@shared/ui/AccentPattern';
import { DEFAULT_BACKGROUND_IMAGE } from '@shared/constants/background.constants';
import { useBackgroundStore } from '@shared/store/background.store';
import type { KpiCardStyle } from '../libs/revenue-card.store';

const VIEW_BOX = '0 0 360 220';
const SVG = 'pointer-events-none absolute inset-0 -z-10 h-full w-full';

/** Id gradient SVG là toàn cục trong trang, mỗi thẻ (kể cả ô xem trước) cần id riêng */
function useSvgId() {
  const raw = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (name: string) => `kpi${raw}${name}`;
}

function Aurora() {
  const id = useSvgId();
  // Quầng sáng lấy từ màu nhấn và hai sắc lệch của nó, đổi theme là đổi theo
  const glows = [0, 70, -60].map((degrees) => `hsl(from var(--color-primary) calc(h + ${degrees}) s l)`);
  const stars = [[210, 34], [262, 88], [128, 150], [300, 140], [176, 70], [62, 182]];

  return (
    <svg aria-hidden viewBox={VIEW_BOX} preserveAspectRatio="xMidYMid slice" className={SVG}>
      <defs>
        {glows.map((color, index) => (
          <radialGradient key={index} id={id(`g${index}`)}>
            <stop offset="0" style={{ stopColor: color, stopOpacity: 0.95 }} />
            <stop offset="0.55" style={{ stopColor: color, stopOpacity: 0.35 }} />
            <stop offset="1" style={{ stopColor: color, stopOpacity: 0 }} />
          </radialGradient>
        ))}
      </defs>
      <rect width={360} height={220} fill="#07070f" />
      <circle cx={40} cy={30} r={190} fill={`url(#${id('g0')})`} />
      <circle cx={340} cy={230} r={200} fill={`url(#${id('g1')})`} />
      <circle cx={310} cy={-10} r={130} fill={`url(#${id('g2')})`} />
      {stars.map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={1.1} fill="#ffffff" opacity={0.55} />
      ))}
    </svg>
  );
}

function Glass() {
  const image = useBackgroundStore((s) => s.image) ?? DEFAULT_BACKGROUND_IMAGE;

  return (
    <>
      {/* scale để mép nhạt của ảnh mờ nằm ngoài thẻ */}
      <img src={image} alt="" className="absolute inset-0 -z-10 h-full w-full scale-125 object-cover blur-xl" />
      <div className="absolute inset-0 -z-10 bg-page/55" />
      <div className="absolute inset-x-0 top-0 -z-10 h-3/5 bg-gradient-to-b from-white/50 to-transparent dark:from-white/10" />
      <div className="absolute inset-0 -z-10 rounded-[inherit] border border-white/70 dark:border-white/15" />
    </>
  );
}

// Vân kim loại chải xước và lớp foil xà cừ gộp một path để không sinh hàng chục node
const BRUSHED_PATH = Array.from({ length: 74 }, (_, index) => `M0 ${index * 3} H360`).join(' ');
const FOIL_PATH = Array.from({ length: 40 }, (_, index) => `M${index * 14 - 220} 0 L${index * 14} 220`).join(' ');

function Titanium() {
  const id = useSvgId();

  return (
    <svg aria-hidden viewBox={VIEW_BOX} preserveAspectRatio="xMidYMid slice" className={SVG}>
      <defs>
        <linearGradient id={id('metal')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#56565c" />
          <stop offset="0.42" stopColor="#2a2a2e" />
          <stop offset="1" stopColor="#0c0c0e" />
        </linearGradient>
        <linearGradient id={id('sheen')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity={0.16} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect width={360} height={220} fill={`url(#${id('metal')})`} />
      <path d={BRUSHED_PATH} stroke="#ffffff" strokeOpacity={0.035} strokeWidth={1} />
      <rect x={150} y={-80} width={70} height={400} fill={`url(#${id('sheen')})`} transform="rotate(28 185 110)" />
    </svg>
  );
}

function Holo() {
  const id = useSvgId();

  return (
    <svg aria-hidden viewBox={VIEW_BOX} preserveAspectRatio="xMidYMid slice" className={SVG}>
      <defs>
        <linearGradient id={id('base')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd3ec" />
          <stop offset="0.32" stopColor="#e2d3ff" />
          <stop offset="0.64" stopColor="#c6efff" />
          <stop offset="1" stopColor="#d4ffe6" />
        </linearGradient>
        <radialGradient id={id('shine')} cx="22%" cy="0%" r="70%">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.85} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={360} height={220} fill={`url(#${id('base')})`} />
      <path d={FOIL_PATH} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1} />
      <rect width={360} height={220} fill={`url(#${id('shine')})`} />
      {/* Nền tối: hạ độ sáng một chút để thẻ không loá giữa màn hình đen */}
      <rect width={360} height={220} className="hidden fill-black opacity-10 dark:block" />
    </svg>
  );
}

function Minimal() {
  const dots = useMemo(() => {
    const parts: string[] = [];
    for (let x = 8; x < 360; x += 14) {
      for (let y = 8; y < 220; y += 14) parts.push(`M${x} ${y} h0.01`);
    }
    return parts.join(' ');
  }, []);

  return (
    <>
      <div className="absolute inset-0 -z-10 bg-elevated" />
      <div className="absolute inset-0 -z-10 bg-brand/[0.07]" />
      <svg aria-hidden viewBox={VIEW_BOX} preserveAspectRatio="xMidYMid slice" className={SVG}>
        <path d={dots} style={{ stroke: 'var(--color-primary)' }} strokeOpacity={0.22} strokeWidth={2.2} strokeLinecap="round" />
      </svg>
      <div className="absolute inset-0 -z-10 rounded-[inherit] border border-brand/20" />
    </>
  );
}

// ============================================================
// Lớp nền của thẻ KPI - cùng hình với 6 kiểu FeatureCard bên mobile. Titan, Xà cừ, Cực quang là
// "vật liệu" cố định nên giữ mã màu riêng, không theo token. Đặt trong thẻ `relative isolate overflow-hidden`.
// ============================================================
export function KpiCardBackground({ style }: { style: KpiCardStyle }) {
  switch (style) {
    case 'accent':
      return <AccentPattern />;
    case 'aurora':
      return <Aurora />;
    case 'glass':
      return <Glass />;
    case 'titanium':
      return <Titanium />;
    case 'holo':
      return <Holo />;
    case 'minimal':
      return <Minimal />;
  }
}
