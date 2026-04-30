const API_BASE = "http://localhost:8080/api";

const state = {
  jobs: [],
  scheduleResult: null,
  isScheduled: false,
  timers: [],
};

const elements = {
  form: document.getElementById("jobForm"),
  jobId: document.getElementById("jobId"),
  deadline: document.getElementById("deadline"),
  profit: document.getElementById("profit"),
  jobIdError: document.getElementById("jobIdError"),
  deadlineError: document.getElementById("deadlineError"),
  profitError: document.getElementById("profitError"),
  loadSampleBtn: document.getElementById("loadSampleBtn"),
  runBtn: document.getElementById("runBtn"),
  resetBtn: document.getElementById("resetBtn"),
  jobsTableBody: document.getElementById("jobsTableBody"),
  jobsEmpty: document.getElementById("jobsEmpty"),
  jobsCount: document.getElementById("jobsCount"),
  timeline: document.getElementById("timeline"),
  timelineStatus: document.getElementById("timelineStatus"),
  traceLog: document.getElementById("traceLog"),
  traceCount: document.getElementById("traceCount"),
  totalProfit: document.getElementById("totalProfit"),
  scheduledCount: document.getElementById("scheduledCount"),
  skippedCount: document.getElementById("skippedCount"),
  heroJobs: document.getElementById("heroJobs"),
  heroSlots: document.getElementById("heroSlots"),
  toastStack: document.getElementById("toastStack"),
};

/**
 * Sends a JSON request to the backend API.
 * @param {string} path API route path.
 * @param {object} options Fetch options.
 * @returns {Promise<object>} Parsed JSON response.
 */
async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await response.json();

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Request failed");
  }

  return data;
}

/**
 * Adds a job through the backend.
 * @param {string} id Job identifier.
 * @param {number} deadline Job deadline.
 * @param {number} profit Job profit.
 * @returns {Promise<object>} API response.
 */
async function addJob(id, deadline, profit) {
  return apiRequest("/jobs/add", {
    method: "POST",
    body: JSON.stringify({ id, deadline, profit }),
  });
}

/**
 * Loads the sample dataset through the backend.
 * @returns {Promise<object>} API response.
 */
async function loadSample() {
  return apiRequest("/jobs/load-sample", { method: "POST" });
}

/**
 * Gets all current jobs from the backend.
 * @returns {Promise<object>} API response.
 */
async function getJobs() {
  return apiRequest("/jobs");
}

/**
 * Runs the greedy scheduler through the backend.
 * @returns {Promise<object>} Scheduling result.
 */
async function runScheduler() {
  return apiRequest("/schedule", { method: "POST" });
}

/**
 * Resets all jobs through the backend.
 * @returns {Promise<object>} API response.
 */
async function reset() {
  return apiRequest("/jobs/reset", { method: "DELETE" });
}

/**
 * Clears any pending animation timers.
 */
function clearTimers() {
  state.timers.forEach((timer) => window.clearTimeout(timer));
  state.timers = [];
}

/**
 * Renders the current jobs table with scheduling badges.
 */
function renderJobsTable() {
  const scheduledIds = new Set(
    state.scheduleResult
      ? state.scheduleResult.slots
          .filter((slot) => slot.jobId !== "IDLE")
          .map((slot) => slot.jobId)
      : [],
  );

  elements.jobsTableBody.innerHTML = "";
  elements.jobsEmpty.classList.toggle("visible", state.jobs.length === 0);
  elements.jobsCount.textContent = `${state.jobs.length} job${
    state.jobs.length === 1 ? "" : "s"
  }`;
  elements.heroJobs.textContent = state.jobs.length;
  elements.runBtn.disabled = state.jobs.length === 0;

  state.jobs.forEach((job) => {
    const row = document.createElement("tr");
    const status = getJobStatus(job.id, scheduledIds);

    row.innerHTML = `
      <td><strong>${escapeHtml(job.id)}</strong></td>
      <td>${job.deadline}</td>
      <td>$${job.profit}</td>
      <td><span class="badge ${status.className}">${status.label}</span></td>
    `;
    elements.jobsTableBody.appendChild(row);
  });
}

