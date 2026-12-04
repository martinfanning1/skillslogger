const CONFIG = window.SKILLS_LOGGER_CONFIG ?? {};
const SESSION_KEY = "gaa-skills-logger-session";
const PAGE_SIZE = 1000;
const CLEAR_CONFIRMATION_TEXT = "CLEAR ALL SCORES";

const CODES = {
  hurling: "Hurling",
  football: "Gaelic Football",
};

const SKILLS = {
  dribble: {
    code: "hurling",
    name: "Dribble",
    maxPoints: 2,
    description:
      "Dribble through four cones, 1 metre apart, and back to the starting position. Players may only play the sliotar forward. Score 1 point for a correct dribble out and 1 point for a correct return.",
    scoreFields: [
      { key: "dribble_out", label: "Dribbled out correctly" },
      { key: "dribble_back", label: "Dribbled back correctly" },
    ],
  },
  ground_strike: {
    code: "hurling",
    name: "Ground Strike – Stationary Position",
    maxPoints: 2,
    description:
      "Set up two cones 5 metres apart and a further cone 10 metres away. The player strikes two sliotars from their preferred side. Score 1 point for each goal.",
    scoreFields: [
      { key: "attempt_1", label: "Attempt 1 · goal scored" },
      { key: "attempt_2", label: "Attempt 2 · goal scored" },
    ],
  },
  chest_catch: {
    code: "hurling",
    name: "Chest Catch",
    maxPoints: 2,
    description:
      "The player holds the hurley in one hand, throws the sliotar above their head with the other, and performs a chest catch as it drops. Score 1 point for each catch.",
    scoreFields: [
      { key: "attempt_1", label: "Attempt 1 · catch completed" },
      { key: "attempt_2", label: "Attempt 2 · catch completed" },
    ],
  },
  football_punt_kick: {
    code: "football",
    name: "Punt Kick",
    maxPoints: 6,
    description:
      "Mark a 2 metre-wide goal with two cones, 8 metres from the kick point. Complete three punt kicks with each foot (six total). The ball must pass through the goal without bouncing or rolling. Score 1 point for each goal.",
    scoreFields: [
      { key: "attempt_4", label: "Left foot · attempt 1" },
      { key: "attempt_1", label: "Right foot · attempt 1" },
      { key: "attempt_5", label: "Left foot · attempt 2" },
      { key: "attempt_2", label: "Right foot · attempt 2" },
      { key: "attempt_6", label: "Left foot · attempt 3" },
      { key: "attempt_3", label: "Right foot · attempt 3" },
    ],
  },
  football_body_catch: {
    code: "football",
    name: "Body Catch",
    maxPoints: 6,
    description:
      "Throw the ball 1 metre above the player's head and catch it as it drops. Complete six attempts. Score 1 point for each successful catch.",
    scoreFields: Array.from({ length: 6 }, (_, index) => ({
      key: `attempt_${index + 1}`,
      label: `Catch · attempt ${index + 1}`,
    })),
  },
  football_hand_pass: {
    code: "football",
    name: "Hand Pass",
    maxPoints: 6,
    description:
      "Stand at one cone and hand pass the ball through a target held by another player at a cone 5 metres away. Complete three attempts with each hand. Score 1 point for each pass through the target.",
    scoreFields: [
      { key: "attempt_1", label: "Left hand · attempt 1" },
      { key: "attempt_4", label: "Right hand · attempt 1" },
      { key: "attempt_2", label: "Left hand · attempt 2" },
      { key: "attempt_5", label: "Right hand · attempt 2" },
      { key: "attempt_3", label: "Left hand · attempt 3" },
      { key: "attempt_6", label: "Right hand · attempt 3" },
    ],
  },
};

