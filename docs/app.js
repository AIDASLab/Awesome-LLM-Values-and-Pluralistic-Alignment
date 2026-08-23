// Static paper board. Data is generated from README.md; the categorization
// below affects only this page and keeps the public list unchanged.

const PAGE_SIZE = 24;

const FOCUS_GROUPS = [
  {
    id: "resources",
    label: "Resources & data",
    description: "Surveys, datasets, benchmarks, and reusable references",
    categories: ["Surveys & Resources", "Datasets & Benchmarks"],
  },
  {
    id: "human-values",
    label: "Human values in LLMs",
    description: "Theory, representation, evaluation, and steering",
    categories: [
      "Value Theory",
      "Representation & Extraction",
      "Measurement & Evaluation",
      "Alignment & Steering",
      "Other Related Works",
    ],
  },
  {
    id: "pluralism",
    label: "Pluralistic alignment",
    description: "Culture, social choice, pluralism, and simulation",
    categories: ["Pluralistic Alignment"],
  },
];

const CATEGORY_LABELS = {
  "Surveys & Resources": "Surveys & resources",
  "Datasets & Benchmarks": "Datasets & benchmarks",
  "Value Theory": "Value theory",
  "Representation & Extraction": "Representation & extraction",
  "Measurement & Evaluation": "Measurement & evaluation",
  "Alignment & Steering": "Alignment & steering",
  "Other Related Works": "Adjacent work",
  "Pluralistic Alignment": "Pluralistic alignment",
};

const CATEGORY_CLASSES = {
  "Surveys & Resources": "resources",
  "Datasets & Benchmarks": "datasets",
  "Value Theory": "theory",
  "Representation & Extraction": "representation",
  "Measurement & Evaluation": "evaluation",
  "Alignment & Steering": "alignment",
  "Other Related Works": "other",
  "Pluralistic Alignment": "pluralism",
};

const state = {
  focus: "all",
  category: "All",
  subcategory: "all",
  query: "",
  sort: "newest",
  page: 1,
  papers: [],
  summaryOnly: false,
  codeOnly: false,
  savedOnly: false,
  saved: readSaved(),
};

const elements = {
  focusOverview: document.querySelector("#focusOverview"),
  categoryTabs: document.querySelector("#categoryTabs"),
  subSelect: document.querySelector("#subSelect"),
  sortSelect: document.querySelector("#sortSelect"),
  searchInput: document.querySelector("#searchInput"),
  paperGrid: document.querySelector("#paperGrid"),
  pagination: document.querySelector("#pagination"),
  paperTotal: document.querySelector("#paperTotal"),
  summaryTotal: document.querySelector("#summaryTotal"),
  codeTotal: document.querySelector("#codeTotal"),
  resultCount: document.querySelector("#resultCount"),
  activeFilter: document.querySelector("#activeFilter"),
  summaryOnly: document.querySelector("#summaryOnly"),
  codeOnly: document.querySelector("#codeOnly"),
  savedOnly: document.querySelector("#savedOnly"),
  clearFilters: document.querySelector("#clearFilters"),
};

function readSaved() {
  try {
    return new Set(JSON.parse(localStorage.getItem("values-board-saved") || "[]"));
  } catch (_) {
    return new Set();
  }
}

function saveSaved() {
  localStorage.setItem("values-board-saved", JSON.stringify([...state.saved]));
}

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function categoriesFor(paper) {
  return (paper.categories && paper.categories.length ? paper.categories : ["Other Related Works"]).filter(Boolean);
}

function focusForCategory(category) {
  return FOCUS_GROUPS.find((group) => group.categories.includes(category))?.id || "human-values";
}

function primaryFocus(paper) {
  return focusForCategory(categoriesFor(paper)[0]);
}

function focusById(id) {
  return FOCUS_GROUPS.find((group) => group.id === id);
}

function labelForCategory(category) {
  return CATEGORY_LABELS[category] || category;
}

