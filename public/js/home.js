const icons = () => window.lucide?.createIcons();

const menuButton = document.getElementById("menuButton");
const mobileMenu = document.getElementById("mobileMenu");

if (menuButton instanceof HTMLButtonElement && mobileMenu instanceof HTMLElement) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const setMenuOpen = (open) => {
    if (open) {
      mobileMenu.classList.remove("is-closing");
      mobileMenu.hidden = false;
    } else if (!mobileMenu.hidden) {
      if (reduceMotion.matches) {
        mobileMenu.hidden = true;
      } else {
        mobileMenu.classList.add("is-closing");
        mobileMenu.addEventListener("animationend", () => {
          if (!mobileMenu.classList.contains("is-closing")) return;
          mobileMenu.classList.remove("is-closing");
          mobileMenu.hidden = true;
        }, { once: true });
      }
    }
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    menuButton.innerHTML = `<i data-lucide="${open ? "x" : "menu"}" class="size-6"></i>`;
    icons();
  };

  menuButton.addEventListener("click", () => setMenuOpen(mobileMenu.hidden || mobileMenu.classList.contains("is-closing")));
  mobileMenu.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) setMenuOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !mobileMenu.hidden) setMenuOpen(false);
  });
}

const productDialog = document.getElementById("productDialog");

if (productDialog instanceof HTMLDialogElement) {
  const dialogImage = productDialog.querySelector("[data-dialog-image]");
  const dialogLabel = productDialog.querySelector("[data-dialog-label]");
  const dialogTitle = productDialog.querySelector("[data-dialog-title]");
  const dialogDescription = productDialog.querySelector("[data-dialog-description]");
  const dialogUnit = productDialog.querySelector("[data-dialog-unit]");
  const dialogPrice = productDialog.querySelector("[data-dialog-price]");
  let selectedProductName = "";

  document.addEventListener("click", (event) => {
    const target = event.target;
    const button = target instanceof Element ? target.closest("[data-product-open]") : null;
    if (!(button instanceof HTMLButtonElement)) return;
    selectedProductName = button.dataset.productName ?? "";

    if (dialogImage instanceof HTMLImageElement) {
      dialogImage.src = button.dataset.productImage || "/images/product-placeholder.svg";
      dialogImage.alt = button.dataset.productAlt ?? selectedProductName;
    }
    if (dialogLabel instanceof HTMLElement) dialogLabel.textContent = button.dataset.productLabel ?? "";
    if (dialogTitle instanceof HTMLElement) dialogTitle.textContent = selectedProductName;
    if (dialogDescription instanceof HTMLElement) {
      dialogDescription.textContent = button.dataset.productDescription ?? "";
    }
    if (dialogUnit instanceof HTMLElement) dialogUnit.textContent = button.dataset.productUnit ?? "";
    if (dialogPrice instanceof HTMLElement) dialogPrice.textContent = button.dataset.productPrice ?? "";

    productDialog.showModal();
    icons();
  });

  const closeProductDialog = () => {
    if (!productDialog.open || productDialog.classList.contains("is-closing")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      productDialog.close();
      return;
    }
    productDialog.classList.add("is-closing");
    productDialog.addEventListener("animationend", () => {
      productDialog.classList.remove("is-closing");
      productDialog.close();
    }, { once: true });
  };
  productDialog.querySelector("form[method='dialog']")?.addEventListener("submit", (event) => {
    event.preventDefault();
    closeProductDialog();
  });
  productDialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeProductDialog();
  });
  productDialog.addEventListener("click", (event) => {
    if (event.target === productDialog) closeProductDialog();
  });

  const requestProductButton = productDialog.querySelector("[data-request-product]");
  requestProductButton?.addEventListener("click", () => {
    const message = [
      "Bonjour Fermora,",
      "",
      "Je souhaite avoir plus d’informations sur ce produit :",
      `Produit : ${selectedProductName}`,
      `Prix : ${dialogPrice instanceof HTMLElement ? dialogPrice.textContent : ""}`,
      `Catégorie : ${dialogLabel instanceof HTMLElement ? dialogLabel.textContent : ""}`,
    ].join("\n");
    const whatsappNumber = productDialog.dataset.whatsapp || "225747170370";
    window.location.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
  });
}

