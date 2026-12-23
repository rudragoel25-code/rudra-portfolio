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
  const started = new Set();
  let brushBusyUntil = 0;
  const brush = document.querySelector('.brush-cursor');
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
        started.add(el);
        count.textContent = `${started.size} / ${total} layers`;
        gsap.to(progress, { width: `${started.size / total * 100}%`, duration: .25 });
        const opacity = el.classList.contains('hero-word') ? (Number.parseFloat(getComputedStyle(el).getPropertyValue('--word-opacity')) || 0.1) : 1;
        gsap.set(el, { visibility: 'visible', opacity });
        const box = el.getBoundingClientRect();
        const letters = splitLetters(el);
        gsap.set(letters, { opacity: 0 });
        const duration = Math.max(.38, Math.min(.72, letters.length * .0045));
        const now = gsap.globalTimeline.time();
        const delay = Math.max(0, brushBusyUntil - now);
        brushBusyUntil = now + delay + duration;
        const lines = [];
        [...letters].map((letter) => {
          const rect = letter.getBoundingClientRect();
          return {
            letter,
            rect: {
              left: rect.left + window.scrollX,
              right: rect.right + window.scrollX,
              top: rect.top + window.scrollY,
              height: rect.height
            }
          };
        })
          .sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left)
          .forEach((item) => {
            let line = lines.find((candidate) => Math.abs(candidate.top - item.rect.top) < Math.max(8, item.rect.height * .45));
            if (!line) { line = { top: item.rect.top, items: [] }; lines.push(line); }
            line.items.push(item);
          });
        
        const step = duration / Math.max(lines.length, 1);
        const timeline = gsap.timeline({ delay, onComplete: () => {
          gsap.set(brush, { opacity: 0 });

        }});
        timeline.to(el, { clipPath: 'inset(0 0% 0 0)', duration: .55, ease: 'power1.inOut' }, 0);
        lines.forEach((line, lineIndex) => {
          const items = line.items;
          const first = items[0].rect;
          const last = items[items.length - 1].rect;
          const start = lineIndex * step;
          timeline.set(brush, { left: first.left - 4, top: first.top + first.height * .35, rotation: 35, opacity: .95 }, start);
          timeline.to(brush, { left: last.right + 3, duration: step, ease: 'none' }, start);
          items.forEach(({ letter }, letterIndex) => {
            const fraction = letterIndex / Math.max(items.length - 1, 1);
            timeline.set(letter, { opacity: 1 }, start + fraction * step);
          });
        });
      }
    });
  });
  document.querySelectorAll('a,button').forEach((item) => item.addEventListener('mouseenter', () => gsap.to(brush, { scale: 1.12, duration: .2 })));
  document.querySelectorAll('a,button').forEach((item) => item.addEventListener('mouseleave', () => gsap.to(brush, { scale: 1, duration: .2 })));
  gsap.to('.hero-word', { xPercent: -3, ease: 'none', scrollTrigger: { trigger: '.hero', scrub: true, start: 'top top', end: 'bottom top' } });
  document.querySelector('#replay').addEventListener('click', () => {
    reveals.forEach((el) => { el.classList.remove('is-painted'); gsap.set(el, { clipPath: 'inset(0 100% 0 0)', visibility: 'hidden', opacity: 0 }); gsap.set(el.querySelectorAll('.paint-letter'), { opacity: 0 }); });
    gsap.set(brush, { opacity: 0 });
    brushBusyUntil = gsap.globalTimeline.time();
    started.clear(); count.textContent = `0 / ${total} layers`; gsap.set(progress, { width: 0 });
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


