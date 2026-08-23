// Static research atlas for Awesome-LLM-Values-and-Pluralistic-Alignment.
// The README remains the source of paper records; this file adds a faceted,
// page-only taxonomy for exploration without changing the public list.

const PAGE_SIZE = 20;

const AREAS = [
  { id: "foundations", label: "Foundations", verb: "Ground", description: "Value theory, pluralism, and social choice" },
  { id: "represent", label: "Represent", verb: "Represent", description: "Identify, embed, discover, and profile values" },
  { id: "evaluate", label: "Evaluate", verb: "Evaluate", description: "Measure orientation, reasoning, and robustness" },
  { id: "align", label: "Align", verb: "Align", description: "Train, steer, and culturally adapt models" },
  { id: "society", label: "Pluralism & Society", verb: "Simulate", description: "Cover viewpoints, populations, and societies" },
  { id: "resources", label: "Resources", verb: "Resource", description: "Collections, lectures, and supporting material" },
];

const SCOPES = [
  { id: "general", label: "Model / general", mapLabel: "Model or general" },
  { id: "person-group", label: "Person / group", mapLabel: "Person, group, or culture" },
  { id: "population", label: "Population / society", mapLabel: "Population or society" },
];

const ARTIFACTS = [
  "Theory",
  "Survey / position",
  "Dataset",
  "Benchmark",
  "Method / model",
  "Empirical study",
  "Inventory / resource",
];

const MODE_DEFS = [
  { id: "multicultural", label: "Multicultural", description: "Across cultures and value systems", pattern: /multicultural|cross-cultural|cultural alignment|culture/i },
  { id: "social-choice", label: "Social choice", description: "Aggregate conflicting preferences", pattern: /social choice|aggregation|borda|arrow/i },
  { id: "overton", label: "Overton", description: "Cover the reasonable spectrum", pattern: /overton|full spectrum/i },
  { id: "steerable", label: "Steerable", description: "Represent a chosen target", pattern: /steerable pluralism|persona steering|personaliz|target user/i },
  { id: "distributional", label: "Distributional", description: "Match population distributions", pattern: /distributional pluralism|distributional alignment|opinion distribution/i },
  { id: "simulation", label: "Simulation", description: "Model people and societies", pattern: /social simulation|population simulation|digital twin|silicon sampling/i },
];

const state = {
  area: "all",
  topic: "all",
  scope: "all",
  artifact: "all",
  framework: "all",
  mode: "all",
  query: "",
  sort: "newest",
  page: 1,
  view: "list",
  codeOnly: false,
  summaryOnly: false,
  savedOnly: false,
  papers: [],
  saved: readSaved(),
};

