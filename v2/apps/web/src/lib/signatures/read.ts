/**
 * **موقّعو إنذارٍ كما ثُبّتوا يومَ صدر** (محمد ٢٠٢٦-١٢-٠٥) — للخادم وحده.
 *
 * القاعدةُ تحكم من يرى (`warning_signers_of` تسأل `can_view_warnings_of`، السياسةَ نفسَها التي تحرس `member_warnings`)، فلا
 * يُسلَّم توقيعٌ إلّا لمن يرى الإنذار. والدالّةُ تأخذ الفاعلَ مُعاملًا فلا تُمنح إلّا لمفتاح الخدمة، والفاعلُ من الجلسة هنا
 * (`getCurrentAdmin`، كما يقرأ `warnings_for_reader` في `app/dashboard/members/warnings/data.ts`).
 */
import "server-only";
import { createAdeebServiceClient } from "@adeeb/core";
import { signSignatureRead } from "./files";
import { SIGNATURE_MAX_BYTES, isSignerSeat, type SignerSeat } from "./rules";

export type WarningSigner = {
  /** موضعُه: من أصدره، أو القائد (ولو كان هو المُصدِر). */
  seat: SignerSeat;
  /** جهتُه على الورقة: ١ جهةُ البداية، ٢ الطرفُ الآخر. */
  ord: number;
  /** اسمُه يومَ صدر الإنذار. `null` لما لم يُحسم (المقعدُ الشاغر، `_warning_signers_for`). */
  name: string | null;
  /** مسمّاه كما قيل يومها: بجنسه، و«تكليفًا» للمكلَّف. */
  title: string;
  acting: boolean;
  /**
   * التوقيعُ صورةً مضمَّنة (`data:image/png;base64,…`) أو `null`. **تُقرأ في الخادم لا برابطٍ يُسلَّم للمتصفّح**: الراسمُ يضعها في
   * لوحة رسمٍ ثمّ يصدّرها صورة، وصورةٌ من أصلٍ آخر بلا إذن CORS تُلوّث اللوحةَ فيفشل التصدير؛ والدلوُ المغلق لا يُضمَن إذنُه
   * للقراءة من المتصفّح. ولا يبقى في يد القارئ رابطٌ ساعةً كاملة.
   */
  signature: string | null;
};

export type WarningSigners =
  | {
      ok: true; message: string; frozen: boolean; signers: WarningSigner[];
      /**
       * **ختمُ أدِيب صورةً مضمَّنة** (`data:image/png;base64,…`) لورقةٍ فيها موقّعون، أو `null`. بابُ أصول البيانات
       * (`/api/statements/asset/stamp`) لا يسلّمه إلّا للرئيسين، فكانت ورقةُ مشرفة الموارد البشريّة وخطابُ العضو في «عضويتي» بلا
       * ختم. والبابُ لا يُوسَّع: الختمُ يُقرأ هنا في الخادم لمن حكمت القاعدةُ أنّه يرى هذا الإنذار، كما تُقرأ التواقيع.
       */
      stamp: string | null;
    }
  | { ok: false; message: string; frozen: false; signers: []; stamp: null };

/** أوّلُ موقّعٍ حاضرٍ بلا توقيع لإنذارٍ يُصدره صاحبُ الجلسة الآن (`warning_signing_readiness`)، أو `null`: الإصدارُ جاهز. */
export type SigningGap = { seat: SignerSeat; userId: string; title: string; female: boolean } | null;
export type SigningReadiness =
  | { ok: true; missing: SigningGap; issuer: { name: string; female: boolean } }
  | { ok: false };

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) return null;
  return createAdeebServiceClient(url, key);
}

/** التوقيعُ من الدلو إلى صورةٍ مضمَّنة، في حدّ حجمه (توأمُ قيد `signature_files.size`)، أو `null` إن تعذّر. يقرؤه «توقيعي» أيضًا
 *  ليرسمه على بياضٍ في المتصفّح (رابطُ الدلو نطاقٌ آخر يلوّث لوحَ الرسم). */
export async function inlineSignature(path: string | null): Promise<string | null> {
  const url = await signSignatureRead(path);
  if (!url) return null;
  const res = await fetch(url, { cache: "no-store" }).catch(() => null);
  if (!res || !res.ok) return null;
  const bytes = await res.arrayBuffer().catch(() => null);
  if (!bytes || bytes.byteLength === 0 || bytes.byteLength > SIGNATURE_MAX_BYTES) return null;
  return `data:image/png;base64,${Buffer.from(bytes).toString("base64")}`;
}

