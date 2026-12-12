import { useEffect, useState } from 'react';
import { stickyCta } from '../content';
import '../styles/sections/sticky-cta.css';

/** Phones only: a slim waitlist bar once the hero is out of view, hidden while #problem, the waitlist or the footer are on screen.
    While it shows, the header's waitlist button steps aside (html.sticky-cta-on), so the page never offers two at once. */
export function StickyCta() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Hidden over the hero and over the decisions panel (#problem; it was the scroll story under the hero until 2026-11-24)
    const hero = document.getElementById('top');
    const story = document.getElementById('problem');
    const waitlist = document.getElementById('warteliste');
    const footer = document.querySelector('footer');
    if (!hero || !waitlist || !('IntersectionObserver' in window)) return;
    let heroVisible = true;
    let storyVisible = false;
    let waitlistVisible = false;
    let footerVisible = false;
    const update = () => setShow(!heroVisible && !storyVisible && !waitlistVisible && !footerVisible);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.target === hero) heroVisible = e.isIntersecting;
        if (e.target === story) storyVisible = e.isIntersecting;
        if (e.target === waitlist) waitlistVisible = e.isIntersecting;
        if (e.target === footer) footerVisible = e.isIntersecting;
      });
      update();
    });
    io.observe(hero);
    io.observe(waitlist);
    if (story) io.observe(story);
    if (footer) io.observe(footer);
    return () => io.disconnect();
  }, []);

  // One waitlist button at a time on phones: while the bar is up, sticky-cta.css hides the header's button
  useEffect(() => {
    document.documentElement.classList.toggle('sticky-cta-on', show);
    return () => document.documentElement.classList.remove('sticky-cta-on');
  }, [show]);

  return (
    <div className={`sticky-cta${show ? ' is-shown' : ''}`} aria-hidden={!show}>
      <p>{stickyCta.text}</p>
      <a className="btn btn-sm btn-graphit" href="#warteliste" tabIndex={show ? 0 : -1}>{stickyCta.button}</a>
    </div>
  );
}