const productFilters = document.getElementById("productFilters");
const productGrid = document.getElementById("productGrid");
const productEmpty = document.getElementById("empty");
const productFetchStatus = document.getElementById("productFetchStatus");

if (
  productFilters instanceof HTMLFormElement &&
  productGrid instanceof HTMLElement &&
  productEmpty instanceof HTMLElement
) {
  const searchInput = productFilters.querySelector("[name='recherche']");
  const apiUrl = productFilters.dataset.productsApi ?? "/api/public/products";
  let activeCategory = productFilters.dataset.activeCategory ?? "all";
  let debounceTimer;
  let currentRequest;

  const makeSkeleton = () => {
    const card = document.createElement("article");
    card.className = "overflow-hidden rounded-[24px] border border-[#18392b]/10 bg-white";
    card.setAttribute("aria-hidden", "true");
    const image = document.createElement("div");
    image.className = "aspect-[4/3] animate-pulse bg-[#e7edda]";
    const body = document.createElement("div");
    body.className = "space-y-4 p-5";
    for (const width of ["w-1/4", "w-2/3", "w-full", "w-1/3"]) {
      const line = document.createElement("div");
      line.className = `h-4 ${width} animate-pulse rounded bg-[#e7edda]`;
      body.append(line);
    }
    card.append(image, body);
    return card;
  };

  const makeProductCard = (product) => {
    const card = document.createElement("article");
    card.className = "group flex flex-col overflow-hidden rounded-2xl border border-[#e2e7dd] bg-white transition hover:-translate-y-0.5 hover:border-[#c9d6bd] hover:shadow-lg hover:shadow-[#18392b]/5";
    card.dataset.productId = product.id;

    const imageWrap = document.createElement("div");
    imageWrap.className = "relative aspect-[4/3] overflow-hidden bg-[#e7edda]";
    const image = document.createElement("img");
    image.src = product.image || "/images/product-placeholder.svg";
    image.alt = product.imageAlt || `${product.name} — photo du produit`;
    image.loading = "lazy";
    image.className = "size-full object-cover transition duration-300 motion-safe:group-hover:scale-105";
    const badge = document.createElement("span");
    badge.className = "absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-[#31563c] shadow-sm backdrop-blur";
    badge.textContent = "Sur demande";
    imageWrap.append(image, badge);

    const body = document.createElement("div");
    body.className = "flex flex-1 flex-col p-3";
    const category = document.createElement("p");
    category.className = "truncate text-[11px] font-semibold uppercase tracking-wider text-[#648343]";
    category.textContent = product.category.name;
    const title = document.createElement("h3");
    title.className = "mt-0.5 truncate text-sm font-bold";
    title.title = product.name;
    title.textContent = product.name;
    const price = document.createElement("p");
    price.className = "mt-1 text-sm font-extrabold text-[#18392b]";
    price.textContent = `${product.priceLabel || "Prix indisponible"} `;
    const unit = document.createElement("span");
    unit.className = "text-xs font-medium text-[#657568]";
    unit.textContent = `/ ${product.unit}`;
    price.append(unit);

    const footer = document.createElement("div");
    footer.className = "mt-auto pt-3";
    const open = document.createElement("button");
    open.type = "button";
    open.className = "inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#f1f3ed] px-2 py-2 text-xs font-bold transition hover:bg-[#18392b] hover:text-white";
    open.setAttribute("data-product-open", "");
    open.setAttribute("aria-label", `Voir ${product.name}`);
    open.dataset.productName = product.name;
    open.dataset.productLabel = product.category.name;
    open.dataset.productDescription = product.description || "";
    open.dataset.productUnit = product.unit;
    open.dataset.productImage = product.image || "";
    open.dataset.productAlt = product.imageAlt || `${product.name} — photo du produit`;
    open.dataset.productPrice = product.priceLabel || "";
    const icon = document.createElement("i");
    icon.dataset.lucide = "eye";
    icon.className = "size-3.5";
    open.append(icon, document.createTextNode(" Voir le produit"));
    footer.append(open);

    body.append(category, title, price, footer);
    card.append(imageWrap, body);
    return card;
  };

  function updateCategoryButtons(category) {
    productFilters.querySelectorAll("button[name='categorie']").forEach((button) => {
      if (!(button instanceof HTMLButtonElement)) return;
      const selected = button.value === category;
      button.setAttribute("aria-pressed", String(selected));
      button.classList.toggle("bg-[#18392b]", selected);
      button.classList.toggle("text-white", selected);
      button.classList.toggle("border", !selected);
      button.classList.toggle("border-[#18392b]/15", !selected);
    });
  }

  async function fetchProducts(category, search, updateHistory = true) {
    currentRequest?.abort();
    const requestController = new AbortController();
    currentRequest = requestController;
    const previousCards = [...productGrid.childNodes].map((node) => node.cloneNode(true));
    const previousGridHidden = productGrid.hidden;
    const previousEmptyHidden = productEmpty.hidden;
    const params = new URLSearchParams();
    if (category !== "all") params.set("categorie", category);
    if (search) params.set("recherche", search);

    productGrid.replaceChildren(makeSkeleton(), makeSkeleton(), makeSkeleton());
    productGrid.hidden = false;
    productGrid.setAttribute("aria-busy", "true");
    productEmpty.hidden = true;
    if (productFetchStatus instanceof HTMLElement) productFetchStatus.textContent = "Chargement des produits.";

    try {
      const response = await fetch(`${apiUrl}${params.size ? `?${params}` : ""}`, {
        headers: { Accept: "application/json" },
        signal: requestController.signal,
      });
      if (!response.ok) throw new Error("Catalogue indisponible");
      const result = await response.json();
      const products = Array.isArray(result.products) ? result.products : [];
      productGrid.replaceChildren(...products.map(makeProductCard));
      productGrid.hidden = products.length === 0;
      productEmpty.hidden = products.length > 0;
      activeCategory = result.activeCategory || category;
      productFilters.dataset.activeCategory = activeCategory;
      updateCategoryButtons(activeCategory);
      if (productFetchStatus instanceof HTMLElement) {
        productFetchStatus.textContent = `${products.length} produit${products.length === 1 ? "" : "s"} affiché${products.length === 1 ? "" : "s"}.`;
      }
      if (updateHistory) {
        const url = new URL(window.location.href);
        url.searchParams.delete("categorie");
        url.searchParams.delete("recherche");
        if (activeCategory !== "all") url.searchParams.set("categorie", activeCategory);
        if (search) url.searchParams.set("recherche", search);
        url.hash = "produits";
        window.history.pushState({}, "", url);
      }
      icons();
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      productGrid.replaceChildren(...previousCards);
      productGrid.hidden = previousGridHidden;
      productEmpty.hidden = previousEmptyHidden;
      if (productFetchStatus instanceof HTMLElement) {
        productFetchStatus.textContent = "Impossible de charger le catalogue. Réessayez.";
      }
    } finally {
      if (currentRequest === requestController) {
        productGrid.removeAttribute("aria-busy");
        currentRequest = undefined;
      }
    }
  }

  productFilters.addEventListener("submit", (event) => {
    event.preventDefault();
    const submitter = event.submitter;
    const category = submitter instanceof HTMLButtonElement && submitter.name === "categorie"
      ? submitter.value
      : activeCategory;
    const search = searchInput instanceof HTMLInputElement ? searchInput.value.trim() : "";
    void fetchProducts(category, search);
  });

  if (searchInput instanceof HTMLInputElement) {
    searchInput.addEventListener("input", () => {
      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        void fetchProducts(activeCategory, searchInput.value.trim());
      }, 250);
    });
  }

  window.addEventListener("popstate", () => {
    const url = new URL(window.location.href);
    activeCategory = url.searchParams.get("categorie") || "all";
    if (searchInput instanceof HTMLInputElement) {
      searchInput.value = url.searchParams.get("recherche") || "";
    }
    updateCategoryButtons(activeCategory);
    void fetchProducts(activeCategory, searchInput instanceof HTMLInputElement ? searchInput.value.trim() : "", false);
  });
}

