import { DOMAIN_LABELS, LEVEL_LABELS, t } from "./i18n.js";
import {
  clearHistory,
  exportCurrentUserJson,
  getCurrentUser,
  isFavorite,
  loginUser,
  logoutUser,
  recordAttempt,
  refreshCurrentUser,
  registerUser,
  removeHistoryItem,
  toggleFavorite
} from "./services/accountService.js";
import {
  addAssignment,
  createClass,
  deleteAssignment,
  deleteClass,
  getClassById,
  getClassesForUser,
  joinClassByPin,
  leaveClass,
  syncClassesForUser
} from "./services/classService.js";

const state = {
  lang: "en",
  user: null,
  allQuestions: [],
  questionById: new Map(),
  account: {
    authTab: "login", // login | register
    activeTab: "history", // history | favorites | profile
    historyFilter: "all" // all | wrong | correct
  },
  classroom: {
    activeClassId: null,
    pickerSearch: "",
    pickerLevel: "ALL",
    pickerDomain: "ALL",
    pickerPage: 1,
    pickerPageSize: 25,
    selectedQuestionIds: []
  },
  filters: {
    search: "",
    level: "ALL",
    domains: new Set(["ALL"]),
    bilingualOnly: false,
    countMode: "all",
    randomCount: 10,
    shuffle: true
  },
  previewPage: 1,
  previewPageSize: 20,
  previewOpen: true,
  currentView: "setup", // setup | practice | exam | result
  sessionQuestions: [],
  practice: {
    index: 0,
    compareAlt: false,
    // questionId -> { selected: string[], submitted: boolean, inspectedOptionId: string | null }
    records: {}
  },
  exam: {
    index: 0,
    compareAlt: false,
    // questionId -> string[]
    answers: {},
    showReview: false,
    lastResult: null
  }
};

const els = {};

function cacheElements() {
  const ids = [
    "brand-home",
    "btn-open-class",
    "btn-open-account",
    "account-top-label",
    "search-input",
    "btn-reset-filters",
    "level-chips",
    "domain-chips",
    "matched-count",
    "random-count-input",
    "bilingual-only-chk",
    "shuffle-questions-chk",
    "btn-start-practice",
    "btn-start-exam",
    "btn-toggle-preview",
    "preview-page-note",
    "preview-list",
    "preview-pagination",
    "question-hover-popover",
    "view-setup",
    "view-practice",
    "view-exam",
    "view-result",
    "view-account",
    "btn-account-back",
    "account-role-badge",
    "account-header-name",
    "account-auth-panel",
    "account-dashboard-panel",
    "auth-error",
    "form-login",
    "login-username",
    "login-password",
    "form-register",
    "reg-username",
    "reg-displayname",
    "reg-password",
    "dashboard-greeting",
    "dashboard-subtitle",
    "btn-logout",
    "tab-count-history",
    "tab-count-favorites",
    "pane-history",
    "pane-favorites",
    "pane-profile",
    "history-filter-chips",
    "history-count-summary",
    "btn-review-history",
    "btn-clear-history",
    "history-list",
    "favorites-count-summary",
    "btn-review-fav-practice",
    "btn-review-fav-exam",
    "favorites-list",
    "profile-info-grid",
    "btn-export-json",
    "btn-profile-logout",
    "view-class",
    "class-need-login",
    "btn-class-goto-login",
    "class-list-panel",
    "class-create-card",
    "form-create-class",
    "new-class-name",
    "class-join-card",
    "form-join-class",
    "join-class-pin",
    "class-feedback",
    "classes-grid",
    "class-detail-panel",
    "btn-class-detail-back",
    "class-detail-role-badge",
    "class-detail-stats",
    "class-detail-name",
    "class-detail-teacher",
    "class-detail-pin",
    "btn-copy-pin",
    "assignment-builder-card",
    "assignment-title-input",
    "picker-selected-count",
    "picker-selected-list",
    "picker-search-input",
    "picker-level-chips",
    "picker-domain-chips",
    "picker-limit-note",
    "picker-results-list",
    "picker-pagination",
    "assignment-feedback",
    "btn-save-assignment",
    "class-assignments-list",
    "btn-practice-back",
    "btn-practice-fav",
    "practice-progress-text",
    "practice-progress-fill",
    "practice-meta-badges",
    "btn-practice-compare",
    "practice-stem",
    "practice-stem-alt",
    "practice-options",
    "practice-multi-submit-row",
    "btn-practice-check",
    "practice-explanation-box",
    "practice-status-banner",
    "practice-option-exp",
    "practice-summary-exp",
    "btn-practice-prev",
    "btn-practice-next",
    "btn-exam-abort",
    "btn-exam-fav",
    "exam-progress-text",
    "exam-progress-fill",
    "exam-nav-dots",
    "exam-meta-badges",
    "btn-exam-compare",
    "exam-stem",
    "exam-stem-alt",
    "exam-options",
    "btn-exam-prev",
    "btn-exam-next",
    "result-headline",
    "result-rate",
    "btn-result-retake",
    "btn-result-back",
    "btn-result-toggle-review",
    "result-review-list"
  ];
  for (const id of ids) {
    els[id] = document.getElementById(id);
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getLocalizedText(obj, lang) {
  if (!obj) return "";
  return (obj[lang] && obj[lang].trim()) || obj.zh || obj.en || "";
}

function getFilteredQuestions() {
  const qText = state.filters.search.trim().toLowerCase();
  return state.allQuestions.filter((q) => {
    if (state.filters.level !== "ALL" && q.level !== state.filters.level) {
      return false;
    }
    if (!state.filters.domains.has("ALL") && !state.filters.domains.has(q.domain)) {
      return false;
    }
    if (state.filters.bilingualOnly && !q.bilingualReady) {
      return false;
    }
    if (qText) {
      const haystack = [
        q.id,
        q.stem.zh,
        q.stem.en || "",
        ...q.options.flatMap((o) => [o.zh, o.en || ""])
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(qText)) {
        return false;
      }
    }
    return true;
  });
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildSessionQuestions() {
  const matched = getFilteredQuestions();
  if (matched.length === 0) return [];

  let pool = state.filters.shuffle || state.filters.countMode === "random"
    ? shuffleArray(matched)
    : [...matched];

  if (state.filters.countMode === "random") {
    const requested = Math.max(1, parseInt(state.filters.randomCount, 10) || 1);
    pool = pool.slice(0, Math.min(requested, pool.length));
  }
  return pool;
}

function arraysEqualAsSet(a, b) {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((item) => setA.has(item));
}

function showView(viewName) {
  hideQuestionPopover();
  state.currentView = viewName;
  for (const name of ["setup", "practice", "exam", "result", "account", "class"]) {
    els[`view-${name}`].classList.toggle("active", name === viewName);
  }
  els["btn-open-class"].classList.toggle("active", viewName === "class");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function updateTopbarAccount() {
  const btn = els["btn-open-account"];
  if (state.user) {
    els["account-top-label"].textContent = state.user.displayName;
    btn.classList.add("is-logged-in");
  } else {
    els["account-top-label"].textContent = t(state.lang, "accountBtnGuest");
    btn.classList.remove("is-logged-in");
  }
}

function syncFavoriteButton(btn, questionId) {
  const saved = isFavorite(state.user, questionId);
  btn.textContent = saved ? t(state.lang, "favoriteSaved") : t(state.lang, "favoriteAdd");
  btn.classList.toggle("is-saved", saved);
}

function handleToggleFavoriteFromSession(questionId, btn) {
  if (!state.user) {
    alert(t(state.lang, "favoriteNeedLogin"));
    showView("account");
    renderAccount();
    return;
  }
  state.user = toggleFavorite(questionId);
  syncFavoriteButton(btn, questionId);
}

function renderStaticI18n() {
  const lang = state.lang;
  document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (key) {
      el.textContent = t(lang, key);
    }
  });

  els["search-input"].placeholder = t(lang, "searchPlaceholder");
  els["login-username"].placeholder = t(lang, "usernamePlaceholder");
  els["login-password"].placeholder = t(lang, "passwordPlaceholder");
  els["reg-username"].placeholder = t(lang, "usernamePlaceholder");
  els["reg-displayname"].placeholder = t(lang, "displayNamePlaceholder");
  els["reg-password"].placeholder = t(lang, "passwordPlaceholder");
  els["new-class-name"].placeholder = t(lang, "classNamePlaceholder");
  els["join-class-pin"].placeholder = t(lang, "joinPinPlaceholder");
  els["assignment-title-input"].placeholder = t(lang, "assignmentTitlePlaceholder");
  els["picker-search-input"].placeholder = t(lang, "pickerSearchPlaceholder");
  els["btn-toggle-preview"].textContent = state.previewOpen
    ? t(lang, "togglePreviewHide")
    : t(lang, "togglePreviewShow");

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === lang);
  });

  updateTopbarAccount();
}

