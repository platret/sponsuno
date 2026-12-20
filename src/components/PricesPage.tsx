import { prices } from '../content';
import { waitlistHref } from '../lib/links';
import { pageMeta } from '../pages';
import { Footer } from './Footer';
import { PageBand, PageHeader } from './PageHeader';

/**
 * /preise/: what Sponsuno is planned to cost (team's model of December 2026, amounts in content.ts → PRICE). Static and
 * without JavaScript: the switch over the ten hits is two native radios, prices.css does the rest with :has().
 * Points the team has not decided are named as open on the page (copy rule 4).
 */
export function PricesPage() {
  const { path } = pageMeta('preise');
  const { hits, plans, commission, end } = prices;
  return (
    <>
      <PageHeader current={{ path, kind: 'info' }} />
      <main id="inhalt" className="pr">
        <PageBand titleId="pr-title" title={prices.title}>
          <p className="lg-intro">{prices.intro}</p>
          <p className="pr-note">{prices.note}</p>
        </PageBand>

        <section className="section" aria-labelledby="pr-plans">
          <div className="container">
            <h2 id="pr-plans">{plans.title}</h2>
            <table className="pr-table">
              <thead>
                <tr>
                  <th scope="col"><span className="visually-hidden">{plans.plan}</span></th>
                  {plans.sides.map((side) => <th scope="col" key={side}>{side}</th>)}
                </tr>
              </thead>
              <tbody>
                {plans.items.map((item) => (
                  <tr key={item.name} className={item.both ? 'is-both' : undefined}>
                    <th scope="row"><span className="pr-name">{item.name}</span><span className="pr-what">{item.text}</span></th>
                    {item.amounts.map((amount, i) => (
                      <td key={plans.sides[i]}>
                        <span className="pr-side" aria-hidden="true">{plans.sides[i]}</span>
                        <span className="pr-amount"><small>CHF</small> {amount}</span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="pr-foot" role="list">{plans.notes.map((note) => <li key={note}>{note}</li>)}</ul>
          </div>
        </section>

        <section className="section surface-kalk" aria-labelledby="pr-hits">
          <div className="container pr-hits">
            <div className="pr-hits-copy">
              <h2 id="pr-hits">{hits.title}</h2>
              <p>{hits.text}</p>
              <fieldset className="pr-switch">
                <legend className="visually-hidden">{hits.legend}</legend>
                <label><input type="radio" name="abo" value="ohne" defaultChecked /><span>{hits.without}</span></label>
                <label><input type="radio" name="abo" value="mit" /><span>{hits.with}</span></label>
              </fieldset>
            </div>
            <div>
              <p className="pr-sample">{hits.sample}</p>
              <ol className="pr-list" role="list">
                {hits.items.map((name, i) => (
                  <li key={name} className={i < 5 ? 'is-top' : undefined}>
                    <span className="pr-rank">{i + 1}</span>
                    <span className="pr-hit">{name}</span>
                  </li>
                ))}
              </ol>
              <p className="pr-locked">{hits.locked}</p>
            </div>
          </div>
        </section>

        <section className="pr-com" aria-labelledby="pr-com">
          <div className="pr-com-panel">
            <div className="container">
              <h2 id="pr-com">{commission.title}</h2>
              <p className="pr-com-text">{commission.text}</p>
              <ul className="pr-steps" role="list">
                {commission.steps.map((step) => (
                  <li key={step.range} style={{ '--rate': step.rate } as React.CSSProperties}>
                    <span className="pr-rate">{step.rate} %</span>
                    <span className="pr-bar" aria-hidden="true" />
                    <span className="pr-range">{step.range}{step.note && <small>{step.note}</small>}</span>
                  </li>
                ))}
              </ul>
              <div className="pr-open">
                <h3>{commission.openTitle}</h3>
                <ul role="list">{commission.open.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            </div>
          </div>
        </section>

        <section className="section pr-end" aria-labelledby="pr-end">
          <div className="container">
            <h2 id="pr-end">{end.title}</h2>
            <div className="pr-end-actions">
              {end.links.map(({ role, label }) => <a className="btn btn-graphit" href={waitlistHref(role)} key={role}>{label}</a>)}
            </div>
          </div>
        </section>
      </main>
      <Footer onLanding={false} current={path} />
    </>
  );
}