/**
 * Gets the status badge for a job row.
 * @param {string} jobId Job identifier.
 * @param {Set<string>} scheduledIds Scheduled job IDs.
 * @returns {{className: string, label: string}} Badge metadata.
 */
function getJobStatus(jobId, scheduledIds) {
  if (!state.isScheduled) {
    return { className: "pending", label: "Pending" };
  }

  if (scheduledIds.has(jobId)) {
    return { className: "scheduled", label: "Scheduled" };
  }

  return { className: "skipped", label: "Skipped" };
}

/**
 * Renders timeline slots and animates them into view.
 */
function renderTimeline() {
  elements.timeline.innerHTML = "";

  if (!state.scheduleResult) {
    elements.timelineStatus.textContent = "Waiting";
    elements.heroSlots.textContent = "0";
    return;
  }

  const slots = state.scheduleResult.slots;
  elements.timelineStatus.textContent = `${slots.length} slot${
    slots.length === 1 ? "" : "s"
  }`;
  elements.heroSlots.textContent = slots.length;

  slots.forEach((slot, index) => {
    const card = document.createElement("article");
    const isIdle = slot.jobId === "IDLE";
    card.className = `slot-card ${isIdle ? "idle" : "assigned"}`;
    card.innerHTML = `
      <div class="slot-label">Slot ${slot.slot}</div>
      <div class="slot-job">${escapeHtml(slot.jobId)}</div>
      <div class="slot-profit">$${slot.profit}</div>
    `;
    elements.timeline.appendChild(card);

    const timer = window.setTimeout(() => {
      card.classList.add("visible");
    }, index * 400);
    state.timers.push(timer);
  });
}

/**
 * Renders and animates the trace log.
 */
function renderTraceLog() {
  elements.traceLog.innerHTML = "";

  if (!state.scheduleResult) {
    elements.traceCount.textContent = "0 steps";
    return;
  }

  const trace = state.scheduleResult.trace;
  elements.traceCount.textContent = `${trace.length} steps`;

  trace.forEach((step, index) => {
    const entry = document.createElement("article");
    const assigned = !step.skipped;
    const icon = assigned ? "✓" : "✗";
    const outcome = assigned
      ? `Assigned to Slot ${step.assignedSlot}`
      : `Skipped (${step.reason})`;

    entry.className = `trace-entry ${assigned ? "assigned" : "skipped"}`;
    entry.innerHTML = `
      <span class="trace-icon">${icon}</span>
      <p>
        <strong>Step ${step.step}</strong>
        ${escapeHtml(step.jobId)} (Profit: $${step.profit},
        Deadline: ${step.deadline}) → ${escapeHtml(outcome)}
        <br><small>${escapeHtml(step.reason)}</small>
      </p>
    `;
    elements.traceLog.appendChild(entry);

    const timer = window.setTimeout(() => {
      entry.classList.add("visible");
    }, index * 300);
    state.timers.push(timer);
  });
}

/**
 * Animates stats from zero to the final values.
 */
function renderStats() {
  if (!state.scheduleResult) {
    elements.totalProfit.textContent = "$0";
    elements.scheduledCount.textContent = "0 / 0";
    elements.skippedCount.textContent = "0";
    return;
  }

  const totalJobs = state.scheduleResult.totalJobs;
  const scheduled = state.scheduleResult.scheduledCount;
  const skipped = totalJobs - scheduled;

  animateNumber(0, state.scheduleResult.totalProfit, 700, (value) => {
    elements.totalProfit.textContent = `$${value}`;
  });
  animateNumber(0, scheduled, 700, (value) => {
    elements.scheduledCount.textContent = `${value} / ${totalJobs}`;
  });
  animateNumber(0, skipped, 700, (value) => {
    elements.skippedCount.textContent = value;
  });
}

/**
 * Animates an integer value.
 * @param {number} from Starting value.
 * @param {number} to Ending value.
 * @param {number} duration Duration in milliseconds.
 * @param {Function} update Receives the current integer value.
 */
