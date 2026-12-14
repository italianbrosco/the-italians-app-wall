(function () {
  "use strict";

  const catalog = Array.isArray(window.APP_CATALOG) ? window.APP_CATALOG : [];
  const grid = document.querySelector("#app-grid");
  const featuredOrder = [
    "calcspace",
    "mortgage-calculator",
    "dream-journal",
    "deal-analyzer",
    "real-or-ai",
    "mustard-seed-church",
    "family-catechism",
    "dice-and-dice",
    "embrace-the-suck",
    "pt-airman",
    "coast-pt",
    "corps-pt",
    "soldier-pt",
    "pt-sailor",
    "are-you-human",
    "get-in-line",
    "road-trip-arcade",
    "marbles",
    "mulligan-madness",
    "blackwake-21",
    "dont-touch-red",
    "one-more",
    "clay-scorecard",
    "easy-audio-notes",
    "echobeat",
    "eyes-up",
    "hundred",
    "abc-smash",
    "bright-buds",
    "pollwar",
    "super-game",
    "turnover-ready",
    "tin-wings",
    "draw-your-defense",
    "ricochet"
  ];
  const byId = new Map(catalog.map((app) => [app.id, app]));
  const orderedCatalog = window.orderAppCatalog(catalog, featuredOrder);
  const priorityIds = new Set(orderedCatalog.slice(0, 6).map((app) => app.id));

  const escapeHtml = (value) =>
    String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const storeLink = (app, store, label) => `
    <a class="store-link store-link-${store}" href="${escapeHtml(app.stores[store])}"
      target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(app.name)} on ${label}">
      ${label}<span aria-hidden="true">↗</span>
    </a>`;

  const storeMarkup = (app) => `
    <div class="app-stores">
      ${app.stores?.googlePlay
        ? storeLink(app, "googlePlay", "Google Play")
        : '<span class="store-coming">Google Play · Coming soon</span>'}
      ${app.stores?.appStore ? storeLink(app, "appStore", "App Store") : ""}
    </div>`;

  const appInfoLinks = (app) => {
    const links = [];
    if (app.supportUrl) links.push(`<a href="${escapeHtml(app.supportUrl)}" aria-label="${escapeHtml(app.name)} support">Support</a>`);
    if (app.privacyUrl) links.push(`<a href="${escapeHtml(app.privacyUrl)}" aria-label="${escapeHtml(app.name)} privacy policy">Privacy</a>`);
    return links.join("");
  };

  const cardMarkup = (app) => {
    const imageLoading = priorityIds.has(app.id) ? 'loading="eager"' : 'loading="lazy"';
    const isLandscape = app.orientation === "landscape";
    const screenshotSrc = app.screenshotVersion
      ? `${app.screenshot}?v=${app.screenshotVersion}`
      : app.screenshot;

    return `
      <article class="app-panel accent-${escapeHtml(app.accent)}${isLandscape ? " has-landscape-preview" : ""}" aria-labelledby="title-${escapeHtml(app.id)}">
        <div class="app-summary">
          <img class="app-icon" src="${escapeHtml(app.icon)}" alt="" ${imageLoading} width="384" height="384" />
          <div class="app-copy">
            <span class="app-category">${escapeHtml(app.category)}</span>
            <h2 id="title-${escapeHtml(app.id)}">${escapeHtml(app.name)}</h2>
            <p>${escapeHtml(app.cardDescription || app.description)}</p>
          </div>
        </div>
        <div class="app-actions">
          ${storeMarkup(app)}
          <div class="app-info">
            <button type="button" data-app-details="${escapeHtml(app.id)}" aria-label="About ${escapeHtml(app.name)}">Details</button>
            ${appInfoLinks(app)}
          </div>
        </div>
        <figure class="app-promo${app.preview ? " app-promo-upcoming" : ""}">
          <div class="phone-preview">
            <img class="app-screenshot" src="${escapeHtml(screenshotSrc)}"
              alt="${escapeHtml(app.screenshotAlt)}" ${imageLoading} decoding="async" />
          </div>
          ${app.preview ? "<figcaption>Next update preview</figcaption>" : ""}
        </figure>
      </article>`;
  };

  if (grid) grid.innerHTML = orderedCatalog.map(cardMarkup).join("");

  document.querySelectorAll("[data-total-count]").forEach((node) => {
    node.textContent = String(catalog.length);
  });

  const search = document.querySelector("#app-search");
  const searchStatus = document.querySelector("#search-status");

  if (search && searchStatus && grid && orderedCatalog.length) {
    const cards = Array.from(grid.children);
    const searchLabels = orderedCatalog.map((app) =>
      `${app.name} ${app.category} ${app.description}`.toLowerCase()
    );

    const filterApps = () => {
      const query = search.value.trim().toLowerCase();
      const words = query.split(/\s+/);
      let visibleCount = 0;
      cards.forEach((card, index) => {
        const matches = words.every((word) => searchLabels[index].includes(word));
        card.hidden = !matches;
        if (matches) visibleCount += 1;
      });
      searchStatus.textContent = "";
      if (!query) return;
      searchStatus.textContent = visibleCount
        ? `${visibleCount} of ${catalog.length} apps and games`
        : "No apps or games match your search.";
    };

    search.closest(".catalog-search").hidden = false;
    search.addEventListener("input", filterApps);
    filterApps();
  }

  const dialog = document.querySelector("#app-dialog");
  const dialogIcon = document.querySelector("#dialog-icon");
  const dialogCategory = document.querySelector("#dialog-category");
  const dialogTitle = document.querySelector("#dialog-title");
  const dialogDescription = document.querySelector("#dialog-description");
  const dialogStores = document.querySelector("#dialog-stores");
  const dialogInfo = document.querySelector("#dialog-info");

  const closeDialog = () => {
    if (dialog && dialog.open) dialog.close();
  };

  document.querySelectorAll("[data-app-details]").forEach((button) => {
    button.addEventListener("click", () => {
      const app = byId.get(button.dataset.appDetails);
      if (!app || !dialog) return;
      dialogIcon.src = app.icon;
      dialogCategory.textContent = app.category;
      dialogTitle.textContent = app.name;
      dialogDescription.textContent = app.description;
      dialogStores.innerHTML = storeMarkup(app);
      dialogInfo.innerHTML = appInfoLinks(app);
      dialog.showModal();
    });
  });

  dialog?.querySelector(".dialog-close")?.addEventListener("click", closeDialog);
  dialog?.querySelector(".dialog-done")?.addEventListener("click", closeDialog);
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });
})();
