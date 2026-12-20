"use server";

/**
 * **موقّعو إنذارٍ لمن يرى الإنذار** (محمد ٢٠٢٦-١٢-٠٥) — ينادي به راسمُ الورقة (في المتصفّح) قبل أن يرسم: اسمُ كلِّ موقّعٍ ومسمّاه
 * كما كانا يومَ صدر الإنذار، ورابطُ توقيعه إن كان له توقيع. والحَكَمُ في القاعدة (`warning_signers_of`): من لا يرى الإنذارَ
 * لا يرى موقّعيه ولا تواقيعَهم. ومع الموقّعين ختمُ أدِيب صورةً مضمَّنة (`stamp`)، للقارئ نفسِه.
 *
 * `frozen: false` إنذارٌ صدر قبل التواقيع: لا موقّعين محفوظين، والراسمُ يسقط إلى ما يقرّره المالك لورقته.
 */
import { getCurrentAdmin } from "@/lib/auth";
import { signersOfWarning, type WarningSigners } from "@/lib/signatures/read";

export async function warningSigners(warningId: string): Promise<WarningSigners> {
  const id = String(warningId ?? "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return { ok: false, message: "ما لقينا هذا الإنذار.", frozen: false, signers: [], stamp: null };
  }
  const me = await getCurrentAdmin();
  if (!me) return { ok: false, message: "جلستك غير صالحة، سجّل دخولك من جديد.", frozen: false, signers: [], stamp: null };
  return signersOfWarning(me.id, id.toLowerCase());
}
