/* =========================================================
 * Memos UX Enhancements (Mobile Search, Nav & Collapsible Pins)
 * Paste into /setting#system -> Additional script
 * ========================================================= */
(() => {
  // Clean up any prior instance (App.tsx re-runs scripts on Settings save)
  if (typeof window.__memosUxCleanup === "function") {
    try {
      window.__memosUxCleanup();
    } catch (_) {}
  }

  const STORAGE_KEY_PINNED = "memos_ux_pinned_collapsed";
  const MOBILE_MD_BREAKPOINT = 768;

  const ICONS = {
    bookmark:
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>',
    chevron:
      '<svg class="mux-pinned-chevron" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    search:
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    close:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    home:
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/></svg>',
    explore:
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>',
    plus:
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
    sliders:
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/></svg>',
    menu:
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>',
    arrowUp:
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>',
  };

  // --- Route & Filter Helpers (matches MemoFilterContext.tsx) ---
  const isAuthRoute = (p) => /^\/auth(\/|$)/.test(p);
  const isSearchableRoute = (p) =>
    p === "/" || p === "/explore" || p === "/archived" || /^\/u\/[^/]+/.test(p);
  const isPinnedCollapsibleRoute = (p) => p === "/" || /^\/u\/[^/]+/.test(p);

  function parseFilterQuery(query) {
    if (!query) return [];
    return query
      .split(",")
      .filter(Boolean)
      .map((part) => {
        const idx = part.indexOf(":");
        if (idx === -1) return { factor: part, value: "" };
        const factor = part.slice(0, idx);
        let value = part.slice(idx + 1);
        try {
          value = decodeURIComponent(value);
        } catch (_) {}
        return { factor, value };
      });
  }

  function stringifyFilters(filters) {
    return filters.map((f) => `${f.factor}:${encodeURIComponent(f.value)}`).join(",");
  }

  function getUrlFilters() {
    const params = new URLSearchParams(window.location.search);
    return parseFilterQuery(params.get("filter"));
  }

  function hasPinnedUrlFilter() {
    return getUrlFilters().some((f) => f.factor === "pinned");
  }

  const origPushState = window.history.pushState;
  const origReplaceState = window.history.replaceState;

  function applyUrlFilters(nextFilters) {
    const url = new URL(window.location.href);
    const serialized = stringifyFilters(nextFilters);
    if (serialized) {
      url.searchParams.set("filter", serialized);
    } else {
      url.searchParams.delete("filter");
    }
    const nextRelative = url.pathname + url.search + url.hash;
    const prevState =
      window.history.state && typeof window.history.state === "object"
        ? window.history.state
        : {};
    const nextState = {
      ...prevState,
      key: Math.random().toString(36).slice(2, 10),
    };
    origReplaceState.call(window.history, nextState, "", nextRelative);
    window.dispatchEvent(new PopStateEvent("popstate", { state: nextState }));
    scheduleSync();
  }

  function navigateSpa(targetPath) {
    if (window.location.pathname === targetPath && !window.location.search) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const prevState =
      window.history.state && typeof window.history.state === "object"
        ? window.history.state
        : {};
    const nextIdx = typeof prevState.idx === "number" ? prevState.idx + 1 : 0;
    const nextState = {
      usr: null,
      key: Math.random().toString(36).slice(2, 10),
      idx: nextIdx,
    };
    origPushState.call(window.history, nextState, "", targetPath);
    window.dispatchEvent(new PopStateEvent("popstate", { state: nextState }));
    window.scrollTo({ top: 0, behavior: "auto" });
    scheduleSync();
  }

  // Default: collapsed (true) so latest memos appear immediately
  function isPinnedCollapsed() {
    try {
      const val = window.localStorage.getItem(STORAGE_KEY_PINNED);
      return val === null ? true : val === "1";
    } catch (_) {
      return true;
    }
  }

  function setPinnedCollapsed(collapsed) {
    try {
      window.localStorage.setItem(STORAGE_KEY_PINNED, collapsed ? "1" : "0");
    } catch (_) {}
  }

  function isEditableElement(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    if (el.isContentEditable) return true;
    return Boolean(el.closest && el.closest('[contenteditable="true"], .cm-content'));
  }

  function hasOpenOverlay() {
    const candidates = document.querySelectorAll(
      '[data-slot="sheet-content"], [data-slot="dialog-content"], [role="dialog"]'
    );
    for (const el of candidates) {
      if (el.hidden || el.hasAttribute("data-closed") || el.getAttribute("aria-hidden") === "true") {
        continue;
      }
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") {
        continue;
      }
      return true;
    }
    return false;
  }

  function isPinnedArticle(article) {
    const header = article.firstElementChild;
    if (!header) return false;
    return Boolean(
      header.querySelector("svg.lucide-bookmark, svg[class*='lucide-bookmark']") ||
        header.querySelector('svg.text-primary path[d*="m19 21-7-4-7 4"]')
    );
  }

  // Handles both standalone <article> and comment-preview wrapper (<div class="w-full mb-2">)
  function getCardRoot(article) {
    const parent = article.parentElement;
    if (
      parent &&
      parent.tagName === "DIV" &&
      parent.firstElementChild === article &&
      article.classList.contains("rounded-b-none") &&
      parent.classList.contains("w-full") &&
      !parent.classList.contains("flex-col")
    ) {
      return parent;
    }
    return article;
  }

  function getMobileHeader() {
    return document.querySelector("main div.sticky.top-0.backdrop-blur-lg");
  }

  // --- Feature 1: Collapsible Pinned Section ---
  let lastAutoScrollKey = "";

  function clearPinnedMarks() {
    document.querySelectorAll("[data-mux-pinned-hidden]").forEach((el) => {
      el.removeAttribute("data-mux-pinned-hidden");
    });
    document.querySelectorAll("[data-mux-pinned-tile-hidden]").forEach((el) => {
      el.removeAttribute("data-mux-pinned-tile-hidden");
    });
    document.querySelectorAll("[data-mux-pinned-card]").forEach((el) => {
      el.removeAttribute("data-mux-pinned-card");
    });
    document.querySelectorAll("[data-mux-pinned-last]").forEach((el) => {
      el.removeAttribute("data-mux-pinned-last");
    });
  }

  function removePinnedBars() {
    document.querySelectorAll('[data-mux="pinned-bar"]').forEach((el) => el.remove());
  }

  function createPinnedBar() {
    const wrap = document.createElement("div");
    wrap.className = "mux-pinned-bar-wrap";
    wrap.setAttribute("data-mux", "pinned-bar");

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mux-pinned-bar";
    btn.innerHTML =
      `<span class="mux-pinned-left">${ICONS.bookmark}<span class="mux-pinned-title">Pinned</span><span class="mux-pinned-count">0</span></span>` +
      `<span class="mux-pinned-right"><span class="mux-pinned-hint">Show</span>${ICONS.chevron}</span>`;

    btn.addEventListener("click", () => {
      const next = !isPinnedCollapsed();
      setPinnedCollapsed(next);
      syncPinnedSection();
      if (next) {
        requestAnimationFrame(() => {
          window.dispatchEvent(new Event("scroll"));
        });
      }
    });

    wrap.appendChild(btn);
    return wrap;
  }

  function syncPinnedSection() {
    const pathname = window.location.pathname;
    if (!isPinnedCollapsibleRoute(pathname)) {
      removePinnedBars();
      clearPinnedMarks();
      return;
    }

    const mainEl = document.querySelector("main");
    if (!mainEl) return;

    const articles = Array.from(mainEl.querySelectorAll("article"));
    const pinnedEntries = [];
    const pinnedRootSet = new Set();

    for (const article of articles) {
      if (!isPinnedArticle(article)) continue;
      const root = getCardRoot(article);
      if (pinnedRootSet.has(root)) continue;
      pinnedRootSet.add(root);
      const tile =
        root.parentElement &&
        root.parentElement.classList.contains("absolute") &&
        root.parentElement.parentElement &&
        root.parentElement.parentElement.classList.contains("relative")
          ? root.parentElement
          : null;
      pinnedEntries.push({ root, tile });
    }

    // Clear stale marks on unpinned cards
    document
      .querySelectorAll("[data-mux-pinned-hidden], [data-mux-pinned-card], [data-mux-pinned-last]")
      .forEach((el) => {
        if (!pinnedRootSet.has(el)) {
          el.removeAttribute("data-mux-pinned-hidden");
          el.removeAttribute("data-mux-pinned-card");
          el.removeAttribute("data-mux-pinned-last");
        }
      });
    const activeTileSet = new Set(pinnedEntries.map((e) => e.tile).filter(Boolean));
    document.querySelectorAll("[data-mux-pinned-tile-hidden]").forEach((el) => {
      if (!activeTileSet.has(el)) {
        el.removeAttribute("data-mux-pinned-tile-hidden");
      }
    });

    if (pinnedEntries.length === 0) {
      removePinnedBars();
      return;
    }

    const first = pinnedEntries[0];
    const isGrid = Boolean(first.tile);
    const anchor = isGrid ? first.tile.parentElement : first.root;
    const hostParent = anchor ? anchor.parentElement : null;
    if (!hostParent) return;

    const forceExpanded = hasPinnedUrlFilter();
    const collapsed = forceExpanded ? false : isPinnedCollapsed();

    for (let i = 0; i < pinnedEntries.length; i++) {
      const { root, tile } = pinnedEntries[i];
      if (collapsed) {
        if (root.getAttribute("data-mux-pinned-hidden") !== "1") {
          root.setAttribute("data-mux-pinned-hidden", "1");
        }
        root.removeAttribute("data-mux-pinned-card");
        root.removeAttribute("data-mux-pinned-last");
        if (tile && tile.getAttribute("data-mux-pinned-tile-hidden") !== "1") {
          tile.setAttribute("data-mux-pinned-tile-hidden", "1");
        }
      } else {
        root.removeAttribute("data-mux-pinned-hidden");
        if (root.getAttribute("data-mux-pinned-card") !== "1") {
          root.setAttribute("data-mux-pinned-card", "1");
        }
        if (!isGrid && i === pinnedEntries.length - 1) {
          root.setAttribute("data-mux-pinned-last", "1");
        } else {
          root.removeAttribute("data-mux-pinned-last");
        }
        if (tile) {
          tile.removeAttribute("data-mux-pinned-tile-hidden");
        }
      }
    }

    const existingBars = Array.from(document.querySelectorAll('[data-mux="pinned-bar"]'));
    const bar = existingBars[0] || createPinnedBar();
    for (let i = 1; i < existingBars.length; i++) {
      existingBars[i].remove();
    }

    if (bar.parentElement !== hostParent || bar.nextSibling !== anchor) {
      hostParent.insertBefore(bar, anchor);
    }

    const btn = bar.querySelector(".mux-pinned-bar");
    const countEl = bar.querySelector(".mux-pinned-count");
    const hintEl = bar.querySelector(".mux-pinned-hint");
    if (btn) {
      btn.setAttribute("aria-expanded", collapsed ? "false" : "true");
      btn.setAttribute("data-collapsed", collapsed ? "1" : "0");
    }
    if (countEl && countEl.textContent !== String(pinnedEntries.length)) {
      countEl.textContent = String(pinnedEntries.length);
    }
    if (hintEl) {
      const nextHint = forceExpanded ? "Filtered" : collapsed ? "Show" : "Hide";
      if (hintEl.textContent !== nextHint) hintEl.textContent = nextHint;
    }

    // Trigger infinite scroll if collapsing shortened the page
    const autoKey = `${pathname}|${window.location.search}|${pinnedEntries.length}|${collapsed}`;
    if (collapsed && autoKey !== lastAutoScrollKey) {
      lastAutoScrollKey = autoKey;
      requestAnimationFrame(() => {
        window.dispatchEvent(new Event("scroll"));
      });
    }
  }

  // --- Feature 2: Visible Sticky Mobile Search Bar ---
  function createMobileSearchBar() {
    const wrap = document.createElement("div");
    wrap.className = "mux-mobile-search";
    wrap.setAttribute("data-mux", "mobile-search");

    const form = document.createElement("form");
    form.className = "mux-search-form";
    form.setAttribute("role", "search");

    const icon = document.createElement("span");
    icon.className = "mux-search-icon";
    icon.innerHTML = ICONS.search;

    const input = document.createElement("input");
    input.type = "search";
    input.className = "mux-search-input";
    input.placeholder = "Search memos or #tag...";
    input.setAttribute("aria-label", "Search memos");
    input.setAttribute("enterkeyhint", "search");
    input.autocomplete = "off";
    input.autocapitalize = "none";
    input.spellcheck = false;

    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "mux-search-clear";
    clearBtn.setAttribute("aria-label", "Clear search");
    clearBtn.innerHTML = ICONS.close;
    clearBtn.hidden = true;

    const submitBtn = document.createElement("button");
    submitBtn.type = "submit";
    submitBtn.className = "mux-search-submit";
    submitBtn.textContent = "Search";

    const updateClearVisibility = () => {
      const hasActiveSearch = getUrlFilters().some((f) => f.factor === "contentSearch");
      clearBtn.hidden = input.value.trim().length === 0 && !hasActiveSearch;
    };

    input.addEventListener("input", updateClearVisibility);

    clearBtn.addEventListener("click", () => {
      input.value = "";
      const remaining = getUrlFilters().filter((f) => f.factor !== "contentSearch");
      applyUrlFilters(remaining);
      updateClearVisibility();
      input.focus();
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const raw = input.value.trim();
      const existing = getUrlFilters().filter((f) => f.factor !== "contentSearch");

      if (!raw) {
        applyUrlFilters(existing);
        updateClearVisibility();
        input.blur();
        return;
      }

      const tokens = raw.split(/\s+/).filter(Boolean);
      const next = [...existing];
      const seen = new Set(next.map((f) => `${f.factor}:${f.value}`));

      for (const token of tokens) {
        const filter =
          token.startsWith("#") && token.length > 1
            ? { factor: "tagSearch", value: token.slice(1) }
            : { factor: "contentSearch", value: token };
        const key = `${filter.factor}:${filter.value}`;
        if (!seen.has(key)) {
          seen.add(key);
          next.push(filter);
        }
      }

      applyUrlFilters(next);
      const remainingText = tokens.filter((t) => !(t.startsWith("#") && t.length > 1)).join(" ");
      input.value = remainingText;
      updateClearVisibility();
      input.blur();
    });

    form.append(icon, input, clearBtn, submitBtn);
    wrap.appendChild(form);
    return wrap;
  }

  function syncMobileSearch() {
    const isMobile = window.innerWidth < MOBILE_MD_BREAKPOINT;
    const searchable = isSearchableRoute(window.location.pathname);
    const header = isMobile && searchable ? getMobileHeader() : null;

    document.querySelectorAll('[data-mux-has-search="1"]').forEach((el) => {
      if (el !== header) el.removeAttribute("data-mux-has-search");
    });

    if (!header) {
      document.querySelectorAll('[data-mux="mobile-search"]').forEach((el) => el.remove());
      return;
    }

    if (header.getAttribute("data-mux-has-search") !== "1") {
      header.setAttribute("data-mux-has-search", "1");
    }

    let bar = header.querySelector('[data-mux="mobile-search"]');
    if (!bar) {
      document.querySelectorAll('[data-mux="mobile-search"]').forEach((el) => el.remove());
      bar = createMobileSearchBar();
      header.appendChild(bar);
    }

    const input = bar.querySelector(".mux-search-input");
    const clearBtn = bar.querySelector(".mux-search-clear");
    if (input) {
      const activeTerms = getUrlFilters()
        .filter((f) => f.factor === "contentSearch")
        .map((f) => f.value);
      if (document.activeElement !== input) {
        const joined = activeTerms.join(" ");
        if (input.value !== joined) input.value = joined;
      }
      if (clearBtn) {
        clearBtn.hidden = input.value.trim().length === 0 && activeTerms.length === 0;
      }
    }
  }

  // --- Feature 3: Thumb-Friendly Mobile Bottom Navigation Bar ---
  function focusComposer(attempt = 0) {
    const editor = document.querySelector(".memo-editor-content .cm-content, .memo-editor-content textarea");
    if (editor instanceof HTMLElement) {
      editor.scrollIntoView({ behavior: "smooth", block: "center" });
      editor.focus();
      return;
    }
    if (attempt < 15) {
      setTimeout(() => focusComposer(attempt + 1), 100);
    }
  }

  function clickNativeDrawer(which) {
    const header = getMobileHeader();
    if (!header) return false;
    const btn =
      which === "nav"
        ? header.querySelector(':scope > [data-slot="sheet-trigger"], :scope > button')
        : header.querySelector(
            ':scope > div:not([data-mux]) [data-slot="sheet-trigger"], :scope > div:not([data-mux]) button'
          );
    if (btn instanceof HTMLElement) {
      btn.click();
      return true;
    }
    return false;
  }

  const bottomNav = document.createElement("nav");
  bottomNav.className = "mux-bottom-nav";
  bottomNav.setAttribute("data-mux", "bottom-nav");
  bottomNav.setAttribute("aria-label", "Quick navigation");
  bottomNav.innerHTML = `
    <button type="button" class="mux-nav-btn" data-action="home">${ICONS.home}<span>Home</span></button>
    <button type="button" class="mux-nav-btn" data-action="explore">${ICONS.explore}<span>Explore</span></button>
    <button type="button" class="mux-nav-btn mux-nav-compose" data-action="compose" aria-label="New memo">${ICONS.plus}</button>
    <button type="button" class="mux-nav-btn" data-action="filter">${ICONS.sliders}<span>Filters</span></button>
    <button type="button" class="mux-nav-btn" data-action="menu">${ICONS.menu}<span>Menu</span></button>
  `;

  bottomNav.addEventListener("click", (e) => {
    const target = e.target instanceof Element ? e.target.closest("button[data-action]") : null;
    if (!target) return;
    const action = target.getAttribute("data-action");
    if (action === "home") {
      navigateSpa("/");
    } else if (action === "explore") {
      navigateSpa("/explore");
    } else if (action === "compose") {
      if (window.location.pathname !== "/") {
        navigateSpa("/");
        setTimeout(() => focusComposer(0), 120);
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
        focusComposer(0);
      }
    } else if (action === "filter") {
      if (!clickNativeDrawer("explorer")) {
        navigateSpa("/");
        setTimeout(() => clickNativeDrawer("explorer"), 220);
      }
    } else if (action === "menu") {
      clickNativeDrawer("nav");
    }
  });
  document.body.appendChild(bottomNav);

  // --- Soft Keyboard State ---
  let focusOutTimer = null;
  let pointerDownTimer = null;
  let keyboardOpenScrollY = 0;
  let wasViewportShrunk = false;

  function isViewportShrunk() {
    const vv = window.visualViewport;
    if (!vv) return false;
    return window.innerHeight - vv.height > 120;
  }

  function setKeyboardOpen(open) {
    if (open) {
      keyboardOpenScrollY = window.scrollY;
      document.body.classList.add("mux-keyboard-open");
    } else {
      document.body.classList.remove("mux-keyboard-open");
    }
  }

  function syncBottomNav() {
    const pathname = window.location.pathname;
    bottomNav.hidden = isAuthRoute(pathname);
    const homeBtn = bottomNav.querySelector('[data-action="home"]');
    const exploreBtn = bottomNav.querySelector('[data-action="explore"]');
    if (homeBtn) homeBtn.classList.toggle("is-active", pathname === "/");
    if (exploreBtn) exploreBtn.classList.toggle("is-active", pathname === "/explore");
    document.body.classList.toggle("mux-modal-open", hasOpenOverlay());
    if (!isEditableElement(document.activeElement) && !isViewportShrunk()) {
      setKeyboardOpen(false);
    }
  }

  // --- Feature 4: Floating Back-to-Top Button ---
  const backTopBtn = document.createElement("button");
  backTopBtn.type = "button";
  backTopBtn.className = "mux-back-top";
  backTopBtn.setAttribute("data-mux", "back-top");
  backTopBtn.setAttribute("aria-label", "Back to top");
  backTopBtn.innerHTML = ICONS.arrowUp;
  backTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.body.appendChild(backTopBtn);

  function onScroll() {
    backTopBtn.setAttribute("data-visible", window.scrollY > 360 ? "1" : "0");
    if (
      document.body.classList.contains("mux-keyboard-open") &&
      !isViewportShrunk() &&
      Math.abs(window.scrollY - keyboardOpenScrollY) > 120
    ) {
      setKeyboardOpen(false);
    }
  }

  // --- Soft Keyboard & Keyboard Shortcut ("/") ---
  function onFocusIn(e) {
    if (focusOutTimer) {
      clearTimeout(focusOutTimer);
      focusOutTimer = null;
    }
    if (isEditableElement(e.target)) {
      setKeyboardOpen(true);
    } else if (!isViewportShrunk()) {
      setKeyboardOpen(false);
    }
  }

  function onFocusOut() {
    if (focusOutTimer) clearTimeout(focusOutTimer);
    focusOutTimer = setTimeout(() => {
      focusOutTimer = null;
      if (!isEditableElement(document.activeElement) && !isViewportShrunk()) {
        setKeyboardOpen(false);
      }
    }, 120);
  }

  function onViewportResize() {
    const shrunk = isViewportShrunk();
    if (shrunk) {
      wasViewportShrunk = true;
      if (isEditableElement(document.activeElement)) {
        setKeyboardOpen(true);
      }
    } else if (wasViewportShrunk) {
      wasViewportShrunk = false;
      setKeyboardOpen(false);
    }
  }

  function onPointerDown(e) {
    if (!document.body.classList.contains("mux-keyboard-open")) return;
    if (isEditableElement(e.target)) return;
    if (e.target instanceof Element && e.target.closest(".mux-search-form, .memo-editor-content")) {
      return;
    }
    if (pointerDownTimer) clearTimeout(pointerDownTimer);
    pointerDownTimer = setTimeout(() => {
      pointerDownTimer = null;
      if (!isEditableElement(document.activeElement) || !isViewportShrunk()) {
        setKeyboardOpen(false);
      }
    }, 120);
  }

  function onKeyDown(e) {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    if (isEditableElement(document.activeElement)) return;
    if (hasOpenOverlay()) return;

    const searchInput =
      document.querySelector(".mux-search-input") ||
      document.querySelector("aside input:not([type='hidden'])");
    if (searchInput instanceof HTMLElement && searchInput.offsetParent !== null) {
      e.preventDefault();
      searchInput.focus();
    }
  }

  // --- Orchestration & Observers ---
  let rafId = null;
  function runSync() {
    rafId = null;
    syncMobileSearch();
    syncPinnedSection();
    syncBottomNav();
    onScroll();
  }

  function scheduleSync() {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(runSync);
  }

  window.history.pushState = function (...args) {
    const res = origPushState.apply(this, args);
    scheduleSync();
    return res;
  };
  window.history.replaceState = function (...args) {
    const res = origReplaceState.apply(this, args);
    scheduleSync();
    return res;
  };

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      const target = m.target;
      if (target instanceof Element && target.closest && target.closest("[data-mux]")) {
        continue;
      }
      scheduleSync();
      return;
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  window.addEventListener("popstate", scheduleSync);
  window.addEventListener("resize", scheduleSync, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("focusin", onFocusIn, true);
  document.addEventListener("focusout", onFocusOut, true);
  document.addEventListener("pointerdown", onPointerDown, { capture: true, passive: true });
  document.addEventListener("keydown", onKeyDown);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", onViewportResize);
  }

  runSync();

  window.__memosUxCleanup = () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    if (focusOutTimer) clearTimeout(focusOutTimer);
    if (pointerDownTimer) clearTimeout(pointerDownTimer);
    observer.disconnect();
    window.history.pushState = origPushState;
    window.history.replaceState = origReplaceState;
    window.removeEventListener("popstate", scheduleSync);
    window.removeEventListener("resize", scheduleSync);
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("focusin", onFocusIn, true);
    document.removeEventListener("focusout", onFocusOut, true);
    document.removeEventListener("pointerdown", onPointerDown, { capture: true });
    document.removeEventListener("keydown", onKeyDown);
    if (window.visualViewport) {
      window.visualViewport.removeEventListener("resize", onViewportResize);
    }
    document.body.classList.remove("mux-keyboard-open", "mux-modal-open");
    document.querySelectorAll('[data-mux-has-search="1"]').forEach((el) => {
      el.removeAttribute("data-mux-has-search");
    });
    document.querySelectorAll("[data-mux]").forEach((el) => el.remove());
    clearPinnedMarks();
  };
})();
