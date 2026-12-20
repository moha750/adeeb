import "server-only";

import { createAdeebServiceClient } from "@adeeb/core";
import { fmtDate } from "@/app/activities/data";
import { getMyAccount } from "@/app/me/data";
import { getMyVolunteering } from "@/app/me/volunteering";
import { isLiveMembership } from "@/lib/memberRecord";

/**
 * **سطرُ «بياناتُك أنت» في توجيه ديبو** — لا معرفةً عامّة (`live.ts`) بل بريفنغٌ يخصّ صاحبَ
 * الجلسة وحده، فمكانُه بجانب `viewerBriefing` لا داخل `knowledge.facts`: ذاك يتكرّر حرفًا واحدًا
 * لكلّ زائر (فيُفيد من التخزين المؤقّت)، وهذا يتغيّر بتغيّر السائل، فخلطُهما بالمعرفة المشتركة
 * يكسر التخزين على كلّ سؤال.
 *
 * **اتّفاقُ الجواب (١١-٢٤) يحصر ما يُقال في ثلاثة لا أكثر:**
 *   ١) حجوزاتُه: اسمُ الفعاليّة وموعدُها وحالُ الحجز.
 *   ٢) تطوّعُه: منذ متى، ورغباتُه، وفرصُه (ما قدّم عليه وحالُه)، وساعاتُه.
 *   ٣) عضويّتُه: مكانتُه ومنصبُه ومنذ متى.
 * **ولا شيءَ غيرَها**: لا رقمَ هويّةٍ، ولا جوّالَ، ولا ميلادَ، ولا إنذارات، ولا تقييمات — هذه
 * محادثاتُ ديبو محفوظةٌ ويقرؤها أصحابُ `manage_deebo`.
 *
 * **عُرفُ V2 نفسُه لا عُرفٌ جديد** (قرار محمد ١١-٢٤، بعد أن كان الأمرُ الأوّل يمنع مفتاحَ
 * الخدمة هنا خطأً): يُقرأ بمفتاح الخدمة، بمعرّف صاحب الجلسة وحده (من `auth.uid()` في
 * `route.ts`، لا من الطلب ولا من النموذج) — كما يقرأ `getMyAccount` و`getMyVolunteering`
 * أنفسُهما، فلا نسخةٌ ثانيةٌ من قراءتهما هنا، بل استعمالٌ لهما.
 */

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  return url && key ? createAdeebServiceClient(url, key) : null;
}

/** مكانتُه ومنصبُه ومنذ متى — لا تُقرأ من `viewer.ts` (خارج المهمّة): استعلامٌ صغيرٌ بنفس عُرفه. */
async function membershipLine(userId: string): Promise<string | null> {
  const sb = service();
  if (!sb) return null;
  const { data } = await sb.from("members").select("joined_date, account_status").eq("id", userId).maybeSingle();
  const row = data as { joined_date: string | null; account_status: string | null } | null;
  if (!isLiveMembership(row)) return null;
  return row?.joined_date ? `عضوٌ منذ ${fmtDate(row.joined_date)}.` : "عضو.";
}

export async function loadMyAccountBriefing(userId: string): Promise<string | null> {
  const [account, volunteering, membership] = await Promise.all([
    getMyAccount(userId),
    getMyVolunteering(userId),
    membershipLine(userId),
  ]);

  const lines: string[] = [];

  if (membership) lines.push(membership);

  if (account?.upcoming.length) {
    lines.push("حجوزاتُه القادمة:");
    for (const r of account.upcoming) {
      lines.push(`- ${r.name}، ${r.dateLabel}${r.cancelled ? " (ملغيّ)" : ""}`);
    }
  }
  if (account?.past.length) {
    lines.push("حجوزاتُه الماضية (آخرها):");
    for (const r of account.past.slice(0, 5)) {
      lines.push(`- ${r.name}، ${r.dateLabel}${r.attended ? "، حضرها" : r.cancelled ? " (ملغيّ)" : ""}`);
    }
  }

  if (volunteering?.isVolunteer) {
    lines.push(volunteering.since ? `متطوّعٌ منذ ${fmtDate(volunteering.since)}.` : "متطوّع.");
    if (volunteering.prefs.length) lines.push(`رغباتُه في التطوّع: ${volunteering.prefs.join("، ")}.`);
    if (volunteering.applications.length) {
      lines.push("فرصُه التي قدّم عليها:");
      for (const a of volunteering.applications.slice(0, 8)) {
        lines.push(`- ${a.title}: ${APPLICATION_STATUS_AR[a.status]}`);
      }
    }
    const hours = volunteering.certificates.reduce((s, c) => s + (c.hours ?? 0), 0);
    if (hours > 0) lines.push(`ساعاتُ تطوّعه المعتمدة: ${hours}.`);
  }

  return lines.length ? lines.join("\n") : null;
}

const APPLICATION_STATUS_AR: Record<string, string> = {
  pending: "معلَّقة",
  accepted: "مقبولة",
  rejected: "مردودة",
  withdrawn: "سحبها",
  expired: "فاتت",
  excused: "اعتذر عنها",
};
