// أجهزةُ الإشعار بأسمائها — **مصدرٌ واحدٌ للخادم والشاشة** (لا شيءَ خادميّ ههنا ولا إطار).
//
// يقرؤه سجلُّ الأعضاء وسجلُّ المتطوّعين ليعرف قسمُ الموارد البشريّة من يصله إشعارُ أدِيب ومن لا يصله
// (محمد ٢٠٢٦-١٢-٠٤). **والمقيسُ وصولُ الإشعار وحده لا تثبيتُ التطبيق** (قرارُه في اليوم نفسِه): الغايةُ
// أن يصل الإشعار، ومن ثبّت ولم يفعّل يُقال له ما يُقال لمن لم يثبّت: «فعّل الإشعارات».

export type PushDevice = "ios" | "android" | "desktop";

const DEVICE_NAME: Record<PushDevice, string> = { ios: "آيفون", android: "أندرويد", desktop: "حاسوب" };

/**
 * نوعُ الجهاز من هويّة متصفّحه المحفوظة مع اشتراكه — على قاعدة `devicePlatform` في `app/_pwa/client.ts`.
 * والآيبادُ الذي يتنكّر بماك يُعدّ حاسوبًا ههنا: اللمسُ الذي يكشفه هناك لا يُحفظ مع الاشتراك.
 */
export function deviceOfAgent(ua: string | null | undefined): PushDevice {
  if (ua && /iPhone|iPad|iPod/.test(ua)) return "ios";
  if (ua && /Android/.test(ua)) return "android";
  return "desktop";
}

/** «يصله إشعار على آيفون وحاسوب»، أو «لا يصله إشعار». والأجهزةُ بترتيبٍ ثابت: الجوّالُ قبل الحاسوب. */
export function pushLine(devices: readonly PushDevice[]): string {
  const names = (["ios", "android", "desktop"] as const).filter((d) => devices.includes(d)).map((d) => DEVICE_NAME[d]);
  if (!names.length) return "لا يصله إشعار";
  return `يصله إشعار على ${names.length > 1 ? `${names.slice(0, -1).join("، ")} و${names[names.length - 1]}` : names[0]}`;
}
