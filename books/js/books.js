/**
 * books.js — NIGHT SHELF Independent Online Bookstore Interactive Catalog
 *
 * Completely independent bookstore interface:
 *   - Live search by title, author, genre, or keyword
 *   - Interactive category filtering across 6 genres
 *   - Accessible Quick-View detail modal
 *   - Part D Twist: Every Buy Now action redirects in the same tab back to '/'
 *     (The Last Lighthouse 404 landing experience), with zero fake payment forms.
 */

const BOOKS_CATALOG = [
  {
    id: 'piranesi',
    title: 'Piranesi',
    author: 'Susanna Clarke',
    genre: 'Fantasy',
    price: 18.99,
    year: 2020,
    pages: 272,
    featured: true,
    cover: '/books/covers/piranesi.svg',
    shortDesc: 'A solitary scholar maps an infinite marble house whose lower halls are swept by imprisoned ocean tides.',
    synopsis: 'Piranesi lives in the House—perhaps he always has. Room after room of towering classical statues wait in silent order while tides thunder up staircases according to strict astronomical tables. Until messages scrawled across stone pavements reveal the presence of another seeker.'
  },
  {
    id: 'solaris',
    title: 'Solaris',
    author: 'Stanislaw Lem',
    genre: 'Science Fiction',
    price: 16.50,
    year: 1961,
    pages: 224,
    featured: true,
    cover: '/books/covers/solaris.svg',
    shortDesc: 'Orbital researchers confront a sentient planetary ocean that materializes silent echoes of human memory.',
    synopsis: 'Arriving aboard a hovering research station above the rust-blue currents of Solaris, psychologist Kris Kelvin expects routine scientific deadlock. Instead, he discovers a crew undone by physical manifestations drawn straight from their deepest buried grief.'
  },
  {
    id: 'shadow-of-the-wind',
    title: 'The Shadow of the Wind',
    author: 'Carlos Ruiz Zafon',
    genre: 'Mystery',
    price: 19.50,
    year: 2001,
    pages: 487,
    featured: true,
    cover: '/books/covers/shadow-of-the-wind.svg',
    shortDesc: 'A bookseller’s son discovers one cursed novel inside Barcelona’s secret Cemetery of Forgotten Books.',
    synopsis: 'Led through dawn fog by his father to an impossible hidden archive in post-war Barcelona, young Daniel Sempere chooses a single book—unaware that a scarred stranger has been burning every surviving copy across Europe.'
  },
  {
    id: 'house-of-leaves',
    title: 'House of Leaves',
    author: 'Mark Z. Danielewski',
    genre: 'Horror',
    price: 24.00,
    year: 2000,
    pages: 736,
    featured: true,
    cover: '/books/covers/house-of-leaves.svg',
    shortDesc: 'An impossible Virginia home measures fractions of an inch larger on the inside than on the outside.',
    synopsis: 'Beneath layers of lost film criticism and footnotes, a family’s ordinary house opens onto an unlit hallway of impossible scale. As rooms expand beyond physical architecture, the manuscript itself mirrors the labyrinth.'
  },
  {
    id: 'dorian-gray',
    title: 'The Picture of Dorian Gray',
    author: 'Oscar Wilde',
    genre: 'Classics',
    price: 14.50,
    year: 1890,
    pages: 254,
    featured: false,
    cover: '/books/covers/dorian-gray.svg',
    shortDesc: 'A gilded London portrait absorbs every mark of age and corruption while its subject remains untouched.',
    synopsis: 'Dazzled by eternal youth painted onto canvas by Basil Hallward, Dorian Gray trades his conscience for timeless grace—watching hidden brushstrokes chronicle every cruel secret behind locked attic doors.'
  },
  {
    id: 'remains-of-the-day',
    title: 'The Remains of the Day',
    author: 'Kazuo Ishiguro',
    genre: 'Fiction',
    price: 17.00,
    year: 1989,
    pages: 258,
    featured: false,
    cover: '/books/covers/remains-of-the-day.svg',
    shortDesc: 'An English butler crosses post-war country estates reckoning with quiet devotion and unspoken regret.',
    synopsis: 'During a luminous 1956 motoring journey across western England, Darlington Hall’s head butler Stevens pauses to re-examine decades of meticulous duty, political compromise, and the love he never permitted himself to voice.'
  },
  {
    id: 'then-there-were-none',
    title: 'And Then There Were None',
    author: 'Agatha Christie',
    genre: 'Mystery',
    price: 15.25,
    year: 1939,
    pages: 272,
    featured: false,
    cover: '/books/covers/then-there-were-none.svg',
    shortDesc: 'Ten cut-off strangers arrive on an isolated Devon island mansion where nobody leaves.',
    synopsis: 'Summoned by an elusive host to Soldier Island during a rising Atlantic squall, ten guests find no boats waiting—only an ominous nursery rhyme framed above the mantel and dwindling porcelain figurines.'
  },
  {
    id: 'dune',
    title: 'Dune',
    author: 'Frank Herbert',
    genre: 'Science Fiction',
    price: 21.00,
    year: 1965,
    pages: 688,
    featured: false,
    cover: '/books/covers/dune.svg',
    shortDesc: 'Ecology, prophecy, and imperial betrayal collide across the unforgiving dunes of Arrakis.',
    synopsis: 'When House Atreides assumes stewardship of desert planet Arrakis, young Paul Atreides must survive treacherous feudal ambition and learn the austere discipline of the Fremen riders beneath twin desert moons.'
  },
  {
    id: 'wizard-of-earthsea',
    title: 'A Wizard of Earthsea',
    author: 'Ursula K. Le Guin',
    genre: 'Fantasy',
    price: 15.99,
    year: 1968,
    pages: 205,
    featured: false,
    cover: '/books/covers/wizard-of-earthsea.svg',
    shortDesc: 'A gifted young mage sails across misty archipelagos hunting the shadow he himself loosed into the world.',
    synopsis: 'Driven by pride at the School of Roke, young Sparrowhawk fractures the balance between light and dark, unleashing a nameless shadow creature he must cross the Open Sea to confront on equal terms.'
  },
  {
    id: 'frankenstein',
    title: 'Frankenstein',
    author: 'Mary Shelley',
    genre: 'Classics',
    price: 13.99,
    year: 1818,
    pages: 280,
    featured: false,
    cover: '/books/covers/frankenstein.svg',
    shortDesc: 'Obsessed scientific ambition gives pulse to tragic solitude stretching from Geneva to Arctic pack ice.',
    synopsis: 'Recounted amidst the crushing silence of northern polar sea ice, Victor Frankenstein’s confession traces the fateful storm-lit night his creation opened pale eyes—and the inescapable pursuit that bound maker to outcast.'
  },
  {
    id: 'hill-house',
    title: 'The Haunting of Hill House',
    author: 'Shirley Jackson',
    genre: 'Horror',
    price: 16.00,
    year: 1959,
    pages: 246,
    featured: false,
    cover: '/books/covers/hill-house.svg',
    shortDesc: 'Four researchers spend one summer inside a manor built slightly off true plumb.',
    synopsis: 'Hill House stood for eighty years against cold hills, not quite sane in its angles. Invited to observe acoustic anomalies, Eleanor Vance feels every off-kilter hallway learning her footsteps.'
  },
  {
    id: 'pachinko',
    title: 'Pachinko',
    author: 'Min Jin Lee',
    genre: 'Fiction',
    price: 19.00,
    year: 2017,
    pages: 490,
    featured: false,
    cover: '/books/covers/pachinko.svg',
    shortDesc: 'Four generations of a Korean family endure displacement, resilience, and quiet triumph across twentieth-century Japan.',
    synopsis: 'Beginning in early twentieth-century Yeongdo beside cold fishing docks, young Sunja makes a fateful choice that carries her descendants across Osaka’s bustling markets in an epic saga of sacrifice and endurance.'
  }
];

