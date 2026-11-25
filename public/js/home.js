const icons = () => window.lucide?.createIcons();

const menuButton = document.getElementById("menuButton");
const mobileMenu = document.getElementById("mobileMenu");

if (menuButton instanceof HTMLButtonElement && mobileMenu instanceof HTMLElement) {
  const setMenuOpen = (open) => {
    mobileMenu.hidden = !open;
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    menuButton.innerHTML = `<i data-lucide="${open ? "x" : "menu"}" class="size-6"></i>`;
    icons();
  };

  menuButton.addEventListener("click", () => setMenuOpen(mobileMenu.hidden));
  mobileMenu.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) setMenuOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !mobileMenu.hidden) setMenuOpen(false);
  });
}

const productDialog = document.getElementById("productDialog");
const productSelect = document.getElementById("productSelect");
const requestType = document.getElementById("requestType");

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

  const requestProductButton = productDialog.querySelector("[data-request-product]");
  requestProductButton?.addEventListener("click", () => {
    if (productSelect instanceof HTMLSelectElement) productSelect.value = selectedProductName;
    if (requestType instanceof HTMLSelectElement) requestType.value = "Information produit";
    productDialog.close();
    window.location.hash = "contact";
    const firstInput = document.querySelector("#contactForm input");
    if (firstInput instanceof HTMLElement) firstInput.focus({ preventScroll: true });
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
    card.className = "group overflow-hidden rounded-[24px] border border-[#18392b]/10 bg-white transition-shadow hover:shadow-lg";
    card.dataset.productId = product.id;

    const imageWrap = document.createElement("div");
    imageWrap.className = "relative aspect-[4/3] overflow-hidden bg-[#e7edda]";
    const image = document.createElement("img");
    image.src = product.image || "/images/product-placeholder.svg";
    image.alt = product.imageAlt || `${product.name} — photo du produit`;
    image.loading = "lazy";
    image.className = "size-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105";
    const category = document.createElement("span");
    category.className = "absolute left-3 top-3 rounded-full bg-white/95 px-3 py-2 text-xs font-bold text-[#18392b]";
    category.textContent = product.category.name;
    imageWrap.append(image, category);

    const body = document.createElement("div");
    body.className = "p-5";
    const availability = document.createElement("p");
    availability.className = "flex items-center gap-2 text-xs text-[#647167]";
    const availabilityDot = document.createElement("span");
    availabilityDot.className = "size-2 rounded-full bg-[#b79b55]";
    availability.append(availabilityDot, document.createTextNode("Disponibilité à confirmer"));
    const title = document.createElement("h3");
    title.className = "mt-3 text-xl font-extrabold";
    title.textContent = product.name;
    const description = document.createElement("p");
    description.className = "mt-2 min-h-11 text-sm leading-relaxed text-[#58675b]";
    description.textContent = product.description || "";
    const footer = document.createElement("div");
    footer.className = "mt-5 flex items-center justify-between gap-2 border-t border-[#18392b]/10 pt-4";
    const priceWrap = document.createElement("div");
    const price = document.createElement("p");
    price.className = "font-bold text-[#18392b]";
    price.textContent = product.priceLabel || "Prix indisponible";
    const unit = document.createElement("p");
    unit.className = "mt-1 text-xs text-[#647167]";
    unit.textContent = product.unit;
    priceWrap.append(price, unit);

    const open = document.createElement("button");
    open.type = "button";
    open.className = "grid size-11 shrink-0 place-items-center rounded-full bg-[#e7edda] transition hover:bg-[#18392b] hover:text-white";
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
    icon.dataset.lucide = "arrow-up-right";
    icon.className = "size-5";
    open.append(icon);

    footer.append(priceWrap, open);
    body.append(availability, title, description, footer);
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

document.querySelectorAll("[data-pro]").forEach((link) => {
  link.addEventListener("click", () => {
    if (requestType instanceof HTMLSelectElement) requestType.value = "Commande en gros / devis";
  });
});

const contactForm = document.getElementById("contactForm");
const formResult = document.getElementById("formResult");
const preparedMessage = document.getElementById("preparedMessage");
const resultText = document.getElementById("resultText");
const sendWhatsApp = document.getElementById("sendWhatsApp");

if (
  contactForm instanceof HTMLFormElement &&
  formResult instanceof HTMLElement &&
  preparedMessage instanceof HTMLTextAreaElement &&
  resultText instanceof HTMLElement
) {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(contactForm);
    const typeField = contactForm.querySelector("[name='type']");
    const requestLabel = typeField instanceof HTMLSelectElement
      ? typeField.selectedOptions[0]?.textContent ?? "Demande"
      : "Demande";
    const message = [
      "Bonjour Fermora,",
      "",
      requestLabel,
      `Produit : ${String(formData.get("product") || "Non précisé")}`,
      `Nom : ${String(formData.get("name") || "")}`,
      `Téléphone : ${String(formData.get("phone") || "")}`,
      `Email : ${String(formData.get("email") || "Non renseigné")}`,
      "",
      String(formData.get("message") || ""),
    ].join("\n");

    preparedMessage.value = message;
    resultText.textContent = "Votre message est prêt. Aucun envoi automatique n’a été effectué.";
    formResult.hidden = false;

    const whatsappNumber = contactForm.dataset.whatsapp ?? "";
    if (sendWhatsApp instanceof HTMLAnchorElement && /^\d{8,15}$/.test(whatsappNumber)) {
      sendWhatsApp.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
      sendWhatsApp.hidden = false;
    }
  });
}

const copyMessage = document.getElementById("copyMessage");
if (copyMessage instanceof HTMLButtonElement && preparedMessage instanceof HTMLTextAreaElement) {
  copyMessage.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(preparedMessage.value);
      if (resultText instanceof HTMLElement) resultText.textContent = "Message copié.";
    } catch {
      preparedMessage.select();
      if (resultText instanceof HTMLElement) {
        resultText.textContent = "Sélectionnez et copiez le message manuellement.";
      }
    }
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
