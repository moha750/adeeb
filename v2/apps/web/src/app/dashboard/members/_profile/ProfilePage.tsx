import "server-only";
import { redirect } from "next/navigation";
import { denyUnless } from "@/app/dashboard/_shell/guard";
import type { Section } from "@/lib/capabilities";
import { getCurrentAdmin } from "@/lib/auth";
import { isClubPresident } from "@/lib/elections/president";
import { AdRoomDenied, AdRoomError, AdRoomMissing } from "@/app/_ad/states";
import { requestNow } from "@/app/_ad/now";
import { MemberProfileRoom } from "@/app/_ad/rooms/MemberProfileRoom";
import { MEMBERS_ROOM } from "@/app/_ad/rooms/members.meta";
import { SUPERVISED_ROOM } from "@/app/_ad/rooms/supervised.meta";
import { DEPARTMENT_ROOM } from "@/app/_ad/rooms/department.meta";
import { COMMITTEE_ROOM } from "@/app/_ad/rooms/committee.meta";
import { profileMeta } from "@/app/_ad/rooms/member-profile.meta";
import type { RoomMeta } from "@/app/_ad/rooms/meta";
import { actedOnRecently, getMemberProfile, getProfileHead } from "./data";
import { reaches, type ProfileRoom } from "./reach";

/** الغرفُ الأربع التي يُفتح منها الملفّ: حارسُها، ولوحُها في حالات الردّ، وأهي عرضٌ محض («قسمي» و«لجنتي» لا أفعالَ فيهما) */
const ROOMS: Record<ProfileRoom, { section: Section; meta: RoomMeta; readOnly: boolean }> = {
  members: { section: "/dashboard/members/active", meta: MEMBERS_ROOM, readOnly: false },
  supervised: { section: "/dashboard/members/supervised", meta: SUPERVISED_ROOM, readOnly: false },
  department: { section: "/dashboard/department", meta: DEPARTMENT_ROOM, readOnly: true },
  committee: { section: "/dashboard/committee", meta: COMMITTEE_ROOM, readOnly: true },
};

/**
 * المعرّفُ UUID حرفًا (ثمانيةٌ وأربعةٌ وأربعةٌ وأربعةٌ واثنا عشر): كان `[0-9a-f-]{36}` يقبل ستّةً وثلاثين شَرطةً فيُسأل بها
 * القاعدةُ وتردّ خطأ نوعٍ يُرسم «تعذّر الجلب» بدل «لم يُعثر».
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * **صفحةُ الملفّ الشخصيّ** (محمد ٢٠٢٦-١٢-٠٤، «أعد بناءه من جديد»): كانت نافذةً فوق الكشف (`MemberDialogs` بـ`mode="view"`)، فصارت صفحةً
 * على قالب «السجلّ المفرد» تحت الغرفة التي فُتحت منها (`<الغرفة>/<المعرّف>`). الحارسُ حارسُ الغرفة، والنطاقُ نطاقُها (`reaches`).
 * **والجوابُ واحدٌ لمن لا يوجد ومن لا يُبلَغ، في الغرف الأربع** (المراجعة المستقلّة ٢٠٢٦-١٢-٠٤): «لم يُعثر على هذا الملفّ» بزرّ العودة
 * إلى الغرفة (`AdRoomMissing`: «حُذف، أو ليس له — والجوابان واحدٌ عمدًا») — كان «أعضاء أدِيب» يقول «لم يُعثر» لمن لا يوجد و«خارج ما
 * تبلغه» للعضو السابق، فيكشف الفرقُ بينهما أنّ للرابط صاحبًا. **والنطاقُ قبل الجلب:** قراءةٌ خفيفة (أموجودٌ؟ أسابقٌ؟) ثمّ `reaches`، ثمّ
 * يُبنى الملفّ لمن يبلغه وحده.
 */
export async function MemberProfilePage({ room, id }: { room: ProfileRoom; id: string }) {
  const r = ROOMS[room];
  const denied = await denyUnless(r.section);
  if (denied) return denied;
  const me = await getCurrentAdmin();
  // لا هويّة بعد الحارس (جلسةٌ انتهت بين القراءتين): شاشةُ الحارس نفسُها، لا صفحةٌ بيضاء
  if (!me) return <AdRoomDenied title={r.meta.title} navPath={r.meta.navPath} desc="حسابك لا يملك صلاحية هذه الصفحة. ما تملكه من أقسامٍ يظهر في القائمة الجانبيّة." />;
  const missing = <AdRoomMissing title={r.meta.title} navPath={r.meta.navPath} what="هذا الملفّ" back={{ label: `العودة إلى ${r.meta.title}`, href: r.meta.navPath }} />;
  if (!UUID.test(id)) return missing;

  const { head, error: headError } = await getProfileHead(id);
  if (headError) return <AdRoomError {...profileMeta(r.meta)} message={headError} />;
  if (!head) return missing;
  if (!(await reaches(room, me, id, head.former))) {
    // خرج من نطاقه بفعلٍ فعله القارئُ للتوّ في هذه الصفحة: يعود إلى غرفته كزرّ العودة، لا يقف أمام «لم يُعثر»
    if (await actedOnRecently(me.id, id)) redirect(r.meta.navPath);
    return missing;
  }

  const [{ profile, error }, canBan] = await Promise.all([getMemberProfile(id, me), isClubPresident(me.id)]);
  if (error) return <AdRoomError {...profileMeta(r.meta)} message={error} />;
  if (!profile) return missing;

  // «قسمي» و«لجنتي» عرضٌ محض: سلطةُ الصفّ تُقرأ صفرًا كما في كشفهما (`MembersRoom readOnly`)
  const row = r.readOnly ? { ...profile.row, canEnd: false, canEdit: false, canWarn: false, canCertify: false, canMove: false } : profile.row;
  return (
    <MemberProfileRoom
      profile={{ ...profile, row }}
      room={{ navPath: r.meta.navPath, title: r.meta.title }}
      viewerId={me.id}
      canBan={!r.readOnly && canBan}
      serverNow={await requestNow()}
    />
  );
}
