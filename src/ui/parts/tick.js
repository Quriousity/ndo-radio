// 딸깍 소리: 예약표에서 블록이 10분 칸을 넘어갈 때마다 손끝에 걸리는 느낌을 준다.
// Web Audio로 아주 짧은 클릭음을 만든다(파일 없음). 사용자 조작 중에만 불리므로 자동 재생 제한에 걸리지 않는다.
let ctx = null;

export function tick(volume = 0.05) {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2200, t);
    osc.frequency.exponentialRampToValueAtTime(900, t + 0.02);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.03);
  } catch {
    // 소리를 못 내는 환경이면 조용히 넘어간다
  }
}
