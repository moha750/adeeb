import { LandingHeading } from "@adeeb/design-system";
import { getPastActivities, getPublicActivities } from "@/app/activities/data";
import { activityTicket } from "@/lib/activityTicket";
import { ActivitiesCarousel } from "./ActivitiesCarousel";

/** قسم حيّ: برامجنا وأنشطتنا — القادمةُ أوّلًا بموعدها الأقرب، ثمّ ما مضى الأحدثُ فالأحدث. */
export async function LatestActivities() {
  const [soon, past] = await Promise.all([getPublicActivities(), getPastActivities()]);
  const items = [...soon, ...past].map(activityTicket);
  const deck = items.some((a) => a.open) ? "ورش وحوارات قادمة، احجز مقعدك فيها." : soon.length ? "ورش وحوارات قادمة." : "آخر الورش والحوارات اللي أقمناها.";
  return (
    <>
      <LandingHeading eyebrow="فعاليات" title="برامجنا وأنشطتنا" deck={deck} />
      {items.length ? <ActivitiesCarousel items={items} /> : <p className="ad-tkt-none">ما فيه فعاليات منشورة الحين.</p>}
    </>
  );
}
