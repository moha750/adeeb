import { denyUnless } from "@/app/dashboard/_shell/guard";
import { requestNow } from "@/app/_ad/now";
import { getCurrentAdmin } from "@/lib/auth";
import { getPermissionMap, getVacantPositions, getViewAsTargets } from "./data";
import { PermissionsRoom } from "@/app/_ad/rooms/PermissionsRoom";

/** الصلاحياتُ بنطاقها منذ ٢٠٢٦-١٢-٢٨ (`_ad/rooms/PermissionsRoom`): من يحمل ماذا، وفي أيّ لجنةٍ أو قسم، وسجلُّ ما تغيّر. */
export const metadata = { title: "الصلاحيات، بوّابة أدِيب" };

export default async function PermissionsPage() {
  const denied = await denyUnless("/dashboard/system/permissions");
  if (denied) return denied;

  const [map, targets, vacancies, me, now] = await Promise.all([
    getPermissionMap(),
    getViewAsTargets(),
    getVacantPositions(),
    getCurrentAdmin(),
    requestNow(),
  ]);

  return <PermissionsRoom {...map} targets={targets} vacancies={vacancies} by={me?.fullName ?? ""} now={now} />;
}