const LIGHTHOUSE_ENTRY_ROUTE = '/beyond-the-map';
let isDispatchingToLighthouse = false;

function resetDispatchOverlay() {
  isDispatchingToLighthouse = false;
  const overlay = document.getElementById('dispatchOverlay');
  if (overlay) {
    overlay.classList.remove('is-active', 'is-lost');
    overlay.hidden = true;
  }
}

function navigateToLighthouseHorror(book) {
  if (isDispatchingToLighthouse) return;
  isDispatchingToLighthouse = true;

  const overlay = document.getElementById('dispatchOverlay');
  const codeEl = document.getElementById('dispatchCode');
  const titleEl = document.getElementById('dispatchTitle');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!overlay || reducedMotion) {
    // Immediate same-tab navigation into the 404 Lighthouse route
    window.location.assign(LIGHTHOUSE_ENTRY_ROUTE);
    return;
  }

  overlay.hidden = false;
  if (codeEl) codeEl.textContent = `DISPATCHING // ${(book?.title || 'EDITION').toUpperCase()}`;
  if (titleEl) titleEl.textContent = 'The sea is taking your order somewhere unexpected...';
  overlay.classList.remove('is-lost');
  requestAnimationFrame(() => {
    overlay.classList.add('is-active');
  });

  setTimeout(() => {
    overlay.classList.add('is-lost');
    if (codeEl) codeEl.textContent = 'ERROR 404 // SIGNAL UNMAPPED';
    if (titleEl) titleEl.textContent = 'You were never meant to find this shore.';
  }, 170);

  setTimeout(() => {
    window.location.assign(LIGHTHOUSE_ENTRY_ROUTE);
  }, 410);
}

