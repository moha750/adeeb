"use client";

import { AdRoomError } from "@/app/_ad/states";
import { SUPERVISED_ROOM } from "@/app/_ad/rooms/supervised.meta";
import { profileMeta } from "@/app/_ad/rooms/member-profile.meta";

/** ما انكسر أثناء رسم الملفّ الشخصيّ: «القطعة» بإعادة المحاولة، ورمزُ الخطأ لمن يُبلِغ (القالب، ٢٠٢٦-١١-٠٣). */
export default function ProfileError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <AdRoomError {...profileMeta(SUPERVISED_ROOM)} detail={error.digest ? `digest: ${error.digest}` : error.message} retry={reset} />;
}