function renderMetaBadges(question) {
  const lang = state.lang;
  const levelClass = question.level === "C" ? "badge-level-c" : "badge-level-b";
  const levelText = LEVEL_LABELS[question.level]?.[lang] ?? question.level;
  const domainText = DOMAIN_LABELS[question.domain]?.[lang] ?? question.domain;
  const typeText =
    question.type === "multiple" ? t(lang, "multipleChoice") : t(lang, "singleChoice");

  return `
    <span class="badge ${levelClass}">${escapeHtml(levelText)}</span>
    <span class="badge badge-domain badge-domain-${escapeHtml(question.domain)}">${escapeHtml(domainText)}</span>
    <span class="badge badge-type">${escapeHtml(typeText)}</span>
    <span class="badge badge-type">${escapeHtml(question.id)}</span>
  `;
}

function renderPaginationBar(container, page, totalPages, onPageChange) {
  if (!container) return;
  if (totalPages <= 1) {
    container.innerHTML = "";
    return;
  }

  const items = [];
  const pushPage = (p) => {
    if (!items.includes(p) && p >= 1 && p <= totalPages) items.push(p);
  };

  pushPage(1);
  for (let p = page - 2; p <= page + 2; p++) {
    pushPage(p);
  }
  pushPage(totalPages);
  items.sort((a, b) => a - b);

  const buttons = [];
  buttons.push(
    `<button type="button" class="page-btn" data-page="${page - 1}" ${page === 1 ? "disabled" : ""}>‹</button>`
  );

  for (let i = 0; i < items.length; i++) {
    const p = items[i];
    if (i > 0 && p - items[i - 1] > 1) {
      buttons.push(`<span class="page-ellipsis">…</span>`);
    }
    buttons.push(
      `<button type="button" class="page-btn${p === page ? " active" : ""}" data-page="${p}">${p}</button>`
    );
  }

  buttons.push(
    `<button type="button" class="page-btn" data-page="${page + 1}" ${page === totalPages ? "disabled" : ""}>›</button>`
  );

  container.innerHTML = buttons.join("");
  container.querySelectorAll(".page-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = Number(btn.dataset.page);
      if (next >= 1 && next <= totalPages && next !== page) {
        onPageChange(next);
      }
    });
  });
}

let hoverPreviewTimer = null;
let activePopoverQid = null;

function cancelHoverPreviewTimer() {
  if (hoverPreviewTimer) {
    clearTimeout(hoverPreviewTimer);
    hoverPreviewTimer = null;
  }
}

function hideQuestionPopover() {
  cancelHoverPreviewTimer();
  activePopoverQid = null;
  if (els["question-hover-popover"]) {
    els["question-hover-popover"].classList.add("hidden");
  }
}

function showQuestionPopover(questionId, anchorEl) {
  const q = state.questionById.get(questionId);
  const popover = els["question-hover-popover"];
  if (!q || !popover || !anchorEl) return;

  const lang = state.lang;
  activePopoverQid = questionId;

  const optionsHtml = q.options
    .map(
      (opt) => `
        <div class="popover-option">
          <span class="popover-option-letter">${escapeHtml(opt.id)}</span>
          <span class="popover-option-text">${escapeHtml(getLocalizedText(opt, lang))}</span>
        </div>
      `
    )
    .join("");

  popover.className = `hover-popover popover-domain-${escapeHtml(q.domain)}`;
  popover.innerHTML = `
    <div class="popover-header">
      <div class="preview-item-top" style="margin:0;">${renderMetaBadges(q)}</div>
    </div>
    <div class="popover-body">
      <p class="popover-stem">${escapeHtml(getLocalizedText(q.stem, lang))}</p>
      <div class="popover-options">${optionsHtml}</div>
    </div>
  `;

  // Pin popover cleanly to the right edge of the viewport, aligned vertically with the row
  popover.style.visibility = "hidden";
  popover.classList.remove("hidden");
  const popRect = popover.getBoundingClientRect();
  const rowRect = anchorEl.getBoundingClientRect();
  const margin = 12;
  const vh = window.innerHeight;

  let top = rowRect.top;
  if (top + popRect.height + margin > vh) {
    top = Math.max(margin, vh - popRect.height - margin);
  }
  if (top < margin) top = margin;

  popover.style.left = "auto";
  popover.style.right = `${margin}px`;
  popover.style.top = `${Math.round(top)}px`;
  popover.style.visibility = "visible";
}

function bindHoverPreviews(container) {
  if (!container) return;
  container.querySelectorAll("[data-preview-qid]").forEach((row) => {
    row.addEventListener("mouseenter", () => {
      const qid = row.dataset.previewQid;
      cancelHoverPreviewTimer();
      hoverPreviewTimer = setTimeout(() => {
        showQuestionPopover(qid, row);
      }, 500);
    });
    row.addEventListener("mouseleave", () => {
      hideQuestionPopover();
    });
  });
}

function renderSetup() {
  hideQuestionPopover();
  const matched = getFilteredQuestions();
  els["matched-count"].textContent = String(matched.length);
  els["random-count-input"].max = String(Math.max(1, matched.length));

  const hasMatches = matched.length > 0;
  els["btn-start-practice"].disabled = !hasMatches;
  els["btn-start-exam"].disabled = !hasMatches;

  if (!state.previewOpen) {
    els["preview-list"].classList.add("hidden");
    els["preview-page-note"].classList.add("hidden");
    els["preview-pagination"].classList.add("hidden");
    return;
  }

  els["preview-list"].classList.remove("hidden");
  els["preview-page-note"].classList.remove("hidden");
  els["preview-pagination"].classList.remove("hidden");

  if (!hasMatches) {
    els["preview-page-note"].textContent = "";
    els["preview-list"].innerHTML = `<p class="muted">${escapeHtml(t(state.lang, "noMatchedQuestions"))}</p>`;
    els["preview-pagination"].innerHTML = "";
    return;
  }

  const pageSize = state.previewPageSize || 20;
  const totalPages = Math.max(1, Math.ceil(matched.length / pageSize));
  if (state.previewPage > totalPages) state.previewPage = totalPages;
  if (state.previewPage < 1) state.previewPage = 1;

  const page = state.previewPage;
  const startIdx = (page - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, matched.length);
  const visible = matched.slice(startIdx, endIdx);

  els["preview-page-note"].textContent = `${t(state.lang, "pickerLimitNote", {
    start: startIdx + 1,
    end: endIdx,
    total: matched.length,
    page,
    totalPages
  })} · ${t(state.lang, "hoverPreviewHint")}`;

  els["preview-list"].innerHTML = visible
    .map((q) => {
      const stem = getLocalizedText(q.stem, state.lang);
      return `
        <div class="preview-item preview-domain-${escapeHtml(q.domain)}" data-preview-qid="${escapeHtml(q.id)}">
          <div class="preview-item-top">${renderMetaBadges(q)}</div>
          <p class="preview-stem">${escapeHtml(stem)}</p>
        </div>
      `;
    })
    .join("");

  bindHoverPreviews(els["preview-list"]);
  renderPaginationBar(els["preview-pagination"], page, totalPages, (next) => {
    state.previewPage = next;
    renderSetup();
    els["preview-list"].scrollTop = 0;
  });
}