const elements = {
  search: document.querySelector("#searchInput"),
  paperTotal: document.querySelector("#paperTotal"),
  summaryTotal: document.querySelector("#summaryTotal"),
  codeTotal: document.querySelector("#codeTotal"),
  latestYear: document.querySelector("#latestYear"),
  areaLegend: document.querySelector("#areaLegend"),
  researchMap: document.querySelector("#researchMap"),
  trendChart: document.querySelector("#trendChart"),
  modeList: document.querySelector("#modeList"),
  areaFilters: document.querySelector("#areaFilters"),
  topic: document.querySelector("#topicSelect"),
  scope: document.querySelector("#scopeSelect"),
  artifact: document.querySelector("#artifactSelect"),
  framework: document.querySelector("#frameworkSelect"),
  codeOnly: document.querySelector("#codeOnly"),
  summaryOnly: document.querySelector("#summaryOnly"),
  savedOnly: document.querySelector("#savedOnly"),
  sort: document.querySelector("#sortSelect"),
  clear: document.querySelector("#clearFilters"),
  activeFilters: document.querySelector("#activeFilters"),
  resultSummary: document.querySelector("#resultSummary"),
  paperGrid: document.querySelector("#paperGrid"),
  pagination: document.querySelector("#pagination"),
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

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function pathsFor(paper) {
  if (paper.paths && paper.paths.length) return paper.paths;
  const categories = paper.categories || [];
  const subcategories = paper.subcategories || [""];
  return categories.map((category, index) => ({
    category,
    subcategory: subcategories[index] || subcategories[0] || "",
  }));
}

function areaForPath(path) {
  const category = path.category || "";
  const topic = path.subcategory || "";
  const combined = category + " " + topic;

  if (category === "Value Theory" || /Theoretical Foundations/i.test(topic)) return "foundations";
  if (category === "Representation & Extraction") return "represent";
  if (category === "Measurement & Evaluation") return "evaluate";
  if (category === "Alignment & Steering") return "align";
  if (category === "Other Related Works") return "society";

  if (category === "Datasets & Benchmarks") {
    if (/Value Annotation/i.test(topic)) return "represent";
    if (/Public Opinion|Cultural/i.test(topic)) return "society";
    if (/Psychometric|Survey Dataset/i.test(topic)) return "foundations";
    return "evaluate";
  }

  if (category === "Surveys & Resources") {
    if (/Github|Blogs|Lectures/i.test(topic)) return "resources";
    if (/Evaluation|Psychometric|Representativeness/i.test(topic)) return "evaluate";
    if (/General LLM Alignment/i.test(topic)) return "align";
    if (/Social Simulation|Cultural|Pluralistic|Social Choice/i.test(topic)) return "society";
    return "resources";
  }

  if (category === "Pluralistic Alignment") {
    if (/Theoretical Foundations/i.test(topic)) return "foundations";
    if (/Evaluation|Benchmark/i.test(topic)) return "evaluate";
    if (/Methods|Steerable|Training|Steering|Cultural Alignment/i.test(topic)) return "align";
    return "society";
  }

  return /resource|repo|lecture/i.test(combined) ? "resources" : "society";
}

function deriveScope(text) {
  if (/distributional pluralism|distributional alignment|social simulation|population simulation|social choice|overton|institution|societ|public opinion|digital twin|silicon sampling/i.test(text)) {
    return "population";
  }
  if (/multicultural|cross-cultural|culture|persona|individual|personaliz|user profile|value profiling|group/i.test(text)) {
    return "person-group";
  }
  return "general";
}

function deriveArtifact(paper, text) {
  const categories = paper.categories || [];
  const tags = paper.tags || [];
  if (categories.includes("Value Theory") || /Theoretical Foundations/.test(text)) return "Theory";
  if (/Psychometric Inventor/i.test(text)) return "Inventory / resource";
  if (tags.some((tag) => /^Benchmark$/i.test(tag)) || /\bbenchmark\b/i.test(text) && categories.includes("Datasets & Benchmarks")) return "Benchmark";
  if (tags.some((tag) => /^Dataset$/i.test(tag)) || categories.includes("Datasets & Benchmarks")) return "Dataset";
  if (categories.includes("Surveys & Resources") || /survey|position paper|perspective|taxonomy|roadmap|github repos|blogs|lectures/i.test(text)) return "Survey / position";
  if (categories.includes("Representation & Extraction") || categories.includes("Alignment & Steering") || /Methods:|steering|alignment framework/i.test(text)) return "Method / model";
  return "Empirical study";
}

function deriveFrameworks(paper, text) {
  const source = (paper.tags || []).join(" ") + " " + text;
  const frameworks = [];
  if (/schwartz|basic human values/i.test(source)) frameworks.push("Schwartz values");
  if (/\bMFT\b|moral foundations/i.test(source)) frameworks.push("Moral Foundations");
  if (/hofstede|inglehart|cross-cultural|multicultural|cultural values/i.test(source)) frameworks.push("Cultural values");
  if (/morality|\bmoral\b|ethics/i.test(source)) frameworks.push("Morality & ethics");
  if (/political|civic|human rights|ideolog/i.test(source)) frameworks.push("Political & civic");
  return unique(frameworks);
}

function decoratePaper(paper) {
  const paths = pathsFor(paper);
  const topics = unique(paths.map((path) => path.subcategory));
  const areaTopics = {};
  paths.forEach((path) => {
    const area = areaForPath(path);
    if (!areaTopics[area]) areaTopics[area] = [];
    if (path.subcategory && !areaTopics[area].includes(path.subcategory)) areaTopics[area].push(path.subcategory);
  });
  const text = [
    paper.title,
    paper.summary,
    paper.authors,
    paper.org,
    ...(paper.tags || []),
    ...paths.flatMap((path) => [path.category, path.subcategory]),
  ].join(" ");
  const areas = unique(paths.map(areaForPath));
  const modes = MODE_DEFS.filter((mode) => mode.pattern.test(text)).map((mode) => mode.id);
  return {
    ...paper,
    paths,
    topics,
    areaTopics,
    areas: areas.length ? areas : ["resources"],
    scope: deriveScope(text),
    artifact: deriveArtifact(paper, text),
    frameworks: deriveFrameworks(paper, text),
    modes,
    searchText: text.toLowerCase(),
  };
}

function areaById(id) {
  return AREAS.find((area) => area.id === id);
}

function matchesPaper(paper) {
  if (state.area !== "all" && !paper.areas.includes(state.area)) return false;
  if (state.topic !== "all") {
    const availableTopics = state.area === "all" ? paper.topics : paper.areaTopics[state.area] || [];
    if (!availableTopics.includes(state.topic)) return false;
  }
  if (state.scope !== "all" && paper.scope !== state.scope) return false;
  if (state.artifact !== "all" && paper.artifact !== state.artifact) return false;
  if (state.framework !== "all" && !paper.frameworks.includes(state.framework)) return false;
  if (state.mode !== "all" && !paper.modes.includes(state.mode)) return false;
  if (state.codeOnly && !paper.code) return false;
  if (state.summaryOnly && !paper.summary) return false;
  if (state.savedOnly && !state.saved.has(paper.id)) return false;
  const query = state.query.trim().toLowerCase();
  return !query || paper.searchText.includes(query);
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
  const years = state.papers.map((paper) => Number(String(paper.year || "").slice(0, 4))).filter(Boolean);
  elements.latestYear.textContent = years.length ? Math.max(...years) : "—";
}

function renderLegend() {
  elements.areaLegend.innerHTML = AREAS.slice(0, 5).map((area) =>
    `<span><i class="area-dot area-${area.id}"></i>${escapeHtml(area.label)}</span>`,
  ).join("");
}

function renderResearchMap() {
  const mapAreas = AREAS.slice(0, 5);
  const header = `<div class="map-corner">Research goal ↓ · Social scope →</div>${SCOPES.map((scope) => `<div class="map-column-label">${escapeHtml(scope.mapLabel)}</div>`).join("")}`;
  const rows = mapAreas.map((area) => {
    const label = `<div class="map-row-label area-${area.id}"><strong>${escapeHtml(area.verb)}</strong><span>${escapeHtml(area.description)}</span></div>`;
    const cells = SCOPES.map((scope) => {
      const count = state.papers.filter((paper) => paper.areas.includes(area.id) && paper.scope === scope.id).length;
      return `<button class="map-cell area-${area.id}" type="button" data-map-area="${area.id}" data-map-scope="${scope.id}" ${count ? "" : "disabled"}><strong>${count}</strong><span>${count === 1 ? "paper" : "papers"}</span></button>`;
    }).join("");
    return label + cells;
  }).join("");
  elements.researchMap.innerHTML = header + rows;
}

function primaryArea(paper) {
  return paper.areas.find((area) => area !== "resources") || paper.areas[0] || "resources";
}

function renderTrends() {
  const years = [2020, 2021, 2022, 2023, 2024, 2025, 2026];
  const series = years.map((year) => {
    const counts = Object.fromEntries(AREAS.map((area) => [area.id, 0]));
    state.papers.forEach((paper) => {
      if (Number(String(paper.year || "").slice(0, 4)) === year) counts[primaryArea(paper)] += 1;
    });
    return { year, counts, total: Object.values(counts).reduce((sum, count) => sum + count, 0) };
  });
  const max = Math.max(...series.map((item) => item.total), 1);
  elements.trendChart.innerHTML = series.map((item) => {
    const segments = AREAS.map((area) => {
      const count = item.counts[area.id];
      if (!count) return "";
      const height = (count / max) * 100;
      return `<span class="trend-segment area-${area.id}" style="height:${height}%" title="${escapeHtml(area.label)}: ${count}"></span>`;
    }).join("");
    return `<div class="trend-column"><div class="trend-total">${item.total}</div><div class="trend-bar">${segments}</div><div class="trend-year">${item.year}</div></div>`;
  }).join("");
}

function renderModes() {
  elements.modeList.innerHTML = MODE_DEFS.map((mode) => {
    const count = state.papers.filter((paper) => paper.modes.includes(mode.id)).length;
    return `<button type="button" data-mode="${mode.id}"><span><strong>${escapeHtml(mode.label)}</strong><small>${escapeHtml(mode.description)}</small></span><b>${count}</b></button>`;
  }).join("");
}

function renderAreaFilters() {
  const buttons = [{ id: "all", label: "All research", description: "" }, ...AREAS];
  elements.areaFilters.innerHTML = buttons.map((area) => {
    const count = area.id === "all" ? state.papers.length : state.papers.filter((paper) => paper.areas.includes(area.id)).length;
    const active = state.area === area.id;
    return `<button class="area-filter ${active ? "is-active" : ""}" type="button" data-area="${area.id}" aria-pressed="${active}"><span>${escapeHtml(area.label)}</span><b>${count}</b></button>`;
  }).join("");
}

function fillSelect(select, items, selected, allLabel) {
  select.innerHTML = `<option value="all">${escapeHtml(allLabel)}</option>` + items.map((item) => `<option value="${escapeHtml(item)}" ${item === selected ? "selected" : ""}>${escapeHtml(item)}</option>`).join("");
}

function renderFilterOptions() {
  const areaPapers = state.area === "all" ? state.papers : state.papers.filter((paper) => paper.areas.includes(state.area));
  const topics = unique(areaPapers.flatMap((paper) => state.area === "all" ? paper.topics : paper.areaTopics[state.area] || [])).sort((a, b) => a.localeCompare(b));
  if (state.topic !== "all" && !topics.includes(state.topic)) state.topic = "all";
  fillSelect(elements.topic, topics, state.topic, "All topics");
  elements.scope.innerHTML = '<option value="all">All scopes</option>' + SCOPES.map((scope) => `<option value="${scope.id}" ${scope.id === state.scope ? "selected" : ""}>${escapeHtml(scope.label)}</option>`).join("");
  fillSelect(elements.artifact, ARTIFACTS, state.artifact, "All contributions");
  const frameworks = unique(state.papers.flatMap((paper) => paper.frameworks)).sort((a, b) => a.localeCompare(b));
  fillSelect(elements.framework, frameworks, state.framework, "All frameworks");
}

function filterLabel(key, value) {
  if (key === "area") return areaById(value)?.label || value;
  if (key === "scope") return SCOPES.find((scope) => scope.id === value)?.label || value;
  if (key === "mode") return MODE_DEFS.find((mode) => mode.id === value)?.label || value;
  return value;
}

function renderActiveFilters() {
  const filters = [
    ["area", state.area], ["topic", state.topic], ["scope", state.scope], ["artifact", state.artifact],
    ["framework", state.framework], ["mode", state.mode],
  ].filter(([, value]) => value !== "all");
  if (state.codeOnly) filters.push(["codeOnly", "Has code"]);
  if (state.summaryOnly) filters.push(["summaryOnly", "Has TL;DR"]);
  if (state.savedOnly) filters.push(["savedOnly", "Saved"]);
  elements.activeFilters.innerHTML = filters.map(([key, value]) => `<button type="button" data-clear-filter="${key}">${escapeHtml(filterLabel(key, value))}<span aria-hidden="true">×</span></button>`).join("");
  elements.activeFilters.hidden = filters.length === 0;
}

function metaRow(paper) {
  const bits = [];
  if (paper.authors) bits.push(escapeHtml(paper.authors));
  if (paper.venue) bits.push(`<strong>${escapeHtml(paper.venue)}</strong>`);
  if (paper.year) bits.push(escapeHtml(paper.year.replace(".", " · ")));
  if (paper.org) bits.push(escapeHtml(paper.org));
  return bits.map((bit) => `<span>${bit}</span>`).join("");
}

function paperCard(paper) {
  const area = areaById(primaryArea(paper)) || AREAS[5];
  const scope = SCOPES.find((item) => item.id === paper.scope);
  const topic = paper.areaTopics[area.id]?.[0] || paper.topics[0] || paper.paths[0]?.category || "General";
  const saved = state.saved.has(paper.id);
  const frameworks = paper.frameworks.slice(0, 2).map((item) => `<span class="paper-tag">${escapeHtml(item)}</span>`).join("");
  const extraTags = (paper.tags || []).filter((tag) => !/^Dataset$|^Benchmark$/i.test(tag) && !/^\d{4}/.test(tag)).slice(0, 2).map((tag) => `<span class="paper-tag muted-tag">${escapeHtml(tag)}</span>`).join("");
  const summary = paper.summary ? `<p class="paper-summary">${escapeHtml(paper.summary)}</p>` : "";
  const code = paper.code ? `<a href="${escapeHtml(paper.code)}" target="_blank" rel="noopener noreferrer">Code ↗</a>` : "";
  const project = paper.project ? `<a href="${escapeHtml(paper.project)}" target="_blank" rel="noopener noreferrer">Project ↗</a>` : "";
  return `<article class="paper-card area-${area.id}">
    <div class="paper-accent" aria-hidden="true"></div>
    <div class="paper-content">
      <div class="paper-path"><span>${escapeHtml(area.label)}</span><i>›</i><span>${escapeHtml(topic)}</span><i>·</i><span>${escapeHtml(scope?.label || "General")}</span></div>
      <div class="paper-title-row">
        <h3><a href="${escapeHtml(paper.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(paper.title)}</a></h3>
        <button class="save-button" type="button" data-save="${escapeHtml(paper.id)}" aria-pressed="${saved}" aria-label="${saved ? "Remove from" : "Add to"} saved papers"><span aria-hidden="true">${saved ? "★" : "☆"}</span></button>
      </div>
      <div class="paper-meta">${metaRow(paper)}</div>
      ${summary}
      <div class="paper-bottom">
        <div class="paper-tags"><span class="artifact-tag">${escapeHtml(paper.artifact)}</span>${frameworks}${extraTags}</div>
        <div class="paper-actions"><a href="${escapeHtml(paper.url)}" target="_blank" rel="noopener noreferrer">Paper ↗</a>${code}${project}</div>
      </div>
    </div>
  </article>`;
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
    const gap = previous && page - previous > 1 ? `<span>…</span>` : "";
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
  elements.resultSummary.textContent = `${visible.toLocaleString()} ${visible.length === 1 ? "paper" : "papers"} match the current view`;
  elements.paperGrid.className = `paper-list view-${state.view}`;
  elements.paperGrid.innerHTML = pageItems.length ? pageItems.map(paperCard).join("") : `<div class="empty-state"><strong>No papers match these filters.</strong><span>Try removing a topic, scope, or availability filter.</span></div>`;
  renderPagination(visible.length);
}

function syncControls() {
  elements.scope.value = state.scope;
  elements.artifact.value = state.artifact;
  elements.framework.value = state.framework;
  elements.codeOnly.checked = state.codeOnly;
  elements.summaryOnly.checked = state.summaryOnly;
  elements.savedOnly.checked = state.savedOnly;
  elements.sort.value = state.sort;
  document.querySelectorAll("[data-view]").forEach((button) => {
    const active = button.dataset.view === state.view;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function renderExplore() {
  renderAreaFilters();
  renderFilterOptions();
  renderActiveFilters();
  syncControls();
  renderPapers();
}

function resetPageAndRender() {
  state.page = 1;
  renderExplore();
}

elements.areaFilters.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-area]");
  if (!button) return;
  state.area = button.dataset.area;
  state.topic = "all";
  resetPageAndRender();
});

elements.researchMap.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-map-area]");
  if (!button) return;
  state.area = button.dataset.mapArea;
  state.scope = button.dataset.mapScope;
  state.topic = "all";
  resetPageAndRender();
  document.querySelector("#explore").scrollIntoView({ behavior: "smooth" });
});