const elements = {
  appPanel: document.querySelector("#app-panel"),
  adminPanel: document.querySelector("#admin-panel"),
  authMessage: document.querySelector("#auth-message"),
  assessmentForm: document.querySelector("#assessment-form"),
  code: document.querySelector("#code"),
  codeFilter: document.querySelector("#code-filter"),
  cancelClearDataButton: document.querySelector("#cancel-clear-data-button"),
  cancelClearDataTop: document.querySelector("#cancel-clear-data-top"),
  cancelEditButton: document.querySelector("#cancel-edit-button"),
  clearDataButton: document.querySelector("#clear-data-button"),
  clearDataConfirmation: document.querySelector("#clear-data-confirmation"),
  clearDataDialog: document.querySelector("#clear-data-dialog"),
  clearDataExportButton: document.querySelector("#clear-data-export-button"),
  clearDataMessage: document.querySelector("#clear-data-message"),
  configNotice: document.querySelector("#config-notice"),
  connectionStatus: document.querySelector("#connection-status"),
  closeHistoryButton: document.querySelector("#close-history-button"),
  confirmClearDataButton: document.querySelector("#confirm-clear-data-button"),
  email: document.querySelector("#email"),
  exportButton: document.querySelector("#export-button"),
  historyBody: document.querySelector("#history-body"),
  historyCount: document.querySelector("#history-count"),
  historyDialog: document.querySelector("#history-dialog"),
  historyDialogBody: document.querySelector("#history-dialog-body"),
  historyDialogTitle: document.querySelector("#history-dialog-title"),
  historyMessage: document.querySelector("#history-message"),
  loginButton: document.querySelector("#login-button"),
  loginForm: document.querySelector("#login-form"),
  loginPanel: document.querySelector("#login-panel"),
  maxScore: document.querySelector("#max-score"),
  password: document.querySelector("#password"),
  player: document.querySelector("#player"),
  playerFilter: document.querySelector("#player-filter"),
  saveButton: document.querySelector("#save-button"),
  saveMessage: document.querySelector("#save-message"),
  scoreControls: document.querySelector("#score-controls"),
  scoreDescription: document.querySelector("#skill-description"),
  scoreName: document.querySelector("#skill-name"),
  scoreTotal: document.querySelector("#score-total"),
  signOutButton: document.querySelector("#sign-out-button"),
  skill: document.querySelector("#skill"),
  skillDetails: document.querySelector("#skill-details"),
  skillFilter: document.querySelector("#skill-filter"),
};

let assessments = [];
let editingAssessmentId = null;
let editingAssessmentRevision = null;
let clearDataBackupDownloaded = false;

function configured() {
  return Boolean(CONFIG.supabaseUrl?.trim() && CONFIG.supabaseAnonKey?.trim());
}

function apiBase() {
  const url = new URL(CONFIG.supabaseUrl);
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("The Supabase URL must use HTTP or HTTPS.");
  }
  return `${url.href.replace(/\/+$/, "")}`;
}

function setMessage(element, message, type = "") {
  element.textContent = message;
  element.classList.toggle("is-error", type === "error");
  element.classList.toggle("is-success", type === "success");
}

