import { calculateSubnet } from './subnet.mjs';

const navToggle = document.querySelector('.nav-toggle');
const navigation = document.querySelector('.nav');
const navLinks = [...document.querySelectorAll('.nav a')];

function setMenu(open) {
  navToggle?.setAttribute('aria-expanded', String(open));
  navToggle?.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  navigation?.classList.toggle('is-open', open);
}

navToggle?.addEventListener('click', () => {
  setMenu(navToggle.getAttribute('aria-expanded') !== 'true');
});
navLinks.forEach((link) => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setMenu(false);
});
window.addEventListener('resize', () => {
  if (window.innerWidth > 1020) setMenu(false);
}, { passive: true });

const sections = navLinks
  .map((link) => document.querySelector(link.hash))
  .filter((section) => section instanceof HTMLElement);

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];
    if (!visible) return;
    navLinks.forEach((link) => {
      const active = link.hash === `#${visible.target.id}`;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-20% 0px -65%', threshold: [0.1, 0.25] });
  sections.forEach((section) => observer.observe(section));
}

const subnetForm = document.querySelector('#subnet-form');
const ipv4Input = document.querySelector('#ipv4');
const prefixInput = document.querySelector('#prefix');
const prefixOutput = document.querySelector('#prefix-output');
const errorElement = document.querySelector('#subnet-error');

function renderSubnet() {
  if (!ipv4Input || !prefixInput) return;
  prefixOutput.textContent = `/${prefixInput.value}`;
  errorElement.textContent = '';

  try {
    const result = calculateSubnet(ipv4Input.value, Number(prefixInput.value));
    document.querySelector('#network').textContent = result.network;
    document.querySelector('#mask').textContent = result.mask;
    document.querySelector('#broadcast').textContent = result.broadcast;
    document.querySelector('#hosts').textContent = `${result.firstHost} — ${result.lastHost}`;
    document.querySelector('#count').textContent = result.addressCount;
    document.querySelector('#usable').textContent = result.usableHostCount;
  } catch (error) {
    errorElement.textContent = error instanceof Error ? error.message : 'Adresse invalide.';
    ['#network', '#mask', '#broadcast', '#hosts', '#count', '#usable'].forEach((selector) => {
      const element = document.querySelector(selector);
      if (element) element.textContent = '—';
    });
  }
}

prefixInput?.addEventListener('input', renderSubnet);
subnetForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  renderSubnet();
});

renderSubnet();
