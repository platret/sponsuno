import { impact } from '../content';
import clubSm from '../assets/photos/audience-sportverein-480w.avif';
import clubLg from '../assets/photos/audience-sportverein-640w.avif';
import clubJpg from '../assets/photos/audience-sportverein.jpg';
import cultureSm from '../assets/photos/audience-kulturverein-480w.avif';
import cultureLg from '../assets/photos/audience-kulturverein-640w.avif';
import cultureJpg from '../assets/photos/audience-kulturverein.jpg';
import '../styles/sections/impact.css';

const photos = [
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
                  <source type="image/avif" srcSet={small + ' 480w, ' + large + ' 640w'} sizes={i === 0 ? '(max-width: 720px) calc(100vw - 40px), (max-width: 1250px) 52vw, 640px' : '(max-width: 720px) calc(100vw - 40px), (max-width: 1250px) 37vw, 470px'} />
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