const privacyButton = document.getElementById("privacyButton");
const privacyDialog = document.getElementById("privacyDialog");
if (privacyButton instanceof HTMLButtonElement && privacyDialog instanceof HTMLDialogElement) {
  privacyButton.addEventListener("click", () => privacyDialog.showModal());
}

const backTop = document.getElementById("backTop");
if (backTop instanceof HTMLButtonElement) {
  window.addEventListener("scroll", () => {
    backTop.hidden = window.scrollY < 650;
  }, { passive: true });
  backTop.addEventListener("click", () => {
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    window.scrollTo({ top: 0, behavior });
  });
}

if (
  "IntersectionObserver" in window &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches
) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.animate(
          [{ opacity: 0.15, transform: "translateY(22px)" }, { opacity: 1, transform: "translateY(0)" }],
          { duration: 650, easing: "cubic-bezier(.2,.7,.2,1)", fill: "none" },
        );
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll("[data-reveal]").forEach((element) => observer.observe(element));
}

document.addEventListener("DOMContentLoaded", icons);

/* ---------- Ancres : défilement précis sous l’en-tête fixe ---------- */

const siteHeader = document.querySelector("header");

function anchorTarget(hash) {
  if (!hash || hash === "#") return null;
  try {
    return document.querySelector(hash);
  } catch {
    return null;
  }
}

