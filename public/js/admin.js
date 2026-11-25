const menuButton = document.getElementById("adminMenuButton");
const adminNavigation = document.getElementById("adminNavigation");

if (menuButton instanceof HTMLButtonElement && adminNavigation instanceof HTMLElement) {
  menuButton.addEventListener("click", () => {
    const isOpen = !adminNavigation.classList.contains("hidden");
    adminNavigation.classList.toggle("hidden", isOpen);
    menuButton.setAttribute("aria-expanded", String(!isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Ouvrir la navigation" : "Fermer la navigation");
  });

  adminNavigation.addEventListener("click", (event) => {
    if (
      event.target instanceof Element &&
      event.target.closest("a") &&
      !window.matchMedia("(min-width: 1024px)").matches
    ) {
      adminNavigation.classList.add("hidden");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Ouvrir la navigation");
    }
  });
}

document.addEventListener("DOMContentLoaded", () => window.lucide?.createIcons());