function matchesPaper(paper) {
  const categories = categoriesFor(paper);
  if (state.category !== "All") {
    if (!categories.includes(state.category)) return false;
  } else if (state.focus !== "all" && primaryFocus(paper) !== state.focus) {
    return false;
  }
  if (state.subcategory !== "all" && !(paper.subcategories || []).includes(state.subcategory)) return false;
  if (state.summaryOnly && !paper.summary) return false;
  if (state.codeOnly && !paper.code) return false;
  if (state.savedOnly && !state.saved.has(paper.id)) return false;

  const query = state.query.trim().toLowerCase();
  if (!query) return true;
  const haystack = [
    paper.title,
    paper.authors,
    paper.org,
    paper.venue,
    paper.year,
    paper.summary,
    categories.join(" "),
    (paper.subcategories || []).join(" "),
    (paper.tags || []).join(" "),
  ].join(" ").toLowerCase();
  return haystack.includes(query);
}

function comparePapers(a, b) {
  if (state.sort === "oldest") return (a.pubKey || 0) - (b.pubKey || 0) || a.title.localeCompare(b.title);
  if (state.sort === "venue") {
    return (b.venue ? 1 : 0) - (a.venue ? 1 : 0) || String(a.venue || "").localeCompare(String(b.venue || "")) || (b.pubKey || 0) - (a.pubKey || 0);
  }
  if (state.sort === "title") return a.title.localeCompare(b.title);
  return (b.pubKey || 0) - (a.pubKey || 0) || a.title.localeCompare(b.title);
}

function renderStats() {
  elements.paperTotal.textContent = state.papers.length.toLocaleString();
  elements.summaryTotal.textContent = state.papers.filter((paper) => paper.summary).length.toLocaleString();
  elements.codeTotal.textContent = state.papers.filter((paper) => paper.code).length.toLocaleString();
}

function renderFocusOverview() {
  const counts = Object.fromEntries(FOCUS_GROUPS.map((group) => [group.id, state.papers.filter((paper) => primaryFocus(paper) === group.id).length]));
  const total = Math.max(state.papers.length, 1);
  const bar = `<div class="focus-bar" aria-hidden="true">${FOCUS_GROUPS.map((group) => `<span class="focus-${group.id}" style="width:${(counts[group.id] / total) * 100}%"></span>`).join("")}</div>`;
  const cards = `<div class="focus-cards">${FOCUS_GROUPS.map((group) => {
    const active = state.focus === group.id && state.category === "All";
    return `<button type="button" class="focus-card focus-${group.id} ${active ? "is-active" : ""}" data-focus="${group.id}" aria-pressed="${active}"><span><strong>${escapeHtml(group.label)}</strong><small>${escapeHtml(group.description)}</small></span><b>${counts[group.id]}</b></button>`;
  }).join("")}</div>`;
  elements.focusOverview.innerHTML = bar + cards;
}

function renderTabs() {
  const allActive = state.focus === "all" && state.category === "All";
  const groups = FOCUS_GROUPS.map((group) => {
    const groupCount = state.papers.filter((paper) => primaryFocus(paper) === group.id).length;
    const focusActive = state.focus === group.id && state.category === "All";
    const categoryButtons = group.categories.map((category) => {
      const count = state.papers.filter((paper) => categoriesFor(paper).includes(category)).length;
      const active = state.category === category;
      return `<button class="category-button ${active ? "is-active" : ""}" type="button" data-category="${escapeHtml(category)}" aria-pressed="${active}"><span>${escapeHtml(labelForCategory(category))}</span><b>${count}</b></button>`;
    }).join("");
    return `<section class="filter-group"><button class="focus-heading focus-${group.id} ${focusActive ? "is-active" : ""}" type="button" data-focus="${group.id}" aria-pressed="${focusActive}"><span>${escapeHtml(group.label)}</span><b>${groupCount}</b></button><div class="category-list">${categoryButtons}</div></section>`;
  }).join("");
  elements.categoryTabs.innerHTML = `<button class="all-button ${allActive ? "is-active" : ""}" type="button" data-focus="all" aria-pressed="${allActive}"><span>All papers</span><b>${state.papers.length}</b></button>${groups}`;
}

