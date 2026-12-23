import './style.css';
import Lenis from '@studio-freight/lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reduced) {
  const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  if (new URLSearchParams(location.search).has('film')) {
    lenis.scrollTo(document.body.scrollHeight, { duration: 42, easing: (t) => t });
  }

  const reveals = gsap.utils.toArray('.reveal');
  const total = reveals.length;
  let painted = 0;
  let brushBusyUntil = 0;
  const progress = document.querySelector('#paint-progress');
  const count = document.querySelector('#paint-numbers');
  reveals.forEach((el, index) => {
    gsap.set(el, { clipPath: 'inset(0 100% 0 0)', visibility: 'hidden' });
    ScrollTrigger.create({
      trigger: el,
      start: 'top 82%',
      once: true,
      onEnter: () => {
        el.classList.add('is-painted');
        gsap.set(el, { visibility: 'visible', opacity: 1 });
        const box = el.getBoundingClientRect();
        const brush = document.querySelector('.brush-cursor');
        const x0 = Math.max(12, box.left - 65);
        const y0 = Math.max(100, Math.min(innerHeight - 100, box.top + box.height * .5));
        const x1 = Math.min(innerWidth - 25, box.right + 30);
        const duration = .75 + Math.min(box.width / 1000, .55);
        const now = gsap.globalTimeline.time();
        const delay = Math.max(0, brushBusyUntil - now);
        brushBusyUntil = now + delay + duration;
        gsap.timeline({ delay, onStart: () => {
          gsap.set(brush, { left: x0, top: y0, opacity: .9, rotation: 35 + (index % 3) * 6 });
        }, onComplete: () => {
          gsap.to(brush, { opacity: 0, duration: .18 });
          painted += 1;
          count.textContent = `${painted} / ${total} layers`;
          gsap.to(progress, { width: `${painted / total * 100}%`, duration: .5 });
        } })
          .to(brush, { left: x1, duration, ease: 'power1.inOut' }, 0)
          .to(el, { clipPath: 'inset(0 0% 0 0)', duration, ease: 'power1.inOut' }, 0);
      }
    });
  });
  const brush = document.querySelector('.brush-cursor');
  document.querySelectorAll('a,button').forEach((item) => item.addEventListener('mouseenter', () => gsap.to(brush, { scale: 1.12, duration: .2 })));
  document.querySelectorAll('a,button').forEach((item) => item.addEventListener('mouseleave', () => gsap.to(brush, { scale: 1, duration: .2 })));
  gsap.to('.hero-word', { xPercent: -3, ease: 'none', scrollTrigger: { trigger: '.hero', scrub: true, start: 'top top', end: 'bottom top' } });
  document.querySelector('#replay').addEventListener('click', () => {
    reveals.forEach((el) => { el.classList.remove('is-painted'); gsap.set(el, { clipPath: 'inset(0 100% 0 0)', visibility: 'hidden', opacity: 0 }); });
    brushBusyUntil = gsap.globalTimeline.time();
    painted = 0; count.textContent = `0 / ${total} layers`; gsap.set(progress, { width: 0 });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => ScrollTrigger.refresh(), 500);
  });
} else {
  document.querySelector('#paint-text').textContent = 'Built with care';
  document.querySelector('#paint-numbers').textContent = 'all layers';
  document.querySelector('#replay').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

const slider = document.querySelector('.slider-button');
let moved = false;
slider.addEventListener('click', () => {
  moved = !moved;
  gsap.to(slider, { x: moved ? 200 : 0, rotation: moved ? 180 : 0, duration: .65, ease: 'back.out(1.6)' });
});

