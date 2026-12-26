import { calculateSubnet } from './subnet.mjs';

const selectors = {
  menuButton: '.menu-toggle',
  navigation: '#primary-nav',
  navLinks: '#primary-nav a',
  workCards: '.work-card',
  filters: '.filter-button',
  count: '.project-count',
  emptyState: '#work-empty',
  subnetForm: '#subnet-form',
  address: '#ipv4-address',
  prefix: '#cidr-prefix',
  year: '#current-year'
};

const resultFields = {
  network: '#result-network',
  mask: '#result-mask',
  broadcast: '#result-broadcast',
  hosts: '#result-hosts',
  first: '#result-first',
  last: '#result-last'
};

const numberFormatter = new Intl.NumberFormat('fr-FR');
const menuButton = document.querySelector(selectors.menuButton);
const navigation = document.querySelector(selectors.navigation);
const navigationLinks = [...document.querySelectorAll(selectors.navLinks)];
const workCards = [...document.querySelectorAll(selectors.workCards)];
const filterButtons = [...document.querySelectorAll(selectors.filters)];
const workCount = document.querySelector(selectors.count);
const emptyState = document.querySelector(selectors.emptyState);
const subnetForm = document.querySelector(selectors.subnetForm);
const addressInput = document.querySelector(selectors.address);
const prefixInput = document.querySelector(selectors.prefix);
const currentYear = document.querySelector(selectors.year);

function setMenuOpen(isOpen) {
  if (!menuButton || !navigation) {
    return;
  }

  menuButton.setAttribute('aria-expanded', String(isOpen));
  navigation.classList.toggle('is-open', isOpen);
}

function initialiseMenu() {
  if (!menuButton || !navigation) {
    return;
  }

  menuButton.addEventListener('click', () => {
    const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
    setMenuOpen(!isOpen);
  });

  navigationLinks.forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setMenuOpen(false);
      menuButton.focus();
    }
  });

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Node)) {
      return;
    }

    if (!navigation.contains(target) && !menuButton.contains(target)) {
      setMenuOpen(false);
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 740) {
      setMenuOpen(false);
    }
  }, { passive: true });
}

function setActiveNavigation(sectionId) {
  navigationLinks.forEach((link) => {
    const isActive = link.hash === `#${sectionId}`;
    if (isActive) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
    link.classList.toggle('is-current', isActive);
  });
}

function initialiseSectionTracking() {
  const sections = navigationLinks
    .map((link) => document.querySelector(link.hash))
    .filter((section) => section instanceof HTMLElement);

  if (!('IntersectionObserver' in window) || sections.length === 0) {
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    const visibleEntries = entries
      .filter((entry) => entry.isIntersecting)
      .sort((left, right) => right.intersectionRatio - left.intersectionRatio);

    if (visibleEntries.length > 0) {
      setActiveNavigation(visibleEntries[0].target.id);
    }
  }, {
    rootMargin: '-20% 0px -65% 0px',
    threshold: [0, 0.15, 0.35, 0.6]
  });

  sections.forEach((section) => observer.observe(section));
}

function updateProjectCount(visibleCount, totalCount) {
  if (!workCount) {
    return;
  }

  workCount.textContent = `${visibleCount} / ${totalCount} fiches`;
}

function filterWork(category) {
  let visibleCount = 0;

  workCards.forEach((card) => {
    const isVisible = category === 'all' || card.dataset.category === category;
    card.hidden = !isVisible;
    if (isVisible) {
      visibleCount += 1;
    }
  });

  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === category;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });

  if (emptyState) {
    emptyState.hidden = visibleCount > 0;
  }

  updateProjectCount(visibleCount, workCards.length);
}

function initialiseWorkFilters() {
  if (filterButtons.length === 0 || workCards.length === 0) {
    return;
  }

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const { filter } = button.dataset;
      if (filter) {
        filterWork(filter);
      }
    });
  });

  filterWork('all');
}

function setFieldError(input, message) {
  if (!input) {
    return;
  }

  const errorId = input.id === 'ipv4-address' ? 'address-error' : 'prefix-error';
  const errorElement = document.getElementById(errorId);

  input.setAttribute('aria-invalid', String(Boolean(message)));
  if (errorElement) {
    errorElement.textContent = message;
  }
}

function clearFieldErrors() {
  setFieldError(addressInput, '');
  setFieldError(prefixInput, '');
}

function writeResult(fieldName, value) {
  const target = document.querySelector(resultFields[fieldName]);
  if (target) {
    target.textContent = value;
  }
}

function updateSubnetResult(result) {
  writeResult('network', `${result.network}/${result.prefix}`);
  writeResult('mask', result.mask);
  writeResult('broadcast', result.broadcast);
  writeResult('hosts', numberFormatter.format(BigInt(result.usableHostCount)));
  writeResult('first', result.firstHost);
  writeResult('last', result.lastHost);

  const explanation = document.querySelector('#result-explanation');
  if (!explanation) {
    return;
  }

  const addressKind = result.isRfc1918
    ? 'L’adresse saisie appartient à une plage privée RFC 1918.'
    : 'L’adresse saisie ne fait pas partie des plages privées RFC 1918.';
  const hostKind = result.prefix === 31
    ? 'Le préfixe /31 est présenté ici selon son usage point à point.'
    : result.prefix === 32
      ? 'Le préfixe /32 représente une seule adresse.'
      : `${numberFormatter.format(BigInt(result.addressCount))} adresses au total dans le sous-réseau.`;

  explanation.textContent = `${addressKind} ${hostKind}`;
}

function initialiseSubnetCalculator() {
  if (!subnetForm || !addressInput || !prefixInput) {
    return;
  }

  subnetForm.addEventListener('submit', (event) => {
    event.preventDefault();
    clearFieldErrors();

    const address = addressInput.value.trim();
    const prefix = Number(prefixInput.value);
    let hasError = false;

    if (!address) {
      setFieldError(addressInput, 'Saisis une adresse IPv4.');
      hasError = true;
    }

    if (prefixInput.value.trim() === '' || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
      setFieldError(prefixInput, 'Choisis un préfixe entier entre 0 et 32.');
      hasError = true;
    }

    if (hasError) {
      (address ? prefixInput : addressInput).focus();
      return;
    }

    try {
      const result = calculateSubnet(address, prefix);
      updateSubnetResult(result);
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
  if (currentYear) {
    currentYear.textContent = String(new Date().getFullYear());
  }
}

initialiseMenu();
initialiseSectionTracking();
initialiseWorkFilters();
initialiseSubnetCalculator();
initialiseFooterYear();
