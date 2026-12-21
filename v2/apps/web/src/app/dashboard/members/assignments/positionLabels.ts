import type { Position } from "../structure/model";

// أسماء المجالس (roles.council_type → عربيّ) — مصدرٌ واحد لنافذة الإسناد.
export const COUNCIL_AR: Record<Position["council"], string> = {
  executive: "المجلس التشغيلي",
  administrative: "المجلس الإداري",
};

