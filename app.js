(function () {
  "use strict";

  var THEME_KEY = "gnarty-theme";
  var root = document.documentElement;
  var header = document.querySelector("[data-site-header]");
  var themeButton = document.querySelector("[data-theme-toggle]");
  var themeLabel = document.querySelector("[data-theme-label]");

  function getSystemTheme() {
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
      return "light";
    }
    return "dark";
  }

  function getEffectiveTheme() {
    var explicit = root.getAttribute("data-theme");
    if (explicit === "dark" || explicit === "light") {
      return explicit;
    }
    return getSystemTheme();
  }

  function syncThemeButton() {
    if (!themeButton) return;
    var current = getEffectiveTheme();
    var next = current === "dark" ? "light" : "dark";
    themeButton.setAttribute("aria-label", "Switch to " + next + " theme");
    if (themeLabel) {
      themeLabel.textContent = current === "dark" ? "Light" : "Dark";
    }
  }

  function applyTheme(theme, persist) {
    root.setAttribute("data-theme", theme);
    if (persist) {
      try {
        window.localStorage.setItem(THEME_KEY, theme);
      } catch (_err) {
        // Storage unavailable; keep theme for current session.
      }
    }
    syncThemeButton();
  }

  if (themeButton) {
    syncThemeButton();
    themeButton.addEventListener("click", function () {
      var next = getEffectiveTheme() === "dark" ? "light" : "dark";
      applyTheme(next, true);
    });
  }

  if (window.matchMedia) {
    var mediaQuery = window.matchMedia("(prefers-color-scheme: light)");
    var onSystemChange = function () {
      if (!root.getAttribute("data-theme")) {
        syncThemeButton();
      }
    };
    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", onSystemChange);
    }
  }

  // Header elevation on scroll
  function updateHeaderScroll() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  }

  if (header) {
    updateHeaderScroll();
    window.addEventListener("scroll", updateHeaderScroll, { passive: true });
  }

  // Copy Discord username with safe fallback
  var copyButton = document.querySelector("[data-copy-discord]");
  var copyStatus = document.querySelector("[data-copy-status]");
  var copyTimer = null;

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-9999px";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_err) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function announceCopy(message) {
    if (!copyStatus) return;
    copyStatus.textContent = message;
    if (copyTimer) {
      window.clearTimeout(copyTimer);
    }
    copyTimer = window.setTimeout(function () {
      copyStatus.textContent = "";
    }, 3200);
  }

  if (copyButton) {
    copyButton.addEventListener("click", function () {
      var handle = copyButton.getAttribute("data-copy-discord") || "gnarty";
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard
          .writeText(handle)
          .then(function () {
            announceCopy("Copied " + handle + " to clipboard.");
          })
          .catch(function () {
            var copied = fallbackCopy(handle);
            announceCopy(copied ? "Copied " + handle + " to clipboard." : "Discord username: " + handle);
          });
      } else {
        var copied = fallbackCopy(handle);
        announceCopy(copied ? "Copied " + handle + " to clipboard." : "Discord username: " + handle);
      }
    });
  }

  // Progressive enhancement: domain filter buttons for Case Studies
  var filterBar = document.querySelector("[data-filter-bar]");
  var caseItems = Array.prototype.slice.call(document.querySelectorAll("[data-case-domain]"));
  var heroIndexLinks = Array.prototype.slice.call(document.querySelectorAll(".hero-index-link"));

  if (filterBar && caseItems.length > 0) {
    filterBar.hidden = false;
    var tabs = Array.prototype.slice.call(filterBar.querySelectorAll("[data-filter]"));

    var applyFilter = function (target) {
      tabs.forEach(function (item) {
        item.setAttribute("aria-pressed", String(item.getAttribute("data-filter") === target));
      });
      caseItems.forEach(function (article) {
        var domains = (article.getAttribute("data-case-domain") || "").split(/\s+/);
        var visible = target === "all" || domains.indexOf(target) !== -1;
        article.hidden = !visible;
      });
    };

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        applyFilter(tab.getAttribute("data-filter"));
      });
    });

    heroIndexLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        applyFilter("all");
      });
    });
  }

  // Active navigation highlighting
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav-links a[href^='#']"));
  if ("IntersectionObserver" in window && navLinks.length > 0) {
    var linkById = {};
    var sections = [];

    navLinks.forEach(function (link) {
      var id = link.getAttribute("href").slice(1);
      var section = document.getElementById(id);
      if (section) {
        linkById[id] = link;
        sections.push(section);
      }
    });

    if (sections.length > 0) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              var activeId = entry.target.id;
              navLinks.forEach(function (link) {
                link.setAttribute("aria-current", link === linkById[activeId] ? "true" : "false");
              });
            }
          });
        },
        { rootMargin: "-25% 0px -60% 0px", threshold: 0 }
      );

      sections.forEach(function (section) {
        observer.observe(section);
      });
    }
  }
})();