function getPracticeRecord(qId) {
  if (!state.practice.records[qId]) {
    state.practice.records[qId] = {
      selected: [],
      submitted: false,
      inspectedOptionId: null
    };
  }
  return state.practice.records[qId];
}

function startPractice() {
  const questions = buildSessionQuestions();
  if (questions.length === 0) return;

  state.sessionQuestions = questions;
  state.practice.index = 0;
  state.practice.compareAlt = false;
  state.practice.records = {};
  showView("practice");
  renderPractice();
}

function pickInitialInspectedOption(question, selectedIds) {
  // Always prioritize showing the explanation for the option the user selected first
  if (selectedIds.length > 0) {
    const wrongPick = selectedIds.find((id) => !question.correctOptionIds.includes(id));
    return wrongPick || selectedIds[0];
  }
  return question.options[0]?.id ?? null;
}

function handlePracticeOptionClick(optionId) {
  const question = state.sessionQuestions[state.practice.index];
  const record = getPracticeRecord(question.id);

  if (record.submitted) {
    // Already submitted: clicking any option switches the explanation view to that option
    record.inspectedOptionId = optionId;
    renderPractice();
    return;
  }

  if (question.type === "single") {
    record.selected = [optionId];
    record.submitted = true;
    record.inspectedOptionId = optionId;
    if (state.user) {
      state.user = recordAttempt({
        questionId: question.id,
        isCorrect: arraysEqualAsSet(record.selected, question.correctOptionIds),
        selectedOptionIds: record.selected,
        mode: "practice"
      });
    }
    renderPractice();
  } else {
    if (record.selected.includes(optionId)) {
      record.selected = record.selected.filter((id) => id !== optionId);
    } else {
      record.selected = [...record.selected, optionId];
    }
    renderPractice();
  }
}

function handlePracticeMultiSubmit() {
  const question = state.sessionQuestions[state.practice.index];
  const record = getPracticeRecord(question.id);
  if (record.selected.length === 0) {
    alert(t(state.lang, "needSelectWarning"));
    return;
  }
  record.submitted = true;
  record.inspectedOptionId = pickInitialInspectedOption(question, record.selected);
  if (state.user) {
    state.user = recordAttempt({
      questionId: question.id,
      isCorrect: arraysEqualAsSet(record.selected, question.correctOptionIds),
      selectedOptionIds: record.selected,
      mode: "practice"
    });
  }
  renderPractice();
}

function renderPractice() {
  const lang = state.lang;
  const altLang = lang === "zh" ? "en" : "zh";
  const total = state.sessionQuestions.length;
  const idx = state.practice.index;
  const question = state.sessionQuestions[idx];
  const record = getPracticeRecord(question.id);

  els["practice-progress-text"].textContent = `${idx + 1} / ${total}`;
  els["practice-progress-fill"].style.width = `${((idx + 1) / total) * 100}%`;
  els["practice-meta-badges"].innerHTML = renderMetaBadges(question);
  syncFavoriteButton(els["btn-practice-fav"], question.id);

  els["practice-stem"].textContent = getLocalizedText(question.stem, lang);
  els["practice-stem-alt"].textContent = getLocalizedText(question.stem, altLang);
  els["practice-stem-alt"].classList.toggle("hidden", !state.practice.compareAlt);

  els["practice-multi-submit-row"].classList.toggle(
    "hidden",
    question.type !== "multiple" || record.submitted
  );

  els["practice-options"].innerHTML = question.options
    .map((opt) => {
      const isSelected = record.selected.includes(opt.id);
      const isCorrectOpt = question.correctOptionIds.includes(opt.id);
      const isInspecting = record.submitted && record.inspectedOptionId === opt.id;

      let stateClasses = "";
      const tags = [];

      if (!record.submitted) {
        if (isSelected) stateClasses += " selected";
      } else {
        if (isCorrectOpt) {
          stateClasses += " is-correct";
          tags.push(`<span class="option-tag tag-correct">${escapeHtml(t(lang, "tagCorrect"))}</span>`);
        } else if (isSelected) {
          stateClasses += " is-wrong";
        }
        if (isSelected) {
          tags.push(`<span class="option-tag tag-pick">${escapeHtml(t(lang, "tagYourPick"))}</span>`);
        }
        if (isInspecting) {
          stateClasses += " inspecting";
          tags.push(`<span class="option-tag tag-inspect">${escapeHtml(t(lang, "tagInspecting"))}</span>`);
        }
      }

      const altTextHtml = state.practice.compareAlt
        ? `<div class="muted" style="font-size:0.84rem;margin-top:3px;">${escapeHtml(getLocalizedText(opt, altLang))}</div>`
        : "";

      return `
        <button type="button" class="option-btn${stateClasses}" data-option-id="${escapeHtml(opt.id)}">
          <div class="option-main">
            <span class="option-letter">${escapeHtml(opt.id)}</span>
            <div>
              <div>${escapeHtml(getLocalizedText(opt, lang))}</div>
              ${altTextHtml}
            </div>
          </div>
          <div class="option-tags">${tags.join("")}</div>
        </button>
      `;
    })
    .join("");

  els["practice-options"].querySelectorAll(".option-btn").forEach((btn) => {
    btn.addEventListener("click", () => handlePracticeOptionClick(btn.dataset.optionId));
  });

  if (record.submitted) {
    const isCorrect = arraysEqualAsSet(record.selected, question.correctOptionIds);
    els["practice-explanation-box"].classList.remove("hidden");

    const statusBanner = els["practice-status-banner"];
    statusBanner.className = `explanation-status ${isCorrect ? "ok" : "fail"}`;
    const correctList = question.correctOptionIds.join(", ");
    statusBanner.textContent = isCorrect
      ? `${t(lang, "statusCorrect")} (${t(lang, "correctAnswerIs")}${correctList})`
      : `${t(lang, "statusWrong")} ${t(lang, "correctAnswerIs")}${correctList}`;

    const inspectedId = record.inspectedOptionId || question.options[0].id;
    const optExp = getLocalizedText(question.optionExplanations?.[inspectedId], lang);
    const optObj = question.options.find((o) => o.id === inspectedId);
    const optLabel = optObj ? getLocalizedText(optObj, lang) : "";

    els["practice-option-exp"].innerHTML = `
      <div class="option-exp-title">${escapeHtml(t(lang, "optionExpHeading", { id: inspectedId }))} — ${escapeHtml(optLabel)}</div>
      <div>${escapeHtml(optExp)}</div>
    `;

    els["practice-summary-exp"].innerHTML = `
      <strong>${escapeHtml(t(lang, "summaryHeading"))}</strong>${escapeHtml(getLocalizedText(question.summaryExplanation, lang))}
    `;
  } else {
    els["practice-explanation-box"].classList.add("hidden");
  }

  els["btn-practice-prev"].disabled = idx === 0;
  els["btn-practice-next"].disabled = idx === total - 1;
}

function startExam() {
  const questions = buildSessionQuestions();
  if (questions.length === 0) return;

  state.sessionQuestions = questions;
  state.exam.index = 0;
  state.exam.compareAlt = false;
  state.exam.answers = {};
  state.exam.showReview = false;
  state.exam.lastResult = null;
  showView("exam");
  renderExam();
}

function handleExamOptionClick(optionId) {
  const question = state.sessionQuestions[state.exam.index];
  const current = state.exam.answers[question.id] ?? [];

  if (question.type === "single") {
    state.exam.answers[question.id] = [optionId];
  } else {
    if (current.includes(optionId)) {
      state.exam.answers[question.id] = current.filter((id) => id !== optionId);
    } else {
      state.exam.answers[question.id] = [...current, optionId];
    }
  }
  renderExam();
}

