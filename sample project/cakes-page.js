(() => {
  const grid = document.getElementById("cakesGrid");
  if (!grid) return;

  const cards = Array.from(grid.querySelectorAll(".cake-card"));
  if (cards.length === 0) return;

  const originalOrder = cards.slice();

  const searchInput = document.getElementById("cakeSearch");
  const sortSelect = document.getElementById("cakeSort");
  const chipsWrap = document.querySelector(".cakes-chips");
  const clearBtn = document.getElementById("cakesClear");
  const countEl = document.getElementById("cakesCount");
  const emptyEl = document.getElementById("cakesEmpty");

  const state = {
    query: "",
    category: "all",
    sort: "featured",
  };

  const norm = (value) => (value ?? "").toString().trim().toLowerCase();

  const getName = (card) =>
    norm(card.querySelector(".cake-name")?.textContent || "");

  const getSearchText = (card) => {
    const name = card.querySelector(".cake-name")?.textContent || "";
    const desc = card.querySelector(".small-text")?.textContent || "";
    return norm(`${name} ${desc}`);
  };

  const getPrice = (card) => {
    const price = Number(card.dataset.price);
    if (Number.isFinite(price) && price > 0) return price;

    const raw = card.querySelector(".price")?.textContent || "";
    const parsed = Number(raw.replace(/[^0-9.]/g, ""));
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const getRating = (card) => {
    const rating = Number(card.dataset.rating);
    return Number.isFinite(rating) ? rating : 0;
  };

  const matchesFilters = (card) => {
    if (state.query && !getSearchText(card).includes(state.query)) return false;

    if (state.category && state.category !== "all") {
      const categories = norm(card.dataset.category || "")
        .split(/\s+/)
        .filter(Boolean);
      if (!categories.includes(state.category)) return false;
    }

    return true;
  };

  const sortVisibleCards = (visibleCards) => {
    const list = visibleCards.slice();
    switch (state.sort) {
      case "price-asc":
        return list.sort((a, b) => getPrice(a) - getPrice(b));
      case "price-desc":
        return list.sort((a, b) => getPrice(b) - getPrice(a));
      case "rating-desc":
        return list.sort((a, b) => getRating(b) - getRating(a));
      case "name-asc":
        return list.sort((a, b) => getName(a).localeCompare(getName(b)));
      case "featured":
      default:
        return originalOrder.filter((c) => list.includes(c));
    }
  };

  const updateCount = (visibleCount, total) => {
    if (!countEl) return;
    countEl.textContent =
      visibleCount === total
        ? `${total} cake${total === 1 ? "" : "s"}`
        : `${visibleCount} of ${total} cakes`;
  };

  const setActiveCategoryChip = (category) => {
    if (!chipsWrap) return;
    const chips = Array.from(chipsWrap.querySelectorAll(".chip"));
    for (const chip of chips) {
      const isActive = (chip.dataset.category || "all") === category;
      chip.classList.toggle("is-active", isActive);
      chip.setAttribute("aria-pressed", isActive ? "true" : "false");
    }
  };

  const apply = () => {
    const visible = [];
    for (const card of cards) {
      const ok = matchesFilters(card);
      card.style.display = ok ? "" : "none";
      if (ok) visible.push(card);
    }

    const sorted = sortVisibleCards(visible);

    // Keep DOM order stable and predictable for sorting.
    for (const card of sorted) grid.appendChild(card);
    for (const card of originalOrder) {
      if (!sorted.includes(card)) grid.appendChild(card);
    }

    updateCount(visible.length, cards.length);
    if (emptyEl) emptyEl.hidden = visible.length !== 0;
  };

  const setCategory = (category) => {
    state.category = category || "all";
    setActiveCategoryChip(state.category);
    apply();
  };

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      state.query = norm(searchInput.value);
      apply();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      state.sort = sortSelect.value || "featured";
      apply();
    });
  }

  if (chipsWrap) {
    chipsWrap.addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      setCategory(chip.dataset.category || "all");
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      state.query = "";
      state.sort = "featured";
      if (searchInput) searchInput.value = "";
      if (sortSelect) sortSelect.value = "featured";
      setCategory("all");
    });
  }

  setActiveCategoryChip("all");
  apply();
})();
