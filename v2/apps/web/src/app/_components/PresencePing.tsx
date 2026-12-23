"use client";

import { useEffect } from "react";
import { isStageFrame } from "@/lib/stageFrame";
import { hasSessionCookie, loadClient } from "@/lib/supabase/lazy";
import { previewAccess } from "@/lib/supabase/preview-access";

const EVERY_MS = 60_000;
/** ختمٌ مشتركٌ بين تبويبات المتصفّح الواحد: عشرةُ تبويباتٍ نبضةٌ واحدة */
const STAMP = "adeeb_presence_at";

const isLocal = (host: string) => host === "localhost" || host === "127.0.0.1" || host.endsWith(".local") || /^(10|192\.168)\./.test(host);

/**
 * **نبضةُ «متصل الآن»** (محمد ٢٠٢٦-١٢-٢٣): مرّةٌ في الدقيقة ما دامت الصفحةُ ظاهرة، وبلا مؤقّتٍ أصلًا وهي مخفيّة. وللداخل وحده: من لا جلسةَ
 * له لا تُنزَّل له مكتبةٌ ولا يُسأل عنه أحد. والخادمُ يعرف صاحبَها من جلسته ولا يُرسَل إليه شيء: لا الصفحةُ ولا الجهاز.
 * **وتكفّ عند أوّل ردٍّ لا يقبلها**: ليس عضوًا، أو لم تُطبَّق `member_presence` بعد. وانقطاعُ الشبكة ليس ردًّا فتعود بعده.
 * والتطويرُ لا ينبض: قاعدتُه هي الحيّة. (وعدّادُ الزيارات غيرُها: لا يدخل اللوحةَ، وهذه أكثرُ ما تكون فيها.)
 */
export function PresencePing() {
  useEffect(() => {
    if (isLocal(window.location.hostname) || isStageFrame(window.location.pathname)) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    let done = false;
    const rest = () => { clearInterval(timer); timer = undefined; };

    const beat = async () => {
      if (done || document.visibilityState !== "visible" || !hasSessionCookie() || previewAccess()) return;
      try {
        const last = Number(window.localStorage.getItem(STAMP) || 0);
        const ago = Date.now() - last;
        if (ago >= 0 && ago < EVERY_MS - 5_000) return;
        window.localStorage.setItem(STAMP, String(Date.now()));
      } catch { /* متصفّحٌ يمنع التخزين: لكلّ تبويبٍ نبضتُه، والقاعدةُ تكتب واحدة */ }
      try {
        const { data, error } = await (await loadClient()).rpc("touch_presence");
        if (error ? !!error.code : data === false) { done = true; rest(); }
      } catch { /* النبضةُ لا تُعطّل صفحة */ }
    };
    const sync = () => {
      if (done || document.visibilityState !== "visible") return rest();
      if (timer) return;
      timer = setInterval(() => void beat(), EVERY_MS);
      void beat();
    };
    // بعد أن تهدأ الصفحة: لا تزاحم تحميلَها
    const first = setTimeout(sync, 3_000);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearTimeout(first);
      rest();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return null;
}