function renderExam() {
  const lang = state.lang;
  const altLang = lang === "zh" ? "en" : "zh";
  const total = state.sessionQuestions.length;
  const idx = state.exam.index;
  const question = state.sessionQuestions[idx];
  const selected = state.exam.answers[question.id] ?? [];

  els["exam-progress-text"].textContent = `${idx + 1} / ${total}`;
  els["exam-progress-fill"].style.width = `${((idx + 1) / total) * 100}%`;
  els["exam-meta-badges"].innerHTML = renderMetaBadges(question);
  syncFavoriteButton(els["btn-exam-fav"], question.id);

  els["exam-nav-dots"].innerHTML = state.sessionQuestions
    .map((q, i) => {
      const hasAns = (state.exam.answers[q.id]?.length ?? 0) > 0;
      const cls = [
        "nav-dot",
        hasAns ? "answered" : "",
        i === idx ? "current" : ""
      ]
        .filter(Boolean)
        .join(" ");
      return `<button type="button" class="${cls}" data-idx="${i}">${i + 1}</button>`;
    })
    .join("");

  els["exam-nav-dots"].querySelectorAll(".nav-dot").forEach((dot) => {
    dot.addEventListener("click", () => {
      state.exam.index = Number(dot.dataset.idx);
      renderExam();
    });
  });

  els["exam-stem"].textContent = getLocalizedText(question.stem, lang);
  els["exam-stem-alt"].textContent = getLocalizedText(question.stem, altLang);
  els["exam-stem-alt"].classList.toggle("hidden", !state.exam.compareAlt);

  els["exam-options"].innerHTML = question.options
    .map((opt) => {
      const isSelected = selected.includes(opt.id);
      const altTextHtml = state.exam.compareAlt
        ? `<div class="muted" style="font-size:0.84rem;margin-top:3px;">${escapeHtml(getLocalizedText(opt, altLang))}</div>`
        : "";
      return `
        <button type="button" class="option-btn${isSelected ? " selected" : ""}" data-option-id="${escapeHtml(opt.id)}">
          <div class="option-main">
            <span class="option-letter">${escapeHtml(opt.id)}</span>
            <div>
              <div>${escapeHtml(getLocalizedText(opt, lang))}</div>
              ${altTextHtml}
            </div>
          </div>
        </button>
      `;
    })
    .join("");

  els["exam-options"].querySelectorAll(".option-btn").forEach((btn) => {
    btn.addEventListener("click", () => handleExamOptionClick(btn.dataset.optionId));
  });

  els["btn-exam-prev"].disabled = idx === 0;
  els["btn-exam-next"].textContent =
    idx === total - 1 ? t(lang, "finishExam") : t(lang, "nextQuestion");
}

function finishExam() {
  const details = state.sessionQuestions.map((q) => {
    const picked = state.exam.answers[q.id] ?? [];
    const isCorrect = arraysEqualAsSet(picked, q.correctOptionIds);
    return {
      question: q,
      picked,
      isCorrect
    };
  });

  const correctCount = details.filter((d) => d.isCorrect).length;
  if (state.user) {
    for (const item of details) {
      state.user = recordAttempt({
        questionId: item.question.id,
        isCorrect: item.isCorrect,
        selectedOptionIds: item.picked,
        mode: "exam"
      });
    }
  }
  state.exam.lastResult = {
    correctCount,
    total: details.length,
    details
  };
  showView("result");
  renderResult();
}

function renderResult() {
  const res = state.exam.lastResult;
  if (!res) return;

  const lang = state.lang;
  const rate = res.total > 0 ? Math.round((res.correctCount / res.total) * 100) : 0;

  els["result-headline"].textContent = t(lang, "resultHeadline", {
    correct: res.correctCount,
    total: res.total
  });
  els["result-rate"].textContent = t(lang, "resultRate", {
    rate,
    total: res.total
  });

  els["btn-result-toggle-review"].textContent = state.exam.showReview
    ? t(lang, "toggleReviewHide")
    : t(lang, "toggleReviewShow");

  const reviewEl = els["result-review-list"];
  reviewEl.classList.toggle("hidden", !state.exam.showReview);

  if (!state.exam.showReview) return;

  reviewEl.innerHTML = res.details
    .map((item, i) => {
      const q = item.question;
      const pickedStr = item.picked.length ? item.picked.join(", ") : "-";
      const correctStr = q.correctOptionIds.join(", ");
      const statusText = item.isCorrect ? t(lang, "statusCorrect") : t(lang, "statusWrong");
      return `
        <div class="review-item ${item.isCorrect ? "ok" : "fail"}">
          <div class="preview-item-top">
            <span class="badge badge-type">#${i + 1}</span>
            ${renderMetaBadges(q)}
          </div>
          <p style="margin:6px 0;font-weight:600;">${escapeHtml(getLocalizedText(q.stem, lang))}</p>
          <p class="muted" style="margin:4px 0;">
            ${escapeHtml(statusText)} | ${escapeHtml(t(lang, "tagYourPick"))}: <strong>${escapeHtml(pickedStr)}</strong> |
            ${escapeHtml(t(lang, "tagCorrect"))}: <strong>${escapeHtml(correctStr)}</strong>
          </p>
          <p style="margin:6px 0 0;font-size:0.9rem;">${escapeHtml(getLocalizedText(q.summaryExplanation, lang))}</p>
        </div>
      `;
    })
    .join("");
}

function switchLanguage(newLang) {
  if (state.lang === newLang) return;
  state.lang = newLang;
  renderStaticI18n();
  renderSetup();
  if (state.currentView === "practice") renderPractice();
  if (state.currentView === "exam") renderExam();
  if (state.currentView === "result") renderResult();
  if (state.currentView === "account") renderAccount();
  if (state.currentView === "class") renderClass();
}

function showClassFeedback(el, msg, isError = false) {
  if (!msg) {
    el.classList.add("hidden");
    el.textContent = "";
    return;
  }
  el.textContent = msg;
  el.className = `class-feedback ${isError ? "is-error" : "is-ok"}`;
}

function getPickerMatches() {
  const qText = state.classroom.pickerSearch.trim().toLowerCase();
  return state.allQuestions.filter((q) => {
    if (state.classroom.pickerLevel !== "ALL" && q.level !== state.classroom.pickerLevel) {
      return false;
    }
    if (state.classroom.pickerDomain !== "ALL" && q.domain !== state.classroom.pickerDomain) {
      return false;
    }
    if (qText) {
      const hay = [q.id, q.stem.zh, q.stem.en || ""].join(" ").toLowerCase();
      if (!hay.includes(qText)) return false;
    }
    return true;
  });
}

