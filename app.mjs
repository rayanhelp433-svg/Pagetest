import { calculateSubnet } from './subnet.mjs';

document.documentElement.classList.add('js-ready');

const numberFormatter = new Intl.NumberFormat('fr-FR');

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#primary-nav');
const navigationLinks = [...document.querySelectorAll('#primary-nav a')];
const themeButton = document.querySelector('.theme-toggle');

function setMenuOpen(isOpen) {
  if (!menuButton || !navigation) return;
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Fermer le menu' : 'Ouvrir le menu');
  navigation.classList.toggle('is-open', isOpen);
}

function initialiseMenu() {
  if (!menuButton || !navigation) return;
  menuButton.addEventListener('click', () => {
    setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
  });
  navigationLinks.forEach((link) => link.addEventListener('click', () => setMenuOpen(false)));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setMenuOpen(false);
  });
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Node)) return;
    if (!navigation.contains(event.target) && !menuButton.contains(event.target)) setMenuOpen(false);
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 980) setMenuOpen(false);
  }, { passive: true });
}

function initialiseTheme() {
  const root = document.documentElement;
  const storedTheme = localStorage.getItem('rayan-theme');
  const preferredTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const initialTheme = storedTheme === 'dark' || storedTheme === 'light' ? storedTheme : preferredTheme;

  function applyTheme(theme) {
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0b1018' : '#f4f6f8');
    if (themeButton) {
      themeButton.setAttribute('aria-label', theme === 'dark' ? 'Activer le thème clair' : 'Activer le thème sombre');
    }
  }

  applyTheme(initialTheme);
  themeButton?.addEventListener('click', () => {
    const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    localStorage.setItem('rayan-theme', nextTheme);
  });
}

function setActiveNavigation(sectionId) {
  navigationLinks.forEach((link) => {
    const isActive = link.hash === `#${sectionId}`;
    link.classList.toggle('is-current', isActive);
    if (isActive) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function initialiseSectionTracking() {
  const sections = navigationLinks
    .map((link) => document.querySelector(link.hash))
    .filter((section) => section instanceof HTMLElement);

  if (!('IntersectionObserver' in window) || sections.length === 0) return;
  const observer = new IntersectionObserver((entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((left, right) => right.intersectionRatio - left.intersectionRatio);
    if (visible.length) setActiveNavigation(visible[0].target.id);
  }, { rootMargin: '-18% 0px -65%', threshold: [0, 0.15, 0.35] });
  sections.forEach((section) => observer.observe(section));
}

const workCards = [...document.querySelectorAll('.work-card')];
const filterButtons = [...document.querySelectorAll('.filter-button')];
const workCount = document.querySelector('.project-count');
const emptyState = document.querySelector('#work-empty');

function filterWork(category) {
  let visibleCount = 0;
  workCards.forEach((card) => {
    const isVisible = category === 'all' || card.dataset.category === category;
    card.hidden = !isVisible;
    if (isVisible) visibleCount += 1;
  });
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === category;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });
  if (emptyState) emptyState.hidden = visibleCount > 0;
  if (workCount) workCount.textContent = `${visibleCount} / ${workCards.length} fiches`;
}

function initialiseWorkFilters() {
  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      if (button.dataset.filter) filterWork(button.dataset.filter);
    });
  });
  filterWork('all');
}

const subnetForm = document.querySelector('#subnet-form');
const addressInput = document.querySelector('#ipv4-address');
const prefixInput = document.querySelector('#cidr-prefix');

function setFieldError(input, message) {
  if (!input) return;
  const errorId = input.id === 'ipv4-address' ? 'address-error' : 'prefix-error';
  const errorElement = document.getElementById(errorId);
  input.setAttribute('aria-invalid', String(Boolean(message)));
  if (errorElement) errorElement.textContent = message;
}

function clearFieldErrors() {
  setFieldError(addressInput, '');
  setFieldError(prefixInput, '');
}

