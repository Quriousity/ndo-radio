// 진공관 라디오식 주파수 다이얼. 88–108MHz 눈금 위에서 빨간 바늘이 지금 채널로 움직인다.
// 켜지면 눈금판 뒤에 불이 들어온다.
const LO = 88;
const HI = 108;
const W = 300;
const PAD = 14;
const x = (f) => PAD + ((f - LO) / (HI - LO)) * (W - PAD * 2);

const TICKS = Array.from({ length: (HI - LO) * 2 + 1 }, (_, i) => LO + i / 2);

export default function Dial({ channels, freq, lit }) {
  const f = freq ? Number(freq) : null; // FM 다이얼 밖 채널(인터넷·AM·지역)이면 바늘을 숨긴다
  return (
    <div className={`dial ${lit ? 'is-lit' : ''}`}>
      <svg className="dial-scale" viewBox={`0 0 ${W} 62`} aria-hidden="true">
        <text x={PAD} y="13" className="dial-band">
          FM
        </text>
        <text x={W - PAD} y="13" className="dial-band" textAnchor="end">
          MHz
        </text>
        {TICKS.map((t) => {
          const major = t % 2 === 0;
          const mid = Number.isInteger(t);
          const h = major ? 12 : mid ? 8 : 5;
          return <line key={t} x1={x(t)} x2={x(t)} y1={36} y2={36 + h} className={major ? 'tick-major' : 'tick'} />;
        })}
        {TICKS.filter((t) => t % 4 === 0).map((t) => (
          <text key={t} x={x(t)} y="30" className="dial-num" textAnchor="middle">
            {t}
          </text>
        ))}
        {channels.map((c) => (
          <circle key={c.id} cx={x(Number(c.freq))} cy="55" r="1.6" className="dial-mark" />
        ))}
      </svg>
      {f !== null && <div className="dial-needle" style={{ left: `${(x(f) / W) * 100}%` }} />}
      <div className="dial-glass" />
    </div>
  );
}
