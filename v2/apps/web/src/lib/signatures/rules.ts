/**
 * **قواعدُ التوقيع النقيّة** (محمد ٢٠٢٦-١٢-٠٥) — بلا خادمٍ ولا شبكة، يقرؤها الخادمُ والواجهةُ والمِعيار معًا.
 *
 * التوقيعُ صورةُ PNG واحدةٌ لكلّ شاغلِ مقعدٍ موقِّع، في دلو R2 المغلق تحت `signatures/<صاحبه>/<uuid>.png`. والقيودُ هنا
 * توأمُ ما في القاعدة (`20261205120000_signatures_01`): الحجمُ الأعلى، وشكلُ المسار، والأدوارُ والمواضع. من غيّر شيئًا غيّره هناك.
 *
 * **من يوقّع** (القاعدةُ المعتمدة ٢٠٢٦-١٢-٠٥): من أصدر الإنذارَ في جهة البداية، وقائدُ إدارة الموارد البشريّة في الطرف الآخر؛ وإن
 * أصدره القائدُ وقّع وحده، ولا يوقّع الرئيسان إلّا ما أصدراه. والحكمُ كلُّه في القاعدة ساعةَ الإصدار (`_warning_signers_for`)، وما هنا
 * أسماؤه وحدها.
 */

/**
 * **الأدوارُ الموقِّعة** — بترتيبها في القاعدة (`_signing_roles`): من شغل واحدًا منها رفع توقيعَه. القائدُ يوقّع كلَّ إنذار،
 * والثلاثةُ الباقون ما أصدروه.
 */
export const SIGNING_ROLES = ["hr_committee_leader", "hr_admin_member", "executive_council_president", "club_president"] as const;
export type SigningRole = (typeof SIGNING_ROLES)[number];
export const isSigningRole = (v: unknown): v is SigningRole =>
  typeof v === "string" && (SIGNING_ROLES as readonly string[]).includes(v);

/**
 * **موضعُ الموقّع على الورقة** (`member_warning_signers.seat`): `issuer` من أصدره، و`hr_leader` القائد ولو كان هو المُصدِر.
 * وجهتُه من `ord` لا من الموضع: ١ جهةُ البداية، ٢ الطرفُ الآخر.
 */
export const SIGNER_SEATS = ["issuer", "hr_leader"] as const;
export type SignerSeat = (typeof SIGNER_SEATS)[number];
export const isSignerSeat = (v: unknown): v is SignerSeat =>
  typeof v === "string" && (SIGNER_SEATS as readonly string[]).includes(v);

/** PNG وحدها: الشفافيّةُ تُبقي الورقةَ تحت الحبر، والـJPG يحمل خلفيّةً بيضاء تغطّيها. */
export const SIGNATURE_TYPE = "image/png";
/** ميغابايتان: توقيعٌ شفّافٌ عرضُه ألفُ نقطة لا يبلغ ربعَ ذلك. وتوأمُه قيدُ `signature_files.size`. */
export const SIGNATURE_MAX_BYTES = 2 * 1024 * 1024;
/** أبعادُ الصورة: أصغرُ من هذا لا يُقرأ على الورقة، وأكبرُ منه لا حاجةَ إليه. */
export const SIGNATURE_MIN_SIDE = 32;
export const SIGNATURE_MAX_SIDE = 4000;

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const UUID_RE = new RegExp(`^${UUID}$`);

export const signatureFolder = (userId: string) => `signatures/${userId}/`;

/** هل المسارُ من صنعنا في مجلّد هذا الشخص؟ (الصيغةُ نفسُها في `save_my_signature`) */
export function isSignatureKey(userId: string, key: string): boolean {
  if (!UUID_RE.test(userId)) return false;
  return new RegExp(`^signatures/${userId}/${UUID}\\.png$`).test(key);
}

/** هل هو مسارُ توقيعٍ أصلًا، لأيّ صاحب؟ (للقارئ: لا يُصكّ رابطٌ لمسارٍ خارج مجلّد التواقيع) */
export function isAnySignatureKey(key: string): boolean {
  return new RegExp(`^signatures/${UUID}/${UUID}\\.png$`).test(key);
}

/** ما يُقال لمن اختار ملفًّا قبل أن يُرفع — `null` إن صلح. */
export function signatureProblem(type: string, size: number): string | null {
  if (type !== SIGNATURE_TYPE) return "التوقيع يُرفع صورة PNG فقط، ويُفضَّل أن تكون خلفيتها شفافة.";
  if (!(size > 0)) return "الملف فارغ، اختر صورة توقيعك.";
  if (size > SIGNATURE_MAX_BYTES) return "الصورة أكبر من 2 ميغابايت، صغّرها وجرّب.";
  return null;
}

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/**
 * **رأسُ PNG**: التوقيعُ الثابتُ ثمّ مقطعُ `IHDR` أوّلًا وفيه العرضُ والارتفاع. يكفيه أوّلُ ٢٤ بايتًا، فلا يُنزَّل الملفُّ كلُّه
 * لنعرف أنّه صورةٌ حقًّا لا ملفٌّ آخرُ سُمّي PNG. و`null` إن لم يكن PNG.
 */
export function readPngSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 24) return null;
  for (let i = 0; i < PNG_MAGIC.length; i++) if (bytes[i] !== PNG_MAGIC[i]) return null;
  // طولُ المقطع الأوّل (٤) ثمّ نوعُه «IHDR»
  if (bytes[12] !== 0x49 || bytes[13] !== 0x48 || bytes[14] !== 0x44 || bytes[15] !== 0x52) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  if (!width || !height) return null;
  return { width, height };
}

/** ما يُقال عن أبعاد الصورة — `null` إن صلحت. */
export function signatureSizeProblem(size: { width: number; height: number } | null): string | null {
  if (!size) return "الصورة ما تنقرأ، جرّب صورة PNG ثانية.";
  if (Math.min(size.width, size.height) < SIGNATURE_MIN_SIDE) return "الصورة صغيرة جدًا، ارفع صورة أوضح.";
  if (Math.max(size.width, size.height) > SIGNATURE_MAX_SIDE) return "أبعاد الصورة كبيرة، صغّرها وجرّب.";
  return null;
}
