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

export function Impact() {
  return (
    <section className="section surface-kalk impact" id="fuer-wen" aria-labelledby="impact-title">
      <div className="container">
        <div className="section-head impact-head">
          <p className="label">{impact.label}</p>
          <h2 id="impact-title">{impact.title}</h2>
          <p className="section-intro">{impact.intro}</p>
        </div>
        <ul className="impact-grid" role="list">
          {impact.items.map((item, i) => {
            const [small, large, jpeg] = photos[i];
            return (
              <li className="impact-card" key={item.title}>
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
