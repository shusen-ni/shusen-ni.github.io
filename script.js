const root = document.documentElement;
const themeToggle = document.querySelector(".theme-toggle");
const searchButton = document.querySelector(".search-button");
const navLinks = [...document.querySelectorAll(".main-nav a")];
const homeLinks = [...document.querySelectorAll('a[href="#home"]')];
const sectionLinks = navLinks.filter((link) => link.getAttribute("href") !== "#home");
const sections = sectionLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
const menuButton = document.querySelector(".menu-toggle");
const topbar = document.querySelector(".topbar-inner");

// Browsers pick supported formats but do not switch on a failed request.
// Use the JPEG fallback, then retry it just once after a transient interruption.
for (const img of document.querySelectorAll("picture img")) {
  function recoverImage() {
    const source = img.parentElement.querySelector("source");
    if (source && img.currentSrc !== img.src) {
      source.remove();
      return;
    }
    img.removeEventListener("error", recoverImage);
    const retry = () => {
      if (img.naturalWidth) return;
      const url = new URL(img.src);
      url.searchParams.set("retry", "1");
      img.src = url.href;
    };
    if (navigator.onLine) setTimeout(retry, 1500);
    else window.addEventListener("online", retry, { once: true });
  }
  img.addEventListener("error", recoverImage);
  if (img.complete && !img.naturalWidth) recoverImage();
}

if (menuButton && topbar) {
  topbar.classList.add("has-menu");
  const menuIsOpen = () => menuButton.getAttribute("aria-expanded") === "true";
  const closeMenu = () => menuButton.setAttribute("aria-expanded", "false");
  menuButton.addEventListener("click", () => {
    menuButton.setAttribute("aria-expanded", String(!menuIsOpen()));
  });
  document.addEventListener("click", (event) => {
    if (menuIsOpen() && !menuButton.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuIsOpen()) {
      closeMenu();
      menuButton.focus();
    }
  });
  topbar.addEventListener("focusout", (event) => {
    if (!topbar.contains(event.relatedTarget)) closeMenu();
  });
  window.matchMedia("(max-width: 1040px)").addEventListener("change", closeMenu);
}

let activeHash;
function setActiveNav(hash) {
  if (activeHash === hash) return;
  activeHash = hash;
  navLinks.forEach((link) => {
    const active = link.getAttribute("href") === hash;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

function resolveTheme(choice) {
  if (choice === "auto") {
    return darkQuery.matches ? "dark" : "light";
  }
  return choice;
}

function applyTheme(choice) {
  root.dataset.theme = choice;
  root.dataset.resolvedTheme = resolveTheme(choice);
  const isDark = root.dataset.resolvedTheme === "dark";
  themeToggle?.classList.toggle("active", isDark);
  themeToggle?.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  themeToggle?.setAttribute("title", isDark ? "Switch to light mode" : "Switch to dark mode");
}

const savedTheme = localStorage.getItem("academic-site-theme") || "auto";
applyTheme(savedTheme);

themeToggle?.addEventListener("click", () => {
  const nextTheme = root.dataset.resolvedTheme === "dark" ? "light" : "dark";
  localStorage.setItem("academic-site-theme", nextTheme);
  applyTheme(nextTheme);
});

searchButton?.addEventListener("click", () => {
  const query = window.prompt("Search this page");
  if (query) {
    window.find(query);
  }
});

darkQuery.addEventListener("change", () => {
  if (root.dataset.theme === "auto") {
    applyTheme("auto");
  }
});

homeLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
    history.replaceState(null, "", window.location.pathname);
    setActiveNav("#home");
  });
});

// Track section starts, including sections much taller than the viewport.
function updateActiveNav() {
  const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
  const marker = Math.max(100, window.innerHeight * 0.2);
  let current;
  for (const section of sections) {
    if (!atEnd && section.getBoundingClientRect().top > marker) break;
    current = section;
  }
  setActiveNav(current ? `#${current.id}` : "#home");
}

let pendingFrame = 0;
function scheduleNavUpdate() {
  if (pendingFrame) return;
  pendingFrame = requestAnimationFrame(() => {
    pendingFrame = 0;
    updateActiveNav();
  });
}

window.addEventListener("scroll", scheduleNavUpdate, { passive: true });
window.addEventListener("resize", scheduleNavUpdate);
window.addEventListener("load", scheduleNavUpdate);
updateActiveNav();
