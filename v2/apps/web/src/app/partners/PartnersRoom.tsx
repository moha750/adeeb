"use client";

import {
  Buildings, CalendarStar, Certificate, ChalkboardTeacher, Flag, Globe, Handshake, Images, Lightning, Megaphone,
  Plant, Sparkle, Storefront, Student, Ticket, Trophy, UsersThree, VideoCamera,
} from "@phosphor-icons/react";
import { AdButton, AdGroupTitle } from "@/app/_ad/primitives";
import { AdInvite } from "@/app/_ad/account";
import { PubCard, PubGrid, PubIndex } from "@/app/_ad/public";
import { arCount, type ArForms } from "@/lib/arabicCount";
import { toLatinDigits } from "@adeeb/core/digits";
import type { PartnersData } from "./data";
import { PartnerForm } from "./PartnerForm";

const AR_ATTENDEE: ArForms = ["حاضرٌ واحد", "حاضران", "حاضرين", "حاضرًا"];


/**
 * المتنُ من ملفّ الرعاية الذي كتبه النادي قبل ثلاث سنوات (أرسله محمد ٢٠٢٦-١٢-٠٥ «مساعدةً لا مرجعًا»)، مصوغًا من جديد بلغة الموقع.
 * وما لا يُتحقّق منه اليوم لم يُكتب: «شهادةٌ من الجامعة» صارت «شهادةُ شكرٍ وتقدير»، ولا باقاتٌ ولا أسعار.
 */
const WHY = [
  { key: "society", Icon: Plant, title: "أثرٌ في المجتمع", body: "تقف مع أنشطةٍ ثقافيّةٍ تُثري مجتمعها وتخدم أهله." },
  { key: "youth", Icon: Student, title: "طاقاتٌ شابّةٌ تكبر", body: "تمكّن طلّاب الجامعة وطالباتها والمبدعين، وتدعم تجاربهم ومواهبهم." },
  { key: "brand", Icon: Megaphone, title: "علامتُك بين الطلّاب", body: "حضورٌ لعلامتك في الوسط الجامعيّ، مربوطًا بالثقافة والإبداع، أمام شريحةٍ طلّابيّةٍ متنوّعة." },
  { key: "vision", Icon: Flag, title: "شريكٌ في رؤية 2030", body: "تُسهم في مستهدفات الرؤية بدعم الثقافة والإبداع ومبادرات الشباب." },
] as const;

const GOALS = [
  { icon: <Buildings />, k: "الحضور", v: "برامجُ تمثّل الجامعة محلّيًّا وخارجها" },
  { icon: <UsersThree />, k: "العمل", v: "مهاراتٌ تُصقل بالعمل الجماعيّ" },
  { icon: <Sparkle />, k: "المنصّة", v: "مساحةٌ تجمع المبدعين والمبدعات" },
  { icon: <Lightning />, k: "الأسلوب", v: "طرحٌ مبدعٌ بعيدٌ عن التقليد" },
];

const PERKS = [
  { key: "thanks", Icon: Certificate, title: "شكرٌ وتقديرٌ رسميّ", body: "شهادةُ شكرٍ وتقديرٍ للجهة الراعية على دعمها ومساهمتها." },
  { key: "posts", Icon: Images, title: "شعارُك في محتوانا", body: "يحضر شعارُك في منشورات النادي وتصاميمه الخاصّة بما ترعاه." },
  { key: "site", Icon: Globe, title: "حضورٌ في موقع أدِيب", body: "شعارُك وحساباتُك في موقع النادي الرسميّ، يصلها زوّارُه." },
  { key: "stage", Icon: Trophy, title: "ظهورٌ في الفعاليّة", body: "اسمُك حاضرٌ في الفعاليّة التي ترعاها، أمام جمهورها." },
] as const;

/** أشكالُ الشراكة: ما يصنعه أدِيب فعلًا، والشراكةُ تُصمَّم مع صاحبها */
const WAYS = [
  { key: "event", Icon: CalendarStar, title: "رعاية فعاليّة", body: "تقف مع فعاليّةٍ من فعاليّاتنا الشهريّة، فيحضر اسمُك فيها وفي تغطيتها." },
  { key: "corner", Icon: Storefront, title: "ركنٌ في معارضنا", body: "حضورٌ لعلامتك في معارض أدِيب ومشاركاته، بين جمهورها وزوّارها." },
  { key: "content", Icon: VideoCamera, title: "محتوى نصنعه معك", body: "يصنع فريقُ الإعلام في أدِيب محتوًى يحكي شراكتنا، مكتوبًا ومرئيًّا." },
  { key: "talk", Icon: ChalkboardTeacher, title: "ورشةٌ أو جلسة", body: "يقدّم فريقُك خبرتَه لمجتمعنا في ورشةٍ أو جلسةٍ حواريّة." },
] as const;

