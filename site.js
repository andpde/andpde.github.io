/* This file enhances the static pages. All content is also available without JavaScript. */
(() => {
  "use strict";
  const one = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));

  // Mobile navigation
  const menu = one(".menu-toggle");
  const expanded = () => menu.getAttribute("aria-expanded") === "true";
  const setMenu = open => {
    menu.setAttribute("aria-expanded", String(open));
    menu.querySelector("span").textContent = open ? "Close" : "Menu";
  };
  menu.hidden = false;
  menu.addEventListener("click", () => setMenu(!expanded()));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && expanded()) {
      setMenu(false);
      menu.focus();
    }
  });
  function closeOutside(event) {
    if (expanded() && !event.target.closest(".site-header")) setMenu(false);
  }
  document.addEventListener("click", closeOutside);
  document.addEventListener("focusin", closeOutside);
  window.matchMedia("(max-width:880px)").addEventListener("change", () => setMenu(false));
  window.addEventListener("pagehide", () => setMenu(false));

  // Keep filters linkable on GitHub Pages. Local files work without History API access.
  function setQuery(data) {
    if (!/^https?:$/.test(location.protocol)) return;
    const url = new URL(location.href);
    for (const [name, value] of Object.entries(data)) {
      if (value) url.searchParams.set(name, value);
      else url.searchParams.delete(name);
    }
    try { history.replaceState(null, "", url); } catch { /* History can be restricted in previews. */ }
  }
  const query = new URLSearchParams(location.search);

  // The same person can belong to both universities.
  const campuses = one("#campuses");
  if (campuses) {
    const buttons = all("#campuses button");
    const groups = all(".member-group");
    const people = all(".person");
    function filterMembers(place) {
      buttons.forEach(button => button.setAttribute("aria-pressed", String(place === button.dataset.place)));
      people.forEach(person => {
        person.hidden = place !== "all" && !person.dataset.affiliation.split(" ").includes(place);
      });
      groups.forEach(group => { group.hidden = !group.querySelector(".person:not([hidden])"); });
      one("#member-count").textContent = people.filter(p => !p.hidden).length + " members shown";
      setQuery({ place: place === "all" ? "" : place });
    }
    buttons.forEach(button => button.addEventListener("click", () => filterMembers(button.dataset.place)));
    campuses.hidden = false;
    const initial = buttons.find(button => button.dataset.place === query.get("place"));
    filterMembers(initial ? initial.dataset.place : "all");
  }

  // Publication titles, names, citations, article identifiers and dates are searchable.
  const form = one(".filters");
  if (form) {
    const normalize = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[\u2010-\u2015-]/g, " ").replace(/\s+/g," ").trim().toLowerCase();
    const search = form.elements.q;
    const type = form.elements.type;
    const year = form.elements.year;
    const status = one("#results");
    const pager = one("#pager");
    const size = 10;
    const items = all(".paper").map(el => {
      const year = el.querySelector("time").textContent.trim();
      const links = Array.from(el.querySelectorAll("a"), a => a.href).join(" ");
      const citation = el.querySelector(".citation").textContent;
      return {
        el, year, type: el.dataset.type, label: el.querySelector(".paper-number"),
        haystack: normalize([el.dataset.names, year, el.dataset.type, citation, links].join(" "))
      };
    });
    const years = [...new Set(items.map(item => item.year))].sort().reverse();
    years.forEach(value => year.add(new Option(value, value)));
    search.value = query.get("q") || "";
    if (years.includes(query.get("year"))) year.value = query.get("year");
    if (["article", "preprint"].includes(query.get("type"))) type.value = query.get("type");
    let page = 1;
    function update(requestedPage = 1, move = false) {
      const phrase = normalize(search.value);
      const words = /^[a-z]\. /.test(phrase) ? [phrase] : phrase.split(" ");
      const results = items.filter(item => {
        const match = (!year.value || year.value === item.year) &&
          (!type.value || type.value === item.type) &&
          words.every(word => item.haystack.includes(word));
        item.el.classList.toggle("no-match", !match);
        item.el.hidden = true;
        return match;
      });
      // Number the entire filtered list, then show the requested page.
      const n = results.length;
      results.forEach(({label}, index) => {
        label.textContent = "[" + (n - index) + "]";
      });
      const pages = Math.ceil(n / size);
      page = Math.max(1, Math.min(requestedPage, pages));
      const start = (page - 1) * size;
      results.slice(start, start + size).forEach(item => { item.el.hidden = false; });
      status.textContent = !n ? "No papers found. Try a surname or clear the filters." :
        n === 1 ? "1 paper" : "Showing " + (start + 1) + "–" + Math.min(n, start + size) + " of " + n + " papers";
      pager.hidden = pages < 2;
      one("#pager span").textContent = "Page " + page + " of " + pages;
      one(".back").disabled = page === 1;
      one(".forward").disabled = page >= pages;
      setQuery({q: search.value.trim(), type: type.value, year: year.value, page: page === 1 ? "" : String(page)});
      if (move) {
        status.tabIndex = -1;
        status.focus({preventScroll:true});
        status.scrollIntoView({block:"start"});
      }
    }
    form.addEventListener("input", () => update());
    form.addEventListener("submit", event => { event.preventDefault(); update(); });
    form.addEventListener("reset", event => {
      event.preventDefault();
      search.value = type.value = year.value = "";
      update();
      search.focus();
    });
    one(".back").addEventListener("click", () => update(page - 1, true));
    one(".forward").addEventListener("click", () => update(page + 1, true));
    form.hidden = false;
    update(parseInt(query.get("page"), 10) || 1);
  }

  // The email address is also a regular mailto link.
  const copy = one(".copy");
  if (copy && navigator.clipboard) {
    copy.hidden = false;
    let timer;
    copy.addEventListener("click", async () => {
      const email = one(".group-mail a");
      const label = copy.querySelector("span");
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(email.textContent.trim());
        label.textContent = "Copied";
      } catch {
        const selection = window.getSelection();
        selection.selectAllChildren(email);
        label.textContent = "Email selected. Use Copy.";
      }
      timer = setTimeout(() => { label.textContent = "Copy email"; }, 3500);
    });
  }
})();