window.addEventListener('pageshow', resetDispatchOverlay);

class NightShelfStore {
  constructor() {
    this.activeCategory = 'All';
    this.searchQuery = '';
    this.lastTriggerEl = null;
    this.currentModalBook = null;

    this.featuredGrid = document.getElementById('featuredGrid');
    this.catalogGrid = document.getElementById('catalogGrid');
    this.catalogCount = document.getElementById('catalogCount');
    this.emptyState = document.getElementById('emptyState');
    this.searchInput = document.getElementById('bookSearchInput');
    this.clearSearchBtn = document.getElementById('clearSearchBtn');
    this.mobileMenuBtn = document.getElementById('mobileMenuBtn');
    this.mobileNav = document.getElementById('nsMobileNav');
    this.mobileNavLinks = Array.from(document.querySelectorAll('.ns-mobile-nav__link'));
    this.categoryButtons = Array.from(document.querySelectorAll('.ns-cat-pill'));
    this.footerCategoryLinks = Array.from(document.querySelectorAll('[data-footer-cat]'));
    this.resetFiltersBtn = document.getElementById('resetFiltersBtn');

    this.modalBackdrop = document.getElementById('bookModal');
    this.modalCloseBtn = document.getElementById('modalCloseBtn');
    this.modalCancelBtn = document.getElementById('modalCancelBtn');
    this.modalBuyBtn = document.getElementById('modalBuyBtn');
    this.modalCover = document.getElementById('modalCover');
    this.modalGenre = document.getElementById('modalGenre');
    this.modalTitle = document.getElementById('modalBookTitle');
    this.modalAuthor = document.getElementById('modalAuthor');
    this.modalPrice = document.getElementById('modalPrice');
    this.modalSynopsis = document.getElementById('modalSynopsis');
    this.modalPages = document.getElementById('modalPages');
    this.modalYear = document.getElementById('modalYear');

    this.init();
  }

  init() {
    this.renderFeatured();
    this.renderCatalog();
    this.bindEvents();
  }