function readSession() {
  const value = sessionStorage.getItem(SESSION_KEY);
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

function saveSession(session) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

async function authRequest(path, body) {
  const response = await fetch(`${apiBase()}/auth/v1/${path}`, {
    method: "POST",
    headers: {
      apikey: CONFIG.supabaseAnonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.msg || result.message || result.error_description || "Authentication failed.");
  }
  return result;
}

function storeAuthResult(result) {
  const session = {
    access_token: result.access_token,
    refresh_token: result.refresh_token,
    expires_at: Date.now() + (result.expires_in ?? 3600) * 1000,
  };
  saveSession(session);
  return session;
}

async function validSession() {
  const session = readSession();
  if (!session?.access_token) return null;
  if (session.expires_at > Date.now() + 30_000) return session;

  try {
    const refreshed = await authRequest("token?grant_type=refresh_token", {
      refresh_token: session.refresh_token,
    });
    return storeAuthResult(refreshed);
  } catch (error) {
    clearSession();
    showSignedOut();
    throw new Error(`Your sign-in has expired. Please sign in again. (${error.message})`);
  }
}

async function databaseRequest(path, options = {}) {
  const session = await validSession();
  if (!session) throw new Error("Please sign in again to continue.");

  const response = await fetch(`${apiBase()}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: CONFIG.supabaseAnonKey,
      Authorization: `Bearer ${session.access_token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const details = await response.text();
    throw new Error(details || `Database request failed (${response.status}).`);
  }
  return response.status === 204 ? null : response.json();
}

function populateSelect(select, options, placeholder) {
  select.replaceChildren(new Option(placeholder, ""));
  for (const [value, label] of options) {
    select.add(new Option(label, value));
  }
}

function initializeSelects() {
  populateSelect(elements.player, [], "Select a player");
  populateSelect(elements.code, Object.entries(CODES).map(([id, name]) => [id, name]), "Select a code");
  updateSkillOptions();
  populateSelect(elements.playerFilter, [], "All players");
  populateSelect(elements.codeFilter, Object.entries(CODES).map(([id, name]) => [id, name]), "All codes");
  populateSelect(
    elements.skillFilter,
    Object.entries(SKILLS).map(([id, skill]) => [id, `${CODES[skill.code]} · ${skill.name}`]),
    "All skills",
  );
}

function updateSkillOptions() {
  const options = Object.entries(SKILLS)
    .filter(([, skill]) => !elements.code.value || skill.code === elements.code.value)
    .map(([id, skill]) => [id, skill.name]);
  populateSelect(elements.skill, options, elements.code.value ? "Select a skill" : "Choose a code first");
  elements.skill.disabled = !elements.code.value;
}

function setConnectionStatus(text, connected = false) {
  elements.connectionStatus.textContent = text;
  elements.connectionStatus.classList.toggle("is-connected", connected);
}

function showSignedIn() {
  elements.loginPanel.hidden = true;
  elements.appPanel.hidden = false;
  elements.signOutButton.hidden = false;
  setConnectionStatus("Shared log connected", true);
}

function showSignedOut() {
  elements.loginPanel.hidden = false;
  elements.appPanel.hidden = true;
  elements.signOutButton.hidden = true;
  setConnectionStatus("Sign-in required");
}

function renderScoreControls(skill) {
  elements.scoreControls.replaceChildren();
  for (const field of skill.scoreFields) {
    const group = document.createElement("fieldset");
    group.className = "score-item";
    const legend = document.createElement("legend");
    legend.textContent = field.label;
    const options = document.createElement("div");
    options.className = "score-options";
    for (const [value, text] of [
      ["1", "Yes · 1 point"],
      ["0", "No · 0 points"],
    ]) {
      const label = document.createElement("label");
      label.className = "score-option";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = field.key;
      input.value = value;
      input.required = true;
      const span = document.createElement("span");
      span.textContent = text;
      input.addEventListener("change", updateTotal);
      label.append(input, span);
      options.append(label);
    }
    group.append(legend, options);
    elements.scoreControls.append(group);
  }
}

function selectedScores() {
  const skill = SKILLS[elements.skill.value];
  if (!skill) return null;
  const scores = {};
  for (const field of skill.scoreFields) {
    const selected = elements.scoreControls.querySelector(`input[name="${field.key}"]:checked`);
    if (!selected) return null;
    scores[field.key] = Number(selected.value);
  }
  return scores;
}

function updateTotal() {
  const scores = selectedScores();
  const skill = SKILLS[elements.skill.value];
  if (!scores || !skill || skill.code !== elements.code.value) {
    elements.scoreTotal.textContent = skill ? `— / ${skill.maxPoints}` : "—";
    elements.saveButton.disabled = true;
    return;
  }
  const total = Object.values(scores).reduce((sum, score) => sum + score, 0);
  elements.scoreTotal.textContent = `${total} / ${skill.maxPoints}`;
  elements.saveButton.disabled = !elements.player.value || !elements.code.value;
}

function updateSkill() {
  const skill = SKILLS[elements.skill.value];
  elements.skillDetails.hidden = !skill;
  elements.saveButton.disabled = true;
  elements.scoreTotal.textContent = skill ? `— / ${skill.maxPoints}` : "—";
  if (!skill) {
    elements.scoreControls.replaceChildren();
    return;
  }
  elements.scoreName.textContent = skill.name;
  elements.scoreDescription.textContent = skill.description;
  elements.maxScore.textContent = `Maximum ${skill.maxPoints} points`;
  renderScoreControls(skill);
}

function updateCode() {
  updateSkillOptions();
  updateSkill();
}

function stopEditing() {
  editingAssessmentId = null;
  editingAssessmentRevision = null;
  elements.assessmentForm.reset();
  updateSkillOptions();
  updateSkill();
  elements.saveButton.textContent = "Save assessment";
  elements.cancelEditButton.hidden = true;
  setMessage(elements.saveMessage, "");
}

function startEditing(assessment) {
  const skill = SKILLS[assessment.skill_id];
  if (!skill) {
    setMessage(elements.historyMessage, "This assessment uses an unknown skill and cannot be edited.", "error");
    return;
  }

  editingAssessmentId = assessment.id;
  editingAssessmentRevision = assessment.revision;
  elements.player.value = assessment.player_name;
  elements.code.value = assessment.code;
  updateSkillOptions();
  elements.skill.value = assessment.skill_id;
  updateSkill();
  for (const field of skill.scoreFields) {
    const value = String(assessment.scores[field.key]);
    const input = elements.scoreControls.querySelector(`input[name="${field.key}"][value="${value}"]`);
    if (input) input.checked = true;
  }
  updateTotal();
  elements.saveButton.textContent = "Update assessment";
  elements.cancelEditButton.hidden = false;
  setMessage(elements.saveMessage, `Editing ${assessment.player_name} · ${CODES[skill.code]} · ${skill.name}.`);
  document.querySelector(".entry-panel").scrollIntoView({ behavior: "smooth", block: "start" });
}

function formatScore(assessment) {
  const skill = SKILLS[assessment.skill_id];
  if (!skill) return "Unknown skill";
  const breakdown = skill.scoreFields
    .map((field) => `${field.label}: ${assessment.scores[field.key] ?? 0}`)
    .join(" · ");
  return `${assessment.total_points} / ${assessment.max_points}<span class="score-breakdown">${escapeHtml(breakdown)}</span>`;
}

function formatAuditSnapshot(entry, prefix) {
  const skillId = entry[`${prefix}_skill_id`];
  const skill = SKILLS[skillId];
  const scores = entry[`${prefix}_scores`] ?? {};
  const breakdown = skill
    ? skill.scoreFields.map((field) => `${field.label}: ${scores[field.key] ?? 0}`).join(" · ")
    : "";
  return [
    entry[`${prefix}_player_name`],
    CODES[entry[`${prefix}_code`]] ?? entry[`${prefix}_code`],
    skill?.name ?? skillId,
    `${entry[`${prefix}_total_points`] ?? 0} / ${entry[`${prefix}_max_points`] ?? 2}`,
    breakdown,
  ].filter(Boolean).join(" · ");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function renderHistory() {
  const playerFilter = elements.playerFilter.value;
  const codeFilter = elements.codeFilter.value;
  const skillFilter = elements.skillFilter.value;
  const filtered = assessments.filter((assessment) =>
    (!playerFilter || assessment.player_name === playerFilter)
    && (!codeFilter || assessment.code === codeFilter)
    && (!skillFilter || assessment.skill_id === skillFilter));

  elements.historyCount.textContent = `${filtered.length} shown · ${assessments.length} recent records loaded`;
  if (filtered.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 6;
    cell.className = "empty-state";
    cell.textContent = assessments.length ? "No assessments match these filters." : "No assessments have been recorded yet.";
    row.append(cell);
    elements.historyBody.replaceChildren(row);
    return;
  }

  const rows = filtered.map((assessment) => {
    const row = document.createElement("tr");
    const player = document.createElement("td");
    player.textContent = assessment.player_name;
    const code = document.createElement("td");
    code.textContent = CODES[assessment.code] ?? assessment.code;
    const skill = document.createElement("td");
    skill.textContent = SKILLS[assessment.skill_id]?.name ?? assessment.skill_id;
    const score = document.createElement("td");
    score.className = "score-cell";
    score.innerHTML = formatScore(assessment);
    const date = document.createElement("td");
    date.className = "date-cell";
    date.textContent = formatDate(assessment.created_at);
    if (assessment.updated_at && assessment.updated_at !== assessment.created_at) {
      const updatedNote = document.createElement("span");
      updatedNote.className = "updated-note";
      updatedNote.textContent = `Edited ${formatDate(assessment.updated_at)}`;
      date.append(updatedNote);
    }

    const actions = document.createElement("td");
    const actionButtons = document.createElement("div");
    actionButtons.className = "row-actions";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "button button-secondary button-small";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => startEditing(assessment));
    const historyButton = document.createElement("button");
    historyButton.type = "button";
    historyButton.className = "button button-quiet button-small";
    historyButton.textContent = "History";
    historyButton.addEventListener("click", () => showEditHistory(assessment));
    actionButtons.append(editButton, historyButton);
    actions.append(actionButtons);
    row.append(player, code, skill, score, date, actions);
    return row;
  });
  elements.historyBody.replaceChildren(...rows);
}

async function showEditHistory(assessment) {
  const skill = SKILLS[assessment.skill_id];
  elements.historyDialogTitle.textContent = `${assessment.player_name} · ${CODES[assessment.code] ?? assessment.code} · ${skill?.name ?? assessment.skill_id}`;
  elements.historyDialogBody.textContent = "Loading change history…";
  elements.historyDialog.showModal();
  try {
    const query = new URLSearchParams({
      select: "changed_at,changed_by_email,previous_player_name,previous_code,previous_skill_id,previous_scores,previous_total_points,previous_max_points,new_player_name,new_code,new_skill_id,new_scores,new_total_points,new_max_points",
      assessment_id: `eq.${assessment.id}`,
      order: "changed_at.desc",
    });
    const history = await databaseRequest(`skill_assessment_edits?${query}`);
    if (history.length === 0) {
      elements.historyDialogBody.textContent = "No changes have been made to this assessment.";
      return;
    }

    const entries = history.map((change) => {
      const article = document.createElement("article");
      article.className = "history-change";
      const changedAt = document.createElement("p");
      changedAt.className = "history-change-time";
      changedAt.textContent = formatDate(change.changed_at);
      const before = document.createElement("p");
      before.textContent = `Before: ${formatAuditSnapshot(change, "previous")}`;
      const after = document.createElement("p");
      after.textContent = `After: ${formatAuditSnapshot(change, "new")}`;
      const actor = document.createElement("p");
      actor.textContent = `Changed by: ${change.changed_by_email || "Coach account"}`;
      article.append(changedAt, before, after, actor);
      return article;
    });
    elements.historyDialogBody.replaceChildren(...entries);
  } catch (error) {
    elements.historyDialogBody.textContent = error.message;
  }
}

async function loadAssessments() {
  elements.historyCount.textContent = "Loading scores…";
  const result = await databaseRequest(
    "skill_assessments?select=id,created_at,updated_at,revision,player_name,code,skill_id,scores,total_points,max_points&order=created_at.desc&limit=500",
  );
  assessments = result;
  renderHistory();
}

async function loadPlayers() {
  const rows = await databaseRequest("players?select=name&active=eq.true&order=name.asc");
  const options = rows.map(({ name }) => [name, name]);
  populateSelect(elements.player, options, "Select a player");
  populateSelect(elements.playerFilter, options, "All players");
  if (rows.length === 0) {
    setMessage(elements.historyMessage, "The roster is empty. Add players to the Supabase players table before recording scores.", "error");
  }
}

async function loadAppData() {
  setMessage(elements.historyMessage, "");
  await loadPlayers();
  await loadAssessments();
  await loadAdminControls();
}

async function isCurrentUserAdmin() {
  const admins = await databaseRequest("skill_logger_admins?select=user_id&limit=1");
  return admins.length > 0;
}

async function loadAdminControls() {
  elements.adminPanel.hidden = !(await isCurrentUserAdmin());
}

function setBusy(button, busy, busyText, readyText) {
  button.disabled = busy;
  button.textContent = busy ? busyText : readyText;
}

function buildCsv(rows) {
  const headers = [
    "player_name",
    "code",
    "skill",
    ...Array.from({ length: 6 }, (_, index) => [
      `score_${index + 1}_label`,
      `score_${index + 1}`,
    ]).flat(),
    "total_points",
    "max_points",
    "success_rate_percent",
    "id",
    "created_at",
    "updated_at",
  ];
  const quote = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const lines = rows.map((row) => {
    const skill = SKILLS[row.skill_id];
    const fields = skill?.scoreFields ?? [];
    const totalPoints = Number(row.total_points);
    const maxPoints = Number(row.max_points);
    const successRate = Number.isFinite(totalPoints) && Number.isFinite(maxPoints) && maxPoints > 0
      ? `${Number(((totalPoints / maxPoints) * 100).toFixed(2))}%`
      : "";
    return [
      row.player_name,
      CODES[row.code] ?? row.code,
      skill?.name ?? row.skill_id,
      ...Array.from({ length: 6 }, (_, index) => [
        fields[index]?.label ?? "",
        row.scores?.[fields[index]?.key] ?? "",
      ]).flat(),
      row.total_points,
      row.max_points,
      successRate,
      row.id,
      row.created_at,
      row.updated_at,
    ].map(quote).join(",");
  });
  return [headers.map(quote).join(","), ...lines].join("\r\n");
}

async function exportAllAssessments() {
  if (!(await isCurrentUserAdmin())) {
    throw new Error("CSV export is available to administrator accounts only.");
  }

  const rows = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const page = await databaseRequest(
      `skill_assessments?select=id,created_at,updated_at,revision,player_name,code,skill_id,scores,total_points,max_points&order=created_at.asc,id.asc&limit=${PAGE_SIZE}&offset=${offset}`,
    );
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  const blob = new Blob([buildCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `gaa-skills-assessments-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  return rows.length;
}

function updateClearDataConfirmation() {
  elements.confirmClearDataButton.disabled = !clearDataBackupDownloaded
    || elements.clearDataConfirmation.value.trim() !== CLEAR_CONFIRMATION_TEXT;
}

function openClearDataDialog() {
  clearDataBackupDownloaded = false;
  elements.clearDataConfirmation.value = "";
  elements.clearDataExportButton.disabled = false;
  elements.confirmClearDataButton.disabled = true;
  elements.cancelClearDataButton.disabled = false;
  elements.cancelClearDataTop.disabled = false;
  setMessage(elements.clearDataMessage, "");
  elements.clearDataDialog.showModal();
}

async function downloadClearDataBackup() {
  setMessage(elements.clearDataMessage, "");
  setBusy(elements.clearDataExportButton, true, "Preparing backup…", "Download CSV backup");
  try {
    const count = await exportAllAssessments();
    clearDataBackupDownloaded = true;
    setMessage(elements.clearDataMessage, `Backup downloaded with ${count} assessment${count === 1 ? "" : "s"}.`, "success");
    updateClearDataConfirmation();
  } catch (error) {
    setMessage(elements.clearDataMessage, error.message, "error");
  } finally {
    setBusy(elements.clearDataExportButton, false, "Preparing backup…", "Download CSV backup");
    updateClearDataConfirmation();
  }
}

async function clearAllAssessments() {
  if (!clearDataBackupDownloaded || elements.clearDataConfirmation.value.trim() !== CLEAR_CONFIRMATION_TEXT) return;

  setMessage(elements.clearDataMessage, "");
  setBusy(elements.confirmClearDataButton, true, "Clearing…", "Delete all scores");
  elements.clearDataExportButton.disabled = true;
  elements.cancelClearDataButton.disabled = true;
  elements.cancelClearDataTop.disabled = true;
  try {
    const result = await databaseRequest("rpc/clear_skill_assessments", {
      method: "POST",
      body: JSON.stringify({}),
    });
    const deletedCount = Number(result);
    assessments = [];
    stopEditing();
    renderHistory();
    elements.clearDataDialog.close();
    const message = Number.isInteger(deletedCount) && deletedCount >= 0
      ? `Cleared ${deletedCount} assessment${deletedCount === 1 ? "" : "s"} and their edit history.`
      : "All assessments and their edit history were cleared.";
    setMessage(elements.historyMessage, message, "success");
  } catch (error) {
    setMessage(elements.clearDataMessage, error.message, "error");
  } finally {
    setBusy(elements.confirmClearDataButton, false, "Clearing…", "Delete all scores");
    elements.clearDataExportButton.disabled = false;
    elements.cancelClearDataButton.disabled = false;
    elements.cancelClearDataTop.disabled = false;
    updateClearDataConfirmation();
  }
}

elements.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage(elements.authMessage, "");
  setBusy(elements.loginButton, true, "Signing in…", "Sign in");
  let result;
  try {
    result = await authRequest("token?grant_type=password", {
      email: elements.email.value.trim(),
      password: elements.password.value,
    });
  } catch (error) {
    clearSession();
    showSignedOut();
    setMessage(elements.authMessage, error.message, "error");
    setBusy(elements.loginButton, false, "Signing in…", "Sign in");
    return;
  }
  storeAuthResult(result);
  elements.password.value = "";
  showSignedIn();
  try {
    await loadAppData();
  } catch (error) {
    setMessage(elements.historyMessage, error.message, "error");
  } finally {
    setBusy(elements.loginButton, false, "Signing in…", "Sign in");
  }
});

elements.signOutButton.addEventListener("click", async () => {
  const session = readSession();
  if (!session) {
    showSignedOut();
    return;
  }
  elements.signOutButton.disabled = true;
  setMessage(elements.saveMessage, "");
  try {
    const activeSession = await validSession();
    const response = await fetch(`${apiBase()}/auth/v1/logout`, {
      method: "POST",
      headers: {
        apikey: CONFIG.supabaseAnonKey,
        Authorization: `Bearer ${activeSession.access_token}`,
      },
    });
    if (!response.ok) {
      const details = await response.text();
      throw new Error(details || `Sign out failed (${response.status}).`);
    }
    clearSession();
    showSignedOut();
  } catch (error) {
    setMessage(elements.saveMessage, error.message, "error");
  } finally {
    elements.signOutButton.disabled = false;
  }
});

elements.skill.addEventListener("change", updateSkill);
elements.code.addEventListener("change", updateCode);
elements.player.addEventListener("change", updateTotal);
elements.playerFilter.addEventListener("change", renderHistory);
elements.codeFilter.addEventListener("change", renderHistory);
elements.skillFilter.addEventListener("change", renderHistory);
elements.cancelEditButton.addEventListener("click", stopEditing);
elements.closeHistoryButton.addEventListener("click", () => elements.historyDialog.close());
elements.clearDataButton.addEventListener("click", openClearDataDialog);
elements.cancelClearDataButton.addEventListener("click", () => elements.clearDataDialog.close());
elements.cancelClearDataTop.addEventListener("click", () => elements.clearDataDialog.close());
elements.clearDataConfirmation.addEventListener("input", updateClearDataConfirmation);
elements.clearDataExportButton.addEventListener("click", downloadClearDataBackup);
elements.confirmClearDataButton.addEventListener("click", clearAllAssessments);

elements.assessmentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage(elements.saveMessage, "");
  const scores = selectedScores();
  const skill = SKILLS[elements.skill.value];
  if (!elements.player.value || !elements.code.value || !skill || skill.code !== elements.code.value || !scores) {
    setMessage(elements.saveMessage, "Select a player, code, skill, and score for every attempt.", "error");
    return;
  }

  const total = Object.values(scores).reduce((sum, score) => sum + score, 0);
  const record = {
    player_name: elements.player.value,
    code: elements.code.value,
    skill_id: elements.skill.value,
    scores,
    total_points: total,
    max_points: skill.maxPoints,
  };
  const assessmentId = editingAssessmentId;
  const expectedRevision = editingAssessmentRevision;
  setBusy(elements.saveButton, true, "Saving…", assessmentId ? "Update assessment" : "Save assessment");
  try {
    if (assessmentId) {
      const query = new URLSearchParams({
        id: `eq.${assessmentId}`,
        revision: `eq.${expectedRevision}`,
      });
      const updated = await databaseRequest(`skill_assessments?${query}`, {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(record),
      });
      if (updated.length === 0) {
        throw new Error("Another coach changed this assessment first. Cancel and reopen it to review the latest score.");
      }
      stopEditing();
      setMessage(elements.saveMessage, "Assessment updated. The previous score is in its change history.", "success");
    } else {
      await databaseRequest("skill_assessments", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify(record),
      });
      stopEditing();
      setMessage(elements.saveMessage, "Assessment saved to the shared squad log.", "success");
    }
    try {
      await loadAssessments();
    } catch (error) {
      setMessage(elements.historyMessage, error.message, "error");
    }
  } catch (error) {
    setMessage(elements.saveMessage, error.message, "error");
  } finally {
    elements.saveButton.textContent = editingAssessmentId ? "Update assessment" : "Save assessment";
    elements.saveButton.disabled = !selectedScores() || !elements.player.value || !elements.code.value;
  }
});

elements.exportButton.addEventListener("click", async () => {
  setMessage(elements.historyMessage, "");
  setBusy(elements.exportButton, true, "Preparing CSV…", "Export CSV");
  try {
    const count = await exportAllAssessments();
    setMessage(elements.historyMessage, `Exported ${count} assessment${count === 1 ? "" : "s"}.`, "success");
  } catch (error) {
    setMessage(elements.historyMessage, error.message, "error");
  } finally {
    setBusy(elements.exportButton, false, "Preparing CSV…", "Export CSV");
  }
});

initializeSelects();

if (!configured()) {
  elements.configNotice.hidden = false;
  elements.loginButton.disabled = true;
  setConnectionStatus("Setup required");
} else {
  try {
    apiBase();
    const session = await validSession();
    if (session) {
      showSignedIn();
      try {
        await loadAppData();
      } catch (error) {
        setMessage(elements.historyMessage, error.message, "error");
      }
    } else {
      showSignedOut();
    }
  } catch (error) {
    showSignedOut();
    setMessage(elements.authMessage, error.message, "error");
  }
}