function Doors({ items, label }: { items: readonly { key: string; Icon: typeof Plant; title: string; body: string }[]; label?: string }) {
  return (
    <div className="ad-doors ad-pz-perks ad-pz-four" aria-label={label}>
      {items.map(({ key, Icon, title, body }) => (
        <div key={key} className="ad-door">
          <div className="ad-door-body">
            <span className="ad-door-ic" aria-hidden><Icon /></span>
            <span className="ad-door-t"><b>{title}</b><p>{body}</p></span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PartnersRoom({ data }: { data: PartnersData }) {
  // **رقمٌ واحدٌ يكبر مع النادي** (محمد ٢٠٢٦-١٢-٠٥): الحاضرون في فعاليّاتنا وحدهم، من القاعدة. وسقط عددُ المتطوّعين واللجان: لا يعني الراعي
  // ومعه مجتمعُ أدِيب (محمد ١٢-٠٥): كلُّ من فتح حسابًا، يكبر وحده
  const facts = [
    ...(data.community ? [{ icon: <UsersThree />, text: `${toLatinDigits(String(data.community))} في مجتمع أدِيب` }] : []),
    ...(data.attended ? [{ icon: <Ticket />, text: `${arCount(data.attended, AR_ATTENDEE)} في فعاليّاتنا` }] : []),
  ];

  return (
    <PubIndex
      title="شركاء أدِيب"
      deck="نادٍ ثقافيٌّ في جامعة الملك فيصل، حيث تجد الثقافةُ مساحتها والمواهبُ فرصتها. ورعايتُه شراكةٌ في أثرٍ يتجاوز الفعاليّة."
      facts={facts}
    >
      <div className="ad-pz">
        {/* «لماذا ترعى أدِيب» يتدلّى من اللوح كخطوات «انضمّ إلى أدِيب»: جوابُ سؤال اللوح نفسِه */}
        <Doors items={WHY} label="لماذا ترعى أدِيب" />

        {/* مَن هو أدِيب: قولُ اللوح بلا فعل، وأهدافُه نقاطُه */}
        <AdInvite icon={<Sparkle />} title="مَن هو أدِيب"
          sub="نادٍ طلّابيٌّ ينطلق من جامعة الملك فيصل ويرحّب بالمبدعين على اختلاف اهتماماتهم. يصنع بيئةً ثقافيّةً تجمع المعرفة والإبداع والمتعة، ويمنح كلَّ موهبةٍ فرصتَها لتُكتشف وتكبر."
          points={GOALS} />

        <section className="ad-pz-sec" aria-labelledby="ad-pt-perks">
          <AdGroupTitle icon={<Certificate />} sub="حضورُ شركائنا انعكاسٌ لقيمة دعمهم.">
            <span id="ad-pt-perks">ما يناله شريكُنا</span>
          </AdGroupTitle>
          <Doors items={PERKS} />
        </section>

        <section className="ad-pz-sec" aria-labelledby="ad-pt-ways">
          <AdGroupTitle icon={<Handshake />} sub="نصمّم كلَّ شراكةٍ مع صاحبها بما يناسبه.">
            <span id="ad-pt-ways">كيف نعمل مع شركائنا</span>
          </AdGroupTitle>
          <Doors items={WAYS} />
        </section>

        {data.works.length ? (
          <section className="ad-pz-sec" aria-labelledby="ad-pt-works">
            <AdGroupTitle icon={<Images />} sub="لمحاتٌ ممّا صنعه أدِيب، وفي كلّ لمحةٍ أثر.">
              <span id="ad-pt-works">من أعمالنا</span>
            </AdGroupTitle>
            <PubGrid>
              {data.works.map((w, k) => (
                <PubCard key={w.id} cover={w.image_url} placeholder={<Images />} eager={k === 0}
                  tag={w.category ? toLatinDigits(w.category) : undefined} title={toLatinDigits(w.title)}
                  {...(w.link_url ? { href: w.link_url, external: true } : { href: "/works" })} />
              ))}
            </PubGrid>
            <div className="ad-pz-cta">
              <AdButton href="/works" icon={<Images />}>كلّ أعمالنا</AdButton>
            </div>
          </section>
        ) : null}

        {/* الختامُ نموذجُ الشراكة نفسُه (محمد ١٢-٠٥): لا زرّان يُخرجان الزائرَ إلى واتساب أو بريده */}
        <PartnerForm />
      </div>
    </PubIndex>
  );
}