elements.modeList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-mode]");
  if (!button) return;
  state.mode = button.dataset.mode;
  state.area = "all";
  state.topic = "all";
  resetPageAndRender();
  document.querySelector("#explore").scrollIntoView({ behavior: "smooth" });
});

elements.topic.addEventListener("change", () => { state.topic = elements.topic.value; resetPageAndRender(); });
elements.scope.addEventListener("change", () => { state.scope = elements.scope.value; resetPageAndRender(); });
elements.artifact.addEventListener("change", () => { state.artifact = elements.artifact.value; resetPageAndRender(); });
elements.framework.addEventListener("change", () => { state.framework = elements.framework.value; resetPageAndRender(); });
elements.sort.addEventListener("change", () => { state.sort = elements.sort.value; resetPageAndRender(); });
elements.codeOnly.addEventListener("change", () => { state.codeOnly = elements.codeOnly.checked; resetPageAndRender(); });
elements.summaryOnly.addEventListener("change", () => { state.summaryOnly = elements.summaryOnly.checked; resetPageAndRender(); });
elements.savedOnly.addEventListener("change", () => { state.savedOnly = elements.savedOnly.checked; resetPageAndRender(); });
elements.search.addEventListener("input", () => { state.query = elements.search.value; resetPageAndRender(); });

