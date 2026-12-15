// 큰 주파수 다이얼: 검은 눈금 링(88–108MHz) 가운데에 금색 노브. 잡고 돌리면 방송국마다 딸깍 걸린다.
// 링의 작은 점은 방송국 위치. 지금 고른 방송국 점은 빨갛게.
import StepKnob from '../../ui/parts/StepKnob.jsx';

const LO = 88;
const HI = 108;
const SWEEP = 270;
export const freqAngle = (f) => -SWEEP / 2 + ((f - LO) / (HI - LO)) * SWEEP;
const NUMS = [88, 92, 96, 100, 104, 108];
const TICKS = Array.from({ length: HI - LO + 1 }, (_, i) => LO + i);

export default function TuningDial({ stations, index, preview, onPreview, onCommit, onPress }) {
  const R = 100; // 링 바깥 반지름 (viewBox 220 기준, 중심 110)
  const shown = preview ?? index;
  return (
    <div className="tuner">
      <svg className="tuner-ring" viewBox="0 0 220 220" aria-hidden="true">
        <circle cx="110" cy="110" r={R} className="ring-band" />
        {TICKS.map((f) => {
          const a = freqAngle(f);
          const long = f % 2 === 0;
          return <line key={f} x1="110" y1={110 - 80} x2="110" y2={110 - (long ? 86 : 83.5)} transform={`rotate(${a} 110 110)`} className="ring-tick" />;
        })}
        {NUMS.map((f) => (
          <text key={f} x="110" y={110 - 89} transform={`rotate(${freqAngle(f)} 110 110)`} textAnchor="middle" className="ring-num">
            {f}
          </text>
        ))}
        {stations.map((s, i) => (
          <circle key={s.id} cx="110" cy={110 - 77} r={i === shown ? 2.4 : 1.6} transform={`rotate(${freqAngle(Number(s.freq))} 110 110)`} className={i === shown ? 'ring-dot is-on' : 'ring-dot'} />
        ))}
      </svg>
      <StepKnob
        className="tuner-knob"
        mode="circular"
        label="주파수 다이얼"
        count={stations.length}
        index={index}
        angleFor={(i) => (stations[i] ? freqAngle(Number(stations[i].freq)) : -SWEEP / 2 - 12)}
        onPreview={onPreview}
        onCommit={onCommit}
        onPress={onPress}
      />
    </div>
  );
}
