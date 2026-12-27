/**
 * رنّةُ جرس الاستقبال على مكتب ديبو، تُركَّب في المتصفّح فلا ملفَّ يُنزَّل ولا تأخيرَ بعد الضغطة.
 * نغماتُ المعدن غيرُ توافقيّة، ومع كلّ واحدةٍ ظلٌّ خافتٌ يقاربها فتتماوج، والعاليةُ تخبو قبل الخفيضة.
 * لا تُنادى إلّا من ضغطة الزائر: صوتٌ بلا طلبٍ يُفزع، والمتصفّحُ يمنعه.
 */
const PARTIALS = [
  { hz: 1865, gain: 0.62, fade: 3 },
  { hz: 3990, gain: 0.26, fade: 1.6 },
  { hz: 5230, gain: 0.16, fade: 1 },
  { hz: 8420, gain: 0.07, fade: 0.35 },
] as const;
const LOUD = 0.16;

/** يرسم الرنّةَ على أيّ سياق (وبه تُفحص موجتُها خارج الصفحة) */
export function strikeBell(ctx: BaseAudioContext, at: number): void {
  const out = ctx.createGain();
  out.gain.value = LOUD;
  out.connect(ctx.destination);
  for (const { hz, gain, fade } of PARTIALS) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(gain, at + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, at + fade);
    env.connect(out);
    for (const [f, part] of [[hz, 1], [hz + 3.1, 0.3]]) {
      const o = ctx.createOscillator();
      o.frequency.value = f;
      const share = ctx.createGain();
      share.gain.value = part;
      o.connect(share).connect(env);
      o.start(at);
      o.stop(at + fade);
    }
  }
}

let ctx: AudioContext | null = null;
export function playBell(): void {
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== "running") void ctx.resume();
    strikeBell(ctx, ctx.currentTime + 0.01);
  } catch { /* بلا صوت: الحركةُ والموجتان تكفيان */ }
}