function writeResult(fieldName, value) {
  const target = document.querySelector(`#result-${fieldName}`);
  if (target) target.textContent = value;
}

function updateSubnetResult(result) {
  writeResult('network', `${result.network}/${result.prefix}`);
  writeResult('mask', result.mask);
  writeResult('broadcast', result.broadcast);
  writeResult('hosts', numberFormatter.format(BigInt(result.usableHostCount)));
  writeResult('first', result.firstHost);
  writeResult('last', result.lastHost);

  const explanation = document.querySelector('#result-explanation');
  if (!explanation) return;
  const addressKind = result.isRfc1918
    ? 'L’adresse appartient à une plage privée RFC 1918.'
    : 'L’adresse ne fait pas partie des plages privées RFC 1918.';
  const hostKind = result.prefix === 31
    ? 'Préfixe /31 : les deux adresses peuvent être utilisées pour une liaison point à point.'
    : result.prefix === 32
      ? 'Préfixe /32 : une seule adresse est représentée.'
      : `${numberFormatter.format(BigInt(result.addressCount))} adresses au total dans ce sous-réseau.`;
  explanation.textContent = `${addressKind} ${hostKind}`;
}

function initialiseSubnetCalculator() {
  if (!subnetForm || !addressInput || !prefixInput) return;
  subnetForm.addEventListener('submit', (event) => {
    event.preventDefault();
    clearFieldErrors();
    const address = addressInput.value.trim();
    const prefixText = prefixInput.value.trim();
    const prefix = Number(prefixText);
    let hasError = false;

    if (!address) {
      setFieldError(addressInput, 'Saisis une adresse IPv4.');
      hasError = true;
    }
    if (!prefixText || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
      setFieldError(prefixInput, 'Choisis un préfixe entier entre 0 et 32.');
      hasError = true;
    }
    if (hasError) {
      (address ? prefixInput : addressInput).focus();
      return;
    }

    try {
      updateSubnetResult(calculateSubnet(address, prefix));
    } catch (error) {
      if (error instanceof RangeError || error instanceof TypeError) {
        setFieldError(addressInput, error.message);
        addressInput.focus();
        return;
      }
      throw error;
    }
  });
  subnetForm.requestSubmit();
}

function initialiseFooterYear() {
  const currentYear = document.querySelector('#current-year');
  if (currentYear) currentYear.textContent = String(new Date().getFullYear());
}

function initialiseRevealAnimations() {
  const revealTargets = [
    ...document.querySelectorAll('.section-heading'),
    ...document.querySelectorAll('.profile-feature'),
    ...document.querySelectorAll('.principle'),
    ...document.querySelectorAll('.pathway-card'),
    ...document.querySelectorAll('.experience-row'),
    ...document.querySelectorAll('.work-card'),
    ...document.querySelectorAll('.calculator'),
    ...document.querySelectorAll('.contact-layout > *')
  ];
  revealTargets.forEach((element, index) => {
    element.dataset.reveal = '';
    element.style.setProperty('--reveal-delay', `${(index % 4) * 70}ms`);
  });
  if (!('IntersectionObserver' in window)) {
    revealTargets.forEach((element) => element.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8%', threshold: 0.12 });
  revealTargets.forEach((element) => observer.observe(element));
}

function initialiseReadingProgress() {
  const progress = document.querySelector('.page-progress span');
  if (!progress) return;
  let framePending = false;
  const updateProgress = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? Math.min(window.scrollY / scrollable, 1) : 0;
    progress.style.transform = `scaleX(${ratio})`;
    framePending = false;
  };
  window.addEventListener('scroll', () => {
    if (!framePending) {
      framePending = true;
      window.requestAnimationFrame(updateProgress);
    }
  }, { passive: true });
  updateProgress();
}

initialiseMenu();
initialiseTheme();
initialiseSectionTracking();
initialiseWorkFilters();
initialiseSubnetCalculator();
initialiseFooterYear();
initialiseRevealAnimations();
initialiseReadingProgress();
