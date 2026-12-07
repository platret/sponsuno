import { impact } from '../content';
import athleteSm from '../assets/photos/audience-athlete-480w.avif';
import athleteLg from '../assets/photos/audience-athlete-640w.avif';
import athleteJpg from '../assets/photos/audience-athlete.jpg';
import clubSm from '../assets/photos/audience-sportverein-480w.avif';
import clubLg from '../assets/photos/audience-sportverein-640w.avif';
import clubJpg from '../assets/photos/audience-sportverein.jpg';
import cultureSm from '../assets/photos/audience-kulturverein-480w.avif';
import cultureLg from '../assets/photos/audience-kulturverein-640w.avif';
import cultureJpg from '../assets/photos/audience-kulturverein.jpg';
import ImageAccordion, { type Strip } from './design/ImageAccordion';
import '../styles/sections/impact.css';

const photos = [
  [athleteSm, athleteLg, athleteJpg],
  [clubSm, clubLg, clubJpg],
  [cultureSm, cultureLg, cultureJpg],
];

const SHORT = ['Athletin', 'Sportverein', 'Kulturverein'];

/**
 * «Erfolge, die man teilt» (option 3): the three photographs as Construct's image accordion (design/ImageAccordion.tsx).
 * Point at a strip (or focus it, or tap it) and it opens, uncovering the picture, with its title and text sliding up.
 * On a phone the three stack as open cards.
 */
export function Impact() {
  const strips: Strip[] = impact.items.map((item, i) => {
    const [small, large, jpeg] = photos[i];
    return { id: SHORT[i], title: item.title, short: SHORT[i], text: item.text, alt: item.alt, src: jpeg, srcSet: `${small} 480w, ${large} 640w` };
  });
  return (
    <section className="section impact" id="fuer-wen" aria-labelledby="impact-title">
      <div className="container">
        <div className="section-head impact-head" data-reveal="" data-scroll="rise">
          <p className="label">{impact.label}</p>
          <h2 id="impact-title">{impact.title}</h2>
          <p className="section-intro">{impact.intro}</p>
        </div>
        <ImageAccordion strips={strips} label={impact.title} />
      </div>
    </section>
  );
}
