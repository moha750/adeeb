/**
 * **قنواتُ النادي للتواصل** — واتسابُه وبريدُه وحساباتُه. مصدرٌ واحدٌ لكلّ صفحةٍ تحتاجها خارج
 * هويّة الموقع (أوّلُها صالةُ «ألعاب أدِيبيّة»، ٢٠٢٦-٠٩-٢٦).
 *
 * والرقمُ والبريدُ هما قناةُ الدعم التي قرّرها المالك لدربك خضر (٢٠٢٦-٠٩-٢٥)، وفي
 * `games/darbak-khadar/_components/{bits,Help}.tsx` نسختُهما الأولى؛ تُنقل إلى هنا متى لُمست تلك الصفحة.
 * والحساباتُ باسمٍ واحدٍ (`@AB_KFU`) في أربع منصّات، ولسناب ولينكدإن معرّفان آخران فرابطاهما مكتوبان.
 * فُتحت الستّةُ وتُحقّق منها واحدًا واحدًا (٢٠٢٦-١٢-٢٧): كان رابطُ سناب مبنيًّا من `AB_KFU` بالظنّ، وهو
 * هناك حسابُ شخصٍ آخر، فكان الموقعُ يرسل زوّاره إليه. لا يُضاف رابطٌ هنا قبل فتحه.
 */
export const CLUB_WA_NUMBER = "0543837775";
export const clubWaLink = (text?: string) =>
  `https://wa.me/966543837775${text ? `?text=${encodeURIComponent(text)}` : ""}`;

// بريدُ النادي adeeb بياءين (محمد ٢٠٢٦-١٢-٢٠): كان مكتوبًا «adeab» منذ النسخة الأولى، فذهبت ردودُ «ردَّ على هذا البريد» إلى عنوانٍ ليس لنا
export const CLUB_EMAIL = "adeeb.kfu@gmail.com";

export const CLUB_HANDLE = "AB_KFU";
/** `place` مفتاحُ أيقونته في `InkMark` */
export type ClubPlace = "x" | "instagram" | "snapchat" | "youtube" | "tiktok" | "linkedin";
export const CLUB_ACCOUNTS: { place: ClubPlace; label: string; href: string }[] = [
  { place: "x", label: "إكس", href: `https://x.com/${CLUB_HANDLE}` },
  { place: "instagram", label: "إنستقرام", href: `https://instagram.com/${CLUB_HANDLE}` },
  { place: "snapchat", label: "سناب شات", href: "https://www.snapchat.com/@adeeb_kfu" },
  { place: "youtube", label: "يوتيوب", href: `https://youtube.com/@${CLUB_HANDLE}` },
  { place: "tiktok", label: "تيك توك", href: `https://tiktok.com/@${CLUB_HANDLE}` },
  { place: "linkedin", label: "لينكدإن", href: "https://www.linkedin.com/company/adeeb/" },
];