function renderAssignmentPicker() {
  const lang = state.lang;
  const selectedIds = state.classroom.selectedQuestionIds;
  els["picker-selected-count"].textContent = t(lang, "selectedCountLabel", {
    count: selectedIds.length
  });

  if (selectedIds.length === 0) {
    els["picker-selected-list"].innerHTML = `<p class="muted" style="margin:4px 0;">${escapeHtml(t(lang, "noSelectedQuestions"))}</p>`;
  } else {
    els["picker-selected-list"].innerHTML = selectedIds
      .map((qid, i) => {
        const q = state.questionById.get(qid);
        if (!q) return "";
        return `
          <div class="seq-item">
            <span class="seq-num">${i + 1}</span>
            <span class="seq-text"><strong>${escapeHtml(q.id)}</strong> — ${escapeHtml(getLocalizedText(q.stem, lang))}</span>
            <div class="seq-actions">
              <button type="button" class="btn btn-outline btn-sm" data-seq-act="up" data-idx="${i}" ${i === 0 ? "disabled" : ""}>${escapeHtml(t(lang, "moveUpBtn"))}</button>
              <button type="button" class="btn btn-outline btn-sm" data-seq-act="down" data-idx="${i}" ${i === selectedIds.length - 1 ? "disabled" : ""}>${escapeHtml(t(lang, "moveDownBtn"))}</button>
              <button type="button" class="btn btn-danger-outline btn-sm" data-seq-act="rm" data-idx="${i}">${escapeHtml(t(lang, "removeBtn"))}</button>
            </div>
          </div>
        `;
      })
      .join("");

    els["picker-selected-list"].querySelectorAll("[data-seq-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.idx);
        const act = btn.dataset.seqAct;
        const list = [...state.classroom.selectedQuestionIds];
        if (act === "up" && idx > 0) {
          [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
        } else if (act === "down" && idx < list.length - 1) {
          [list[idx + 1], list[idx]] = [list[idx], list[idx + 1]];
        } else if (act === "rm") {
          list.splice(idx, 1);
        }
        state.classroom.selectedQuestionIds = list;
        renderAssignmentPicker();
      });
    });
  }

  els["picker-level-chips"].querySelectorAll(".chip").forEach((c) => {
    c.classList.toggle("active", c.dataset.plevel === state.classroom.pickerLevel);
  });
  els["picker-domain-chips"].querySelectorAll(".chip").forEach((c) => {
    c.classList.toggle("active", c.dataset.pdomain === state.classroom.pickerDomain);
  });

  const matches = getPickerMatches();
  const pageSize = state.classroom.pickerPageSize || 25;
  const totalPages = Math.max(1, Math.ceil(matches.length / pageSize));
  if (state.classroom.pickerPage > totalPages) {
    state.classroom.pickerPage = totalPages;
  }
  if (state.classroom.pickerPage < 1) {
    state.classroom.pickerPage = 1;
  }
  const page = state.classroom.pickerPage;
  const startIdx = (page - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, matches.length);
  const visible = matches.slice(startIdx, endIdx);

  if (matches.length === 0) {
    els["picker-limit-note"].textContent = t(lang, "pickerEmpty");
    els["picker-results-list"].innerHTML = `<p class="muted" style="margin:6px 0;">${escapeHtml(t(lang, "pickerEmpty"))}</p>`;
    els["picker-pagination"].innerHTML = "";
    return;
  }

  els["picker-limit-note"].textContent = `${t(lang, "pickerLimitNote", {
    start: startIdx + 1,
    end: endIdx,
    total: matches.length,
    page,
    totalPages
  })} · ${t(lang, "hoverPreviewHint")}`;

  const selectedSet = new Set(selectedIds);
  els["picker-results-list"].innerHTML = visible
    .map((q) => {
      const checked = selectedSet.has(q.id);
      return `
        <label class="picker-row preview-domain-${escapeHtml(q.domain)}${checked ? " is-picked" : ""}" data-preview-qid="${escapeHtml(q.id)}">
          <input type="checkbox" data-pick-qid="${escapeHtml(q.id)}" ${checked ? "checked" : ""} />
          <div class="picker-row-body">
            <div class="preview-item-top">${renderMetaBadges(q)}</div>
            <p class="preview-stem">${escapeHtml(getLocalizedText(q.stem, lang))}</p>
          </div>
        </label>
      `;
    })
    .join("");

  bindHoverPreviews(els["picker-results-list"]);
  els["picker-results-list"].querySelectorAll("[data-pick-qid]").forEach((chk) => {
    chk.addEventListener("change", () => {
      const qid = chk.dataset.pickQid;
      if (chk.checked) {
        if (!state.classroom.selectedQuestionIds.includes(qid)) {
          state.classroom.selectedQuestionIds = [...state.classroom.selectedQuestionIds, qid];
        }
      } else {
        state.classroom.selectedQuestionIds = state.classroom.selectedQuestionIds.filter(
          (id) => id !== qid
        );
      }
      renderAssignmentPicker();
    });
  });

  renderPaginationBar(els["picker-pagination"], page, totalPages, (next) => {
    hideQuestionPopover();
    state.classroom.pickerPage = next;
    renderAssignmentPicker();
    els["picker-results-list"].scrollTop = 0;
  });
}

function renderClass() {
  const lang = state.lang;
  const user = state.user;

  if (!user) {
    els["class-need-login"].classList.remove("hidden");
    els["class-list-panel"].classList.add("hidden");
    els["class-detail-panel"].classList.add("hidden");
    return;
  }

  els["class-need-login"].classList.add("hidden");

  if (state.classroom.activeClassId) {
    const cls = getClassById(state.classroom.activeClassId);
    if (!cls) {
      state.classroom.activeClassId = null;
      renderClass();
      return;
    }

    const isOwner = user.isTeacher && cls.teacherUid === user.uid;
    els["class-list-panel"].classList.add("hidden");
    els["class-detail-panel"].classList.remove("hidden");

    els["class-detail-role-badge"].textContent = isOwner
      ? t(lang, "roleTeacher")
      : t(lang, "roleStudent");
    els["class-detail-stats"].textContent = t(lang, "classStats", {
      students: (cls.memberUids || []).length,
      assignments: (cls.assignments || []).length
    });
    els["class-detail-name"].textContent = cls.name;
    els["class-detail-teacher"].textContent = t(lang, "classTeacherBy", {
      name: cls.teacherName || "-"
    });
    els["class-detail-pin"].textContent = cls.pin;
    els["btn-copy-pin"].textContent = t(lang, "copyPinBtn");

    els["assignment-builder-card"].classList.toggle("hidden", !isOwner);
    if (isOwner) {
      renderAssignmentPicker();
    }

    const assignments = cls.assignments || [];
    if (assignments.length === 0) {
      els["class-assignments-list"].innerHTML = `<p class="muted">${escapeHtml(t(lang, "noAssignmentsYet"))}</p>`;
    } else {
      els["class-assignments-list"].innerHTML = assignments
        .map((asg) => {
          const dateStr = asg.createdAt ? new Date(asg.createdAt).toLocaleDateString() : "";
          const delBtn = isOwner
            ? `<button type="button" class="btn btn-danger-outline btn-sm" data-asg-act="del" data-asg-id="${escapeHtml(asg.assignmentId)}">${escapeHtml(t(lang, "deleteAssignmentBtn"))}</button>`
            : "";
          return `
            <div class="account-item assignment-item">
              <div class="account-item-main">
                <div class="preview-item-top">
                  <span class="badge badge-domain-02">${escapeHtml(t(lang, "assignmentQuestionCount", { count: (asg.questionIds || []).length }))}</span>
                  <span class="badge badge-type">${escapeHtml(dateStr)}</span>
                </div>
                <p class="preview-stem" style="font-weight:700;font-size:1rem;">${escapeHtml(asg.title)}</p>
              </div>
              <div class="account-item-actions">
                <button type="button" class="btn btn-primary btn-sm" data-asg-act="start" data-asg-id="${escapeHtml(asg.assignmentId)}">${escapeHtml(t(lang, "startAssignmentPractice"))}</button>
                ${delBtn}
              </div>
            </div>
          `;
        })
        .join("");

      els["class-assignments-list"].querySelectorAll("[data-asg-act]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const asgId = btn.dataset.asgId;
          const asg = assignments.find((a) => a.assignmentId === asgId);
          if (!asg) return;
          if (btn.dataset.asgAct === "start") {
            const orderedQuestions = (asg.questionIds || [])
              .map((qid) => state.questionById.get(qid))
              .filter(Boolean);
            launchSessionWithQuestions(orderedQuestions, "practice");
          } else if (btn.dataset.asgAct === "del") {
            if (!confirm(t(lang, "deleteAssignmentConfirm"))) return;
            deleteAssignment({
              classId: cls.classId,
              teacherUid: user.uid,
              assignmentId: asgId
            });
            renderClass();
          }
        });
      });
    }
    return;
  }

  // Class List view
  els["class-list-panel"].classList.remove("hidden");
  els["class-detail-panel"].classList.add("hidden");
  els["class-create-card"].classList.toggle("hidden", !user.isTeacher);
  els["class-join-card"].classList.toggle("hidden", user.isTeacher);

  const classes = getClassesForUser(user);
  if (classes.length === 0) {
    const emptyMsg = user.isTeacher ? t(lang, "noClassesTeacher") : t(lang, "noClassesStudent");
    els["classes-grid"].innerHTML = `<p class="muted" style="grid-column:1 / -1;">${escapeHtml(emptyMsg)}</p>`;
    return;
  }

  const domainColors = ["01", "02", "03", "04"];
  els["classes-grid"].innerHTML = classes
    .map((cls, i) => {
      const colorCode = domainColors[i % domainColors.length];
      const isOwner = user.isTeacher && cls.teacherUid === user.uid;
      const secondaryBtn = isOwner
        ? `<button type="button" class="btn btn-danger-outline btn-sm" data-cls-act="delete" data-cls-id="${escapeHtml(cls.classId)}">${escapeHtml(t(lang, "deleteClassBtn"))}</button>`
        : `<button type="button" class="btn btn-outline btn-sm" data-cls-act="leave" data-cls-id="${escapeHtml(cls.classId)}">${escapeHtml(t(lang, "leaveClassBtn"))}</button>`;
      return `
        <div class="class-card preview-domain-${colorCode}">
          <div class="class-card-top">
            <h3 class="class-card-title">${escapeHtml(cls.name)}</h3>
            <span class="class-pin-pill">${escapeHtml(t(lang, "classPinLabel"))} ${escapeHtml(cls.pin)}</span>
          </div>
          <p class="muted" style="margin:4px 0;">${escapeHtml(t(lang, "classTeacherBy", { name: cls.teacherName || "-" }))}</p>
          <p class="muted" style="margin:0 0 14px;font-size:0.84rem;">${escapeHtml(t(lang, "classStats", { students: (cls.memberUids || []).length, assignments: (cls.assignments || []).length }))}</p>
          <div class="class-card-actions">
            <button type="button" class="btn btn-primary btn-sm" data-cls-act="open" data-cls-id="${escapeHtml(cls.classId)}">${escapeHtml(t(lang, "openClassBtn"))}</button>
            ${secondaryBtn}
          </div>
        </div>
      `;
    })
    .join("");

  els["classes-grid"].querySelectorAll("[data-cls-act]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cid = btn.dataset.clsId;
      const act = btn.dataset.clsAct;
      if (act === "open") {
        state.classroom.activeClassId = cid;
        state.classroom.pickerPage = 1;
        state.classroom.selectedQuestionIds = [];
        showClassFeedback(els["assignment-feedback"], "");
        renderClass();
      } else if (act === "delete") {
        if (!confirm(t(lang, "deleteClassConfirm"))) return;
        deleteClass({ classId: cid, teacherUid: user.uid });
        renderClass();
      } else if (act === "leave") {
        if (!confirm(t(lang, "leaveClassConfirm"))) return;
        leaveClass({ classId: cid, userUid: user.uid });
        renderClass();
      }
    });
  });
}

