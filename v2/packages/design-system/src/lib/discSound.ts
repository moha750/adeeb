/**
 * **صوتُ الأسطوانة: عنصرُ `audio` أو لحنٌ مفكوكٌ في الذاكرة، بواجهةٍ واحدة** (٢٠٢٦-١٢-٢٨، طلبُ محمد أن تكون على الجوّال كما هي على الحاسوب).
 *
 * الأسطوانةُ الحقيقيّة تهدأ فينزل لحنُها سرعةً وطبقة. وعلى الحاسوب يفعل ذلك العنصرُ نفسُه. وسفاري الجوّال يقطع صوتَه مع كلّ تبديلٍ
 * لسرعته ولا يسمح بضبط علوّه، فيُفكّ اللحنُ هناك في الذاكرة (`decode`) ويُعزَف منها، فتتبدّل سرعتُه متّصلةً بلا شبكةٍ ولا انتظار.
 *
 * والعنصرُ يبقى الأصل: به يبدأ من ضغط قبل أن يُفكّ اللحن، وإليه يُرجَع إن تعذّر الثاني. و`engage` تنقل بينهما، وتُنادى داخل ضغطةٍ وحدها.
 */

/** سفاري يُسكت هذا المسارَ حين يكون الجوّالُ صامتًا، إلّا أن يقال له إنّه لحنٌ يُسمَع لا رنّة (iOS 16.4 فما بعد). */
type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };
const session = () => (navigator as AudioSessionNavigator).audioSession;
const isApple = () => /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent);

/** يكفي ما في الملفّ (١٢٨ ك/ث لا يحمل فوق ١٦ ألف هرتز)، ويوفّر ثلثَ الذاكرة. */
const RATE = 32000;

export class DiscSound {
  readonly el = new Audio();
  engaged = false;
  /** بلغ اللحنُ آخرَه، أو قاطعه الجهازُ (مكالمة). للحن المفكوك وحده: العنصرُ له أحداثُه. */
  onEnd: () => void = () => {};
  onCut: () => void = () => {};

  private buffer: AudioBuffer | null = null;
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private from = 0;
  private at = 0;
  private rate = 1;
  private loud = -1;
  private going = false;

  async decode(file: Blob) {
    if (this.buffer || (isApple() && !session())) return;
    try {
      const data = await file.arrayBuffer();
      this.buffer = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(data);
    } catch {
      this.buffer = null; // يبقى العنصر
    }
  }

  /** ينتقل إلى اللحن المفكوك من حيث وصل العنصر. */
  engage() {
    if (this.engaged || !this.buffer) return;
    try {
      const Ctx = window.AudioContext ?? window.webkitAudioContext;
      this.ctx ??= new Ctx();
      this.gain ??= this.ctx.createGain();
      this.gain.connect(this.ctx.destination);
      this.ctx.onstatechange = () => {
        if (this.going && (this.ctx?.state as string) === "interrupted") this.onCut();
      };
    } catch {
      this.buffer = null;
      return;
    }
    const playing = !this.el.paused;
    this.from = this.el.currentTime;
    this.engaged = true;
    this.el.pause();
    if (playing) void this.play();
  }

  /** لم يعمل: يعود العنصرُ من الموضع نفسِه. */
  giveUp() {
    const t = this.currentTime;
    this.pause();
    this.engaged = false;
    this.buffer = null;
    this.el.currentTime = t;
    this.el.volume = 1;
  }

  private cue(t: number) {
    const { ctx, gain, buffer } = this;
    if (!ctx || !gain || !buffer) return;
    this.drop();
    const n = ctx.createBufferSource();
    n.buffer = buffer;
    n.playbackRate.value = this.rate;
    n.connect(gain);
    n.onended = () => {
      if (this.source !== n) return;
      this.pause();
      this.onEnd();
    };
    this.source = n;
    this.from = t;
    this.at = ctx.currentTime;
    n.start(0, t);
  }
  private drop() {
    const n = this.source;
    this.source = null;
    n?.stop();
    n?.disconnect();
  }

  play(): Promise<void> {
    if (!this.engaged || !this.ctx) return this.el.play();
    const s = session();
    if (s) s.type = "playback";
    this.going = true;
    this.cue(this.from);
    void this.ctx.resume();
    return Promise.resolve();
  }
  pause() {
    if (!this.engaged) return this.el.pause();
    if (!this.going) return;
    this.from = this.currentTime;
    this.going = false;
    this.drop();
    void this.ctx?.suspend();
  }
  close() {
    this.pause();
    this.engaged = false;
    this.buffer = null;
    void this.ctx?.close();
    this.ctx = null;
  }

  get paused() {
    return this.engaged ? !this.going : this.el.paused;
  }
  get seeking() {
    return !this.engaged && this.el.seeking;
  }
  get readyState() {
    return this.engaged ? 4 : this.el.readyState;
  }
  get currentTime() {
    if (!this.engaged) return this.el.currentTime;
    if (!this.going || !this.ctx) return this.from;
    return Math.min(this.buffer?.duration ?? 0, this.from + (this.ctx.currentTime - this.at) * this.rate);
  }
  set currentTime(t: number) {
    if (!this.engaged) this.el.currentTime = t;
    else if (this.going) this.cue(t);
    else this.from = t;
  }
  get playbackRate() {
    return this.engaged ? this.rate : this.el.playbackRate;
  }
  set playbackRate(r: number) {
    if (!this.engaged || !this.ctx) {
      this.el.playbackRate = r;
      return;
    }
    this.from = this.currentTime;
    this.at = this.ctx.currentTime;
    this.rate = r;
    this.source?.playbackRate.setTargetAtTime(r, this.at, 0.012);
  }
  set volume(v: number) {
    if (this.engaged && v === this.loud) return;
    this.loud = v;
    if (this.engaged && this.ctx) this.gain?.gain.setTargetAtTime(v, this.ctx.currentTime, 0.012);
    else this.el.volume = v;
  }
}
