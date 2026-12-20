/**
 * **مفرداتُ الشخص في البوّابة: ما تقرؤه غرفُ الأعضاء والعضويّة والملفّ الشخصيّ معًا** (٢٠٢٦-١٢-٠٤). كانت أفعالُ الصفّ (`memberOps`) في
 * `MembersRoom` ورموزُ الأوسمة في `MembershipRoom`، فكانت صفحةُ الملفّ تستوردهما من الغرفتين وتسحب معهما ما لا تحتاجه (مولّدُ خطاب
 * الإنذار وشهادةِ الخبرة في «عضويتي»، وقالبُ القائمة كلُّه في «أعضاء أدِيب»). فنزلا هنا كما هما حرفًا، وتقرأ منه الغرفُ الثلاث.
 */
import type { ReactNode } from "react";
import { CalendarCheck, Certificate, Compass, Fire, Handshake, Megaphone, Repeat, ShieldWarning, Ticket, WhatsappLogo } from "@phosphor-icons/react";
import { ArrowCounterClockwise, ArrowsClockwise, Eye, PencilSimple, Prohibit } from "@/app/_components/glyphs";
import { waHref } from "@/lib/whatsapp";
import type { MemberRow, MoveTarget } from "@/app/dashboard/members/data";
import type { useMemberDialogs } from "@/app/dashboard/members/MemberDialogs";
import type { AdOp } from "../primitives";

/** رمزُ الوسام باسمه في القاعدة (`badges.icon`) — وما لم يُعرف وسامٌ عامّ */
export const BADGE_ICON: Record<string, ReactNode> = {
  CalendarCheck: <CalendarCheck />, Compass: <Compass />, Megaphone: <Megaphone />, Ticket: <Ticket />, Repeat: <Repeat />, Fire: <Fire />,
};
/** **الوسامُ بجنس صاحبته** (قاعدةُ المسمّيات بالجنس): أسماءُ الأوسمة في القاعدة مذكّرة، فتُؤنَّث هنا عرضًا — و«سنةٌ في أدِيب» لا جنسَ له */
export const BADGE_FEMININE: Record<string, string> = {
  unit_leader: "قائدةُ وحدة", election_nominee: "مرشَّحة", attendee_first: "حاضرةٌ أولى", attendee_three: "مواظِبة", attendee_five: "ملازِمة",
};

/**
 * **أفعالُ الصفّ بترتيبها وشروطها — مصدرٌ واحدٌ للكشف وصفحة الملفّ** (٢٠٢٦-١٢-٠٤): «المزيد» في صفحة الملفّ الشخصيّ هو قائمةُ الكرت نفسُها،
 * فلا يفترق شرطٌ بين الموضعين. والسلطةُ من القاعدة على كلّ صفّ (`canEdit` وأخواتها)، لا من صاحب الشاشة.
 * للقائم: التواصلُ (حيث يُطلب وبجوّال)، ثمّ تعديلُ البيانات، والنقلُ إلى لجنةٍ أخرى، وإصدارُ إنذار (للنشط)، وشهادةُ الخبرة، ثمّ منطقةُ الخطر:
 * الحرمانُ من الترشّح، فالنقلُ إلى المتطوّعين (الأخفّ) فإنهاءُ العضويّة. وللسابق: سببُ الإنهاء، ثمّ إعادةُ العضويّة، وشهادةُ الخبرة.
 */
export function memberOps(m: MemberRow, x: {
  open: Pick<ReturnType<typeof useMemberDialogs>, "openEdit" | "openEnd" | "openMove" | "openReason" | "openRestore" | "openWarning" | "openCertify">;
  contact: boolean; moveTargets: MoveTarget[]; canBan: boolean; viewerId?: string; onBan: (m: MemberRow) => void;
}): AdOp[] {
  const { openEdit, openEnd, openMove, openReason, openRestore, openWarning, openCertify } = x.open;
  if (m.status === "suspended") {
    return [
      { key: "reason", label: "افتح سبب الإنهاء", icon: <Eye />, onClick: () => openReason(m) },
      ...(m.canEnd ? [{ key: "restore", label: "إعادة العضوية", icon: <ArrowCounterClockwise />, onClick: () => openRestore(m) }] : []),
      ...(m.canCertify ? [{ key: "cert", label: "إصدار شهادة خبرة", icon: <Certificate />, onClick: () => openCertify(m) }] : []),
    ];
  }
  const phone = m.phone;
  return [
    ...(x.contact && phone
      ? [{ key: "wa", label: "التواصل", icon: <WhatsappLogo />, onClick: () => window.open(waHref(phone), "_blank", "noopener") }]
      : []),
    ...(m.canEdit ? [{ key: "edit", label: "تعديل البيانات", icon: <PencilSimple />, onClick: () => openEdit(m) }] : []),
    ...(m.canMove && x.moveTargets.length > 0
      ? [{ key: "move", label: "نقل إلى لجنة أخرى", icon: <ArrowsClockwise />, onClick: () => openMove(m) }]
      : []),
    ...(m.canWarn && m.status === "active" ? [{ key: "warn", label: "إصدار إنذار", icon: <ShieldWarning />, onClick: () => openWarning(m) }] : []),
    ...(m.canCertify ? [{ key: "cert", label: "إصدار شهادة خبرة", icon: <Certificate />, onClick: () => openCertify(m) }] : []),
    // الحرمانُ قرارٌ على الترشّح لا على العضويّة: في منطقة الخطر قبل الإنهاء، ولا يُحرم الرئيسُ نفسَه
    ...(x.canBan && m.status === "active" && m.id !== x.viewerId
      ? [{ key: "ban", label: "الحرمان من الترشّح", icon: <Prohibit />, onClick: () => x.onBan(m), danger: true }]
      : []),
    ...(m.canEnd
      ? [
          { key: "volunteer", label: "نقل إلى المتطوّعين", icon: <Handshake />, onClick: () => openEnd(m, "volunteer"), danger: true },
          { key: "end", label: "إنهاء العضوية", icon: <Prohibit />, onClick: () => openEnd(m), danger: true },
        ]
      : []),
  ];
}