function renderSubOptions() {
  const eligible = state.papers.filter((paper) => {
    if (state.category !== "All") return categoriesFor(paper).includes(state.category);
    if (state.focus !== "all") return primaryFocus(paper) === state.focus;
    return true;
  });
  const topics = [...new Set(eligible.flatMap((paper) => paper.subcategories || []).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  if (state.subcategory !== "all" && !topics.includes(state.subcategory)) state.subcategory = "all";
  elements.subSelect.innerHTML = `<option value="all">All topics</option>${topics.map((topic) => `<option value="${escapeHtml(topic)}" ${topic === state.subcategory ? "selected" : ""}>${escapeHtml(topic)}</option>`).join("")}`;
}

function metaRow(paper) {
  const bits = [];
  if (paper.venue) bits.push(`<strong>${escapeHtml(paper.venue)}</strong>`);
  if (paper.year) bits.push(escapeHtml(paper.year.replace(".", " · ")));
  if (paper.authors) bits.push(escapeHtml(paper.authors));
  if (paper.org) bits.push(escapeHtml(paper.org));
  return bits.map((bit) => `<span>${bit}</span>`).join("");
}

function categoryPills(paper) {
  return categoriesFor(paper).map((category) => `<span class="category-pill category-${CATEGORY_CLASSES[category] || "other"}">${escapeHtml(labelForCategory(category))}</span>`).join("");
}

function tagRow(paper) {
  const tags = [...(paper.subcategories || []), ...(paper.tags || [])]
    .filter(Boolean)
    .filter((tag, index, array) => array.indexOf(tag) === index)
    .filter((tag) => !/^\d{4}/.test(tag))
    .slice(0, 4);
  return tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("");
}

function paperCard(paper) {
  const saved = state.saved.has(paper.id);
  const summary = paper.summary ? `<p class="summary">${escapeHtml(paper.summary)}</p>` : "";
  const code = paper.code ? `<a href="${escapeHtml(paper.code)}" target="_blank" rel="noopener noreferrer">Code ↗</a>` : "";
  const project = paper.project ? `<a href="${escapeHtml(paper.project)}" target="_blank" rel="noopener noreferrer">Project ↗</a>` : "";
  return `<article class="paper-card">
    <div class="card-head"><div class="category-row">${categoryPills(paper)}</div><button class="save-button" type="button" data-save="${escapeHtml(paper.id)}" aria-pressed="${saved}" aria-label="${saved ? "Remove from" : "Add to"} saved papers"><span aria-hidden="true">${saved ? "★" : "☆"}</span></button></div>
    <h3><a href="${escapeHtml(paper.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(paper.title)}</a></h3>
    <div class="meta">${metaRow(paper)}</div>
    ${summary}
    <div class="tag-row">${tagRow(paper)}</div>
    <div class="card-footer"><div class="action-row"><a href="${escapeHtml(paper.url)}" target="_blank" rel="noopener noreferrer">Paper ↗</a>${code}${project}</div></div>
  </article>`;
}

function renderActiveFilter() {
  let label = "All research areas";
  if (state.category !== "All") label = labelForCategory(state.category);
  else if (state.focus !== "all") label = focusById(state.focus)?.label || label;
  if (state.subcategory !== "all") label += ` · ${state.subcategory}`;
  elements.activeFilter.textContent = label;
}

function renderPagination(totalItems) {
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  if (totalItems <= PAGE_SIZE) {
    elements.pagination.hidden = true;
    elements.pagination.innerHTML = "";
    return;
  }
  const current = Math.min(state.page, totalPages);
  const start = (current - 1) * PAGE_SIZE + 1;
  const end = Math.min(current * PAGE_SIZE, totalItems);
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter((page) => page === 1 || page === totalPages || Math.abs(page - current) <= 1);
  let previous = 0;
  const buttons = pages.map((page) => {
    const gap = previous && page - previous > 1 ? `<span class="page-gap">…</span>` : "";
    previous = page;
    return `${gap}<button type="button" data-page="${page}" ${page === current ? 'aria-current="page"' : ""}>${page}</button>`;
  }).join("");
  elements.pagination.hidden = false;
  elements.pagination.innerHTML = `<span>Showing ${start}–${end} of ${totalItems}</span><div><button type="button" data-page="${current - 1}" ${current === 1 ? "disabled" : ""}>Previous</button>${buttons}<button type="button" data-page="${current + 1}" ${current === totalPages ? "disabled" : ""}>Next</button></div>`;
}

function renderPapers() {
  const visible = state.papers.filter(matchesPaper).sort(comparePapers);
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  state.page = Math.min(Math.max(1, state.page), totalPages);
  const start = (state.page - 1) * PAGE_SIZE;
  const pageItems = visible.slice(start, start + PAGE_SIZE);
  elements.resultCount.textContent = `${visible.length.toLocaleString()} ${visible.length === 1 ? "paper" : "papers"}`;
  elements.paperGrid.innerHTML = pageItems.length ? pageItems.map(paperCard).join("") : `<div class="empty"><strong>No papers match these filters.</strong><span>Try clearing a topic or availability filter.</span></div>`;
  renderPagination(visible.length);
  renderActiveFilter();
}

function render() {
  renderStats();
  renderFocusOverview();
  renderTabs();
  renderSubOptions();
  renderPapers();
}

function resetPageAndRender() {
  state.page = 1;
  render();
}

function chooseFocus(focus) {
  state.focus = focus;
  state.category = "All";
  state.subcategory = "all";
  resetPageAndRender();
}

elements.focusOverview.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-focus]");
  if (!button) return;
  chooseFocus(button.dataset.focus);
  document.querySelector("#board").scrollIntoView({ behavior: "smooth" });
});