  createBookCardElement(book) {
    const card = document.createElement('article');
    card.className = 'ns-card';
    card.dataset.bookId = book.id;

    const media = document.createElement('div');
    media.className = 'ns-card__media';
    const img = document.createElement('img');
    img.src = book.cover;
    img.alt = `${book.title} by ${book.author}`;
    img.className = 'ns-card__cover';
    img.loading = 'lazy';
    media.appendChild(img);

    const body = document.createElement('div');
    body.className = 'ns-card__body';

    const metaRow = document.createElement('div');
    metaRow.className = 'ns-card__meta-row';
    const genrePill = document.createElement('span');
    genrePill.className = 'ns-genre-pill';
    genrePill.textContent = book.genre;
    const price = document.createElement('span');
    price.className = 'ns-card__price';
    price.textContent = `$${book.price.toFixed(2)}`;
    metaRow.append(genrePill, price);

    const title = document.createElement('h3');
    title.className = 'ns-card__title';
    title.textContent = book.title;

    const author = document.createElement('p');
    author.className = 'ns-card__author';
    author.textContent = book.author;

    const desc = document.createElement('p');
    desc.className = 'ns-card__desc';
    desc.textContent = book.shortDesc;

    const actions = document.createElement('div');
    actions.className = 'ns-card__actions';

    const buyBtn = document.createElement('button');
    buyBtn.type = 'button';
    buyBtn.className = 'ns-btn ns-btn--primary ns-btn--card-buy ns-buy-btn';
    buyBtn.textContent = 'Buy Now';
    buyBtn.setAttribute('aria-label', `Buy Now: ${book.title} by ${book.author}`);
    buyBtn.addEventListener('click', () => navigateToLighthouseHorror(book));

    const detailsBtn = document.createElement('button');
    detailsBtn.type = 'button';
    detailsBtn.className = 'ns-btn ns-btn--ghost ns-btn--details';
    detailsBtn.textContent = 'Details';
    detailsBtn.setAttribute('aria-label', `Quick view details for ${book.title}`);
    detailsBtn.addEventListener('click', (e) => this.openModal(book, e.currentTarget));

    actions.append(buyBtn, detailsBtn);
    body.append(metaRow, title, author, desc, actions);
    card.append(media, body);
    return card;
  }

  renderFeatured() {
    if (!this.featuredGrid) return;
    this.featuredGrid.replaceChildren();
    BOOKS_CATALOG.filter((b) => b.featured).forEach((book) => {
      this.featuredGrid.appendChild(this.createBookCardElement(book));
    });
  }

