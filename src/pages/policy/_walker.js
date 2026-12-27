// 會走路的小人。骨架畫在 _Strip.astro 的 figure()，這裡只負責擺姿勢。
//
// phase：走到第幾步（1 步 = 1 歲），腳步跟著位置動，所以腳不會在地上滑。
// move ：0 站著，1 正在走。
// rope ：0 踩在地板上，1 走在鋼索上（張開雙手、身體微微搖晃）。
// t    ：秒，只用來搖晃。
// carry：1 到 4，雙手往上撐住石塊、一步一步往前走（「三件事」那一幕）；數字是手的擺法。
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

function leg(phase, reach) {
  const c = (((phase / 2 + 0.25) % 1) + 1) % 1;
  if (c < 0.5) return { hip: lerp(reach, -reach, c * 2), knee: reach * 0.12, down: true };
  const s = (c - 0.5) * 2;
  return { hip: lerp(-reach, reach, ease(s)), knee: Math.sin(Math.PI * s) * reach * 1.7, down: false };
}

// 撐石塊時手的四種擺法：前上臂、前前臂、後上臂、後前臂。負的往前、正的往後
const HOLD = [
  [-140, -38, 140, 38],
  [-158, -16, -128, -44],
  [-128, -50, 160, 14],
  [-164, -10, 126, 50],
];

export function walker(svg) {
  const part = (n) => svg.querySelector(`.j-${n}`);
  const [all, armB, foreB, legB, shinB, legF, shinF, armF, foreF] = ['all', 'ab', 'eb', 'lb', 'kb', 'lf', 'kf', 'af', 'ef'].map(part);
  const turn = (e, a, x, y) => e.setAttribute('transform', `rotate(${a.toFixed(1)} ${x} ${y})`);
  return function pose({ phase = 0, move = 0, rope = 0, t = 0, carry = 0 }) {
    if (carry) {
      const f = leg(phase, 20);
      const b = leg(phase + 1, 20);
      turn(legF, -f.hip - 6, 50, 106);
      turn(shinF, f.knee + 12, 50, 138);
      turn(legB, -b.hip - 6, 50, 106);
      turn(shinB, b.knee + 12, 50, 138);
      const [af, ef, ab, eb] = HOLD[carry - 1];
      turn(armF, af, 50, 60);
      turn(foreF, ef, 50, 86);
      turn(armB, ab, 50, 60);
      turn(foreB, eb, 50, 86);
      const stance = f.down ? f.hip : b.hip;
      all.setAttribute('transform', `translate(0 ${(65 * (1 - Math.cos((stance * Math.PI) / 180)) + 1).toFixed(1)}) rotate(4 50 176)`);
      return;
    }
    const reach = lerp(32, 22, rope) * move;
    const f = leg(phase, reach);
    const b = leg(phase + 1, reach);
    turn(legF, -f.hip, 50, 106);
    turn(shinF, f.knee, 50, 138);
    turn(legB, -b.hip, 50, 106);
    turn(shinB, b.knee, 50, 138);
    // 在地板上前後擺手；在鋼索上張開雙手保持平衡
    const sway = Math.sin(t * 2.3) * 9 + Math.sin(t * 3.9) * 5;
    turn(armF, lerp(f.hip * 0.9, -84 + sway, rope), 50, 60);
    turn(foreF, lerp(-14 - 18 * move, -6, rope), 50, 86);
    turn(armB, lerp(b.hip * 0.9, 84 + sway, rope), 50, 60);
    turn(foreB, lerp(-14 - 18 * move, 6, rope), 50, 86);
    const stance = f.down ? f.hip : b.hip;
    const drop = 65 * (1 - Math.cos((stance * Math.PI) / 180));
    all.setAttribute('transform', `translate(0 ${drop.toFixed(1)}) rotate(${(rope * (Math.sin(t * 1.7) * 3.2) + 3 * move * (1 - rope)).toFixed(2)} 50 176)`);
  };
}
