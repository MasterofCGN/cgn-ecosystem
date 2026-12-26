(() => {
  "use strict";

  const TOKEN_KEY = "cgn.accessToken";
  const modules = [
    { slug: "cgn-ai-center", name: "CGN AI Center", symbol: "⌘", color: "var(--cyan)" },
    { slug: "artifact-hub", name: "Artifact Hub", symbol: "◈", color: "var(--gold)" },
    { slug: "cgnflow-auto-gen", name: "CGNFlow Auto Gen", symbol: "▶", color: "var(--blue)" },
    { slug: "cgnmeta-auto-bot", name: "CGNMeta Auto Bot", symbol: "↗", color: "var(--magenta)" },
    { slug: "cgnreel-auto-bot", name: "CGNReel Auto Bot", symbol: "▣", color: "var(--cyan)" },
    { slug: "cgn-multiphone-manager", name: "CGN Multiphone Manager", symbol: "▣", color: "var(--blue)" },
    { slug: "cgnpettransform", name: "CGN PetTransform", symbol: "✂", color: "var(--magenta)" },
    { slug: "ai-image-studio", name: "AI Image Studio", symbol: "✦", color: "var(--gold)" },
    { slug: "feline-universe", name: "Feline Universe", symbol: "✳", color: "var(--gold)" },
    { slug: "media-qc-checker", name: "Media QC Checker", symbol: "✓", color: "var(--blue)" },
    { slug: "publish-telemetry", name: "Publish Telemetry", symbol: "⌁", color: "var(--magenta)" },
    { slug: "grooming-bridge", name: "Grooming Bridge", symbol: "⌘", color: "var(--cyan)" }
  ];
  const workflowModules = [
    { slug: "cgn-ai-center", name: "CGN AI Center", group: "Orchestration", description: "API gateway, auth, job queue และ webhook callbacks", steps: ["รับคำสั่ง", "ตรวจสอบ/จัดคิว", "ส่งต่อ worker"], path: "apps/cgn-ai-center" },
    { slug: "artifact-hub", name: "Artifact Hub", group: "Storage", description: "ลงทะเบียน asset แบบ versioned พร้อม SHA-256 และ metadata", steps: ["รับ metadata", "กำหนด version", "ค้นหา asset"], path: "apps/artifact-hub" },
    { slug: "cgnflow-auto-gen", name: "CGNFlow Auto Gen", group: "Media workflow", description: "สร้างวิดีโอแนวตั้งและงาน film studio", steps: ["AI Scripting", "Scene Gen", "Vertical Render"], path: "workers/cgnflow-auto-gen" },
    { slug: "cgnmeta-auto-bot", name: "CGNMeta Auto Bot", group: "Affiliate workflow", description: "โครง worker สำหรับ affiliate publishing", steps: ["Commission", "Social post", "Product linking"], path: "workers/cgnmeta-auto-bot" },
    { slug: "cgnreel-auto-bot", name: "CGNReel Auto Bot", group: "Media workflow", description: "สร้าง short-form reel และวิดีโอแนวตั้ง", steps: ["Create video", "Cut & effects", "Batch reel"], path: "workers/cgnreel-auto-bot" },
    { slug: "cgn-multiphone-manager", name: "CGN Multiphone Manager", group: "Device workflow", description: "จัดการหลายอุปกรณ์และ screen mirroring", steps: ["Device manager", "Screen mirror", "Screen mirror"], path: null },
    { slug: "cgnpettransform", name: "CGN PetTransform", group: "Media workflow", description: "แนวคิด workflow สำหรับตัดต่อและแปลงคลิป", steps: ["Media transform", "Clip transform", "Auto clip cutting"], path: null },
    { slug: "ai-image-studio", name: "AI Image Studio", group: "Image workflow", description: "แนวคิด workflow สำหรับสร้างและปรับภาพอาหาร", steps: ["Select", "AI generation", "Culinary rendering"], path: null }
  ];

  const state = {
    projects: [],
    jobs: [],
    artifacts: [],
    jobFilter: "",
    currentPage: "overview",
    health: null,
    busy: false,
    liveRefreshing: false
  };
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const formatDate = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" });
  };
  const safeHttpUrl = (value) => {
    try {
      const url = new URL(String(value));
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
    } catch {
      return null;
    }
  };
  const token = () => sessionStorage.getItem(TOKEN_KEY) || "";

  function showToast(message, kind = "") {
    const toast = document.createElement("div");
    toast.className = `toast ${kind}`.trim();
    toast.textContent = message;
    $("#toast-region").append(toast);
    window.setTimeout(() => toast.remove(), 4200);
  }

  async function api(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.body && !headers.has("content-type")) headers.set("content-type", "application/json");
    if (token()) headers.set("authorization", `Bearer ${token()}`);
    const response = await fetch(path, { ...options, headers });
    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json") ? await response.json() : null;
    if (!response.ok) {
      const message = data?.error || `Request failed (${response.status})`;
      if (response.status === 401) setConnected(false);
      throw new Error(message);
    }
    return data;
  }

  function setConnected(connected, message = "") {
    const status = $("#gateway-status");
    const light = $("#gateway-indicator");
    const authLabel = $("#auth-label");
    const bannerTitle = $("#banner-title");
    const bannerText = $("#banner-text");
    const telemetry = $("#telemetry-light");
    if (connected) {
      status.textContent = "เชื่อมต่อแล้ว";
      authLabel.textContent = "API เชื่อมต่อแล้ว";
      light.className = "status-light good";
      telemetry.className = "status-light good";
      bannerTitle.textContent = "CGN AI Center พร้อมรับคำสั่ง";
      bannerText.textContent = message || "เชื่อมต่อ API Gateway แล้ว — กำลังโหลดข้อมูลโปรเจกต์และ job queue";
    } else {
      status.textContent = message || (token() ? "Token ใช้งานไม่ได้" : "ยังไม่เชื่อมต่อ");
      authLabel.textContent = token() ? "Token ไม่ถูกต้อง" : "เชื่อมต่อ API";
      light.className = "status-light bad";
      telemetry.className = "status-light bad";
      bannerTitle.textContent = token() ? "เชื่อมต่อไม่สำเร็จ" : "เชื่อมต่อ CGN AI Center";
      bannerText.textContent = message || "ตั้งค่า Supabase access token เพื่อโหลดสถานะจริงและจัดการงาน";
      $("#metric-health").innerHTML = "—<small> / 2</small>";
      $("#metric-health-note").textContent = "Awaiting connection";
      $("#metric-projects").innerHTML = "—<small> modules</small>";
      $("#metric-project-note").textContent = "Connect to load";
      $("#metric-jobs").innerHTML = "—<small> running</small>";
      $("#metric-jobs-note").textContent = "Awaiting connection";
    }
  }

  async function loadHealth() {
    try {
      const result = await api("/health");
      state.health = result;
      const ready = result?.status === "ok" && result?.database === "ok";
      $("#metric-health").innerHTML = `${ready ? "2" : "1"}<small> / 2</small>`;
      $("#metric-health-note").textContent = ready ? "API + Supabase ready" : "Database unavailable";
      if (!token()) {
        $("#gateway-status").textContent = ready ? "API พร้อม · ต้องยืนยันตัวตน" : "ฐานข้อมูลไม่พร้อม";
        $("#gateway-indicator").className = `status-light ${ready ? "good" : "bad"}`;
        $("#telemetry-light").className = `status-light ${ready ? "good" : "bad"}`;
        $("#banner-title").textContent = ready ? "CGN API พร้อมเชื่อมต่อ" : "รอ Supabase database";
        $("#banner-text").textContent = ready
          ? "API ออนไลน์แล้ว — ใส่ access token เพื่อดู registry และจัดการ jobs"
          : "ตรวจสอบ SUPABASE_URL, migration และสถานะฐานข้อมูล";
      }
    } catch (error) {
      state.health = null;
      $("#gateway-status").textContent = "API offline";
      $("#gateway-indicator").className = "status-light bad";
      $("#telemetry-light").className = "status-light bad";
      $("#banner-title").textContent = "ยังติดต่อ API Gateway ไม่ได้";
      $("#banner-text").textContent = error.message || "ตรวจสอบ URL และการ deploy ของ CGN AI Center";
      $("#metric-health").innerHTML = "0<small> / 2</small>";
      $("#metric-health-note").textContent = "API unreachable";
    }
  }

  function renderModuleSidebar() {
    $("#sidebar-modules").innerHTML = modules.map((module) => `
      <button class="nav-item" data-page="projects" title="${escapeHtml(module.name)}">
        <span class="nav-icon">${module.symbol}</span><span>${escapeHtml(module.name)}</span><i class="module-status"></i>
      </button>`).join("");
  }

  function renderWorkflowModules() {
    const container = $("#workflow-module-grid");
    if (!container) return;
    container.innerHTML = workflowModules.map((module) => {
      const project = state.projects.find((item) => item.slug === module.slug);
      const inRepository = Boolean(module.path);
      const registryStatus = project ? `Registry: ${project.status}` : "Not registered in Supabase";
      const implementationStatus = inRepository ? `Repository: ${module.path}` : "Planned · no implementation in repository";
      return `<article class="workflow-module-card panel">
        <div class="workflow-card-head"><span class="section-kicker">${escapeHtml(module.group)}</span><i class="module-status ${project?.status === "active" ? "active" : ""}" title="${escapeHtml(registryStatus)}"></i></div>
        <h3>${escapeHtml(module.name)}</h3>
        <p>${escapeHtml(module.description)}</p>
        <div class="workflow-steps">${module.steps.map((step, index) =>
          `<span>${escapeHtml(step)}${index < module.steps.length - 1 ? "<b>→</b>" : ""}</span>`
        ).join("")}</div>
        <div class="workflow-module-status"><span>${escapeHtml(implementationStatus)}</span><span>${escapeHtml(registryStatus)}</span></div>
      </article>`;
    }).join("");
  }

  function projectInfo(project) {
    const known = modules.find((module) => module.slug === project.slug);
    return known || { name: project.name || project.slug, symbol: "◇", color: "var(--blue)" };
  }

  function renderProjectCards(container, list) {
    if (!list.length) {
      container.innerHTML = `<div class="empty-state"><span class="empty-glyph">⌬</span><strong>ยังไม่มีข้อมูลโปรเจกต์</strong><span>ตรวจสอบ seed.sql และการเชื่อมต่อฐานข้อมูล</span></div>`;
      return;
    }
    container.innerHTML = list.map((project) => {
      const info = projectInfo(project);
      const status = escapeHtml(project.status || "active");
      return `<article class="project-card">
        <div class="project-card-top"><span class="module-badge" style="--module-color:${info.color}">${info.symbol}</span><span class="status-pill ${status}">${status}</span></div>
        <h3>${escapeHtml(info.name)}</h3><p>${escapeHtml(project.slug)}</p>
        <div class="project-card-footer"><span>PROJECT MODULE</span><span>${escapeHtml(project.id || "REGISTRY")}</span></div>
      </article>`;
    }).join("");
  }

  function renderOverviewModules() {
    const list = state.projects.length ? state.projects.slice(0, 8) : modules.slice(0, 8);
    $("#overview-modules").innerHTML = list.map((entry) => {
      const info = projectInfo(entry);
      const status = state.projects.length ? entry.status : "awaiting sync";
      return `<div class="module-card">
        <span class="module-badge" style="--module-color:${info.color}">${info.symbol}</span>
        <span class="module-copy"><strong>${escapeHtml(info.name)}</strong><small>${escapeHtml(entry.slug)}</small></span>
        <i class="module-status ${status === "active" ? "active" : ""}" title="${escapeHtml(status)}"></i>
      </div>`;
    }).join("");
  }

  function renderProjects() {
    $("#project-count").textContent = `${state.projects.length} MODULES`;
    renderProjectCards($("#projects-grid"), state.projects);
    renderOverviewModules();
    renderWorkflowModules();
  }

  function statusPill(status) {
    const value = escapeHtml(status || "unknown");
    return `<span class="status-pill ${value}">${value.replaceAll("_", " ")}</span>`;
  }

  function renderJobsTable(container, jobs) {
    if (!jobs.length) {
      container.innerHTML = `<div class="empty-state"><span class="empty-glyph">⇄</span><strong>ยังไม่มีงานใน Queue</strong><span>สร้าง job ใหม่ หรือเปลี่ยนตัวกรอง</span></div>`;
      return;
    }
    container.innerHTML = `<table><thead><tr><th>JOB ID</th><th>PROJECT / TYPE</th><th>STATUS</th><th>IDEMPOTENCY KEY</th><th>CREATED</th></tr></thead><tbody>
      ${jobs.map((job) => {
        const project = Array.isArray(job.projects) ? job.projects[0] : job.projects;
        return `<tr><td class="mono" title="${escapeHtml(job.id)}"><button class="text-button job-details-button" type="button" data-job-details="${escapeHtml(job.id)}">${escapeHtml(job.id?.slice(0, 8))}…</button></td>
          <td><strong>${escapeHtml(project?.slug || job.project_id?.slice(0, 8) || "—")}</strong><br><span class="table-muted">${escapeHtml(job.job_type)}</span></td>
          <td>${statusPill(job.status)}</td><td class="mono">${escapeHtml(job.idempotency_key)}</td><td class="table-muted">${formatDate(job.created_at)}</td></tr>`;
      }).join("")}
    </tbody></table>`;
  }

  function renderJobs() {
    const running = state.jobs.filter((job) => job.status === "running" || job.status === "queued").length;
    $("#metric-jobs").innerHTML = `${running}<small> running</small>`;
    $("#metric-jobs-note").textContent = `${state.jobs.length} recent jobs`;
    const filtered = state.jobFilter ? state.jobs.filter((job) => job.status === state.jobFilter) : state.jobs;
    renderJobsTable($("#jobs-table"), filtered);
    renderJobEvents();
    renderActivityStream();
    if (!state.jobs.length) {
      $("#overview-jobs").innerHTML = `<div class="empty-state compact"><span class="empty-glyph">⇄</span><span>ยังไม่มีงานประมวลผล</span></div>`;
      return;
    }
    const latest = state.jobs.slice(0, 3);
    $("#overview-jobs").innerHTML = `<div class="table-wrap"><table><thead><tr><th>JOB</th><th>TYPE</th><th>STATUS</th><th>CREATED</th></tr></thead><tbody>${latest.map((job) =>
      `<tr><td class="mono">${escapeHtml(job.id?.slice(0, 8))}…</td><td>${escapeHtml(job.job_type)}</td><td>${statusPill(job.status)}</td><td class="table-muted">${formatDate(job.created_at)}</td></tr>`
    ).join("")}</tbody></table></div>`;
  }

  function renderJobEvents() {
    const container = $("#cgn-log-rows");
    if (!state.jobs.length) {
      container.innerHTML = `<div class="empty-state compact">ยังไม่มีเหตุการณ์จาก job ในระบบ</div>`;
      return;
    }
    container.innerHTML = state.jobs.slice(0, 4).map((job) => {
      const eventClass = job.status === "failed" || job.status === "dead_letter" ? "error"
        : job.status === "succeeded" ? "success" : "waiting";
      const eventTime = new Date(job.updated_at || job.created_at);
      const time = Number.isNaN(eventTime.getTime()) ? "—" : eventTime.toLocaleTimeString("en-GB");
      return `<article class="cgn-log-row ${eventClass}"><time>${time}</time><b>${escapeHtml(job.status)}</b><div><strong>${escapeHtml(job.id?.slice(0, 8) || "JOB")}</strong><span>${escapeHtml(job.job_type || "งานประมวลผล")}</span></div></article>`;
    }).join("");
  }

  function renderActivityStream() {
    const container = $("#activity-stream");
    if (!state.jobs.length) {
      container.innerHTML = `<div class="empty-state compact">ยังไม่มีงานในระบบ</div>`;
      return;
    }
    const dots = { failed: "magenta-dot", dead_letter: "magenta-dot", succeeded: "cyan-dot", queued: "gold-dot", running: "gold-dot" };
    container.innerHTML = state.jobs.slice(0, 4).map((job) =>
      `<div class="activity-item"><span class="activity-dot ${dots[job.status] || "cyan-dot"}"></span><div><strong>${escapeHtml(job.job_type || "Job")}: ${escapeHtml(job.status)}</strong><small>${escapeHtml(job.id?.slice(0, 12) || "")}</small></div><time>${escapeHtml(formatDate(job.updated_at || job.created_at))}</time></div>`
    ).join("");
  }

  function renderArtifacts() {
    const container = $("#artifacts-table");
    if (!state.artifacts.length) {
      container.innerHTML = `<div class="empty-state"><span class="empty-glyph">◈</span><strong>ไม่พบ Artifact</strong><span>ลองค้นหาด้วย key อื่น หรือเพิ่ม metadata filter</span></div>`;
      return;
    }
    container.innerHTML = `<table><thead><tr><th>ARTIFACT KEY</th><th>TYPE</th><th>VERSION</th><th>SHA-256</th><th>STORAGE</th></tr></thead><tbody>${state.artifacts.map((artifact) => {
      const storageUrl = safeHttpUrl(artifact.storage_url);
      return `<tr><td class="mono">${escapeHtml(artifact.key)}</td><td>${escapeHtml(artifact.artifact_type)}</td><td class="mono">v${escapeHtml(artifact.version)}</td><td class="mono">${escapeHtml(artifact.sha256?.slice(0, 12))}…</td><td>${storageUrl ? `<a class="text-button" href="${escapeHtml(storageUrl)}" target="_blank" rel="noopener noreferrer">เปิดไฟล์ ↗</a>` : `<span class="table-muted">URL ไม่รองรับ</span>`}</td></tr>`;
    }).join("")}</tbody></table>`;
  }

  async function loadJobDetails(id) {
    try {
      const job = await api(`/api/v1/jobs/${encodeURIComponent(id)}`);
      const container = $("#job-details-content");
      container.replaceChildren();
      const details = [
        ["Job ID", job.id],
        ["Status", job.status],
        ["Type", job.job_type],
        ["Created", formatDate(job.created_at)],
        ["Updated", formatDate(job.updated_at)],
        ["Retry count", job.retry_count],
        ["Error", job.error_message || "—"]
      ];
      const list = document.createElement("dl");
      list.className = "job-detail-list";
      for (const [label, value] of details) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value ?? "—");
        list.append(term, description);
      }
      container.append(list);
      for (const [label, value] of [["Payload", job.payload], ["Result", job.result]]) {
        const heading = document.createElement("h3");
        heading.textContent = label;
        const pre = document.createElement("pre");
        pre.textContent = value == null ? "—" : JSON.stringify(value, null, 2);
        container.append(heading, pre);
      }
      openModal("job-details-modal");
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  async function loadProjects() {
    const data = await api("/api/v1/projects");
    state.projects = data.projects || [];
    $("#metric-projects").innerHTML = `${state.projects.length}<small> modules</small>`;
    $("#metric-project-note").textContent = "Live project registry";
    renderProjects();
    const select = $("#job-project");
    const previous = select.value;
    const options = state.projects.map((project) =>
      `<option value="${escapeHtml(project.slug)}">${escapeHtml(project.name || project.slug)}</option>`
    ).join("");
    select.innerHTML = `<option value="">เลือกโปรเจกต์</option>${options}`;
    if (state.projects.some((project) => project.slug === previous)) select.value = previous;
    const artifactSelect = $("#artifact-project");
    const previousArtifact = artifactSelect.value;
    artifactSelect.innerHTML = `<option value="">เลือกโปรเจกต์</option>${state.projects.map((project) =>
      `<option value="${escapeHtml(project.id)}">${escapeHtml(project.name || project.slug)}</option>`
    ).join("")}`;
    if (state.projects.some((project) => project.id === previousArtifact)) artifactSelect.value = previousArtifact;
    renderWorkflowModules();
  }

  async function loadJobs() {
    const query = new URLSearchParams({ limit: "50" });
    if (state.jobFilter) query.set("status", state.jobFilter);
    const data = await api(`/api/v1/jobs?${query}`);
    state.jobs = data.jobs || [];
    $("#jobs-updated").textContent = `UPDATED ${new Date().toLocaleTimeString()}`;
    renderJobs();
  }

  async function loadDashboard() {
    if (!token()) {
      renderOverviewModules();
      return;
    }
    try {
      await Promise.all([loadProjects(), loadJobs()]);
      setConnected(true, "ข้อมูล project registry และ job queue ซิงก์จาก API แล้ว");
    } catch (error) {
      setConnected(false, error.message);
      showToast(error.message, "error");
    }
  }

  async function refreshLiveMonitor() {
    if (state.liveRefreshing || !["overview", "jobs"].includes(state.currentPage)) return;
    state.liveRefreshing = true;
    try {
      await loadHealth();
      if (token()) await loadJobs();
      $("#live-monitor-updated").textContent = `SYNC ${new Date().toLocaleTimeString("en-GB")}`;
    } catch {
      $("#live-monitor-updated").textContent = "SYNC RETRY";
    } finally {
      state.liveRefreshing = false;
    }
  }

  async function searchArtifacts() {
    const query = new URLSearchParams({ limit: "50" });
    const key = $("#artifact-key").value.trim();
    const metadata = $("#artifact-metadata").value.trim();
    if (key) query.set("key", key);
    if (metadata) {
      try {
        const value = JSON.parse(metadata);
        if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error();
      } catch {
        showToast("metadata ต้องเป็น JSON object ที่ถูกต้อง", "error");
        return;
      }
      query.set("metadata", metadata);
    }
    try {
      const data = await api(`/api/v1/artifacts?${query}`);
      state.artifacts = data.artifacts || [];
      renderArtifacts();
      navigate("artifacts");
    } catch (error) {
      showToast(error.message, "error");
      if (!token()) openModal("connect-modal");
    }
  }

  function navigate(page) {
    state.currentPage = page;
    $$(".page-section").forEach((section) => section.classList.toggle("active", section.id === `page-${page}`));
    $$(".main-nav .nav-item, .module-nav .nav-item, .help-link").forEach((button) => {
      button.classList.toggle("active", button.dataset.page === page);
    });
    const labels = { overview: "ภาพรวมระบบ", workflow: "Workflow & Skill Tree", projects: "โปรเจกต์", jobs: "งานประมวลผล", artifacts: "Artifact Vault", guide: "คู่มืออัปโหลดไฟล์" };
    $("#breadcrumb-current").textContent = labels[page] || page;
    if (page === "projects" && token()) loadProjects().catch((error) => showToast(error.message, "error"));
    if (page === "jobs" && token()) loadJobs().catch((error) => showToast(error.message, "error"));
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    modal.hidden = false;
    const input = modal.querySelector("input");
    if (input) window.setTimeout(() => input.focus(), 20);
  }

  function closeModal(modal) {
    modal.hidden = true;
  }

  function updateClock() {
    $("#local-time").textContent = new Date().toLocaleTimeString("en-GB", { hour12: false });
  }

  function setTokenFromInput() {
    const value = $("#api-token").value.trim();
    if (!value) {
      showToast("กรุณาใส่ access token ก่อน", "error");
      return;
    }
    sessionStorage.setItem(TOKEN_KEY, value);
    $("#api-token").value = "";
    closeModal($("#connect-modal"));
    loadDashboard();
  }

  async function createJob(event) {
    event.preventDefault();
    if (!token()) {
      openModal("connect-modal");
      return;
    }
    const projectSlug = $("#job-project").value;
    const entityId = $("#job-entity").value.trim();
    const platform = $("#job-platform").value;
    const slot = $("#job-slot").value.trim();
    const idempotencyKey = `${projectSlug}:${entityId}:${platform}:${slot}`;
    let payload;
    try {
      payload = JSON.parse($("#job-payload").value || "{}");
      if (typeof payload !== "object" || payload === null || Array.isArray(payload)) throw new Error();
    } catch {
      $("#job-form-message").textContent = "Payload ต้องเป็น JSON object ที่ถูกต้อง";
      $("#job-form-message").className = "form-message error";
      return;
    }
    const submit = $("#job-form button[type=submit]");
    submit.disabled = true;
    $("#job-form-message").textContent = "กำลังส่งงาน…";
    $("#job-form-message").className = "form-message";
    try {
      const result = await api("/api/v1/jobs", {
        method: "POST",
        body: JSON.stringify({
          project_slug: projectSlug,
          job_type: $("#job-type").value.trim(),
          idempotency_key: idempotencyKey,
          payload
        })
      });
      $("#job-form-message").textContent = `รับงานแล้ว: ${result.job_id} (${result.status})`;
      showToast(`ส่งงานเข้า Queue แล้ว · ${result.job_id.slice(0, 8)}`);
      await loadJobs();
      window.setTimeout(() => closeModal($("#job-modal")), 900);
      $("#job-form").reset();
      $("#job-payload").value = "{}";
    } catch (error) {
      $("#job-form-message").textContent = error.message;
      $("#job-form-message").className = "form-message error";
    } finally {
      submit.disabled = false;
    }
  }

  async function createArtifact(event) {
    event.preventDefault();
    const form = $("#artifact-form");
    const submit = form.querySelector("button[type=submit]");
    const message = $("#artifact-form-message");
    let metadata;
    try {
      metadata = JSON.parse($("#artifact-register-metadata").value || "{}");
      if (typeof metadata !== "object" || metadata === null || Array.isArray(metadata)) throw new Error();
    } catch {
      message.textContent = "Metadata ต้องเป็น JSON object ที่ถูกต้อง";
      message.className = "form-message error";
      return;
    }
    submit.disabled = true;
    message.textContent = "กำลังลงทะเบียน version…";
    message.className = "form-message";
    try {
      const artifact = await api("/api/v1/artifacts", {
        method: "POST",
        body: JSON.stringify({
          project_id: $("#artifact-project").value,
          artifact_type: $("#artifact-type").value,
          key: $("#artifact-register-key").value.trim(),
          storage_url: $("#artifact-storage-url").value.trim(),
          sha256: $("#artifact-sha256").value.trim(),
          metadata
        })
      });
      $("#artifact-key").value = artifact.key;
      $("#artifact-metadata").value = "";
      form.reset();
      message.textContent = `ลงทะเบียนแล้ว · version ${artifact.version}`;
      showToast(`Artifact ${artifact.key} · v${artifact.version} บันทึกแล้ว`);
      await searchArtifacts();
      window.setTimeout(() => closeModal($("#artifact-modal")), 700);
    } catch (error) {
      message.textContent = error.message;
      message.className = "form-message error";
    } finally {
      submit.disabled = false;
    }
  }

  function bindEvents() {
    document.addEventListener("click", (event) => {
      const nav = event.target.closest("[data-page]");
      if (nav) navigate(nav.dataset.page);
      const go = event.target.closest("[data-go]");
      if (go) navigate(go.dataset.go);
      if (event.target.closest("#connect-button, #header-connect, #banner-connect, #settings-button")) {
        openModal("connect-modal");
      }
      if (event.target.closest("#new-job-button, #jobs-new-button")) {
        if (!token()) return openModal("connect-modal");
        if (!state.projects.length) loadProjects().then(() => openModal("job-modal")).catch((error) => showToast(error.message, "error"));
        else openModal("job-modal");
      }
      const close = event.target.closest("[data-close-modal]");
      if (close) closeModal(close.closest(".modal-backdrop"));
      if (event.target.classList.contains("modal-backdrop")) closeModal(event.target);
      const jobDetails = event.target.closest("[data-job-details]");
      if (jobDetails) {
        loadJobDetails(jobDetails.dataset.jobDetails);
      }
      if (event.target.closest("#artifact-register-button")) {
        if (!token()) return openModal("connect-modal");
        if (!state.projects.length) {
          loadProjects().then(() => openModal("artifact-modal")).catch((error) => showToast(error.message, "error"));
        } else openModal("artifact-modal");
      }
    });

    $("#save-token-button").addEventListener("click", setTokenFromInput);
    $("#api-token").addEventListener("keydown", (event) => {
      if (event.key === "Enter") setTokenFromInput();
    });
    $("#disconnect-button").addEventListener("click", () => {
      sessionStorage.removeItem(TOKEN_KEY);
      $("#api-token").value = "";
      closeModal($("#connect-modal"));
      setConnected(false);
      state.projects = [];
      state.jobs = [];
      renderProjects();
      renderJobs();
      showToast("ล้าง access token จาก session แล้ว");
    });
    $("#refresh-button").addEventListener("click", () => {
      loadHealth().then(loadDashboard);
    });
    $("#reload-projects").addEventListener("click", () => loadProjects().catch((error) => showToast(error.message, "error")));
    $("#job-filters").addEventListener("click", (event) => {
      const button = event.target.closest("[data-status]");
      if (!button) return;
      state.jobFilter = button.dataset.status;
      $$("#job-filters .filter-tab").forEach((tab) => tab.classList.toggle("active", tab === button));
      loadJobs().catch((error) => showToast(error.message, "error"));
    });
    $("#artifact-search-submit").addEventListener("click", searchArtifacts);
    $("#artifact-key").addEventListener("keydown", (event) => {
      if (event.key === "Enter") searchArtifacts();
    });
    $("#job-form").addEventListener("submit", createJob);
    $("#artifact-form").addEventListener("submit", createArtifact);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") $$(".modal-backdrop:not([hidden])").forEach(closeModal);
    });
  }

  renderModuleSidebar();
  renderOverviewModules();
  renderWorkflowModules();
  bindEvents();
  updateClock();
  window.setInterval(updateClock, 1000);
  window.setInterval(refreshLiveMonitor, 5000);
  loadHealth().then(loadDashboard);
})();
