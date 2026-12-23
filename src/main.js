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
  const brushes = [...document.querySelectorAll('.brush-cursor')];
  const progress = document.querySelector('#paint-progress');
  const count = document.querySelector('#paint-numbers');
  count.textContent = `0 / ${total} layers`;
  const splitLetters = (root) => {
    if (root.querySelector('.paint-letter')) return [...root.querySelectorAll('.paint-letter')];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const fragment = document.createDocumentFragment();
      for (const character of node.nodeValue) {
        if (/\s/.test(character)) fragment.append(document.createTextNode(character));
        else {
          const letter = document.createElement('span');
          letter.className = 'paint-letter';
          letter.textContent = character;
          fragment.append(letter);
        }
      }
      node.replaceWith(fragment);
    });
    return [...root.querySelectorAll('.paint-letter')];
  };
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
        const letters = splitLetters(el);
        gsap.set(letters, { opacity: 0 });
        const duration = Math.max(.75, Math.min(1.3, letters.length * .012));
        const now = gsap.globalTimeline.time();
        const delay = Math.max(0, brushBusyUntil - now);
        brushBusyUntil = now + delay + duration;
        const lines = [];
        [...letters].map((letter) => ({ letter, rect: letter.getBoundingClientRect() }))
          .sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left)
          .forEach((item) => {
            let line = lines.find((candidate) => Math.abs(candidate.top - item.rect.top) < Math.max(8, item.rect.height * .45));
            if (!line) { line = { top: item.rect.top, items: [] }; lines.push(line); }
            line.items.push(item);
          });
        const leftTrack = lines.flatMap((line) => line.items.slice(0, Math.ceil(line.items.length / 2)));
        const rightTrack = lines.flatMap((line) => line.items.slice(Math.ceil(line.items.length / 2)).reverse());
        const step = duration / Math.max(leftTrack.length, rightTrack.length, 1);
        const timeline = gsap.timeline({ delay, onComplete: () => {
          gsap.set(brushes, { opacity: 0 });
          painted += 1;
          count.textContent = `${painted} / ${total} layers`;
          gsap.to(progress, { width: `${painted / total * 100}%`, duration: .5 });
        }});
        timeline.to(el, { clipPath: 'inset(0 0% 0 0)', duration: .55, ease: 'power1.inOut' }, 0);
        [leftTrack, rightTrack].forEach((track, brushIndex) => {
          const brush = brushes[brushIndex];
          track.forEach(({ letter, rect }, letterIndex) => {
            const t = letterIndex * step;
            const from = brushIndex === 0 ? rect.left - 4 : rect.right + 4;
            const to = brushIndex === 0 ? rect.right + 2 : rect.left - 2;
            timeline.set(brush, { left: from, top: Math.max(70, rect.top + rect.height * .35), rotation: brushIndex === 0 ? 35 : -35, opacity: .95 }, t);
            timeline.to(brush, { left: to, duration: step, ease: 'none' }, t);
            timeline.set(letter, { opacity: 1 }, t + step * .4);
          });
        });
      }
    });
  });
  document.querySelectorAll('a,button').forEach((item) => item.addEventListener('mouseenter', () => gsap.to(brushes, { scale: 1.12, duration: .2 })));
  document.querySelectorAll('a,button').forEach((item) => item.addEventListener('mouseleave', () => gsap.to(brushes, { scale: 1, duration: .2 })));
  gsap.to('.hero-word', { xPercent: -3, ease: 'none', scrollTrigger: { trigger: '.hero', scrub: true, start: 'top top', end: 'bottom top' } });
  document.querySelector('#replay').addEventListener('click', () => {
    reveals.forEach((el) => { el.classList.remove('is-painted'); gsap.set(el, { clipPath: 'inset(0 100% 0 0)', visibility: 'hidden', opacity: 0 }); gsap.set(el.querySelectorAll('.paint-letter'), { opacity: 0 }); });
    gsap.set(brushes, { opacity: 0 });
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