function animateNumber(from, to, duration, update) {
  const start = performance.now();

  /**
   * Advances the animation frame.
   * @param {number} now Current timestamp.
   */
  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    update(Math.round(from + (to - from) * eased));

    if (progress < 1) {
      window.requestAnimationFrame(tick);
    }
  }

  window.requestAnimationFrame(tick);
}

/**
 * Re-renders all state-dependent panels.
 */
function renderAll() {
  renderJobsTable();
  renderTimeline();
  renderTraceLog();
  renderStats();
}

/**
 * Validates the job form and shows inline errors.
 * @returns {{valid: boolean, id: string, deadline: number, profit: number}}
 */
function validateForm() {
  const id = elements.jobId.value.trim();
  const deadline = Number(elements.deadline.value);
  const profit = Number(elements.profit.value);
  let valid = true;

  elements.jobIdError.textContent = "";
  elements.deadlineError.textContent = "";
  elements.profitError.textContent = "";

  if (!id || /\s/.test(id)) {
    elements.jobIdError.textContent = "Use a non-empty ID without spaces.";
    valid = false;
  }

  if (!Number.isInteger(deadline) || deadline < 1) {
    elements.deadlineError.textContent = "Deadline must be an integer >= 1.";
    valid = false;
  }

  if (!Number.isInteger(profit) || profit <= 0) {
    elements.profitError.textContent = "Profit must be an integer > 0.";
    valid = false;
  }

  return { valid, id, deadline, profit };
}

/**
 * Clears form validation messages when values become valid.
 */
function clearLiveErrors() {
  const { id, deadline, profit } = {
    id: elements.jobId.value.trim(),
    deadline: Number(elements.deadline.value),
    profit: Number(elements.profit.value),
  };

  if (id && !/\s/.test(id)) {
    elements.jobIdError.textContent = "";
  }
  if (Number.isInteger(deadline) && deadline >= 1) {
    elements.deadlineError.textContent = "";
  }
  if (Number.isInteger(profit) && profit > 0) {
    elements.profitError.textContent = "";
  }
}

/**
 * Shows a toast notification.
 * @param {string} message Toast message.
 * @param {string} type Toast color type.
 */
function showToast(message, type = "purple") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  elements.toastStack.appendChild(toast);

  window.setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(8px)";
    window.setTimeout(() => toast.remove(), 180);
  }, 3000);
}

/**
 * Escapes HTML for safe string interpolation.
 * @param {string} value Raw value.
 * @returns {string} Escaped value.
 */
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Refreshes jobs from the backend.
 */
async function refreshJobs() {
  const data = await getJobs();
  state.jobs = data.jobs;
  renderAll();
}

elements.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = validateForm();

  if (!form.valid) {
    return;
  }

  try {
    await addJob(form.id, form.deadline, form.profit);
    state.scheduleResult = null;
    state.isScheduled = false;
    elements.form.reset();
    await refreshJobs();
    showToast(`Job ${form.id} added successfully`, "green");
  } catch (error) {
    showToast(error.message, "red");
  }
});

[elements.jobId, elements.deadline, elements.profit].forEach((input) => {
  input.addEventListener("input", clearLiveErrors);
});

elements.loadSampleBtn.addEventListener("click", async () => {
  try {
    await loadSample();
    state.scheduleResult = null;
    state.isScheduled = false;
    clearTimers();
    await refreshJobs();
    showToast("Sample dataset loaded — 8 jobs ready", "blue");
  } catch (error) {
    showToast(error.message, "red");
  }
});

elements.runBtn.addEventListener("click", async () => {
  try {
    clearTimers();
    state.scheduleResult = await runScheduler();
    state.isScheduled = true;
    renderAll();
    showToast("Scheduling complete!", "purple");
  } catch (error) {
    showToast(error.message, "red");
  }
});

elements.resetBtn.addEventListener("click", async () => {
  try {
    await reset();
    clearTimers();
    state.jobs = [];
    state.scheduleResult = null;
    state.isScheduled = false;
    elements.form.reset();
    renderAll();
    showToast("All jobs reset", "gray");
  } catch (error) {
    showToast(error.message, "red");
  }
});

refreshJobs().catch((error) => {
  showToast(error.message, "red");
});
