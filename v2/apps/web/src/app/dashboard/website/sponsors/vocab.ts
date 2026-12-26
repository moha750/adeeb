/** حدودُ بيانات الشريك: يقرؤها النموذجُ والخادمُ معًا */

/** ثلاثةُ أسطرٍ في صفحة الجوّال، وما زاد يُقصّ هناك */
export const DESC_MAX = 120;

export const LINK_BAD = "الرابط غير صحيح. انسخه كاملًا، مثل instagram.com/adeeb";
export const LINK_IS_MAP = "هذا رابط خريطة. ضعه في خانة «مكانه على الخريطة».";
export const MAP_BAD = "هذا ليس رابط خريطة. انسخه من خرائط قوقل أو أبل.";

/** أقدمُ سنةٍ يقبلها عمودُ `since_year` (`sponsors_since_year_check`)، وأحدثُها هذه السنة */
const SINCE_MIN = 2000;
export const isSinceYear = (y: number) => Number.isInteger(y) && y >= SINCE_MIN && y <= new Date().getFullYear();