function anchorTop(target) {
  if (target.id === "accueil") return 0;
  const headerHeight = siteHeader instanceof HTMLElement ? siteHeader.getBoundingClientRect().height : 0;
  return Math.max(0, window.scrollY + target.getBoundingClientRect().top - headerHeight - 12);
}

function scrollToAnchor(target, smooth = true) {
  const behavior = smooth && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto";
  window.scrollTo({ top: anchorTop(target), behavior });

  // Les images et animations chargées pendant le défilement décalent la cible : on corrige à l’arrivée.
  let lastY = -1;
  let stableFrames = 0;
  const startedAt = performance.now();
  const settle = () => {
    stableFrames = Math.abs(window.scrollY - lastY) < 1 ? stableFrames + 1 : 0;
    lastY = window.scrollY;
    if (stableFrames < 4 && performance.now() - startedAt < 2500) {
      requestAnimationFrame(settle);
      return;
    }
    const top = anchorTop(target);
    if (Math.abs(window.scrollY - top) > 2) window.scrollTo({ top, behavior: "auto" });
  };
  requestAnimationFrame(settle);
}

document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
  const link = event.target instanceof Element ? event.target.closest("a[href^='#']") : null;
  if (!(link instanceof HTMLAnchorElement)) return;
  const hash = link.getAttribute("href") ?? "";
  if (hash === "#main") return;
  const target = anchorTarget(hash);
  if (!(target instanceof HTMLElement)) return;

  event.preventDefault();
  if (window.location.hash !== hash) window.history.pushState(null, "", hash);
  scrollToAnchor(target);
});

window.addEventListener("load", () => {
  const target = anchorTarget(window.location.hash);
  if (target instanceof HTMLElement) scrollToAnchor(target, false);
});

window.addEventListener("popstate", () => {
  const target = anchorTarget(window.location.hash);
  if (target instanceof HTMLElement) scrollToAnchor(target, false);
  else window.scrollTo({ top: 0 });
});