  getFilteredBooks() {
    const q = this.searchQuery.trim().toLowerCase();
    return BOOKS_CATALOG.filter((book) => {
      const catMatch = this.activeCategory === 'All' || book.genre === this.activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.genre.toLowerCase().includes(q) ||
        book.shortDesc.toLowerCase().includes(q)
      );
    });
  }

  renderCatalog() {
    if (!this.catalogGrid) return;
    const matches = this.getFilteredBooks();
    this.catalogGrid.replaceChildren();

    matches.forEach((book) => {
      this.catalogGrid.appendChild(this.createBookCardElement(book));
    });

    if (this.catalogCount) {
      this.catalogCount.textContent = `Showing ${matches.length} of ${BOOKS_CATALOG.length} titles`;
    }
    if (this.emptyState) {
      this.emptyState.hidden = matches.length > 0;
    }
  }

  setCategory(category) {
    this.activeCategory = category;
    this.categoryButtons.forEach((btn) => {
      const active = btn.dataset.category === category;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    this.renderCatalog();
  }

  openModal(book, triggerEl) {
    if (!this.modalBackdrop) return;
    this.lastTriggerEl = triggerEl || document.activeElement;
    this.currentModalBook = book;

    if (this.modalCover) {
      this.modalCover.src = book.cover;
      this.modalCover.alt = `Cover illustration for ${book.title}`;
    }
    if (this.modalGenre) this.modalGenre.textContent = book.genre;
    if (this.modalTitle) this.modalTitle.textContent = book.title;
    if (this.modalAuthor) this.modalAuthor.textContent = `by ${book.author}`;
    if (this.modalPrice) this.modalPrice.textContent = `$${book.price.toFixed(2)}`;
    if (this.modalSynopsis) this.modalSynopsis.textContent = book.synopsis;
    if (this.modalPages) this.modalPages.textContent = `${book.pages} pages`;
    if (this.modalYear) this.modalYear.textContent = String(book.year);

    this.modalBackdrop.classList.add('is-open');
    this.modalBackdrop.setAttribute('aria-hidden', 'false');
    if (this.modalCloseBtn) this.modalCloseBtn.focus();
  }

  setMobileNavOpen(isOpen) {
    if (!this.mobileNav || !this.mobileMenuBtn) return;
    const open = Boolean(isOpen);
    this.mobileNav.hidden = !open;
    this.mobileNav.classList.toggle('is-open', open);
    this.mobileMenuBtn.classList.toggle('is-open', open);
    this.mobileMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  closeModal() {
    if (!this.modalBackdrop) return;
    this.modalBackdrop.classList.remove('is-open');
    this.modalBackdrop.setAttribute('aria-hidden', 'true');
    if (this.lastTriggerEl && typeof this.lastTriggerEl.focus === 'function') {
      this.lastTriggerEl.focus();
    }
  }

  bindEvents() {
    if (this.mobileMenuBtn && this.mobileNav) {
      this.mobileMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextOpen = this.mobileNav.hidden;
        this.setMobileNavOpen(nextOpen);
      });

      this.mobileNavLinks.forEach((link) => {
        link.addEventListener('click', () => this.setMobileNavOpen(false));
      });

      document.addEventListener('click', (e) => {
        if (
          !this.mobileNav.hidden &&
          !this.mobileNav.contains(e.target) &&
          !this.mobileMenuBtn.contains(e.target)
        ) {
          this.setMobileNavOpen(false);
        }
      });

      window.addEventListener('resize', () => {
        if (window.innerWidth > 820 && !this.mobileNav.hidden) {
          this.setMobileNavOpen(false);
        }
      });
    }

    this.categoryButtons.forEach((btn) => {
      btn.addEventListener('click', () => this.setCategory(btn.dataset.category || 'All'));
    });

    this.footerCategoryLinks.forEach((link) => {
      link.addEventListener('click', () => {
        this.setCategory(link.dataset.footerCat || 'All');
      });
    });

    if (this.searchInput) {
      this.searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value;
        if (this.clearSearchBtn) {
          this.clearSearchBtn.hidden = !this.searchQuery.length;
        }
        this.renderCatalog();
      });
    }

    if (this.clearSearchBtn) {
      this.clearSearchBtn.addEventListener('click', () => {
        this.searchQuery = '';
        if (this.searchInput) {
          this.searchInput.value = '';
          this.searchInput.focus();
        }
        this.clearSearchBtn.hidden = true;
        this.renderCatalog();
      });
    }

    if (this.resetFiltersBtn) {
      this.resetFiltersBtn.addEventListener('click', () => {
        this.searchQuery = '';
        if (this.searchInput) this.searchInput.value = '';
        if (this.clearSearchBtn) this.clearSearchBtn.hidden = true;
        this.setCategory('All');
      });
    }

    if (this.modalCloseBtn) this.modalCloseBtn.addEventListener('click', () => this.closeModal());
    if (this.modalCancelBtn) this.modalCancelBtn.addEventListener('click', () => this.closeModal());
    if (this.modalBuyBtn) this.modalBuyBtn.addEventListener('click', () => navigateToLighthouseHorror(this.currentModalBook));

    if (this.modalBackdrop) {
      this.modalBackdrop.addEventListener('click', (e) => {
        if (e.target === this.modalBackdrop) this.closeModal();
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.modalBackdrop?.classList.contains('is-open')) {
          this.closeModal();
        } else if (this.mobileNav && !this.mobileNav.hidden) {
          this.setMobileNavOpen(false);
          this.mobileMenuBtn?.focus();
        }
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new NightShelfStore();
});
