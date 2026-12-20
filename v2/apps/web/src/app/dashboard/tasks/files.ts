/**
 * **ملفّاتُ تسليم المهامّ** (محمد ٢٠٢٦-١٢-٠٤): في دلو R2 المغلق نفسِه الذي لمرفقات الاستبيان، بمسار الرفع الموقَّع نفسِه وحدوده
 * (`lib/surveys/files`، `UPLOAD_RULES.surveyFile` و`surveyFileStored`)، تحت مجلّدٍ للمهامّ لا يمسّ الاستبيانات:
 * `tasks/<الإسناد>/<uuid>.<امتداد>`. والقاعدةُ تحفظ المسارَ واسمَ الملفّ، وقيدُها (`task_files_path_shape`) يربط المسارَ بإسناده.
 *
 * لا يُقرأ ملفٌّ إلّا برابطٍ موقَّعٍ قصير العمر يصكّه الخادمُ لمن يرى الإسناد (صاحبُه ومن يؤشّر عليه ومن فوقه والمشرف)،
 * فالقارئُ (`data.ts`) يصكّ الروابطَ لما يراه وحده.
 */
import "server-only";
import {
  SURVEY_FILE_EXT, SURVEY_FILE_MAX, SURVEY_FILES_READY, deleteBucketFiles, headSurveyFile, presignSurveyRead, presignSurveyUpload,
  sweepBucketFolder,
} from "@/lib/surveys/files";
import { isTaskFileKey } from "./vocab";

export const TASK_FILES_READY = SURVEY_FILES_READY;
export const TASK_FILE_EXT = SURVEY_FILE_EXT;
export const TASK_FILE_MAX = SURVEY_FILE_MAX;

/** مسارٌ جديدٌ لملفٍّ في تسليم إسناد: النوعُ يقرّر الامتداد، لا اسمُ الملفّ */
export const taskFileKey = (assignmentId: string, type: string) => `tasks/${assignmentId}/${crypto.randomUUID()}.${TASK_FILE_EXT[type]}`;

export const presignTaskUpload = presignSurveyUpload;
export const presignTaskRead = presignSurveyRead;

/** ما في الدلو فعلًا لهذا المسار، إن كان من مسارات هذا الإسناد */
export async function headTaskFile(assignmentId: string, key: string) {
  if (!isTaskFileKey(assignmentId, key)) return null;
  return headSurveyFile(key);
}

/**
 * **كنسُ يتامى إسنادٍ واحد** (المدير السابع ٢٠٢٦-١٢-٠٤، المراجعة المستقلّة): ما رُفع تحت `tasks/<الإسناد>/` ولم يدخل تسليمَه المحفوظ
 * (`kept`) ومضى عليه يوم. يومٌ لا أسبوعٌ كالاستبيان: لا مسودّةَ تحفظ ملفّاتِ التسليم في الجهاز، فما رُفع ولم يُرسَل في جلسته لن
 * يعود إليه أحد؛ واليومُ يحمي رفعًا جاريًا في نافذةٍ أخرى. يُنادى عند كلّ طلب رفعٍ في الإسناد نفسِه (`requestTaskUpload`).
 */
export async function sweepTaskFiles(assignmentId: string, kept: ReadonlySet<string>): Promise<void> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(assignmentId)) return;
  await sweepBucketFolder(`tasks/${assignmentId}/`, kept, 24 * 60 * 60 * 1000);
}

/** حذفُ ملفّاتٍ لم تعد في تسليم (استُبدلت، أو رُجع عن التسليم، أو نُزع الإسناد). لا يُحذف إلّا ما تحت `tasks/`. */
export async function dropTaskFiles(keys: string[]): Promise<void> {
  const mine = keys.filter((k) => k.startsWith("tasks/"));
  if (mine.length) await deleteBucketFiles(mine).catch(() => false);
}
