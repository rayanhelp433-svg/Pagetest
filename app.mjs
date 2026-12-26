document.documentElement.classList.add('js-ready');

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
    if (window.innerWidth > 1020) setMenuOpen(false);
  }, { passive: true });
}

function initialiseTheme() {
  const root = document.documentElement;
  const storedTheme = localStorage.getItem('rayan-theme');
  const preferredTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const initialTheme = storedTheme === 'dark' || storedTheme === 'light' ? storedTheme : preferredTheme;

  function applyTheme(theme) {
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#11182a' : '#f5f2eb');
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

const workCards = [...document.querySelectorAll('.project-card')];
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

function initialiseImageFallbacks() {
  document.querySelectorAll('img[data-fallback]').forEach((image) => {
    const fallback = image.dataset.fallback;
    const showFallback = () => {
      if (!fallback || image.dataset.usingFallback === 'true') return;
      image.dataset.usingFallback = 'true';
      image.src = fallback;
    };
    image.addEventListener('error', showFallback);
    if (image.complete && image.naturalWidth === 0) showFallback();
  });
}

function initialiseFooterYear() {
  const currentYear = document.querySelector('#current-year');
  if (currentYear) currentYear.textContent = String(new Date().getFullYear());
}

function initialiseRevealAnimations() {
  const revealTargets = [
    ...document.querySelectorAll('.section-head'),
    ...document.querySelectorAll('.profile-card'),
    ...document.querySelectorAll('.principle-row'),
    ...document.querySelectorAll('.domain-card'),
    ...document.querySelectorAll('.experience-banner'),
    ...document.querySelectorAll('.project-card'),
    ...document.querySelectorAll('.kit-list article'),
    ...document.querySelectorAll('.contact-inner > *')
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
  const progress = document.querySelector('.scroll-meter span');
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

function initialisePointerEffects() {
  if (!window.matchMedia('(pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  window.addEventListener('pointermove', (event) => {
    document.documentElement.style.setProperty('--pointer-x', `${event.clientX}px`);
    document.documentElement.style.setProperty('--pointer-y', `${event.clientY}px`);
  }, { passive: true });

  const heroArt = document.querySelector('.hero-art');
  if (heroArt) {
    heroArt.addEventListener('pointermove', (event) => {
      const bounds = heroArt.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      heroArt.style.transform = `perspective(900px) rotateY(${x * 3}deg) rotateX(${y * -3}deg)`;
    });
    heroArt.addEventListener('pointerleave', () => {
      heroArt.style.transform = '';
    });
  }
}

initialiseMenu();
initialiseTheme();
initialiseSectionTracking();
initialiseWorkFilters();
initialiseImageFallbacks();
initialiseFooterYear();
initialiseRevealAnimations();
initialiseReadingProgress();
initialisePointerEffects();