/**
 * موقّعو الإنذار لقارئه، بترتيب جهاتهم. `frozen: false` إنذارٌ صدر قبل التواقيع (٢٠٢٦-١٢-٠٥): لا موقّعين محفوظين، فلا يرسم
 * الراسمُ كتلةَ موقّعين (قرارُ محمد معلّق في ما تُظهره)، ولا يُخترع له موقّعُ اليوم.
 */
export async function signersOfWarning(actorId: string, warningId: string): Promise<WarningSigners> {
  const fail = (message: string): WarningSigners => ({ ok: false, message, frozen: false, signers: [], stamp: null });
  const sb = service();
  if (!sb) return fail("إعداد الخادم ناقص.");

  const { data, error } = await sb.rpc("warning_signers_of", { p_actor: actorId, p_warning: warningId });
  if (error) return fail("تعذّر قراءة موقّعي الإنذار، حاول مرة ثانية.");

  const r = (data ?? {}) as {
    ok?: boolean; frozen?: boolean;
    signers?: { seat: string; ord: number; name: string | null; title: string; acting: boolean; signature_path: string | null }[];
  };
  if (!r.ok) return fail("ما لقينا هذا الإنذار.");

  const signers = await Promise.all(
    (r.signers ?? [])
      .filter((s) => isSignerSeat(s.seat))
      .sort((a, b) => a.ord - b.ord)
      .map(async (s) => ({
        seat: s.seat as SignerSeat,
        ord: s.ord,
        name: s.name,
        title: s.title,
        acting: !!s.acting,
        signature: await inlineSignature(s.signature_path),
      })),
  );
  // الختمُ في وسط كتلة الموقّعين، فلا يُقرأ لإنذارٍ صدر قبل التواقيع (لا كتلةَ له)
  const stamp = signers.length ? await inlineStamp(sb) : null;
  return { ok: true, message: "", frozen: !!r.frozen, signers, stamp };
}

/** حدُّ صورة الختم: أكبرُ منه لا يُضمَّن في ردّ الخادم (الختمُ صورةٌ واحدةٌ صغيرة، والحدُّ حارسٌ لا قيد) */
const STAMP_MAX_BYTES = 4 * 1024 * 1024;

/**
 * **الختمُ من دلو أصول البيانات** (`statement-assets/stamp.png`، الملفُّ نفسُه الذي يسلّمه بابُها للرئيسين) صورةً مضمَّنة، أو `null`
 * إن تعذّر: الورقةُ تُرسم بلا ختمٍ ولا تسقط. لا يُنادى إلّا بعد أن تحكم القاعدةُ بأنّ القارئَ يرى الإنذار.
 */
async function inlineStamp(sb: NonNullable<ReturnType<typeof service>>): Promise<string | null> {
  const { data, error } = await sb.storage.from("statement-assets").download("stamp.png");
  if (error || !data) return null;
  const bytes = await data.arrayBuffer().catch(() => null);
  if (!bytes || bytes.byteLength === 0 || bytes.byteLength > STAMP_MAX_BYTES) return null;
  return `data:image/png;base64,${Buffer.from(bytes).toString("base64")}`;
}

/** **أيصدر إنذارٌ من هذا الشخص الآن؟** الحكمُ نفسُه الذي يرفض به مُطلِقُ القاعدة (`_signers_missing`). */
export async function signingReadiness(actorId: string): Promise<SigningReadiness> {
  const sb = service();
  if (!sb) return { ok: false };
  const { data, error } = await sb.rpc("warning_signing_readiness", { p_actor: actorId });
  if (error) return { ok: false };
  const r = (data ?? {}) as {
    ok?: boolean;
    missing?: { seat: string; user_id: string; title: string; female: boolean } | null;
    issuer?: { name: string | null; female: boolean | null } | null;
  };
  if (!r.ok) return { ok: false };
  const m = r.missing;
  return {
    ok: true,
    missing: m && isSignerSeat(m.seat) ? { seat: m.seat, userId: m.user_id, title: m.title, female: !!m.female } : null,
    issuer: { name: r.issuer?.name ?? "", female: !!r.issuer?.female },
  };
}
