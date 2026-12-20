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
import '../styles/sections/impact.css';

const photos = [
  [athleteSm, athleteLg, athleteJpg],
  [clubSm, clubLg, clubJpg],
  [cultureSm, cultureLg, cultureJpg],
];

/** «Erfolge, die man teilt.» (id #fuer-wen kept for old links; option 2, 2026-12-07, after Construct's `furnace`): on the
    light page under the hero, a centred head and three stock photos (credited in the Impressum) with big rounded
    corners, each with its title and text below (no card box). */
export function Impact({ copy = impact }: { copy?: typeof impact }) {
  return (
    <section className="section impact" id="fuer-wen" aria-labelledby="impact-title">
      <div className="container">
        <div className="section-head impact-head" data-reveal="" data-scroll="rise">
          <p className="kick">{copy.label}</p>
          <h2 id="impact-title">{copy.title}</h2>
          <p className="section-intro">{copy.intro}</p>
        </div>
        <ul className="impact-grid" role="list" data-scroll-stagger="">
          {copy.items.map((item, i) => {
            const [small, large, jpeg] = photos[i];
            return (
              <li className="impact-card" key={item.title} data-reveal="" data-scroll="rise">
                <picture>
                  <source type="image/avif" srcSet={small + ' 480w, ' + large + ' 640w'} sizes="(max-width: 720px) calc(100vw - 32px), (max-width: 1296px) 30vw, 380px" />
                  <img src={jpeg} alt={item.alt} width={640} height={480} loading="lazy" decoding="async" />
                </picture>
                <div className="impact-copy">
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