elements.activeFilters.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-clear-filter]");
  if (!button) return;
  const key = button.dataset.clearFilter;
  if (["codeOnly", "summaryOnly", "savedOnly"].includes(key)) state[key] = false;
  else state[key] = "all";
  if (key === "area") state.topic = "all";
  resetPageAndRender();
});

elements.clear.addEventListener("click", () => {
  Object.assign(state, { area: "all", topic: "all", scope: "all", artifact: "all", framework: "all", mode: "all", query: "", codeOnly: false, summaryOnly: false, savedOnly: false, page: 1 });
  elements.search.value = "";
  renderExplore();
});

document.querySelector(".view-actions").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-view]");
  if (!button) return;
  state.view = button.dataset.view;
  syncControls();
  renderPapers();
});

elements.pagination.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-page]");
  if (!button || button.disabled) return;
  state.page = Number(button.dataset.page);
  renderPapers();
  document.querySelector("#explore-title").scrollIntoView({ behavior: "smooth", block: "start" });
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
  const target = event.target;
  if (event.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(target.tagName)) {
    event.preventDefault();
    elements.search.focus();
  }
});

async function loadPapers() {
  elements.paperGrid.innerHTML = `<div class="empty-state"><strong>Loading the research atlas…</strong></div>`;
  try {
    const response = await fetch("./data.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`Unable to load data (${response.status})`);
    const data = await response.json();
    state.papers = (data.papers || []).map(decoratePaper);
    renderStats();
    renderLegend();
    renderResearchMap();
    renderTrends();
    renderModes();
    renderExplore();
  } catch (error) {
    elements.paperGrid.innerHTML = `<div class="empty-state"><strong>The paper collection could not be loaded.</strong><span>${escapeHtml(error.message)}</span></div>`;
    elements.resultSummary.textContent = "Collection unavailable";
  }
}

loadPapers();