elements.categoryTabs.addEventListener("click", (event) => {
  const categoryButton = event.target.closest("button[data-category]");
  if (categoryButton) {
    state.category = categoryButton.dataset.category;
    state.focus = focusForCategory(state.category);
    state.subcategory = "all";
    resetPageAndRender();
    return;
  }
  const focusButton = event.target.closest("button[data-focus]");
  if (focusButton) chooseFocus(focusButton.dataset.focus);
});

elements.subSelect.addEventListener("change", () => { state.subcategory = elements.subSelect.value; resetPageAndRender(); });
elements.sortSelect.addEventListener("change", () => { state.sort = elements.sortSelect.value; resetPageAndRender(); });
elements.searchInput.addEventListener("input", () => { state.query = elements.searchInput.value; resetPageAndRender(); });
elements.summaryOnly.addEventListener("change", () => { state.summaryOnly = elements.summaryOnly.checked; resetPageAndRender(); });
elements.codeOnly.addEventListener("change", () => { state.codeOnly = elements.codeOnly.checked; resetPageAndRender(); });
elements.savedOnly.addEventListener("change", () => { state.savedOnly = elements.savedOnly.checked; resetPageAndRender(); });

elements.clearFilters.addEventListener("click", () => {
  Object.assign(state, { focus: "all", category: "All", subcategory: "all", query: "", sort: "newest", page: 1, summaryOnly: false, codeOnly: false, savedOnly: false });
  elements.searchInput.value = "";
  elements.sortSelect.value = "newest";
  elements.summaryOnly.checked = false;
  elements.codeOnly.checked = false;
  elements.savedOnly.checked = false;
  render();
});

elements.pagination.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-page]");
  if (!button || button.disabled) return;
  state.page = Number(button.dataset.page);
  renderPapers();
  document.querySelector(".results-head").scrollIntoView({ behavior: "smooth", block: "start" });
});

elements.paperGrid.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-save]");
  if (!button) return;
  const id = button.dataset.save;
  if (state.saved.has(id)) state.saved.delete(id);
  else state.saved.add(id);
  saveSaved();
  renderPapers();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) {
    event.preventDefault();
    elements.searchInput.focus();
  }
});

async function loadPapers() {
  elements.paperGrid.innerHTML = `<div class="empty"><strong>Loading papers…</strong></div>`;
  try {
    const response = await fetch("./data.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`Unable to load data (${response.status})`);
    const data = await response.json();
    state.papers = data.papers || [];
    render();
  } catch (error) {
    elements.paperGrid.innerHTML = `<div class="empty"><strong>Failed to load the paper collection.</strong><span>${escapeHtml(error.message)}</span></div>`;
    elements.resultCount.textContent = "Unavailable";
  }
}

loadPapers();
