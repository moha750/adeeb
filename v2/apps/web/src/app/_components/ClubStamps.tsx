"use client";

import { Container, LandingHeading } from "@adeeb/design-system";
import { rankNumbers, type ClubNumber } from "./clubNumbers";
import { RisingNumber } from "./RisingNumber";

/**
 * **أدِيب بالأرقام: طوابعُ أدِيب** (٢٠٢٦-١٢-٢٥). كلُّ رقمٍ قيمةُ طابع، وصورتُه من أعمالنا محفورةٌ بحبر أدِيب. الأكبرُ يأخذ الطابعَ الكبير، والزائدُ طابعٌ
 * زائد، وما لا صورةَ له يحمل نقشَ أدِيب.
 */
export function ClubStamps({ items }: { items: ClubNumber[] }) {
  const [top, ...rest] = rankNumbers(items);
  if (!top) return null;
  return (
    <section id="stats" className="ad-hms ad-st">
      <Container>
        <LandingHeading eyebrow="أثرنا" title="أدِيب بالأرقام" />
        <Stamps items={[top, ...rest]} />
      </Container>
    </section>
  );
}

const Big = ({ x }: { x: ClubNumber }) => (
  <div className="ad-st-big">
    {x.over ? <span className="ad-st-over">أكثر من</span> : null}
    <RisingNumber value={x.value} />
    <strong>{x.label}</strong>
  </div>
);
const Small = ({ x }: { x: ClubNumber }) => (
  <div className="ad-st-sm" data-long={x.value >= 1e5 || undefined}>
    {x.over ? <span className="ad-st-over">أكثر من</span> : null}
    <RisingNumber value={x.value} />
    <span>{x.label}</span>
  </div>
);

function Stamps({ items }: { items: ClubNumber[] }) {
  return (
    <div className="ad-stm" data-many={items.length - 1}>
      {items.map((x, i) => <Stamp key={x.id} x={x} i={i} />)}
    </div>
  );
}
/** طابعٌ واحد: الأوّلُ كبيرٌ بختم البريد، وما بعده صغير */
export function Stamp({ x, i }: { x: ClubNumber; i: number }) {
  return (
    <article className="ad-stm-one" data-hero={i === 0 || undefined} data-i={i}>
      <div className="ad-stm-paper">
        <div className="ad-stm-print" data-plain={!x.image || undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {x.image ? <img src={x.image} alt="" data-at={x.at} /> : null}
          <span className="ad-stm-name">أدِيب</span>
          {i === 0 ? <Postmark /> : null}
          {i === 0 ? <Big x={x} /> : <Small x={x} />}
        </div>
      </div>
    </article>
  );
}
const Postmark = () => (
  <svg className="ad-stm-mark" viewBox="0 0 260 120" aria-hidden="true">
    <circle cx="60" cy="60" r="54" /><circle cx="60" cy="60" r="37" />
    {[30, 45, 60, 75, 90].map((y) => <path key={y} d={`M118 ${y}q12-9 24 0t24 0t24 0t24 0t24 0t24 0`} />)}
    <image href="/brand/logo-vertical-white.svg" x="38" y="36" width="44" height="48" />
  </svg>
);