function getAuthErrorMessage(code) {
  const map = {
    MISSING_FIELDS: "authErrMissing",
    PASSWORD_TOO_SHORT: "authErrShortPwd",
    USERNAME_EXISTS: "authErrExists",
    INVALID_CREDENTIALS: "authErrInvalid"
  };
  return t(state.lang, map[code] || "authErrInvalid");
}

function showAuthError(msg) {
  const el = els["auth-error"];
  if (!msg) {
    el.classList.add("hidden");
    el.textContent = "";
    return;
  }
  el.textContent = msg;
  el.classList.remove("hidden");
}

function launchSessionWithQuestions(questions, mode) {
  if (!questions.length) return;
  state.sessionQuestions = questions;
  if (mode === "practice") {
    state.practice.index = 0;
    state.practice.compareAlt = false;
    state.practice.records = {};
    showView("practice");
    renderPractice();
  } else {
    state.exam.index = 0;
    state.exam.compareAlt = false;
    state.exam.answers = {};
    state.exam.showReview = false;
    state.exam.lastResult = null;
    showView("exam");
    renderExam();
  }
}

function getFilteredHistory() {
  if (!state.user) return [];
  const all = state.user.history || [];
  if (state.account.historyFilter === "wrong") {
    return all.filter((item) => !item.isCorrect);
  }
  if (state.account.historyFilter === "correct") {
    return all.filter((item) => item.isCorrect);
  }
  return all;
}

function renderAccount() {
  const lang = state.lang;
  const user = state.user;
  updateTopbarAccount();

  if (!user) {
    els["account-auth-panel"].classList.remove("hidden");
    els["account-dashboard-panel"].classList.add("hidden");
    els["account-role-badge"].textContent = t(lang, "accountBtnGuest");
    els["account-header-name"].textContent = "";

    document.querySelectorAll("[data-auth-tab]").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.authTab === state.account.authTab);
    });
    els["form-login"].classList.toggle("hidden", state.account.authTab !== "login");
    els["form-register"].classList.toggle("hidden", state.account.authTab !== "register");
    return;
  }

  els["account-auth-panel"].classList.add("hidden");
  els["account-dashboard-panel"].classList.remove("hidden");
  showAuthError("");

  const roleText = user.isTeacher ? t(lang, "roleTeacher") : t(lang, "roleStudent");
  els["account-role-badge"].textContent = roleText;
  els["account-header-name"].textContent = user.displayName;
  els["dashboard-greeting"].textContent = user.displayName;
  els["dashboard-subtitle"].textContent = `@${user.username} · ${roleText}`;

  const historyAll = user.history || [];
  const favoritesAll = user.favorites || [];
  els["tab-count-history"].textContent = String(historyAll.length);
  els["tab-count-favorites"].textContent = String(favoritesAll.length);

  document.querySelectorAll("[data-account-tab]").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.accountTab === state.account.activeTab);
  });
  els["pane-history"].classList.toggle("hidden", state.account.activeTab !== "history");
  els["pane-favorites"].classList.toggle("hidden", state.account.activeTab !== "favorites");
  els["pane-profile"].classList.toggle("hidden", state.account.activeTab !== "profile");

  // Render History Tab
  const filteredHistory = getFilteredHistory();
  els["history-filter-chips"].querySelectorAll(".chip").forEach((c) => {
    c.classList.toggle("active", c.dataset.hfilter === state.account.historyFilter);
  });
  els["history-count-summary"].textContent = t(lang, "historyCountSummary", {
    count: filteredHistory.length
  });
  els["btn-review-history"].disabled = filteredHistory.length === 0;
  els["btn-clear-history"].disabled = historyAll.length === 0;

  if (filteredHistory.length === 0) {
    els["history-list"].innerHTML = `<p class="muted">${escapeHtml(t(lang, "historyEmpty"))}</p>`;
  } else {
    els["history-list"].innerHTML = filteredHistory
      .map((item) => {
        const q = state.questionById.get(item.questionId);
        if (!q) return "";
        const favSaved = isFavorite(user, q.id);
        const statusCls = item.isCorrect ? "ok" : "fail";
        const statusText = item.isCorrect ? t(lang, "statusCorrect") : t(lang, "statusWrong");
        const modeText = item.mode === "exam" ? t(lang, "examBadge") : t(lang, "practiceBadge");
        const timeText = item.answeredAt ? new Date(item.answeredAt).toLocaleString() : "";
        return `
          <div class="account-item preview-domain-${escapeHtml(q.domain)} ${statusCls}">
            <div class="account-item-main">
              <div class="preview-item-top">
                <span class="badge ${item.isCorrect ? "badge-level-c" : "badge-status-wrong"}">${escapeHtml(statusText)}</span>
                <span class="badge badge-type">${escapeHtml(modeText)}</span>
                <span class="badge badge-type">${escapeHtml(t(lang, "attemptsLabel", { count: item.attempts || 1 }))}</span>
                ${renderMetaBadges(q)}
              </div>
              <p class="preview-stem">${escapeHtml(getLocalizedText(q.stem, lang))}</p>
              <p class="muted" style="margin:4px 0 0;font-size:0.8rem;">${escapeHtml(timeText)}</p>
            </div>
            <div class="account-item-actions">
              <button type="button" class="btn btn-fav btn-sm${favSaved ? " is-saved" : ""}" data-act="fav" data-qid="${escapeHtml(q.id)}">
                ${escapeHtml(favSaved ? t(lang, "favoriteSaved") : t(lang, "favoriteAdd"))}
              </button>
              <button type="button" class="btn btn-danger-outline btn-sm" data-act="del" data-qid="${escapeHtml(q.id)}">
                ${escapeHtml(t(lang, "deleteItem"))}
              </button>
            </div>
          </div>
        `;
      })
      .join("");

    els["history-list"].querySelectorAll("[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = btn.dataset.qid;
        if (btn.dataset.act === "fav") {
          state.user = toggleFavorite(qid);
        } else if (btn.dataset.act === "del") {
          state.user = removeHistoryItem(qid);
        }
        renderAccount();
      });
    });
  }

  // Render Favorites Tab
  const favQuestions = favoritesAll
    .map((qid) => state.questionById.get(qid))
    .filter(Boolean);
  els["favorites-count-summary"].textContent = t(lang, "favoritesCountSummary", {
    count: favQuestions.length
  });
  els["btn-review-fav-practice"].disabled = favQuestions.length === 0;
  els["btn-review-fav-exam"].disabled = favQuestions.length === 0;

  if (favQuestions.length === 0) {
    els["favorites-list"].innerHTML = `<p class="muted">${escapeHtml(t(lang, "favoritesEmpty"))}</p>`;
  } else {
    els["favorites-list"].innerHTML = favQuestions
      .map((q) => `
        <div class="account-item preview-domain-${escapeHtml(q.domain)}">
          <div class="account-item-main">
            <div class="preview-item-top">${renderMetaBadges(q)}</div>
            <p class="preview-stem">${escapeHtml(getLocalizedText(q.stem, lang))}</p>
          </div>
          <div class="account-item-actions">
            <button type="button" class="btn btn-fav btn-sm is-saved" data-act="unfav" data-qid="${escapeHtml(q.id)}">
              ${escapeHtml(t(lang, "favoriteSaved"))}
            </button>
          </div>
        </div>
      `)
      .join("");

    els["favorites-list"].querySelectorAll("[data-act='unfav']").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.user = toggleFavorite(btn.dataset.qid);
        renderAccount();
      });
    });
  }

  // Render Profile Tab
  const correctTotal = historyAll.filter((h) => h.isCorrect).length;
  const createdStr = user.createdAt ? new Date(user.createdAt).toLocaleString() : "-";
  els["profile-info-grid"].innerHTML = `
    <div class="profile-field"><span class="profile-label">${escapeHtml(t(lang, "profileUsername"))}</span><strong>${escapeHtml(user.username)}</strong></div>
    <div class="profile-field"><span class="profile-label">${escapeHtml(t(lang, "profileDisplayName"))}</span><strong>${escapeHtml(user.displayName)}</strong></div>
    <div class="profile-field"><span class="profile-label">${escapeHtml(t(lang, "profileUid"))}</span><code class="mono-sm">${escapeHtml(user.uid)}</code></div>
    <div class="profile-field"><span class="profile-label">${escapeHtml(t(lang, "profileRole"))}</span><strong class="badge ${user.isTeacher ? "badge-level-b" : "badge-type"}">${escapeHtml(String(user.isTeacher))} (${escapeHtml(roleText)})</strong></div>
    <div class="profile-field"><span class="profile-label">${escapeHtml(t(lang, "profileHashAlgo"))}</span><strong>${escapeHtml(user.hashAlgo || "SHA-256")} + Salt</strong></div>
    <div class="profile-field"><span class="profile-label">${escapeHtml(t(lang, "profileCreatedAt"))}</span><strong>${escapeHtml(createdStr)}</strong></div>
    <div class="profile-field"><span class="profile-label">${escapeHtml(t(lang, "profileStats"))}</span><strong>${escapeHtml(`${correctTotal} / ${historyAll.length} (${favoritesAll.length} ★)`)}</strong></div>
  `;
}

