/**
 * **أنواعُ صفحة الاستبيان** — مصدرٌ واحدٌ للصفحة (`_ad/rooms/SurveyRoom.tsx`) وعقلها (`useRespond`) ومحرّرِ الاستبيان ومعاينتيه.
 * (كانت في الصفحة القديمة `SurveyRespond.tsx` وشاشاتِ حالها `StateScreen.tsx`، وحُذفتا ٢٠٢٦-١٢-٠٢ بإذن محمد.)
 */
import type { QuestionType } from "@/app/dashboard/surveys/vocab";

export type PublicSurvey = {
  id: number;
  /** رمزُ الرابط القصير (`lib/surveys/code`) — للروابط وحدها؛ والرقمُ للإرسال والمسودّة. */
  code: string;
  title: string;
  description: string | null;
  thankYou: string | null;
  showProgress: boolean;
  endDate: string | null;
  /** لا تُسجَّل هويّةُ المجيب (`allow_anonymous`) — يقولها الغلاف. */
  anonymous: boolean;
  /** يقبل أكثرَ من إجابة (`allow_multiple_responses`) — فيظهر «إجابةٌ أخرى» في الإيصال. */
  allowMultiple: boolean;
};

export type PublicQuestion = {
  id: number;
  text: string;
  description: string | null;
  type: QuestionType;
  required: boolean;
  choices: { id: string; label: string }[];
  scale: { min: number; max: number } | null;
  /** ⚠️ معروضٌ على محمد (١٢-٠٢، معاينةُ جهاز التطوير وحدها): خيارُ «أخرى» آخرَ الخيارات يكتب فيه المجيبُ ما لم تذكره — حفظُه يحتاج تغييرَ دالّة الإرسال */
  other?: boolean;
  /** ⚠️ معروضٌ على محمد (١٢-٠٢، معاينةُ جهاز التطوير وحدها): «تقييم مجموعة» — بنودٌ تُقيَّم كلٌّ بنجومه تحت سؤالٍ واحد. الإجابةُ `"رقمُ البند:درجتُه"` لكلّ بندٍ قُيّم */
  items?: string[];
  /** معرّفاتُ البنود في القاعدة بترتيب `items` (تُرسَل بها الدرجات) */
  itemIds?: string[];
  /** ⚠️ معروضٌ على محمد (١٢-٠٢، معاينةُ جهاز التطوير وحدها): «اختيار صورة» — صورةٌ لكلّ خيارٍ بترتيب `choices` */
  images?: string[];
  /** ⚠️ معروضٌ على محمد (١٢-٠٢، معاينةُ جهاز التطوير وحدها): «رفع ملف» — المجيبُ يرفع ملفًّا (PDF أو صورة) */
  file?: boolean;
  /** ⚠️ معروض (١٢-٠٢): أقصى عددٍ من الملفّات في «رفع ملف» (واحدٌ إن غاب) */
  maxFiles?: number;
  /** ⚠️ معروضٌ على محمد (١٢-٠٢، معاينةُ جهاز التطوير وحدها): «الترتيب» — المجيبُ يرتّب الخياراتِ من الأهمّ عنده. الإجابةُ معرّفاتُ `choices` بترتيبه */
  rank?: boolean;
  /** ⚠️ معروضٌ على محمد (١٢-٠٢، معاينةُ جهاز التطوير وحدها): «الموافقة» — سطرٌ واحدٌ يضغطه المجيبُ إن وافق (نصُّه `choices[0]`). الإجابةُ `true` */
  consent?: boolean;
  /** ⚠️ معروضٌ على محمد (١٢-٠٢، معاينةُ جهاز التطوير وحدها): «فاصل الأقسام» — ليس سؤالًا: عنوانُ قسمٍ (`text`) ووصفُه يفتتحان ما بعده. لا يُرقَّم ولا يُعدّ في التقدّم */
  divider?: boolean;
};

/** شاشاتُ الحال: ما يمنع الإجابةَ أو يسبقها */
export type StateKind = "closed" | "soon" | "ended" | "members" | "inactive" | "answered" | "empty" | "error";