function bindEvents() {
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchLanguage(btn.dataset.lang));
  });

  els["brand-home"].addEventListener("click", () => {
    showView("setup");
    renderSetup();
  });

  els["btn-open-account"].addEventListener("click", () => {
    showView("account");
    renderAccount();
  });

  els["btn-open-class"].addEventListener("click", () => {
    showClassFeedback(els["class-feedback"], "");
    showView("class");
    renderClass();
    if (state.user) {
      syncClassesForUser(state.user).then(() => {
        if (state.currentView === "class") renderClass();
      });
    }
  });

  els["btn-class-goto-login"].addEventListener("click", () => {
    showView("account");
    renderAccount();
  });

  els["btn-class-detail-back"].addEventListener("click", () => {
    state.classroom.activeClassId = null;
    state.classroom.selectedQuestionIds = [];
    showClassFeedback(els["assignment-feedback"], "");
    renderClass();
  });

  els["form-create-class"].addEventListener("submit", (e) => {
    e.preventDefault();
    const res = createClass({
      name: els["new-class-name"].value,
      teacherUser: state.user
    });
    if (!res.ok) {
      showClassFeedback(els["class-feedback"], t(state.lang, "classErrMissingName"), true);
      return;
    }
    els["form-create-class"].reset();
    showClassFeedback(els["class-feedback"], `${res.classData.name} — PIN: ${res.classData.pin}`);
    renderClass();
  });

  els["form-join-class"].addEventListener("submit", async (e) => {
    e.preventDefault();
    const res = await joinClassByPin({
      pin: els["join-class-pin"].value,
      user: state.user
    });
    if (!res.ok) {
      const msgKey = res.errorCode === "INVALID_PIN" ? "classErrInvalidPin" : "classErrPinNotFound";
      showClassFeedback(els["class-feedback"], t(state.lang, msgKey), true);
      return;
    }
    els["form-join-class"].reset();
    const msgKey = res.alreadyMember ? "classAlreadyJoined" : "classJoinSuccess";
    showClassFeedback(els["class-feedback"], t(state.lang, msgKey, { name: res.classData.name }));
    renderClass();
  });

  els["btn-copy-pin"].addEventListener("click", async () => {
    const pin = els["class-detail-pin"].textContent.trim();
    try {
      await navigator.clipboard.writeText(pin);
      els["btn-copy-pin"].textContent = t(state.lang, "pinCopied");
      setTimeout(() => {
        els["btn-copy-pin"].textContent = t(state.lang, "copyPinBtn");
      }, 1400);
    } catch {
      alert(pin);
    }
  });

  els["picker-search-input"].addEventListener("input", (e) => {
    state.classroom.pickerSearch = e.target.value;
    state.classroom.pickerPage = 1;
    renderAssignmentPicker();
  });

  els["picker-level-chips"].addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    state.classroom.pickerLevel = chip.dataset.plevel;
    state.classroom.pickerPage = 1;
    renderAssignmentPicker();
  });

  els["picker-domain-chips"].addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    state.classroom.pickerDomain = chip.dataset.pdomain;
    state.classroom.pickerPage = 1;
    renderAssignmentPicker();
  });

  els["btn-save-assignment"].addEventListener("click", () => {
    const title = els["assignment-title-input"].value.trim();
    const res = addAssignment({
      classId: state.classroom.activeClassId,
      teacherUid: state.user?.uid,
      title,
      questionIds: state.classroom.selectedQuestionIds
    });
    if (!res.ok) {
      const msgKey = res.errorCode === "MISSING_TITLE" ? "assignmentErrTitle" : "assignmentErrNoQ";
      showClassFeedback(els["assignment-feedback"], t(state.lang, msgKey), true);
      return;
    }
    els["assignment-title-input"].value = "";
    state.classroom.selectedQuestionIds = [];
    showClassFeedback(els["assignment-feedback"], `${res.assignment.title} ✓`);
    renderClass();
  });

  els["btn-account-back"].addEventListener("click", () => {
    showView("setup");
    renderSetup();
  });

  // Auth tabs & forms
  document.querySelectorAll("[data-auth-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.account.authTab = tab.dataset.authTab;
      showAuthError("");
      renderAccount();
    });
  });

  els["form-login"].addEventListener("submit", async (e) => {
    e.preventDefault();
    const result = await loginUser({
      username: els["login-username"].value,
      password: els["login-password"].value
    });
    if (!result.ok) {
      showAuthError(getAuthErrorMessage(result.errorCode));
      return;
    }
    state.user = result.user;
    state.account.activeTab = "history";
    els["form-login"].reset();
    showAuthError("");
    renderAccount();
  });

  els["form-register"].addEventListener("submit", async (e) => {
    e.preventDefault();
    const result = await registerUser({
      username: els["reg-username"].value,
      displayName: els["reg-displayname"].value,
      password: els["reg-password"].value
    });
    if (!result.ok) {
      showAuthError(getAuthErrorMessage(result.errorCode));
      return;
    }
    state.user = result.user;
    state.account.activeTab = "history";
    els["form-register"].reset();
    showAuthError("");
    renderAccount();
  });

  const handleLogout = () => {
    logoutUser();
    state.user = null;
    state.account.authTab = "login";
    renderAccount();
  };
  els["btn-logout"].addEventListener("click", handleLogout);
  els["btn-profile-logout"].addEventListener("click", handleLogout);

  // Account dashboard tabs
  document.querySelectorAll("[data-account-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.account.activeTab = tab.dataset.accountTab;
      renderAccount();
    });
  });

  els["history-filter-chips"].addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    state.account.historyFilter = chip.dataset.hfilter;
    renderAccount();
  });

  els["btn-review-history"].addEventListener("click", () => {
    const list = getFilteredHistory()
      .map((item) => state.questionById.get(item.questionId))
      .filter(Boolean);
    launchSessionWithQuestions(list, "practice");
  });

  els["btn-clear-history"].addEventListener("click", () => {
    if (!confirm(t(state.lang, "historyClearConfirm"))) return;
    state.user = clearHistory();
    renderAccount();
  });

  els["btn-review-fav-practice"].addEventListener("click", () => {
    const list = (state.user?.favorites || [])
      .map((qid) => state.questionById.get(qid))
      .filter(Boolean);
    launchSessionWithQuestions(list, "practice");
  });

  els["btn-review-fav-exam"].addEventListener("click", () => {
    const list = (state.user?.favorites || [])
      .map((qid) => state.questionById.get(qid))
      .filter(Boolean);
    launchSessionWithQuestions(list, "exam");
  });

  els["btn-export-json"].addEventListener("click", () => {
    const json = exportCurrentUserJson();
    if (!json || !state.user) return;
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ict-user-${state.user.username}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  els["search-input"].addEventListener("input", (e) => {
    state.filters.search = e.target.value;
    state.previewPage = 1;
    renderSetup();
  });

  els["bilingual-only-chk"].addEventListener("change", (e) => {
    state.filters.bilingualOnly = e.target.checked;
    state.previewPage = 1;
    renderSetup();
  });

  els["btn-reset-filters"].addEventListener("click", () => {
    state.filters.search = "";
    state.filters.level = "ALL";
    state.filters.domains = new Set(["ALL"]);
    state.filters.bilingualOnly = false;
    state.previewPage = 1;
    els["search-input"].value = "";
    els["bilingual-only-chk"].checked = false;
    els["level-chips"].querySelectorAll(".chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.level === "ALL");
    });
    els["domain-chips"].querySelectorAll(".chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.domain === "ALL");
    });
    renderSetup();
  });

  els["level-chips"].addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    state.filters.level = chip.dataset.level;
    state.previewPage = 1;
    els["level-chips"].querySelectorAll(".chip").forEach((c) => {
      c.classList.toggle("active", c === chip);
    });
    renderSetup();
  });

  els["domain-chips"].addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    const dom = chip.dataset.domain;

    if (dom === "ALL") {
      state.filters.domains = new Set(["ALL"]);
    } else {
      state.filters.domains.delete("ALL");
      if (state.filters.domains.has(dom)) {
        state.filters.domains.delete(dom);
      } else {
        state.filters.domains.add(dom);
      }
      if (state.filters.domains.size === 0) {
        state.filters.domains.add("ALL");
      }
    }

    state.previewPage = 1;
    els["domain-chips"].querySelectorAll(".chip").forEach((c) => {
      c.classList.toggle("active", state.filters.domains.has(c.dataset.domain));
    });
    renderSetup();
  });

  document.querySelectorAll('input[name="count-mode"]').forEach((radio) => {
    radio.addEventListener("change", (e) => {
      state.filters.countMode = e.target.value;
      els["random-count-input"].disabled = state.filters.countMode !== "random";
    });
  });

  els["random-count-input"].addEventListener("input", (e) => {
    state.filters.randomCount = e.target.value;
  });

  els["shuffle-questions-chk"].addEventListener("change", (e) => {
    state.filters.shuffle = e.target.checked;
  });

  els["btn-toggle-preview"].addEventListener("click", () => {
    state.previewOpen = !state.previewOpen;
    els["btn-toggle-preview"].textContent = state.previewOpen
      ? t(state.lang, "togglePreviewHide")
      : t(state.lang, "togglePreviewShow");
    renderSetup();
  });

  els["btn-start-practice"].addEventListener("click", startPractice);
  els["btn-start-exam"].addEventListener("click", startExam);

  // Practice navigation
  els["btn-practice-back"].addEventListener("click", () => {
    showView("setup");
    renderSetup();
  });
  els["btn-practice-fav"].addEventListener("click", () => {
    const question = state.sessionQuestions[state.practice.index];
    if (question) handleToggleFavoriteFromSession(question.id, els["btn-practice-fav"]);
  });
  els["btn-practice-compare"].addEventListener("click", () => {
    state.practice.compareAlt = !state.practice.compareAlt;
    renderPractice();
  });
  els["btn-practice-check"].addEventListener("click", handlePracticeMultiSubmit);
  els["btn-practice-prev"].addEventListener("click", () => {
    if (state.practice.index > 0) {
      state.practice.index -= 1;
      renderPractice();
    }
  });
  els["btn-practice-next"].addEventListener("click", () => {
    if (state.practice.index < state.sessionQuestions.length - 1) {
      state.practice.index += 1;
      renderPractice();
    }
  });

  // Exam navigation
  els["btn-exam-abort"].addEventListener("click", () => {
    showView("setup");
    renderSetup();
  });
  els["btn-exam-fav"].addEventListener("click", () => {
    const question = state.sessionQuestions[state.exam.index];
    if (question) handleToggleFavoriteFromSession(question.id, els["btn-exam-fav"]);
  });
  els["btn-exam-compare"].addEventListener("click", () => {
    state.exam.compareAlt = !state.exam.compareAlt;
    renderExam();
  });
  els["btn-exam-prev"].addEventListener("click", () => {
    if (state.exam.index > 0) {
      state.exam.index -= 1;
      renderExam();
    }
  });
  els["btn-exam-next"].addEventListener("click", () => {
    if (state.exam.index < state.sessionQuestions.length - 1) {
      state.exam.index += 1;
      renderExam();
    } else {
      finishExam();
    }
  });

  // Result navigation
  els["btn-result-retake"].addEventListener("click", startExam);
  els["btn-result-back"].addEventListener("click", () => {
    showView("setup");
    renderSetup();
  });
  els["btn-result-toggle-review"].addEventListener("click", () => {
    state.exam.showReview = !state.exam.showReview;
    renderResult();
  });

  // Close hover preview popover immediately on outside click or Escape
  document.addEventListener("click", (e) => {
    const popover = els["question-hover-popover"];
    if (!popover || popover.classList.contains("hidden")) return;
    if (!popover.contains(e.target)) {
      hideQuestionPopover();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hideQuestionPopover();
  });
}

async function init() {
  state.user = getCurrentUser();
  cacheElements();
  bindEvents();
  renderStaticI18n();

  try {
    const qRes = await fetch("./data/questions.json");
    if (!qRes.ok) {
      throw new Error("HTTP error loading JSON data");
    }
    state.allQuestions = await qRes.json();
    state.questionById = new Map(state.allQuestions.map((q) => [q.id, q]));
    renderSetup();

    if (state.user) {
      refreshCurrentUser().then((freshUser) => {
        if (!freshUser) return;
        state.user = freshUser;
        updateTopbarAccount();
        if (state.currentView === "account") renderAccount();
        if (state.currentView === "class") renderClass();
        syncClassesForUser(freshUser).then(() => {
          if (state.currentView === "class") renderClass();
        });
      });
    }
  } catch (err) {
    console.error(err);
    els["preview-list"].innerHTML = `<p style="color:var(--danger);font-weight:600;">${escapeHtml(t(state.lang, "loadError"))}</p>`;
  }
}

init();
