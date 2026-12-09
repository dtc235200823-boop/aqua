(async function startAquaSmart() {
  const authReady = await window.aquaAuthReady;
  if (!authReady || !window.aquaAuth) return;

const sidebar = document.querySelector(".sidebar");
const modal = document.getElementById("pondModal");
const pondForm = document.getElementById("pondForm");
const pondRows = document.getElementById("pondRows");
const searchInput = document.querySelector(".search input");
const toast = document.getElementById("toast");
const overviewPage = document.getElementById("overviewPage");
const subPage = document.getElementById("subPage");
const isAdmin = () => window.aquaAuth?.isAdmin?.() === true;
const demoMode = window.aquaAuth.demoMode;
const productionKey = "aquasmart-production";
const tasksKey = "aquasmart-tasks";
const incidentsKey = "aquasmart-incidents";
const pageParams = new URLSearchParams(location.search);
const focusReadingId = pageParams.get("reading");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const inspectionFilters = { pond: "", status: "", period: "" };
let saving = false;

function enforceAdminAction() {
  if (isAdmin()) return true;
  showToast("Tài khoản chỉ có quyền xem. Chỉ Admin mới được chỉnh dữ liệu.", true);
  return false;
}

function applyViewerMode() {
  if (isAdmin()) return;
  document.querySelectorAll("#addPondButton, .pond-actions, .delete-market-item, .save-market-price, .image-upload-button, #pondModal, .write-action").forEach((element) => {
    element.hidden = true;
  });
  document.querySelectorAll("#pondForm, #marketItemForm, #pondInspectionForm, #journalEntryForm, #reportDataForm, .pond-power-toggle, [data-market-price]").forEach((form) => {
    if (form.matches("input, button")) form.disabled = true;
    form.querySelectorAll("input, textarea, select, button").forEach((control) => {
      control.disabled = true;
    });
  });
  if (!document.querySelector(".viewer-mode-banner")) {
    const banner = document.createElement("div");
    banner.className = "viewer-mode-banner utility-card";
    banner.textContent = "Chế độ xem: tài khoản này không thể thêm, sửa hoặc xóa dữ liệu.";
    (document.querySelector(".content") || document.body).prepend(banner);
  }
}

function readAppData(key) {
  return window.aquaAuth.readAppData(key);
}

function writeAppData(key, value) {
  return writeAppDataBatch([[key, value]]);
}

async function writeAppDataBatch(entries) {
  if (!enforceAdminAction()) return false;
  if (saving) {
    showToast("Đang lưu thay đổi trước đó, hãy thử lại sau.", true);
    return false;
  }
  saving = true;
  try {
    await window.aquaAuth.saveAppDataBatch(entries);
    return true;
  } catch (error) {
    showToast(`Không lưu được dữ liệu. ${error.message || "Hãy thử lại."}`, true);
    return false;
  } finally {
    saving = false;
  }
}

const defaultPonds = [
  { id: 1, name: "Ao Cá 01", area: 1500, species: "Cá chép", temperature: 28.2, ph: 7.6, do: 6.8, status: "good" },
  { id: 2, name: "Ao Tôm 03", area: 1200, species: "Tôm sú", temperature: 29.1, ph: 8.1, do: 5.2, status: "warning" },
  { id: 3, name: "Ao Cá 05", area: 1800, species: "Cá tra", temperature: 27.6, ph: 7.2, do: 7.1, status: "good" }
];

let ponds = loadPonds();
let pondPowerStates = loadPondPowerStates();
let editingId = null;
let toastTimer;

const defaultMarketItems = [
  { id: 1, name: "Tôm sú", category: "Tôm", price: 220000, image: "" },
  { id: 2, name: "Tôm thẻ chân trắng", category: "Tôm", price: 165000, image: "" },
  { id: 3, name: "Cá tra", category: "Cá", price: 32000, image: "" },
  { id: 4, name: "Cá chép", category: "Cá", price: 55000, image: "" }
];
const equipmentDevices = [
  { id: "sensor", name: "Cảm biến SEN-008", type: "Cảm biến chất lượng nước", pond: "Ao Tôm 03", status: "Kết nối", battery: "68%", updated: "5 phút trước", image: "images/devices/sensor.svg", description: "Theo dõi các chỉ số môi trường trong ao nuôi." },
  { id: "aerator", name: "Máy sục khí AQ-12", type: "Máy sục khí", pond: "Ao Cá 01", status: "Đang chạy", battery: "—", updated: "1 phút trước", image: "images/devices/aerator.svg", description: "Bổ sung oxy cho nước ao trong quá trình nuôi." },
  { id: "camera", name: "Camera CAM-01", type: "Camera giám sát", pond: "Ao Cá 01", status: "Hình mẫu", battery: "—", updated: "Dữ liệu mẫu", image: "images/devices/camera.svg", description: "Theo dõi hình ảnh khu vực ao nuôi." },
  { id: "camera-2", name: "Camera CAM-02", type: "Camera giám sát", pond: "Ao Tôm 03", status: "Hình mẫu", battery: "—", updated: "Dữ liệu mẫu", image: "images/devices/camera.svg", description: "Theo dõi hình ảnh khu vực ao nuôi." },
  { id: "water-level-1", name: "Cảm biến mực nước WL-01", type: "Cảm biến mực nước", pond: "Ao Cá 01", status: "Bình thường", battery: "—", updated: "1 phút trước", image: "images/devices/water-level.svg", description: "Đo và theo dõi mực nước trong ao." },
  { id: "water-level", name: "Cảm biến mực nước WL-03", type: "Cảm biến mực nước", pond: "Ao Tôm 03", status: "Bình thường", battery: "82%", updated: "1 phút trước", image: "images/devices/water-level.svg", description: "Đo và theo dõi mực nước trong ao." },
  { id: "water-level-5", name: "Cảm biến mực nước WL-05", type: "Cảm biến mực nước", pond: "Ao Cá 05", status: "Cần theo dõi", battery: "—", updated: "2 phút trước", image: "images/devices/water-level.svg", description: "Đo và theo dõi mực nước trong ao." }
];
let marketItems = loadMarketItems();
const defaultReportMonths = [
  { month: "Tháng 6", yield: 8.2, growth: 86, cost: 28 },
  { month: "Tháng 7", yield: 9.1, growth: 88, cost: 31 },
  { month: "Tháng 8", yield: 10.4, growth: 90, cost: 34 },
  { month: "Tháng 9", yield: 9.8, growth: 91.5, cost: 32 },
  { month: "Tháng 10", yield: 11.3, growth: 92.4, cost: 36 },
  { month: "Tháng 11", yield: 12.8, growth: 94.2, cost: 38.5 }
];
let reportMonths = loadReportMonths();
const defaultJournalEntries = [
  { id: 1, when: "2026-11-18T06:30:00+07:00", pond: "Ao Cá 01", activity: "Cho ăn - 24 kg", status: "Hoàn tất" },
  { id: 2, when: "2026-11-18T05:15:00+07:00", pond: "Ao Tôm 03", activity: "Kiểm tra oxy", status: "Hoàn tất" }
];
let journalEntries = loadJournalEntries();
let pondInspections = loadPondInspections();
const farm = window.AquaFarm.create({
  read: () => readAppData(productionKey), write: (value) => writeAppData(productionKey, value),
  getPonds: () => ponds, getJournal: () => journalEntries, getReadings: () => pondInspections, latestReading, isAdmin, demoMode, showToast
});

const planner = window.AquaPlanner.create({
  read: () => readAppData(tasksKey), write: (value) => writeAppData(tasksKey, value),
  getPonds: () => ponds, isAdmin, demoMode, escape: escapeAttribute, showToast
});

const ops = window.AquaOps.create({
  read: () => readAppData(incidentsKey), write: (value) => writeAppData(incidentsKey, value),
  getPonds: () => ponds, getReadings: () => pondInspections, latest: latestReading,
  escape: escapeAttribute, isAdmin, demoMode, saveSamples: saveWaterReadings, showToast
});

function latestReading(pond) {
  const records = pondInspections.filter((row) =>
    row.pondId == null ? row.pondName === pond.name : String(row.pondId) === String(pond.id));
  const latest = records.reduce((current, row) => !current || Date.parse(row.checkedAt) > Date.parse(current.checkedAt) ? row : current, null);
  return latest && ["temperature", "ph", "do"].every((key) => Number(latest[key]) === Number(pond[key])) ? latest : null;
}

async function saveWaterReadings(pondId, samples) {
  const pond = ponds.find((item) => String(item.id) === String(pondId));
  if (!pond || !samples.length || (!demoMode && samples.some((sample) => sample.source === "simulation"))) return false;
  const entries = samples.map((sample) => ({ ...sample, id: crypto.randomUUID(), pondId: pond.id, pondName: pond.name,
    note: sample.source === "simulation" ? "Kịch bản DO giảm dần" : sample.note,
    status: getPondStatus(sample.temperature, sample.ph, sample.do) })).reverse();
  const { temperature, ph, do: oxygen, status } = entries[0];
  const nextPonds = ponds.map((item) => item === pond ? { ...item, temperature, ph, do: oxygen, status } : item);
  const nextInspections = [...entries, ...pondInspections];
  if (!await writeAppDataBatch([["aquasmart-ponds", nextPonds], ["aquasmart-pond-inspections", nextInspections]])) return false;
  ponds = nextPonds;
  pondInspections = nextInspections;
  return true;
}

function loadReportMonths() {
  try {
    const saved = JSON.parse(readAppData("aquasmart-report-months"));
    return Array.isArray(saved) && saved.length === 6 && saved.every((record) =>
      record && typeof record.month === "string" &&
      [record.yield, record.growth, record.cost].every((value) => Number.isFinite(Number(value)) && Number(value) >= 0)
    ) ? saved : defaultReportMonths;
  } catch {
    return defaultReportMonths;
  }
}

function loadJournalEntries() {
  try {
    const saved = JSON.parse(readAppData("aquasmart-journal"));
    if (Array.isArray(saved)) return saved;
    if (!demoMode) return defaultJournalEntries;
    const oldDate = (days) => new Date(Date.now() - days * 86400000).toISOString();
    return [...defaultJournalEntries,
      { id: "demo-care-tom-1", when: oldDate(62), pondId: 2, pond: "Ao Tôm 03", activity: "Kiểm tra môi trường", status: "Hoàn tất" },
      { id: "demo-care-tom-2", when: oldDate(74), pondId: 2, pond: "Ao Tôm 03", activity: "Vệ sinh lưới lọc", status: "Hoàn tất" },
      { id: "demo-care-ca-1", when: oldDate(77), pondId: 1, pond: "Ao Cá 01", activity: "Cho ăn buổi sáng", status: "Hoàn tất" }];
  } catch {
    return defaultJournalEntries;
  }
}

function loadPondInspections() {
  try {
    const saved = JSON.parse(readAppData("aquasmart-pond-inspections"));
    return Array.isArray(saved) && saved.every((record) =>
      record && typeof record.pondName === "string" &&
      typeof record.checkedAt === "string" && Number.isFinite(Date.parse(record.checkedAt)) &&
      [record.temperature, record.ph, record.do].every((value) => Number.isFinite(Number(value))) &&
      ["good", "warning", "critical"].includes(record.status) &&
      typeof record.note === "string"
    ) ? saved : demoMode ? demoInspections() : [];
  } catch {
    return [];
  }
}

function loadMarketItems() {
  try {
    const saved = JSON.parse(readAppData("aquasmart-market-items"));
    return Array.isArray(saved) ? saved : defaultMarketItems;
  } catch {
    return defaultMarketItems;
  }
}

async function saveMarketItems(nextItems) {
  if (!await writeAppData("aquasmart-market-items", nextItems)) return false;
  marketItems = nextItems;
  return true;
}

function loadPonds() {
  try {
    const saved = JSON.parse(readAppData("aquasmart-ponds"));
    return Array.isArray(saved) ? saved : defaultPonds;
  } catch {
    return defaultPonds;
  }
}

function loadPondPowerStates() {
  try {
    const saved = JSON.parse(readAppData("aquasmart-pond-power-states"));
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

function showToast(message, isError = false) {
  toast.textContent = message;
  toast.className = `toast show${isError ? " error" : ""}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.className = "toast", 2600);
}

function escapeHtml(value) {
  const span = document.createElement("span");
  span.textContent = value;
  return span.innerHTML;
}

function escapeAttribute(value) {
  return escapeHtml(value).replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function statusLabel(status) {
  if (status === "warning") return '<span class="status-badge warning"><i></i>Cần theo dõi</span>';
  if (status === "critical") return '<span class="status-badge critical"><i></i>Nguy cấp</span>';
  return '<span class="status-badge good"><i></i>Tốt</span>';
}

const { getPondStatus } = window.AquaFarm;

function demoInspections() {
  return Array.from({ length: 7 }, (_, offset) => defaultPonds.map((pond) => {
    const date = new Date();
    date.setDate(date.getDate() - offset);
    const temperature = Number((pond.temperature - (offset % 3) * 0.3).toFixed(1));
    const oxygen = Number((pond.do + (offset % 4) * 0.2).toFixed(1));
    return {
      id: `demo-${pond.id}-${offset}`, pondId: pond.id, pondName: pond.name,
      checkedAt: date.toISOString(), temperature, ph: pond.ph, do: oxygen,
      status: window.AquaFarm.getPondStatus(temperature, pond.ph, oxygen), note: "Dữ liệu mẫu"
    };
  })).flat();
}

function refreshPondViews() {
  const rows = document.getElementById("subPondRows") || pondRows;
  if (rows) renderPonds(searchInput.value, rows);
  const pondMonitorGrid = document.getElementById("pondDeviceMonitorGrid");
  if (pondMonitorGrid) renderPondMonitoring(pondMonitorGrid);
  if (document.getElementById("pondProfileSection")) renderPondProfilePanel();
  if (document.getElementById("overviewPondCount")) {
    updateOverview();
    environmentChart?.update();
  }
  applyViewerMode();
}

function renderPondMonitoring(target) {
  if (!target) return;
  if (!ponds.length) {
    target.innerHTML = '<p class="pond-monitor-empty">Hãy thêm ao nuôi để theo dõi nguồn điện và camera.</p>';
    return;
  }

  target.innerHTML = ponds.map((pond) => {
    const powerOn = pondPowerStates[pond.id] !== false;
    return `
      <article class="pond-monitor-card">
        <h3>${escapeHtml(pond.name)}</h3>
        <div class="pond-monitor-devices">
          <section class="pond-monitor-device">
            <img src="images/devices/power-switch.svg" alt="Minh họa công tắc nguồn điện">
            <div class="pond-monitor-device-copy"><strong>Công tắc nguồn điện</strong><small>Điều khiển mô phỏng</small></div>
            <button class="pond-power-toggle ${powerOn ? "is-on" : "is-off"}" type="button" role="switch" aria-checked="${powerOn}" aria-label="${powerOn ? "Tắt" : "Bật"} nguồn mô phỏng ${escapeAttribute(pond.name)}" data-pond-power="${escapeAttribute(pond.id)}">
              <span>${powerOn ? "Đang bật" : "Đang tắt"}</span><i aria-hidden="true"></i>
            </button>
          </section>
          <section class="pond-monitor-device">
            <img src="images/devices/night-camera.svg" alt="Minh họa camera hồng ngoại ban đêm">
            <div class="pond-monitor-device-copy"><strong>Camera ban đêm</strong><small>Hình ảnh minh họa</small></div>
            <button class="secondary-button pond-camera-open" type="button" data-pond-camera="${escapeAttribute(pond.id)}">Xem camera</button>
          </section>
        </div>
      </article>
    `;
  }).join("");

  target.querySelectorAll(".pond-power-toggle").forEach((button) => {
    button.addEventListener("click", async () => {
      const pondId = button.dataset.pondPower;
      const previousState = pondPowerStates[pondId] !== false;
      const pond = ponds.find((item) => String(item.id) === pondId);
      const next = { ...pondPowerStates, [pondId]: !previousState };
      if (!await writeAppData("aquasmart-pond-power-states", next)) return;
      pondPowerStates = next;
      renderPondMonitoring(target);
      showToast(`Đã ${previousState ? "tắt" : "bật"} nguồn mô phỏng${pond ? ` cho ${pond.name}` : ""}`);
    });
  });

  target.querySelectorAll(".pond-camera-open").forEach((button) => {
    button.addEventListener("click", () => {
      const pond = ponds.find((item) => String(item.id) === button.dataset.pondCamera);
      const cameraDialog = document.getElementById("pondCameraDialog");
      if (!pond || !cameraDialog) return;
      document.getElementById("pondCameraTitle").textContent = `Camera ban đêm • ${pond.name}`;
      document.getElementById("pondCameraCaption").textContent = `Hình minh họa camera hồng ngoại tại ${pond.name}.`;
      cameraDialog.showModal();
    });
  });
}

function renderPonds(query = "", target = pondRows) {
  if (!target) return;
  const needle = window.AquaFarm.normalize(query.trim());
  const filtered = ponds.filter((pond) =>
    [pond.name, pond.species, pond.area].some((value) => window.AquaFarm.normalize(value).includes(needle))
  );

  if (!filtered.length) {
    target.innerHTML = '<div class="pond-empty">Không tìm thấy ao nuôi phù hợp</div>';
    return;
  }

  target.innerHTML = filtered.map((pond) => `
    <div class="pond-row" data-id="${escapeAttribute(pond.id)}">
      <div class="pond-name">
        <div class="pond-thumb"><svg viewBox="0 0 40 40"><path d="M5 26c5-3 10-3 15 0s10 3 15 0M6 31c5-3 10-3 14 0s9 3 14 0"/><circle cx="20" cy="16" r="7"/></svg></div>
        <div>
          <div class="pond-title-line">
            <strong><button type="button" class="pond-profile-link" data-profile="${escapeAttribute(pond.id)}" aria-label="Mở hồ sơ vận hành ${escapeAttribute(pond.name)}">${escapeHtml(pond.name)}</button></strong>
            <button type="button" class="pond-profile-pill" data-profile="${escapeAttribute(pond.id)}">Hồ sơ</button>
          </div>
          <small>${Number(pond.area).toLocaleString("vi-VN")} m² • ${escapeHtml(pond.species)}</small>
        </div>
      </div>
      <strong data-label="Nhiệt độ">${Number(pond.temperature).toFixed(1)}°C</strong>
      <strong data-label="pH">${Number(pond.ph).toFixed(1)}</strong>
      <strong data-label="DO">${Number(pond.do).toFixed(1)}</strong>
      ${statusLabel(pond.status)}
      <div class="pond-actions">
        <button class="pond-action edit" type="button" data-action="edit" title="Sửa" aria-label="Sửa ${escapeAttribute(pond.name)}">✎</button>
        <button class="pond-action delete" type="button" data-action="delete" title="Xóa" aria-label="Xóa ${escapeAttribute(pond.name)}">×</button>
      </div>
    </div>
  `).join("");

  target.querySelectorAll("[data-profile]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = String(button.dataset.profile);
      const select = document.getElementById("profilePondSelect");
      if (select) {
        select.value = id;
        renderPondProfileDetails(id);
        const section = document.getElementById("pondProfileSection");
        section?.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "start" });
        const url = new URL(location.href);
        url.searchParams.set("pond", id);
        url.hash = "pondProfileSection";
        history.replaceState(null, "", url);
        return;
      }
      window.location.assign(`ponds.html?pond=${encodeURIComponent(id)}#pondProfileSection`);
    });
  });

  target.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = Number(button.closest(".pond-row").dataset.id);
      if (button.dataset.action === "edit") openModal(id);
      if (button.dataset.action === "delete") deletePond(id);
    });
  });
  applyViewerMode();
}

function openModal(id = null) {
  if (!enforceAdminAction()) return;
  if (!modal || !pondForm) return;
  editingId = id;
  pondForm.reset();
  document.getElementById("modalTitle").textContent = id ? "Chỉnh sửa ao nuôi" : "Thêm ao nuôi mới";

  if (id) {
    const pond = ponds.find((item) => item.id === id);
    if (!pond) return;
    pondForm.elements.name.value = pond.name;
    pondForm.elements.area.value = pond.area;
    pondForm.elements.species.value = pond.species;
    pondForm.elements.note.value = pond.note || "";
    pondForm.elements.temperature.value = pond.temperature;
    pondForm.elements.ph.value = pond.ph;
    pondForm.elements.do.value = pond.do;
  } else {
    pondForm.elements.area.value = 1500;
    pondForm.elements.temperature.value = 28;
    pondForm.elements.ph.value = 7.5;
    pondForm.elements.do.value = 6.5;
  }

  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  pondForm.elements.name.focus();
}

function closeModal() {
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  editingId = null;
}

async function deletePond(id) {
  if (!enforceAdminAction()) return;
  const pond = ponds.find((item) => item.id === id);
  if (!pond) return;
  if (farm.hasActiveCycle(id)) {
    showToast("Hãy kết thúc vụ nuôi đang mở trước khi xóa ao.", true);
    return;
  }
  if (ops.hasOpenIncident(id)) {
    showToast("Hãy đóng sự cố đang xử lý trước khi xóa ao.", true);
    return;
  }
  if (!window.confirm(`Xóa "${pond.name}" khỏi danh sách?`)) return;
  const next = ponds.filter((item) => item.id !== id);
  if (!await writeAppData("aquasmart-ponds", next)) return;
  ponds = next;
  refreshPondViews();
  showToast(`Đã xóa ${pond.name}`);
}

function subHeading(title, subtitle, actionText = "") {
  return `
    <div class="sub-heading">
      <div><h1>${title}</h1><p>${subtitle}</p></div>
      ${actionText ? `<button class="primary-button" type="button">${actionText}</button>` : ""}
    </div>
  `;
}

function renderMarketItems(query = "") {
  const cards = document.getElementById("marketItemsGrid");
  if (!cards) return;
  const needle = query.trim().toLocaleLowerCase("vi");
  const filtered = marketItems.filter((item) =>
    `${item.name} ${item.category}`.toLocaleLowerCase("vi").includes(needle)
  );
  const average = marketItems.length
    ? Math.round(marketItems.reduce((sum, item) => sum + Number(item.price || 0), 0) / marketItems.length)
    : 0;
  const averageElement = document.getElementById("marketAveragePrice");
  if (averageElement) averageElement.textContent = `${average.toLocaleString("vi-VN")} đ/kg`;

  if (!filtered.length) {
    cards.innerHTML = '<div class="pond-empty">Không tìm thấy mặt hàng phù hợp</div>';
    return;
  }

  cards.innerHTML = filtered.map((item) => `
    <article class="market-card" data-market-id="${escapeAttribute(item.id)}">
      <div class="market-image">${/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(item.image || "")
        ? `<img src="${item.image}" alt="${escapeAttribute(item.name)}">`
        : `<div class="market-image-placeholder" aria-hidden="true">${item.category === "Tôm" ? "🦐" : "🐟"}</div>`}
        <label class="image-upload-button">Đổi ảnh<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-market-upload="${escapeAttribute(item.id)}" aria-label="Tải ảnh ${escapeAttribute(item.name)}"></label>
      </div>
      <div class="market-card-body">
        <div class="market-card-title"><div><span class="market-category">${escapeHtml(item.category)}</span><h3>${escapeHtml(item.name)}</h3></div><button class="pond-action delete-market-item" type="button" aria-label="Xóa ${escapeHtml(item.name)}">×</button></div>
        <label class="form-field">Giá trung bình (đ/kg)<input type="number" min="1" step="1" value="${Number(item.price)}" data-market-price="${escapeAttribute(item.id)}"></label>
        <button class="secondary-button save-market-price" type="button" data-market-save="${escapeAttribute(item.id)}">Cập nhật giá</button>
      </div>
    </article>
  `).join("");

  cards.querySelectorAll("[data-market-upload]").forEach((input) => {
    input.addEventListener("change", () => {
      const file = input.files[0];
      if (!file) return;
      if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
        showToast("Chọn ảnh PNG, JPEG, WebP hoặc GIF.", true);
        input.value = "";
        return;
      }
      if (file.size > 1024 * 1024) {
        showToast("Ảnh tối đa 1 MB để lưu được trên thiết bị.", true);
        input.value = "";
        return;
      }
      const reader = new FileReader();
      reader.addEventListener("load", async () => {
        const item = marketItems.find((product) => product.id === Number(input.dataset.marketUpload));
        if (!item) return;
        const next = marketItems.map((product) => product === item ? { ...product, image: String(reader.result) } : product);
        if (await saveMarketItems(next)) {
          renderMarketItems(searchInput.value);
          showToast(`Đã cập nhật ảnh ${item.name}`);
        }
      });
      reader.addEventListener("error", () => showToast("Không đọc được ảnh đã chọn.", true));
      reader.readAsDataURL(file);
    });
  });

  cards.querySelectorAll("[data-market-save]").forEach((button) => {
    button.addEventListener("click", async () => {
      const id = Number(button.dataset.marketSave);
      const item = marketItems.find((product) => product.id === id);
      const input = cards.querySelector(`[data-market-price="${id}"]`);
      const price = Number(input.value);
      if (!item || !Number.isSafeInteger(price) || price <= 0) {
        showToast("Giá phải là số lớn hơn 0.", true);
        return;
      }
      const next = marketItems.map((product) => product === item ? { ...product, price } : product);
      if (await saveMarketItems(next)) {
        renderMarketItems(searchInput.value);
        showToast(`Đã cập nhật giá ${item.name}`);
      }
    });
  });

  cards.querySelectorAll(".delete-market-item").forEach((button) => {
    button.addEventListener("click", async () => {
      const id = Number(button.closest("[data-market-id]").dataset.marketId);
      const removed = marketItems.find((item) => item.id === id);
      if (!removed || !window.confirm(`Xóa ${removed.name} khỏi danh mục?`)) return;
      if (await saveMarketItems(marketItems.filter((item) => item.id !== id))) {
        renderMarketItems(searchInput.value);
        showToast(`Đã xóa ${removed.name}`);
      }
    });
  });
  applyViewerMode();
}

function renderReportBarCharts() {
  const chartGrid = document.getElementById("reportChartGrid");
  if (!chartGrid) return;
  const months = reportMonths.map((record) => record.month);
  const datasets = [
    { key: "yield", name: "Năng suất thu hoạch", unit: "tấn", values: reportMonths.map((record) => Number(record.yield)), color: "#159f98", step: 5 },
    { key: "growth", name: "Tỷ lệ sinh trưởng", unit: "%", values: reportMonths.map((record) => Number(record.growth)), color: "#8d74e8", step: 20 },
    { key: "cost", name: "Chi phí thức ăn", unit: "triệu đồng", values: reportMonths.map((record) => Number(record.cost)), color: "#4c8bf5", step: 10 }
  ];
  const latest = reportMonths[reportMonths.length - 1];
  document.getElementById("reportYieldKpi").textContent = `${Number(latest.yield).toLocaleString("vi-VN")} tấn`;
  document.getElementById("reportGrowthKpi").textContent = `${Number(latest.growth).toLocaleString("vi-VN")}%`;
  document.getElementById("reportCostKpi").textContent = `${Number(latest.cost).toLocaleString("vi-VN")} tr`;
  const current = document.getElementById("reportMonthSelect")?.value;
  chartGrid.innerHTML = datasets.map((dataset) => {
    const maximum = Math.ceil(Math.max(...dataset.values, 0) / dataset.step) * dataset.step || dataset.step;
    return `<section class="report-mini-chart" style="--metric-color:${dataset.color}">
      <h4>${dataset.name}</h4>
      <p>Đơn vị: ${dataset.unit}</p>
      <div class="monthly-chart" aria-label="${dataset.name} theo tháng">
        ${dataset.values.map((value, index) => `<button type="button" class="monthly-column" data-report-month="${escapeAttribute(months[index])}"
          aria-pressed="${months[index] === current}" aria-label="${escapeAttribute(months[index])}: ${value.toLocaleString("vi-VN")} ${dataset.unit}">
          <span class="monthly-number">${value.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}</span>
          <span class="monthly-track"><i style="--bar-height:${value / maximum * 100}%"></i></span>
          <span class="monthly-month">${escapeHtml(months[index].replace("Tháng ", "T"))}</span>
        </button>`).join("")}
      </div>
    </section>`;
  }).join("");
  chartGrid.querySelectorAll("[data-report-month]").forEach((button) => {
    button.addEventListener("click", () => {
      const select = document.getElementById("reportMonthSelect");
      select.value = button.dataset.reportMonth;
      select.dispatchEvent(new Event("change"));
    });
  });
}

function renderJournalEntries() {
  const rows = document.getElementById("journalRows");
  if (!rows) return;
  rows.innerHTML = journalEntries.length
    ? journalEntries.map((entry) => `
      <tr><td>${escapeHtml(new Date(entry.when).toLocaleString("vi-VN"))}</td><td>${escapeHtml((ponds.find((pond) => pond.id === entry.pondId)?.name || entry.pond))}</td><td>${escapeHtml(entry.activity)}</td><td><span class="tag">${escapeHtml(entry.status)}</span></td></tr>
    `).join("")
    : '<tr><td colspan="4" class="journal-empty">Chưa có nhật ký. Hãy thêm hoạt động mới.</td></tr>';
}

function renderJournalSummary() {
  const chart = document.querySelector(".activity-pie");
  if (!chart) return;
  const categories = [
    { key: "feeding", label: "Cho ăn", matches: /cho ăn|thức ăn/i, color: "#4c8bf5" },
    { key: "environment", label: "Kiểm tra môi trường", matches: /oxy|ph\b|môi trường|đo nước|nhiệt độ/i, color: "#12b3a6" },
    { key: "treatment", label: "Xử lý ao", matches: /xử lý|thuốc|vệ sinh|thay nước/i, color: "#edae42" },
    { key: "health", label: "Kiểm tra sức khỏe", matches: /sức khỏe|kiểm tra cá|kiểm tra tôm/i, color: "#8d74e8" }
  ];
  const counts = Object.fromEntries(categories.map((category) => [category.key, 0]));
  journalEntries.forEach((entry) => {
    const category = categories.find((item) => item.matches.test(entry.activity)) || categories[3];
    counts[category.key] += 1;
  });
  const total = journalEntries.length;
  const percentages = categories.map((item) => total ? (counts[item.key] / total) * 100 : 0);
  let end = 0;
  const slices = categories.map((item, index) => {
    const start = end;
    end += percentages[index];
    return `${item.color} ${start}% ${end}%`;
  });
  chart.style.background = total ? `conic-gradient(${slices.join(", ")})` : "conic-gradient(#edf2f3 0 100%)";
  chart.setAttribute("aria-label", `Cơ cấu ${total} hoạt động nhật ký: ${categories.map((item, index) => `${item.label} ${percentages[index].toFixed(0)} phần trăm`).join(", ")}`);
  document.getElementById("journalActivityTotal").textContent = total;
  categories.forEach((item, index) => {
    const value = document.querySelector(`[data-journal-category="${item.key}"]`);
    if (value) value.textContent = `${percentages[index].toFixed(0)}%`;
  });
}

function inspectionPondKey(record) {
  if (record.pondId != null) return "id:" + record.pondId;
  const matches = ponds.filter((pond) => pond.name === record.pondName);
  return matches.length === 1 ? "id:" + matches[0].id : "name:" + record.pondName;
}

function filteredInspections() {
  const since = new Date();
  if (inspectionFilters.period) since.setDate(since.getDate() - Number(inspectionFilters.period) + 1);
  since.setHours(0, 0, 0, 0);
  return pondInspections.filter((record) =>
    (!inspectionFilters.pond || inspectionPondKey(record) === inspectionFilters.pond) &&
    (!inspectionFilters.status || record.status === inspectionFilters.status) &&
    (!inspectionFilters.period || Date.parse(record.checkedAt) >= since.getTime()));
}

function renderPondInspectionHistory() {
  const rows = document.getElementById("pondInspectionRows");
  if (!rows) return;
  const filtered = filteredInspections();
  document.getElementById("inspectionResultCount").textContent = `${filtered.length} / ${pondInspections.length} bản ghi`;
  document.getElementById("exportInspectionReport").disabled = filtered.length === 0;
  rows.innerHTML = filtered.length
    ? filtered.map((record) => `
      <tr data-reading="${escapeAttribute(record.id)}" class="${String(record.id) === focusReadingId ? "reading-selected" : ""}">
        <td>${escapeHtml(new Date(record.checkedAt).toLocaleString("vi-VN"))}</td>
        <td>${escapeHtml(record.pondName)}</td>
        <td>${Number(record.temperature).toFixed(1)}°C / pH ${Number(record.ph).toFixed(1)} / ${Number(record.do).toFixed(1)} mg/L</td>
        <td>${statusLabel(record.status)}</td>
        <td>${record.source === "simulation" ? '<span class="task-status task-today">Mô phỏng</span> ' : ""}${escapeHtml(record.note || "—")}</td>
      </tr>
    `).join("")
    : '<tr><td colspan="5" class="journal-empty">Không có số đo phù hợp.</td></tr>';
}

function updateOverview() {
  const total = ponds.length;
  const warning = ponds.filter((pond) => pond.status === "warning").length;
  const critical = ponds.filter((pond) => pond.status === "critical").length;
  const good = Math.max(0, total - warning - critical);
  const average = (field) => total
    ? (ponds.reduce((sum, pond) => sum + Number(pond[field] || 0), 0) / total).toFixed(1)
    : "—";
  const percentGood = total ? Math.round((good / total) * 100) : 0;
  document.getElementById("overviewPondCount").textContent = total;
  document.getElementById("overviewActivePonds").textContent = good;
  document.getElementById("overviewTemperature").textContent = average("temperature");
  document.getElementById("overviewOxygen").textContent = average("do");
  document.getElementById("overviewAlertCount").textContent = warning + critical;
  document.getElementById("overviewCriticalCount").textContent = critical;
  document.getElementById("overviewHealthRing").style.setProperty("--value", percentGood);
  document.getElementById("overviewHealthPercent").textContent = `${percentGood}%`;
  document.getElementById("overviewGoodPonds").textContent = `${good} ao`;
  document.getElementById("overviewWarningPonds").textContent = `${warning} ao`;
  document.getElementById("overviewDangerPonds").textContent = `${critical} ao`;
  document.getElementById("overviewPondListCount").textContent = `${total} ao đang được quản lý`;
  document.getElementById("overviewDate").textContent = new Intl.DateTimeFormat("vi-VN", { dateStyle: "full" }).format(new Date());
  const alerts = ponds.filter((pond) => pond.status !== "good").sort((a, b) => (b.status === "critical") - (a.status === "critical"));
  document.getElementById("alertSummary").textContent = `${alerts.length} ao vượt ngưỡng demo`;
  const badge = document.querySelector(".notification .badge");
  badge.textContent = alerts.length > 9 ? "9+" : alerts.length;
  badge.hidden = !alerts.length;
  document.querySelector(".notification").setAttribute("aria-label", `Cảnh báo môi trường: ${alerts.length} ao`);
  document.getElementById("alertList").innerHTML = alerts.map((pond) => `
    <article class="alert-item ${escapeAttribute(pond.status)}">
      <div class="alert-icon warning-icon" aria-hidden="true">!</div>
      <div><div class="alert-title"><strong>${escapeHtml(pond.name)}</strong>${statusLabel(pond.status)}</div>
      <p>${Number(pond.temperature).toFixed(1)} °C · pH ${Number(pond.ph).toFixed(1)} · DO ${Number(pond.do).toFixed(1)} mg/L${latestReading(pond)?.source === "simulation" ? " · Mô phỏng" : ""}</p>
      ${isAdmin() ? `<a class="alert-action" href="incidents.html?pond=${encodeURIComponent(pond.id)}">Tạo việc kiểm tra</a>` : ""}</div>
    </article>`).join("") || '<p class="no-alerts">Các ao hiện tại đều trong ngưỡng demo.</p>';

}

function exportReportCsv() {
  const rows = [
    ["Tháng", "Năng suất (tấn)", "Tỷ lệ sinh trưởng (%)", "Chi phí thức ăn (triệu đồng)"],
    ...reportMonths.map((record) => [record.month, record.yield, record.growth, record.cost])
  ];
  window.AquaFarm.downloadCsv("aquasmart-bao-cao.csv", rows);
  showToast("Đã xuất báo cáo CSV");
}

function exportPondInspectionsCsv() {
  const records = filteredInspections();
  if (!records.length) {
    showToast("Chưa có dữ liệu kiểm tra để xuất.", true);
    return;
  }
  const rows = [
    ["Thời gian", "Ao nuôi", "Nhiệt độ (°C)", "pH", "DO (mg/L)", "Trạng thái", "Ghi chú", "Nguồn"],
    ...records.map((record) => [
      new Date(record.checkedAt).toLocaleString("vi-VN"),
      record.pondName,
      record.temperature,
      record.ph,
      record.do,
      record.status,
      record.note || "",
      record.source === "simulation" ? "Mô phỏng" : record.source === "manual" ? "Nhập tay" : "Bản ghi sẵn có"
    ])
  ];
  window.AquaFarm.downloadCsv("aquasmart-kiem-tra-ao.csv", rows);
  showToast("Đã xuất báo cáo kiểm tra ao");
}

function renderEquipmentRows() {
  return equipmentDevices.map((device) => `
    <tr>
      <td><button class="equipment-open equipment-image-button" type="button" data-device-id="${escapeAttribute(device.id)}" aria-label="Kiểm tra ${escapeAttribute(device.name)}"><img class="equipment-thumb" src="${escapeAttribute(device.image)}" alt=""></button></td>
      <td><button class="equipment-open equipment-name-button" type="button" data-device-id="${escapeAttribute(device.id)}">${escapeHtml(device.name)}</button></td>
      <td>${escapeHtml(device.pond)}</td>
      <td><span class="tag">${escapeHtml(device.status)}</span></td>
      <td>${escapeHtml(device.battery)}</td>
      <td>${escapeHtml(device.updated)}</td>
      <td><button class="equipment-open secondary-button" type="button" data-device-id="${escapeAttribute(device.id)}">Kiểm tra</button></td>
    </tr>
  `).join("");
}

const DEMO_PRESET_KEY = "aquasmart-demo-preset-v1";
const profileFormatter = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
const profileStatusNames = { good: "Tốt", warning: "Cần theo dõi", critical: "Nguy cấp" };
const profileCategoryLabels = {
  production: "Sản xuất",
  monitor: "Môi trường",
  incident: "Sự cố",
  task: "Công việc",
  journal: "Nhật ký"
};

function formatProfileDate(value) {
  if (!value) return "—";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(value + "T00:00:00").toLocaleDateString("vi-VN");
  }
  const ts = Date.parse(value);
  return Number.isFinite(ts) ? new Date(ts).toLocaleString("vi-VN") : "—";
}

function collectPondProfile(pond) {
  const pondData = farm.getPondData(pond.id);
  const inspections = pondInspections
    .filter((row) => row.pondId == null ? row.pondName === pond.name : String(row.pondId) === String(pond.id))
    .slice()
    .sort((a, b) => Date.parse(b.checkedAt) - Date.parse(a.checkedAt));
  const incidents = ops.getPondIncidents(pond.id);
  const tasks = planner.getPondTasks(pond.id);
  const journal = journalEntries
    .filter((entry) => entry.pondId != null ? String(entry.pondId) === String(pond.id) : entry.pond === pond.name)
    .slice()
    .sort((a, b) => Date.parse(b.when) - Date.parse(a.when));
  const activeCycle = pondData.cycles.find((cycle) => !cycle.harvest) || null;
  const completedCycles = pondData.cycles.filter((cycle) => cycle.harvest);
  const events = [];

  for (const cycle of pondData.cycles) {
    const startTs = Date.parse(cycle.started + "T00:00:00");
    events.push({
      category: "production",
      label: profileCategoryLabels.production,
      title: cycle.harvest ? "Mở vụ nuôi (đã thu hoạch)" : "Mở vụ đang nuôi",
      detail: `Thả ${profileFormatter.format(cycle.count)} con (${profileFormatter.format(cycle.initialGrams / 1000)} kg) · ${cycle.species}`,
      at: cycle.started,
      ts: Number.isFinite(startTs) ? startTs : 0,
      href: "production.html",
      linkLabel: "Mở Sản xuất"
    });
    if (cycle.harvest) {
      const harvestTs = Date.parse(cycle.harvest.at);
      const fcrText = cycle.stats.fcr == null ? "" : ` · FCR ${profileFormatter.format(cycle.stats.fcr)}`;
      const survivalText = cycle.stats.survival == null ? "" : ` · Tỷ lệ sống ${profileFormatter.format(cycle.stats.survival)}%`;
      events.push({
        category: "production",
        label: profileCategoryLabels.production,
        title: "Chốt thu hoạch",
        detail: `Thu ${profileFormatter.format(cycle.harvest.grams / 1000)} kg${cycle.harvest.count != null ? ` (${profileFormatter.format(cycle.harvest.count)} con)` : ""}${survivalText}${fcrText}`,
        at: cycle.harvest.at,
        ts: Number.isFinite(harvestTs) ? harvestTs : 0,
        href: "reports.html#cycleComparison",
        linkLabel: "Xem so sánh vụ"
      });
    }
  }

  for (const move of pondData.movements) {
    const ts = Date.parse(move.at);
    events.push({
      category: "production",
      label: profileCategoryLabels.production,
      title: "Cho ăn theo vụ",
      detail: `${profileFormatter.format(-move.delta / 1000)} kg · ${move.product}${Number.isFinite(move.costVnd) ? ` · ${profileFormatter.format(move.costVnd)} đ` : ""}`,
      at: move.at,
      ts: Number.isFinite(ts) ? ts : 0,
      href: "production.html",
      linkLabel: "Mở Sản xuất"
    });
  }

  for (const row of inspections) {
    const ts = Date.parse(row.checkedAt);
    events.push({
      category: "monitor",
      label: profileCategoryLabels.monitor,
      title: row.source === "simulation" ? "Đo môi trường (Mô phỏng)" : "Kiểm tra môi trường",
      detail: `${Number(row.temperature).toFixed(1)}°C · pH ${Number(row.ph).toFixed(1)} · DO ${Number(row.do).toFixed(1)} mg/L · ${profileStatusNames[row.status] || row.status}${row.note ? ` · ${row.note}` : ""}`,
      at: row.checkedAt,
      ts: Number.isFinite(ts) ? ts : 0,
      href: row.id != null ? `monitor.html?reading=${encodeURIComponent(row.id)}#inspectionHistory` : "monitor.html#inspectionHistory",
      linkLabel: "Xem bản ghi"
    });
  }

  for (const issue of incidents) {
    const openedTs = Date.parse(issue.openedAt);
    events.push({
      category: "incident",
      label: profileCategoryLabels.incident,
      title: `Mở sự cố: ${issue.title}`,
      detail: `Số đo ban đầu: ${Number(issue.source.temperature).toFixed(1)}°C · pH ${Number(issue.source.ph).toFixed(1)} · DO ${Number(issue.source.do).toFixed(1)} mg/L`,
      at: issue.openedAt,
      ts: Number.isFinite(openedTs) ? openedTs : 0,
      href: `incidents.html#incident-${encodeURIComponent(issue.id)}`,
      linkLabel: "Mở sự cố"
    });
    if (issue.resolvedAt) {
      const closedTs = Date.parse(issue.resolvedAt);
      events.push({
        category: "incident",
        label: profileCategoryLabels.incident,
        title: `Đóng sự cố: ${issue.title}`,
        detail: `${issue.outcome} · Đo lại DO ${Number(issue.recheck.do).toFixed(1)} mg/L`,
        at: issue.resolvedAt,
        ts: Number.isFinite(closedTs) ? closedTs : 0,
        href: `incidents.html#incident-${encodeURIComponent(issue.id)}`,
        linkLabel: "Xem kết quả"
      });
    }
  }

  for (const task of tasks) {
    const dueTs = Date.parse(task.due + "T00:00:00");
    events.push({
      category: "task",
      label: profileCategoryLabels.task,
      title: task.title,
      detail: `Hạn ${formatProfileDate(task.due)} · ${task.done ? "Đã hoàn tất" : "Chưa hoàn tất"}`,
      at: task.due,
      ts: Number.isFinite(dueTs) ? dueTs : 0,
      href: "planner.html",
      linkLabel: "Mở lịch việc"
    });
  }

  for (const entry of journal) {
    const ts = Date.parse(entry.when);
    events.push({
      category: "journal",
      label: profileCategoryLabels.journal,
      title: entry.activity,
      detail: entry.status || "Hoàn tất",
      at: entry.when,
      ts: Number.isFinite(ts) ? ts : 0,
      href: "log.html",
      linkLabel: "Mở nhật ký"
    });
  }

  events.sort((a, b) => b.ts - a.ts);
  return { pond, pondData, activeCycle, completedCycles, inspections, incidents, tasks, journal, events };
}

function renderPondProfileDetails(requestedId = null) {
  const select = document.getElementById("profilePondSelect");
  const filterSelect = document.getElementById("profileEventFilter");
  const body = document.getElementById("pondProfileBody");
  const exportBtn = document.getElementById("exportPondProfileCsv");
  if (!select || !body) return;

  if (!ponds.length) {
    select.innerHTML = "";
    select.disabled = true;
    if (exportBtn) exportBtn.disabled = true;
    body.innerHTML = '<p class="pond-profile-empty">Chưa có ao nuôi nào để tổng hợp hồ sơ vận hành.</p>';
    return;
  }

  select.disabled = false;
  const currentVal = requestedId != null ? String(requestedId) : select.value;
  const chosen = ponds.find((pond) => String(pond.id) === currentVal) || ponds[0];
  select.value = String(chosen.id);
  const profile = collectPondProfile(chosen);
  const category = filterSelect?.value || "all";
  const visibleEvents = category === "all"
    ? profile.events
    : profile.events.filter((event) => event.category === category);
  if (exportBtn) exportBtn.disabled = profile.events.length === 0;

  const powerOn = pondPowerStates[chosen.id] !== false;
  const openIncidents = profile.incidents.filter((item) => !item.resolvedAt).length;
  const openTasks = profile.tasks.filter((item) => !item.done).length;
  const realReadings = profile.inspections.filter((row) => row.source !== "simulation");
  const density = profile.activeCycle && chosen.area > 0
    ? `${profileFormatter.format(profile.activeCycle.count / chosen.area)} con/m²`
    : "—";

  body.innerHTML = `
    <div class="pond-profile-kpis">
      <article class="pond-profile-kpi">
        <span>Thông số hiện tại</span>
        <strong>${Number(chosen.temperature).toFixed(1)}°C · pH ${Number(chosen.ph).toFixed(1)} · DO ${Number(chosen.do).toFixed(1)}</strong>
        <small>${Number(chosen.area).toLocaleString("vi-VN")} m² · ${escapeHtml(chosen.species)} · Nguồn điện mô phỏng: ${powerOn ? "Đang bật" : "Đang tắt"}</small>
        <div class="pond-profile-kpi-meta">${statusLabel(chosen.status)}${chosen.note ? ` <span>${escapeHtml(chosen.note)}</span>` : ""}</div>
      </article>
      <article class="pond-profile-kpi">
        <span>Vụ nuôi & mật độ</span>
        <strong>${profile.activeCycle ? "Đang nuôi" : "Chưa mở vụ"}</strong>
        <small>${profile.activeCycle
          ? `Thả ${formatProfileDate(profile.activeCycle.started)} · ${profileFormatter.format(profile.activeCycle.count)} con (${density}) · Đã ăn ${profileFormatter.format(profile.activeCycle.stats.feed / 1000)} kg`
          : `Đã chốt ${profile.completedCycles.length} vụ thu hoạch trước đó.`}</small>
      </article>
      <article class="pond-profile-kpi">
        <span>Giám sát môi trường</span>
        <strong>${profile.inspections.length} lần đo</strong>
        <small>${realReadings.length} lần đo thực tế · ${profile.inspections.length - realReadings.length} mẫu mô phỏng</small>
      </article>
      <article class="pond-profile-kpi">
        <span>Sự cố & công việc</span>
        <strong>${openIncidents} sự cố mở · ${openTasks} việc chờ</strong>
        <small>Tổng ${profile.incidents.length} sự cố · ${profile.tasks.length} công việc · ${profile.journal.length} nhật ký</small>
      </article>
    </div>
    <div class="pond-profile-actions-bar">
      <a class="secondary-button action-link" href="monitor.html?pond=${encodeURIComponent(chosen.id)}#inspectionEntry">Ghi số đo mới</a>
      <a class="secondary-button action-link" href="incidents.html?pond=${encodeURIComponent(chosen.id)}">Tạo / xem sự cố</a>
      <a class="secondary-button action-link" href="production.html">Quản lý vụ nuôi</a>
      <a class="secondary-button action-link" href="planner.html">Lịch công việc</a>
    </div>
    ${profile.completedCycles.length ? `
      <div class="pond-profile-cycles">
        <h3>Vụ đã thu hoạch của ${escapeHtml(chosen.name)}</h3>
        <div class="table-scroll"><table class="utility-table"><thead><tr><th>THẢ GIỐNG</th><th>NGÀY THU</th><th>SẢN LƯỢNG</th><th>THỨC ĂN</th><th>TỶ LỆ SỐNG</th><th>FCR</th><th>TRUY XUẤT</th></tr></thead>
        <tbody>${profile.completedCycles.map((cycle) => `<tr>
          <td>${formatProfileDate(cycle.started)} · ${profileFormatter.format(cycle.count)} con</td>
          <td>${formatProfileDate(cycle.harvest.at)}</td>
          <td>${profileFormatter.format(cycle.harvest.grams / 1000)} kg</td>
          <td>${profileFormatter.format(cycle.stats.feed / 1000)} kg</td>
          <td>${cycle.stats.survival == null ? "—" : profileFormatter.format(cycle.stats.survival) + "%"}</td>
          <td>${cycle.stats.fcr == null ? "—" : profileFormatter.format(cycle.stats.fcr)}</td>
          <td><button type="button" class="secondary-button" data-profile-qr="${escapeAttribute(cycle.id)}">Mã QR</button></td>
        </tr>`).join("")}</tbody></table></div>
      </div>` : ""}
    <div class="pond-profile-timeline">
      <h3>Dòng thời gian vận hành (${visibleEvents.length} bản ghi)</h3>
      ${visibleEvents.length ? `<div class="table-scroll"><table class="utility-table"><thead><tr><th>THỜI GIAN</th><th>NHÓM</th><th>HOẠT ĐỘNG</th><th>CHI TIẾT</th><th>LIÊN KẾT</th></tr></thead>
        <tbody>${visibleEvents.slice(0, 40).map((event) => `<tr>
          <td>${escapeHtml(formatProfileDate(event.at))}</td>
          <td><span class="task-status">${escapeHtml(event.label)}</span></td>
          <td><strong>${escapeHtml(event.title)}</strong></td>
          <td>${escapeHtml(event.detail)}</td>
          <td><a class="profile-inline-link" href="${escapeAttribute(event.href)}">${escapeHtml(event.linkLabel)}</a></td>
        </tr>`).join("")}</tbody></table></div>` : '<p class="pond-profile-empty">Chưa có hoạt động trong nhóm lọc này.</p>'}
    </div>`;

  body.querySelectorAll("[data-profile-qr]").forEach((button) => {
    button.addEventListener("click", () => farm.showCycleQr(button.dataset.profileQr));
  });
}

function renderPondProfilePanel(initialPondId = null) {
  const select = document.getElementById("profilePondSelect");
  const filterSelect = document.getElementById("profileEventFilter");
  const exportBtn = document.getElementById("exportPondProfileCsv");
  if (!select) return;

  const previous = initialPondId ?? select.value;
  select.innerHTML = ponds.map((pond) => `<option value="${escapeAttribute(pond.id)}">${escapeHtml(pond.name)}</option>`).join("");
  if (previous && ponds.some((pond) => String(pond.id) === String(previous))) {
    select.value = String(previous);
  }
  renderPondProfileDetails(select.value || null);

  if (!select.dataset.bound) {
    select.dataset.bound = "true";
    select.addEventListener("change", () => renderPondProfileDetails(select.value));
    filterSelect?.addEventListener("change", () => renderPondProfileDetails(select.value));
    exportBtn?.addEventListener("click", () => {
      const pond = ponds.find((item) => String(item.id) === select.value);
      if (!pond) return;
      const { events } = collectPondProfile(pond);
      if (!events.length) {
        showToast("Ao này chưa có dữ liệu vận hành để xuất.", true);
        return;
      }
      const slug = window.AquaFarm.normalize(pond.name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "ao";
      window.AquaFarm.downloadCsv(`aquasmart-ho-so-${slug}.csv`, [
        ["Ao nuôi", "Thời gian", "Nhóm", "Sự kiện", "Chi tiết"],
        ...events.map((event) => [pond.name, formatProfileDate(event.at), event.label, event.title, event.detail])
      ]);
      showToast(`Đã xuất hồ sơ ${pond.name}`);
    });
  }
}

const BACKUP_KEYS = [
  "aquasmart-ponds",
  "aquasmart-pond-power-states",
  "aquasmart-pond-inspections",
  "aquasmart-journal",
  "aquasmart-market-items",
  "aquasmart-report-months",
  "aquasmart-production",
  "aquasmart-tasks",
  "aquasmart-incidents"
];

function collectAllAppData() {
  return {
    "aquasmart-ponds": ponds,
    "aquasmart-pond-power-states": pondPowerStates,
    "aquasmart-pond-inspections": pondInspections,
    "aquasmart-journal": journalEntries,
    "aquasmart-market-items": marketItems,
    "aquasmart-report-months": reportMonths,
    "aquasmart-production": farm.exportState(),
    "aquasmart-tasks": planner.exportState(),
    "aquasmart-incidents": ops.exportState()
  };
}

function buildBackupPayload() {
  const data = collectAllAppData();
  const production = data["aquasmart-production"];
  return {
    app: "AquaSmart",
    format: "aquasmart-demo-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    demoMode: Boolean(demoMode),
    summary: {
      ponds: data["aquasmart-ponds"].length,
      inspections: data["aquasmart-pond-inspections"].length,
      cycles: production.cycles.length,
      movements: production.movements.length,
      tasks: data["aquasmart-tasks"].length,
      incidents: data["aquasmart-incidents"].length,
      journal: data["aquasmart-journal"].length
    },
    data
  };
}

function validateBackupPayload(rawText) {
  if (typeof rawText !== "string" || !rawText.trim()) throw new Error("Tệp sao lưu rỗng.");
  if (rawText.length > 5 * 1024 * 1024) throw new Error("Tệp sao lưu vượt quá giới hạn 5 MB.");
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("Tệp không đúng định dạng JSON.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) ||
      parsed.app !== "AquaSmart" || parsed.format !== "aquasmart-demo-backup" || parsed.version !== 1 ||
      !parsed.data || typeof parsed.data !== "object" || Array.isArray(parsed.data)) {
    throw new Error("Tệp không phải bản sao lưu hợp lệ của AquaSmart v1.");
  }
  const source = parsed.data;
  if (!Object.hasOwn(source, "aquasmart-ponds")) {
    throw new Error("Bản sao lưu thiếu danh sách ao nuôi.");
  }

  const cleanData = {};
  const has = (key) => Object.hasOwn(source, key);
  const isPlainObj = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);

  if (has("aquasmart-ponds")) {
    const list = source["aquasmart-ponds"];
    const valid = Array.isArray(list) && list.every((item) =>
      isPlainObj(item) && item.id != null && typeof item.name === "string" && item.name.trim() &&
      typeof item.species === "string" && Number.isFinite(Number(item.area)) && Number(item.area) > 0 &&
      [item.temperature, item.ph, item.do].every((val) => Number.isFinite(Number(val))) &&
      ["good", "warning", "critical"].includes(item.status));
    if (!valid) throw new Error("Dữ liệu ao nuôi trong bản sao lưu không hợp lệ.");
    cleanData["aquasmart-ponds"] = list;
  }
  if (has("aquasmart-pond-power-states")) {
    const map = source["aquasmart-pond-power-states"];
    if (!isPlainObj(map)) throw new Error("Dữ liệu nguồn điện mô phỏng không hợp lệ.");
    cleanData["aquasmart-pond-power-states"] = map;
  }
  if (has("aquasmart-pond-inspections")) {
    const list = source["aquasmart-pond-inspections"];
    const valid = Array.isArray(list) && list.every((record) =>
      isPlainObj(record) && typeof record.pondName === "string" &&
      typeof record.checkedAt === "string" && Number.isFinite(Date.parse(record.checkedAt)) &&
      [record.temperature, record.ph, record.do].every((value) => Number.isFinite(Number(value))) &&
      ["good", "warning", "critical"].includes(record.status) && typeof record.note === "string");
    if (!valid) throw new Error("Dữ liệu lịch sử kiểm tra trong bản sao lưu không hợp lệ.");
    cleanData["aquasmart-pond-inspections"] = list;
  }
  if (has("aquasmart-journal")) {
    const list = source["aquasmart-journal"];
    const valid = Array.isArray(list) && list.every((entry) =>
      isPlainObj(entry) && typeof entry.when === "string" && typeof entry.pond === "string" && typeof entry.activity === "string");
    if (!valid) throw new Error("Dữ liệu nhật ký nuôi không hợp lệ.");
    cleanData["aquasmart-journal"] = list;
  }
  if (has("aquasmart-market-items")) {
    const list = source["aquasmart-market-items"];
    const valid = Array.isArray(list) && list.every((item) =>
      isPlainObj(item) && typeof item.name === "string" && item.name.trim() &&
      typeof item.category === "string" && Number.isFinite(Number(item.price)) && Number(item.price) > 0 &&
      (item.image === undefined || item.image === "" ||
        (typeof item.image === "string" && /^data:image\/(png|jpeg|webp|gif);base64,/i.test(item.image))));
    if (!valid) throw new Error("Dữ liệu giá tôm cá không hợp lệ.");
    cleanData["aquasmart-market-items"] = list;
  }
  if (has("aquasmart-report-months")) {
    const list = source["aquasmart-report-months"];
    const valid = Array.isArray(list) && list.length === 6 && list.every((record) =>
      isPlainObj(record) && typeof record.month === "string" &&
      [record.yield, record.growth, record.cost].every((value) => Number.isFinite(Number(value)) && Number(value) >= 0) &&
      Number(record.growth) <= 100);
    if (!valid) throw new Error("Dữ liệu báo cáo tháng không hợp lệ.");
    cleanData["aquasmart-report-months"] = list;
  }
  if (has("aquasmart-production")) {
    const prod = source["aquasmart-production"];
    if (!isPlainObj(prod) || !Array.isArray(prod.cycles) || !Array.isArray(prod.movements)) {
      throw new Error("Dữ liệu sản xuất và kho thức ăn không hợp lệ.");
    }
    cleanData["aquasmart-production"] = { cycles: prod.cycles, movements: prod.movements };
  }
  if (has("aquasmart-tasks")) {
    const list = source["aquasmart-tasks"];
    const valid = Array.isArray(list) && list.every((task) =>
      isPlainObj(task) && task.id != null && typeof task.title === "string" && typeof task.due === "string");
    if (!valid) throw new Error("Dữ liệu lịch công việc không hợp lệ.");
    cleanData["aquasmart-tasks"] = list;
  }
  if (has("aquasmart-incidents")) {
    const list = source["aquasmart-incidents"];
    const valid = Array.isArray(list) && list.every((item) =>
      isPlainObj(item) && item.id != null && typeof item.title === "string" &&
      typeof item.openedAt === "string" && isPlainObj(item.source));
    if (!valid) throw new Error("Dữ liệu sự cố không hợp lệ.");
    cleanData["aquasmart-incidents"] = list;
  }

  for (const key of Object.keys(cleanData)) {
    if (!BACKUP_KEYS.includes(key)) delete cleanData[key];
  }
  return {
    exportedAt: typeof parsed.exportedAt === "string" ? parsed.exportedAt : null,
    summary: {
      ponds: cleanData["aquasmart-ponds"].length,
      inspections: (cleanData["aquasmart-pond-inspections"] || []).length,
      cycles: (cleanData["aquasmart-production"]?.cycles || []).length,
      movements: (cleanData["aquasmart-production"]?.movements || []).length,
      tasks: (cleanData["aquasmart-tasks"] || []).length,
      incidents: (cleanData["aquasmart-incidents"] || []).length,
      journal: (cleanData["aquasmart-journal"] || []).length
    },
    data: cleanData
  };
}

function downloadJsonFile(filename, payload) {
  const text = JSON.stringify(payload, null, 2);
  const url = URL.createObjectURL(new Blob([text], { type: "application/json;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function readDemoPreset() {
  try {
    const raw = localStorage.getItem(DEMO_PRESET_KEY);
    if (!raw) return null;
    return validateBackupPayload(raw);
  } catch {
    return null;
  }
}

function mountSettingsBackup() {
  const exportBtn = document.getElementById("exportDemoBackup");
  const importInput = document.getElementById("importDemoBackupFile");
  const previewBox = document.getElementById("backupImportPreview");
  const confirmBtn = document.getElementById("confirmBackupImport");
  const cancelBtn = document.getElementById("cancelBackupImport");
  const previewSummary = document.getElementById("backupImportSummary");
  const savePresetBtn = document.getElementById("saveDemoPreset");
  const restorePresetBtn = document.getElementById("restoreDemoPreset");
  const resetDemoBtn = document.getElementById("resetDemoDefault");
  const presetStatus = document.getElementById("demoPresetStatus");
  let pendingBackup = null;

  const refreshPresetUi = () => {
    if (!presetStatus || !restorePresetBtn) return;
    const preset = readDemoPreset();
    if (preset) {
      restorePresetBtn.disabled = false;
      presetStatus.textContent = `Mốc trình diễn đã lưu${preset.exportedAt ? ` lúc ${formatProfileDate(preset.exportedAt)}` : ""}: ${preset.summary.ponds} ao, ${preset.summary.cycles} vụ, ${preset.summary.inspections} số đo.`;
    } else {
      restorePresetBtn.disabled = true;
      presetStatus.textContent = "Chưa có mốc trình diễn lưu sẵn trên trình duyệt này.";
    }
  };

  exportBtn?.addEventListener("click", () => {
    const payload = buildBackupPayload();
    const stamp = window.AquaFarm.localDateTime(new Date()).replace(":", "").replace("T", "-");
    downloadJsonFile(`aquasmart-demo-backup-${stamp}.json`, payload);
    showToast("Đã tải tệp sao lưu dữ liệu AquaSmart.");
  });

  importInput?.addEventListener("change", async () => {
    const file = importInput.files?.[0];
    pendingBackup = null;
    if (previewBox) previewBox.hidden = true;
    if (!file) return;
    try {
      const text = await file.text();
      pendingBackup = validateBackupPayload(text);
      const { summary, exportedAt } = pendingBackup;
      previewSummary.textContent = `Tệp "${file.name}"${exportedAt ? ` (sao lưu lúc ${formatProfileDate(exportedAt)})` : ""}: ${summary.ponds} ao, ${summary.inspections} số đo, ${summary.cycles} vụ nuôi, ${summary.tasks} công việc, ${summary.incidents} sự cố, ${summary.journal} nhật ký.`;
      previewBox.hidden = false;
    } catch (error) {
      importInput.value = "";
      showToast(error.message || "Không đọc được tệp sao lưu.", true);
    }
  });

  cancelBtn?.addEventListener("click", () => {
    pendingBackup = null;
    if (importInput) importInput.value = "";
    if (previewBox) previewBox.hidden = true;
  });

  confirmBtn?.addEventListener("click", async () => {
    if (!pendingBackup || !demoMode) return;
    try {
      await window.aquaAuth.replaceDemoData(pendingBackup.data);
      showToast("Đã khôi phục dữ liệu demo. Đang tải lại...");
      setTimeout(() => location.reload(), 350);
    } catch (error) {
      showToast(error.message || "Không thể khôi phục dữ liệu.", true);
    }
  });

  savePresetBtn?.addEventListener("click", () => {
    if (!demoMode) return;
    try {
      localStorage.setItem(DEMO_PRESET_KEY, JSON.stringify(buildBackupPayload()));
      refreshPresetUi();
      showToast("Đã lưu mốc trình diễn trên trình duyệt.");
    } catch {
      showToast("Không lưu được mốc trình diễn (bộ nhớ trình duyệt đầy).", true);
    }
  });

  restorePresetBtn?.addEventListener("click", async () => {
    const preset = readDemoPreset();
    if (!preset || !demoMode) return;
    try {
      await window.aquaAuth.replaceDemoData(preset.data);
      showToast("Đã quay về mốc trình diễn. Đang tải lại...");
      setTimeout(() => location.reload(), 350);
    } catch (error) {
      showToast(error.message || "Không thể khôi phục mốc trình diễn.", true);
    }
  });

  resetDemoBtn?.addEventListener("click", async () => {
    if (!demoMode) return;
    if (!window.confirm("Đặt lại toàn bộ dữ liệu demo về trạng thái mẫu ban đầu? Thay đổi chưa sao lưu sẽ bị xóa.")) return;
    try {
      await window.aquaAuth.resetDemoData();
      showToast("Đã đặt lại dữ liệu demo mặc định. Đang tải lại...");
      setTimeout(() => location.reload(), 350);
    } catch (error) {
      showToast(error.message || "Không thể đặt lại dữ liệu demo.", true);
    }
  });

  refreshPresetUi();
}

function renderSubPage(page) {
  const totalPonds = ponds.length;
  const warningPonds = ponds.filter((pond) => pond.status === "warning").length;
  const criticalPonds = ponds.filter((pond) => pond.status === "critical").length;
  const goodPonds = Math.max(0, totalPonds - warningPonds - criticalPonds);
  const goodPercent = totalPonds ? (goodPonds / totalPonds) * 100 : 0;
  const warningPercent = totalPonds ? (warningPonds / totalPonds) * 100 : 0;
  const criticalPercent = totalPonds ? (criticalPonds / totalPonds) * 100 : 0;
  const goodEnd = goodPercent;
  const warningEnd = goodPercent + warningPercent;
  const pondPie = totalPonds
    ? `conic-gradient(#35b98a 0 ${goodEnd}%, #edae42 ${goodEnd}% ${warningEnd}%, #e85d68 ${warningEnd}% 100%)`
    : "conic-gradient(#edf2f3 0 100%)";
  const monitorCard = (title, field, unit, scale) => `
    <article class="utility-card"><h3>${title}</h3>${ponds.length ? ponds.map((pond) => {
      const value = Number(pond[field]) || 0;
      const meterWidth = Math.max(0, Math.min(100, (value / scale) * 100));
      return `<div class="meter-row"><span>${escapeHtml(pond.name)}</span><div class="meter-track"><span style="width:${meterWidth}%"></span></div><strong>${value.toFixed(1)}${unit}</strong></div>`;
    }).join("") : '<p>Chưa có ao nuôi để hiển thị.</p>'}</article>
  `;
  const pages = {
    ponds: `
      ${subHeading("Quản lý ao", "Theo dõi, chỉnh sửa và tạo mới ao nuôi", isAdmin() ? "+ Thêm ao nuôi" : "")}
      <section class="panel pond-panel" style="height:auto">
        <div class="panel-header"><div><h2>Danh sách ao nuôi</h2><p>${ponds.length} ao đang được quản lý</p></div></div>
        <div class="pond-table"><div class="table-head"><span>AO NUÔI</span><span>NHIỆT ĐỘ</span><span>pH</span><span>DO</span><span>TRẠNG THÁI</span><span></span></div><div id="subPondRows"></div></div>
      </section>
      <section class="utility-card pond-profile-section" id="pondProfileSection">
        <header class="ops-heading">
          <div><h2>Hồ sơ vận hành theo ao</h2><p>Tổng hợp vụ nuôi, số đo môi trường, sự cố, công việc và nhật ký chăm sóc của từng ao.</p></div>
          <div class="pond-profile-controls">
            <label class="form-field">Ao nuôi<select id="profilePondSelect"></select></label>
            <label class="form-field">Nhóm hoạt động<select id="profileEventFilter">
              <option value="all">Tất cả hoạt động</option>
              <option value="production">Sản xuất & cho ăn</option>
              <option value="monitor">Đo môi trường</option>
              <option value="incident">Sự cố & đo lại</option>
              <option value="task">Công việc</option>
              <option value="journal">Nhật ký nuôi</option>
            </select></label>
            <button type="button" id="exportPondProfileCsv" class="secondary-button">Xuất CSV hồ sơ ao</button>
          </div>
        </header>
        <div id="pondProfileBody"></div>
      </section>
      <section class="utility-card pond-monitor-section">
        <div class="pond-monitor-heading"><div><h2>Giám sát nguồn điện & camera</h2><p>Công tắc có thể bật/tắt trong bản mô phỏng; camera chưa kết nối phần cứng.</p></div><span class="pond-demo-badge">BẢN MÔ PHỎNG</span></div>
        <div id="pondDeviceMonitorGrid" class="pond-monitor-grid"></div>
      </section>
      <dialog id="pondCameraDialog" class="pond-camera-dialog" aria-labelledby="pondCameraTitle">
        <header class="pond-camera-dialog-header"><div><h2 id="pondCameraTitle">Camera ban đêm</h2><p>Theo dõi hồng ngoại ban đêm</p></div><button class="equipment-dialog-close" type="button" aria-label="Đóng">×</button></header>
        <figure><img src="images/devices/night-camera.svg" alt="Hình ảnh minh họa camera theo dõi ban đêm"><figcaption id="pondCameraCaption"></figcaption></figure>
        <p class="pond-camera-demo-note">Đây là hình minh họa, không phải luồng hình ảnh trực tiếp.</p>
      </dialog>
    `,
    monitor: `
      ${subHeading("Giám sát môi trường", "Theo dõi các chỉ số đã ghi nhận; chưa kết nối cảm biến")}
      <div class="utility-grid">
        <section class="utility-card full-panel pie-summary">
          <div><h3>Tổng hợp trạng thái môi trường</h3><p class="pie-caption">${totalPonds} ao · Theo số đo đã lưu</p></div>
          <div class="pie-content">
            <div class="pie-chart" role="img" aria-label="Trạng thái ${totalPonds} ao: ${goodPonds} tốt, ${warningPonds} cần theo dõi, ${criticalPonds} nguy cấp" style="background:${pondPie}"><div><strong>${totalPonds}</strong><span>ao nuôi</span></div></div>
            <div class="pie-legend">
              <div><span><i class="pie-dot good-pie"></i>Tốt</span><strong>${goodPonds} ao (${goodPercent.toFixed(0)}%)</strong></div>
              <div><span><i class="pie-dot warning-pie"></i>Cần theo dõi</span><strong>${warningPonds} ao (${warningPercent.toFixed(0)}%)</strong></div>
              <div><span><i class="pie-dot critical-pie"></i>Nguy cấp</span><strong>${criticalPonds} ao (${criticalPercent.toFixed(0)}%)</strong></div>
            </div>
          </div>
        </section>
        ${monitorCard("Nhiệt độ", "temperature", "°C", 40)}
        ${monitorCard("Nồng độ oxy", "do", " mg/L", 10)}
        ${monitorCard("Độ pH", "ph", "", 14)}
      </div>
      <section class="utility-card inspection-panel" id="inspectionEntry">
        ${/^[-\w]{1,70}$/.test(pageParams.get("case") || "") ? `<p><a href="incidents.html#incident-${encodeURIComponent(pageParams.get("case"))}">Quay lại sự cố</a></p>` : ""}
        <div class="inspection-heading"><div><h3>Kiểm tra & báo cáo ao</h3><p>Ghi nhận số đo để cập nhật tình trạng và lịch sử kiểm tra.</p></div></div>
        ${ponds.length ? `
          <form id="pondInspectionForm" class="inspection-form">
            <label class="form-field">Ao nuôi<select name="pondId" id="inspectionPondSelect">${ponds.map((pond) => `<option value="${escapeAttribute(pond.id)}">${escapeHtml(pond.name)}</option>`).join("")}</select></label>
            <label class="form-field">Nhiệt độ (°C)<input name="temperature" type="number" min="0" max="60" step="0.1" required value="${escapeAttribute(ponds[0].temperature)}"></label>
            <label class="form-field">pH<input name="ph" type="number" min="0" max="14" step="0.1" required value="${escapeAttribute(ponds[0].ph)}"></label>
            <label class="form-field">DO (mg/L)<input name="do" type="number" min="0" max="100" step="0.1" required value="${escapeAttribute(ponds[0].do)}"></label>
            <label class="form-field inspection-note">Ghi chú<input name="note" maxlength="250" placeholder="Ví dụ: kiểm tra sau khi thay nước"></label>
            <div class="inspection-submit"><span>Trạng thái dự kiến <strong id="inspectionStatusPreview" aria-live="polite">${statusLabel(ponds[0].status)}</strong></span><button type="submit" class="primary-button">Lưu lần kiểm tra</button></div>
          </form>
        ` : '<p>Hãy thêm ao nuôi trước khi ghi nhận kiểm tra.</p>'}
      </section>
      <section class="utility-card inspection-history" id="inspectionHistory">
        <div class="inspection-heading"><div><h3>Lịch sử kiểm tra</h3><p id="inspectionResultCount" role="status"></p></div><button id="exportInspectionReport" type="button" class="secondary-button">Xuất báo cáo CSV</button></div>
        <div class="history-filters" id="historyFilters">
          <label class="form-field">Ao nuôi<select name="pond"><option value="">Tất cả ao</option>
            ${[...new Map(pondInspections.map((record) => [inspectionPondKey(record),
              ponds.find((pond) => String(pond.id) === String(record.pondId))?.name || record.pondName]))]
              .map(([key, label]) => `<option value="${escapeAttribute(key)}">${escapeHtml(label)}</option>`).join("")}</select></label>
          <label class="form-field">Trạng thái<select name="status"><option value="">Tất cả trạng thái</option>
            <option value="good">Tốt</option><option value="warning">Cần theo dõi</option><option value="critical">Nguy cấp</option></select></label>
          <label class="form-field">Thời gian<select name="period"><option value="">Toàn bộ</option>
            <option value="1">Hôm nay</option><option value="7">7 ngày</option><option value="30">30 ngày</option></select></label>
          <button type="button" class="secondary-button" id="clearHistoryFilters">Xóa bộ lọc</button>
        </div>
        <div class="table-scroll"><table class="utility-table"><thead><tr><th>THỜI GIAN</th><th>AO NUÔI</th><th>CHỈ SỐ</th><th>TÌNH TRẠNG</th><th>GHI CHÚ</th></tr></thead><tbody id="pondInspectionRows"></tbody></table></div>
      </section>
    `,
    log: `
      ${subHeading("Nhật ký nuôi", "Ghi chép chăm sóc ao. Định lượng thức ăn được ghi ở mục Sản xuất", isAdmin() && ponds.length ? "+ Tạo nhật ký" : "")}
      <div class="utility-grid">
        <section class="utility-card full-panel pie-summary">
          <div><h3>Cơ cấu hoạt động nuôi</h3><p class="pie-caption">Phân bổ theo các nhật ký đã ghi nhận</p></div>
          <div class="pie-content">
            <div class="pie-chart activity-pie" role="img" aria-label="Biểu đồ cơ cấu hoạt động"><div><strong id="journalActivityTotal">0</strong><span>hoạt động</span></div></div>
            <div class="pie-legend">
              <div><span><i class="pie-dot feed-pie"></i>Cho ăn</span><strong data-journal-category="feeding">0%</strong></div>
              <div><span><i class="pie-dot environment-pie"></i>Kiểm tra môi trường</span><strong data-journal-category="environment">0%</strong></div>
              <div><span><i class="pie-dot treatment-pie"></i>Xử lý ao</span><strong data-journal-category="treatment">0%</strong></div>
              <div><span><i class="pie-dot health-pie"></i>Kiểm tra sức khỏe / khác</span><strong data-journal-category="health">0%</strong></div>
            </div>
          </div>
        </section>
        <section class="utility-card wide-panel"><h3>Nhật ký gần đây</h3><div class="table-scroll"><table class="utility-table"><thead><tr><th>THỜI GIAN</th><th>AO</th><th>HOẠT ĐỘNG</th><th>TRẠNG THÁI</th></tr></thead><tbody id="journalRows"></tbody></table></div></section>
        ${ponds.length ? `<form id="journalEntryForm" class="utility-card journal-entry-form">
          <h3>Thêm nhật ký</h3>
          <label class="form-field">Ao nuôi<select name="pond">${ponds.map((pond) => `<option value="${escapeAttribute(pond.id)}">${escapeHtml(pond.name)}</option>`).join("")}</select></label>
          <label class="form-field">Thời gian<input name="when" type="datetime-local" value="${window.AquaFarm.localDateTime(new Date())}" required></label>
          <label class="form-field">Hoạt động<input name="activity" maxlength="250" required placeholder="Ví dụ: Kiểm tra lưới lọc"></label>
          <button type="submit" class="primary-button">Lưu nhật ký</button>
        </form>` : '<section class="utility-card"><p>Hãy tạo ao trước khi ghi nhật ký chăm sóc.</p></section>'}
      </div>
    `,
    equipment: `
      ${subHeading("Thiết bị", "Danh mục và trạng thái thiết bị mô phỏng")}
      <div class="utility-grid">
        <section class="utility-card full-panel"><h3>Danh sách thiết bị</h3><div class="equipment-table-scroll"><table class="utility-table equipment-table"><thead><tr><th>HÌNH ẢNH</th><th>THIẾT BỊ</th><th>AO</th><th>TRẠNG THÁI</th><th>PIN / NGUỒN</th><th>CẬP NHẬT</th><th></th></tr></thead><tbody>${renderEquipmentRows()}</tbody></table></div></section>
        <section class="utility-card">
          <h3>Camera theo dõi</h3>
          <div class="camera-grid">
            <article class="camera-card">
              <div class="camera-preview"><span class="live-badge">MÔ PHỎNG</span><div class="camera-placeholder">Ao Cá 01</div></div>
              <div class="camera-info"><div><button class="equipment-open equipment-name-button" type="button" data-device-id="camera">CAM-01</button><small>Ao Cá 01 • 1080p</small></div></div>
            </article>
            <article class="camera-card">
              <div class="camera-preview camera-preview-2"><span class="live-badge">MÔ PHỎNG</span><div class="camera-placeholder">Ao Tôm 03</div></div>
              <div class="camera-info"><div><button class="equipment-open equipment-name-button" type="button" data-device-id="camera-2">CAM-02</button><small>Ao Tôm 03 • 1080p</small></div></div>
            </article>
          </div>
        </section>
        <section class="utility-card">
          <h3>Hệ thống theo dõi mực nước</h3>
          <div class="water-list">
            <div class="water-item"><div><strong>Ao Cá 01</strong><button class="equipment-open equipment-id-button" type="button" data-device-id="water-level-1">WL-01 • 1 phút trước</button></div><div class="water-level"><span style="width:78%"></span></div><strong>1.56 m</strong><span class="tag">Bình thường</span></div>
            <div class="water-item"><div><strong>Ao Tôm 03</strong><button class="equipment-open equipment-id-button" type="button" data-device-id="water-level">WL-03 • 1 phút trước</button></div><div class="water-level"><span style="width:64%"></span></div><strong>1.28 m</strong><span class="tag">Bình thường</span></div>
            <div class="water-item"><div><strong>Ao Cá 05</strong><button class="equipment-open equipment-id-button" type="button" data-device-id="water-level-5">WL-05 • 2 phút trước</button></div><div class="water-level"><span style="width:46%"></span></div><strong>0.92 m</strong><span class="tag warning-tag">Cần theo dõi</span></div>
          </div>
        </section>
      </div>
      <dialog id="equipmentDialog" class="equipment-dialog" aria-labelledby="equipmentDialogTitle">
        <header class="equipment-dialog-header"><div><h2 id="equipmentDialogTitle">Chi tiết thiết bị</h2><p>Xem thông tin và chạy kiểm tra mô phỏng</p></div><button class="equipment-dialog-close" type="button" aria-label="Đóng">×</button></header>
        <div id="equipmentDialogContent"></div>
      </dialog>
    `,
    market: `
      ${subHeading("Quản lý tôm cá", "Quản lý hình ảnh và giá tham khảo trung bình")}
      <div class="market-summary">
        <div><span>Giá trung bình danh mục</span><strong id="marketAveragePrice">—</strong><small>Giá tham khảo mẫu, cập nhật thủ công</small></div>
        <div><span>Số mặt hàng</span><strong>${marketItems.length}</strong><small>Cá và thủy sản nuôi</small></div>
      </div>
      <section class="utility-card market-add-panel">
        <h3>Thêm mặt hàng</h3>
        <form id="marketItemForm" class="market-add-form">
          <label class="form-field">Tên mặt hàng<input name="name" required placeholder="Ví dụ: Cá rô phi"></label>
          <label class="form-field">Loại<select name="category"><option>Cá</option><option>Tôm</option></select></label>
          <label class="form-field">Giá trung bình (đ/kg)<input name="price" type="number" min="1" step="1" required placeholder="50000"></label>
          <label class="form-field">Hình ảnh<input name="image" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label>
          <button class="primary-button" type="submit">Thêm mặt hàng</button>
        </form>
        <p class="market-note">Giá trên trang là dữ liệu tham khảo mẫu, không phải báo giá thị trường trực tiếp. Ảnh tải lên được lưu trong trình duyệt này (tối đa 1 MB/ảnh).</p>
      </section>
      <div class="market-items-grid" id="marketItemsGrid"></div>
    `,
    reports: `
      ${subHeading("Báo cáo", "Tổng hợp hiệu suất nuôi và cảnh báo", "Xuất báo cáo")}
      <div class="utility-grid">
        <article class="utility-card"><h3>Năng suất</h3><strong id="reportYieldKpi" class="report-kpi"></strong><p>Tháng mới nhất</p></article>
        <article class="utility-card"><h3>Tỷ lệ sinh trưởng</h3><strong id="reportGrowthKpi" class="report-kpi"></strong><p>Tháng mới nhất</p></article>
        <article class="utility-card"><h3>Chi phí thức ăn</h3><strong id="reportCostKpi" class="report-kpi"></strong><p>Tháng mới nhất</p></article>
      </div>
      <section class="utility-card report-chart-card">
        <div class="report-chart-header"><div><h3>Biểu đồ đường theo tháng</h3><p>Dữ liệu minh họa; mỗi biểu đồ sử dụng thang đo riêng theo đơn vị chỉ số.</p></div>
        </div>
        <div class="report-chart-grid" id="reportChartGrid"></div>
        <form id="reportDataForm" class="report-data-form">
          <strong>Cập nhật số liệu tháng</strong>
          <label class="form-field">Tháng<select name="month" id="reportMonthSelect">${reportMonths.map((record) => `<option value="${escapeAttribute(record.month)}">${escapeHtml(record.month)}</option>`).join("")}</select></label>
          <label class="form-field">Năng suất (tấn)<input name="yield" type="number" min="0" step="any" required></label>
          <label class="form-field">Sinh trưởng (%)<input name="growth" type="number" min="0" max="100" step="any" required></label>
          <label class="form-field">Thức ăn (triệu đồng)<input name="cost" type="number" min="0" step="any" required></label>
          <button type="submit" class="primary-button">Lưu số liệu</button>
        </form>
      </section>
    `,
    settings: (() => {
      const backupSnapshot = buildBackupPayload();
      const byteSize = new Blob([JSON.stringify(backupSnapshot)]).size;
      const kbLabel = profileFormatter.format(Math.max(1, Math.round(byteSize / 102.4) / 10));
      return `
      ${subHeading("Cài đặt", "Thông tin tài khoản và sao lưu dữ liệu AquaSmart")}
      <div class="utility-grid">
        ${demoMode
          ? '<section class="utility-card wide-panel"><h3>Phiên demo</h3><p>Thay đổi được lưu trên trình duyệt này. Dùng nút Thoát để trở về màn hình đăng nhập Supabase.</p></section>'
          : `<section class="utility-card wide-panel"><h3>Tài khoản</h3><form id="accountSettingsForm"><label class="form-field">Họ và tên<input name="name" required value="${escapeAttribute(window.aquaAuth.getCurrentUser().name)}"></label><label class="form-field">Email<input name="email" type="email" required value="${escapeAttribute(window.aquaAuth.getCurrentUser().email)}"></label><div class="action-row"><button class="primary-button" type="submit" id="saveSettings">Lưu thay đổi</button></div></form></section>`}
        <section class="utility-card full-panel backup-panel" id="demoBackupPanel">
          <div class="ops-heading">
            <div><h3>Sao lưu dữ liệu & chuẩn bị thuyết trình</h3><p>Xuất toàn bộ dữ liệu trang trại thành tệp JSON để chuyển máy, hoặc lưu mốc trình diễn trước khi demo.</p></div>
            <span class="pond-demo-badge">${kbLabel} KB</span>
          </div>
          <div class="backup-stats">
            <div><span>Ao nuôi</span><strong>${backupSnapshot.summary.ponds}</strong></div>
            <div><span>Số đo môi trường</span><strong>${backupSnapshot.summary.inspections}</strong></div>
            <div><span>Vụ nuôi</span><strong>${backupSnapshot.summary.cycles}</strong></div>
            <div><span>Giao dịch kho</span><strong>${backupSnapshot.summary.movements}</strong></div>
            <div><span>Công việc</span><strong>${backupSnapshot.summary.tasks}</strong></div>
            <div><span>Sự cố</span><strong>${backupSnapshot.summary.incidents}</strong></div>
          </div>
          <div class="backup-grid">
            <div class="backup-card">
              <h4>Chuyển máy qua tệp sao lưu (.json)</h4>
              <p>Tải tệp sao lưu hiện tại sang máy khác hoặc mở lại sau khi chuyển trình duyệt.</p>
              <div class="backup-actions">
                <button type="button" class="primary-button" id="exportDemoBackup">Tải tệp sao lưu (.json)</button>
                ${demoMode ? `<label class="secondary-button action-link backup-file-label">Chọn tệp để khôi phục<input type="file" id="importDemoBackupFile" accept="application/json,.json" hidden></label>` : ""}
              </div>
              ${demoMode ? `
                <div id="backupImportPreview" class="backup-preview" hidden>
                  <p id="backupImportSummary" role="status"></p>
                  <div class="backup-actions">
                    <button type="button" class="primary-button" id="confirmBackupImport">Xác nhận khôi phục</button>
                    <button type="button" class="secondary-button" id="cancelBackupImport">Hủy</button>
                  </div>
                </div>
              ` : '<p class="backup-note">Chức năng nhập tệp và đặt lại dữ liệu chỉ bật ở chế độ demo cục bộ để bảo vệ dữ liệu tài khoản Supabase.</p>'}
            </div>
            ${demoMode ? `
              <div class="backup-card">
                <h4>Chuẩn bị trước buổi thuyết trình</h4>
                <p id="demoPresetStatus" role="status">Đang kiểm tra mốc trình diễn...</p>
                <div class="backup-actions">
                  <button type="button" class="secondary-button" id="saveDemoPreset">Lưu mốc trình diễn</button>
                  <button type="button" class="secondary-button" id="restoreDemoPreset" disabled>Quay về mốc trình diễn</button>
                  <button type="button" class="secondary-button backup-danger" id="resetDemoDefault">Đặt lại demo mặc định</button>
                </div>
              </div>
            ` : ""}
          </div>
        </section>
      </div>
    `;
    })(),
    help: `
      ${subHeading("Trợ giúp", "Hướng dẫn sử dụng AquaSmart")}
      <div class="utility-grid">
        <section class="utility-card"><h3>Quản lý ao & Hồ sơ ao</h3><p>Thêm, sửa, xóa ao hoặc mở Hồ sơ vận hành để xem toàn bộ vụ nuôi, số đo, sự cố và công việc theo từng ao.</p></section>
        <section class="utility-card"><h3>Giám sát môi trường</h3><p>Theo dõi nhiệt độ, pH và nồng độ oxy để xử lý kịp thời các thay đổi bất thường.</p></section>
        <section class="utility-card"><h3>Sản xuất & Dự báo kho</h3><p>Mở vụ khi thả giống, nhập kho, ghi lần cho ăn, xem dự báo ngày còn lại của thức ăn và chốt sản lượng khi thu hoạch.</p></section>
        <section class="utility-card"><h3>Trợ lý & Sao lưu demo</h3><p>Đặt câu hỏi cho Trợ lý ao nuôi, hoặc vào Cài đặt để xuất/nhập tệp sao lưu JSON và lưu mốc trình diễn.</p></section>
      </div>
    `
  };

  if (overviewPage) overviewPage.hidden = page !== "overview";
  if (subPage) subPage.hidden = page === "overview";
  if (!subPage) return;
  if (page === "incidents") {
    ops.mountIncidents(subPage);
    return;
  }
  if (page === "planner") {
    planner.mount(subPage);
    subPage.insertAdjacentHTML("beforeend", ops.plannerHtml());
    return;
  }
  if (page === "production" || page === "assistant") {
    farm.mount(page, subPage);
    return;
  }
  subPage.innerHTML = pages[page] || pages.help;

  if (page === "ponds") {
    renderPonds(searchInput.value, document.getElementById("subPondRows"));
    renderPondProfilePanel(pageParams.get("pond"));
    if (location.hash === "#pondProfileSection") {
      requestAnimationFrame(() => document.getElementById("pondProfileSection")?.scrollIntoView({ block: "start" }));
    }
    renderPondMonitoring(document.getElementById("pondDeviceMonitorGrid"));
    const cameraDialog = document.getElementById("pondCameraDialog");
    cameraDialog?.querySelector(".equipment-dialog-close")?.addEventListener("click", () => cameraDialog.close());
    cameraDialog?.addEventListener("click", (event) => {
      if (event.target === cameraDialog) cameraDialog.close();
    });
  }
  if (page === "settings") {
    mountSettingsBackup();
    document.getElementById("accountSettingsForm")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      try {
        const result = await window.aquaAuth.updateCurrentUser(form.elements.name.value, form.elements.email.value);
        showToast(result.emailConfirmationRequired
          ? "Đã cập nhật tên. Hãy xác nhận email mới trong hộp thư."
          : "Đã cập nhật tài khoản");
      } catch (error) {
        showToast(error.message || "Không thể cập nhật tài khoản.", true);
      }
    });
  }
  if (page === "monitor") {
    ops.mountSimulator(subPage);
    const filters = [...document.querySelectorAll("#historyFilters select")];
    for (const select of filters) {
      select.value = inspectionFilters[select.name];
      select.addEventListener("change", () => {
        inspectionFilters[select.name] = select.value;
        renderPondInspectionHistory();
      });
    }
    document.getElementById("clearHistoryFilters").addEventListener("click", () => {
      for (const select of filters) inspectionFilters[select.name] = select.value = "";
      renderPondInspectionHistory();
    });
    renderPondInspectionHistory();
    document.getElementById("exportInspectionReport")?.addEventListener("click", exportPondInspectionsCsv);
    if (focusReadingId) requestAnimationFrame(() => {
      const row = document.querySelector(".reading-selected");
      if (!row) return;
      row.tabIndex = -1;
      row.focus({ preventScroll: true });
      row.scrollIntoView({ block: "center" });
    });
    const inspectionForm = document.getElementById("pondInspectionForm");
    if (inspectionForm) {
      const pondSelect = inspectionForm.elements.pondId;
      const updateInspectionPreview = () => {
        const preview = document.getElementById("inspectionStatusPreview");
        if (!["temperature", "ph", "do"].every((key) => inspectionForm.elements[key].validity.valid)) {
          preview.textContent = "Nhập đủ số đo hợp lệ";
          return;
        }
        const status = getPondStatus(
          Number(inspectionForm.elements.temperature.value),
          Number(inspectionForm.elements.ph.value),
          Number(inspectionForm.elements.do.value)
        );
        preview.innerHTML = statusLabel(status);
      };
      const loadSelectedPond = () => {
        const pond = ponds.find((item) => String(item.id) === pondSelect.value);
        if (!pond) return;
        inspectionForm.elements.temperature.value = pond.temperature;
        inspectionForm.elements.ph.value = pond.ph;
        inspectionForm.elements.do.value = pond.do;
        updateInspectionPreview();
      };
      pondSelect.addEventListener("change", loadSelectedPond);
      if (ponds.some((pond) => String(pond.id) === pageParams.get("pond"))) {
        pondSelect.value = pageParams.get("pond");
        loadSelectedPond();
        if (location.hash === "#inspectionEntry") requestAnimationFrame(() => inspectionForm.scrollIntoView({ block: "center" }));
      }
      ["temperature", "ph", "do"].forEach((field) => {
        inspectionForm.elements[field].addEventListener("input", updateInspectionPreview);
      });
      inspectionForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!enforceAdminAction()) return;
        const pond = ponds.find((item) => String(item.id) === pondSelect.value);
        const measurements = {
          temperature: Number(inspectionForm.elements.temperature.value),
          ph: Number(inspectionForm.elements.ph.value),
          do: Number(inspectionForm.elements.do.value)
        };
        if (!pond || !inspectionForm.checkValidity()) {
          showToast("Kiểm tra lại ao và các chỉ số đã nhập.", true);
          return;
        }
        if (!await saveWaterReadings(pond.id, [{ ...measurements, checkedAt: new Date().toISOString(),
          note: String(inspectionForm.elements.note.value).trim(), source: "manual" }])) return;
        refreshPondViews();
        renderSubPage("monitor");
        const newSelect = document.getElementById("inspectionPondSelect");
        newSelect.value = String(pond.id);
        newSelect.dispatchEvent(new Event("change"));
        if (pageParams.has("case")) document.getElementById("inspectionEntry").scrollIntoView({ block: "center" });
        showToast(`Đã lưu kiểm tra ${pond.name}`);
      });
    }
  }
  if (page === "reports") {
    subPage.insertAdjacentHTML("beforeend", farm.reportHtml() + '<div id="compareCycles"></div>');
    window.AquaHarvest.compare(document.getElementById("compareCycles"), farm.completedCycles, isAdmin());
    subPage.querySelector(".sub-heading > div").insertAdjacentHTML("beforeend", '<a class="report-jump" href="#cycleComparison">So sánh vụ nuôi</a>');
    if (location.hash === "#cycleComparison") requestAnimationFrame(() => document.getElementById("cycleComparison").scrollIntoView());
    renderReportBarCharts();
    const reportForm = document.getElementById("reportDataForm");
    const monthSelect = document.getElementById("reportMonthSelect");
    const fillReportForm = () => {
      const record = reportMonths.find((item) => item.month === monthSelect.value);
      reportForm.elements.yield.value = record.yield;
      reportForm.elements.growth.value = record.growth;
      reportForm.elements.cost.value = record.cost;
    };
    monthSelect.value = reportMonths[reportMonths.length - 1].month;
    fillReportForm();
    function syncMonthButtons() {
      document.querySelectorAll("[data-report-month]").forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.reportMonth === monthSelect.value));
      });
    }
    syncMonthButtons();
    monthSelect.addEventListener("change", () => {
      fillReportForm();
      syncMonthButtons();
    });
    reportForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const values = {
        yield: Number(reportForm.elements.yield.value),
        growth: Number(reportForm.elements.growth.value),
        cost: Number(reportForm.elements.cost.value)
      };
      if (Object.values(values).some((value) => !Number.isFinite(value) || value < 0) || values.growth > 100) {
        showToast("Kiểm tra lại các số liệu đã nhập.", true);
        return;
      }
      const index = reportMonths.findIndex((item) => item.month === monthSelect.value);
      if (index < 0) return;
      const next = reportMonths.map((record, itemIndex) => itemIndex === index ? { ...record, ...values } : record);
      if (!await writeAppData("aquasmart-report-months", next)) return;
      reportMonths = next;
      renderReportBarCharts();
      showToast(`Đã lưu số liệu ${monthSelect.value}`);
    });
  }
  if (page === "log") {
    renderJournalEntries();
    renderJournalSummary();
    document.getElementById("journalEntryForm")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const when = new Date(form.elements.when.value);
      const pond = ponds.find((item) => String(item.id) === form.elements.pond.value);
      if (!Number.isFinite(when.getTime()) || !pond) {
        showToast("Chọn ao và thời gian hợp lệ.", true);
        return;
      }
      const entry = {
        id: Date.now(),
        pondId: pond.id,
        pond: pond.name,
        when: when.toISOString(),
        activity: String(form.elements.activity.value).trim(),
        status: "Hoàn tất"
      };
      if (!entry.activity) {
        showToast("Nhập nội dung hoạt động.", true);
        return;
      }
      const next = [entry, ...journalEntries];
      if (!await writeAppData("aquasmart-journal", next)) return;
      journalEntries = next;
      renderJournalEntries();
      renderJournalSummary();
      form.elements.activity.value = "";
      showToast("Đã thêm nhật ký nuôi");
    });
  }
  if (page === "market") {
    renderMarketItems(searchInput.value);
    document.getElementById("marketItemForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      const name = String(data.get("name")).trim();
      const price = Number(data.get("price"));
      const imageFile = data.get("image");
      if (!name || !Number.isSafeInteger(price) || price <= 0) {
        showToast("Nhập tên mặt hàng và giá lớn hơn 0.", true);
        return;
      }
      const addItem = async (image = "") => {
        const item = { id: Date.now(), name, category: data.get("category"), price, image };
        if (await saveMarketItems([...marketItems, item])) {
          renderMarketItems(searchInput.value);
          form.reset();
          showToast(`Đã thêm ${name}`);
        }
      };
      if (imageFile instanceof File && imageFile.size) {
        if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(imageFile.type) || imageFile.size > 1024 * 1024) {
          showToast("Chọn ảnh PNG, JPEG, WebP hoặc GIF tối đa 1 MB.", true);
          return;
        }
        const reader = new FileReader();
        reader.addEventListener("load", () => addItem(String(reader.result)));
        reader.addEventListener("error", () => showToast("Không đọc được ảnh đã chọn.", true));
        reader.readAsDataURL(imageFile);
      } else {
        addItem();
      }
    });
  }
  if (page === "equipment") {
    const equipmentDialog = document.getElementById("equipmentDialog");
    const equipmentDialogContent = document.getElementById("equipmentDialogContent");
    subPage.querySelectorAll(".equipment-open").forEach((button) => {
      button.addEventListener("click", () => {
        const device = equipmentDevices.find((item) => item.id === button.dataset.deviceId);
        if (!device || !equipmentDialog || !equipmentDialogContent) return;
        equipmentDialogContent.innerHTML = `
          <div class="equipment-dialog-body">
            <div class="equipment-detail-hero"><img src="${escapeAttribute(device.image)}" alt=""><div><h3>${escapeHtml(device.name)}</h3><p>${escapeHtml(device.type)}</p></div></div>
            <dl class="equipment-detail-list">
              <div><dt>Ao nuôi</dt><dd>${escapeHtml(device.pond)}</dd></div>
              <div><dt>Trạng thái mẫu</dt><dd>${escapeHtml(device.status)}</dd></div>
              <div><dt>Pin / nguồn</dt><dd>${escapeHtml(device.battery)}</dd></div>
              <div><dt>Cập nhật</dt><dd>${escapeHtml(device.updated)}</dd></div>
            </dl>
            <p class="equipment-description">${escapeHtml(device.description)}</p>
            <p class="equipment-demo-note">Đây là dữ liệu mô phỏng; ứng dụng chưa kết nối thiết bị phần cứng.</p>
            <button class="primary-button equipment-check-button" type="button">Chạy kiểm tra mô phỏng</button>
            <p class="equipment-check-result" aria-live="polite" hidden></p>
          </div>
        `;
        equipmentDialog.showModal();
        equipmentDialogContent.querySelector(".equipment-check-button").addEventListener("click", () => {
          const result = equipmentDialogContent.querySelector(".equipment-check-result");
          result.textContent = `Kiểm tra mô phỏng hoàn tất. Trạng thái mẫu: ${device.status}; ${device.battery}.`;
          result.hidden = false;
        });
      });
    });
    equipmentDialog?.querySelector(".equipment-dialog-close")?.addEventListener("click", () => equipmentDialog.close());
    equipmentDialog?.addEventListener("click", (event) => {
      if (event.target === equipmentDialog) equipmentDialog.close();
    });
  }
  subPage.querySelector(".sub-heading .primary-button")?.addEventListener("click", () => {
    if (page === "ponds") openModal();
    else if (page === "log") document.getElementById("journalEntryForm")?.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "center" });
    else if (page === "reports") exportReportCsv();
  });
}


const currentPage = document.body.dataset.page || "overview";
const nav = document.querySelector(".nav");
const topbar = document.querySelector(".topbar");
const marketNav = nav.querySelector('[data-page="market"]');
(marketNav.querySelector("span") || marketNav).textContent = "Giá tôm cá";
for (const [key, label, symbol] of [["production", "Sản xuất", "▤"], ["planner", "Lịch công việc", "□"], ["incidents", "Xử lý sự cố", "!"], ["assistant", "Trợ lý ao nuôi", "✦"]]) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "nav-item";
  button.dataset.page = key;
  const icon = document.createElement("span");
  icon.className = "nav-symbol";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = symbol;
  const text = document.createElement("span");
  text.textContent = label;
  button.append(icon, text);
  if (key === "production") nav.querySelector('[data-page="log"]').before(button);
  else if (key === "planner" || key === "incidents") nav.querySelector('[data-page="equipment"]').before(button);
  else nav.append(button);
}
document.querySelectorAll(".nav-item").forEach((button) => {
  const page = button.dataset.page;
  button.classList.toggle("active", page === currentPage);
  if (page === currentPage) button.setAttribute("aria-current", "page");
  button.addEventListener("click", () => window.location.assign(page === "overview" ? "index.html" : `${page}.html`));
});

if (!sidebar.id) sidebar.id = "sidebar";
let menuButton = document.getElementById("menuButton");
if (!menuButton) {
  menuButton = document.createElement("button");
  menuButton.id = "menuButton";
  menuButton.className = "menu-button";
  menuButton.type = "button";
  menuButton.textContent = "☰";
  menuButton.setAttribute("aria-label", "Mở menu");
  topbar.prepend(menuButton);
}
menuButton.setAttribute("aria-controls", sidebar.id);
menuButton.setAttribute("aria-expanded", "false");
const narrowScreen = window.matchMedia("(max-width: 760px)");
function setMenu(open) {
  sidebar.classList.toggle("open", open);
  sidebar.inert = narrowScreen.matches && !open;
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
  if (open) sidebar.querySelector('[aria-current="page"]')?.focus();
}
narrowScreen.addEventListener("change", () => setMenu(false));
setMenu(false);
const searchEnabled = ["overview", "ponds", "market"].includes(currentPage);
searchInput.closest(".search").hidden = !searchEnabled;
if (searchEnabled) searchInput.placeholder = currentPage === "market" ? "Tìm mặt hàng…" : "Tìm ao nuôi…";
else {
  const context = document.createElement("span");
  context.className = "topbar-context";
  context.textContent = "AquaSmart";
  topbar.append(context);
}
if (demoMode) {
  const mode = document.createElement("span");
  mode.className = "demo-mode-mark";
  mode.textContent = "Dữ liệu demo";
  topbar.append(mode);
}
const addPondButton = document.getElementById("addPondButton");
const modalClose = document.getElementById("modalClose");
const cancelModal = document.getElementById("cancelModal");
menuButton.addEventListener("click", () => setMenu(!sidebar.classList.contains("open")));
document.addEventListener("click", (event) => {
  if (sidebar.classList.contains("open") && !sidebar.contains(event.target) && !menuButton.contains(event.target)) {
    setMenu(false);
    menuButton.focus();
  }
});
addPondButton?.addEventListener("click", () => openModal());
modalClose?.addEventListener("click", closeModal);
cancelModal?.addEventListener("click", closeModal);
modal?.addEventListener("click", (event) => {
  if (event.target === modal) closeModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeModal();
    if (sidebar.classList.contains("open")) {
      setMenu(false);
      menuButton.focus();
    }
  }
  if (searchEnabled && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput.focus();
  }
});

pondForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!enforceAdminAction()) return;
  const form = new FormData(pondForm);
  const name = String(form.get("name")).trim();
  const area = Number(form.get("area"));
  const temperature = Number(form.get("temperature"));
  const ph = Number(form.get("ph"));
  const oxygen = Number(form.get("do"));

  if (!name || !pondForm.checkValidity()) {
    showToast("Kiểm tra tên ao, diện tích và các chỉ số môi trường.", true);
    return;
  }

  const id = editingId;
  const data = { name, area, species: form.get("species"), note: form.get("note"), temperature, ph, do: oxygen,
    status: getPondStatus(temperature, ph, oxygen) };
  const next = id ? ponds.map((pond) => pond.id === id ? { ...pond, ...data } : pond) : [...ponds, { id: Date.now(), ...data }];
  if (!await writeAppData("aquasmart-ponds", next)) return;
  ponds = next;
  showToast(id ? `Đã cập nhật ${name}` : `Đã thêm ${name}`);
  refreshPondViews();
  closeModal();
});

searchInput.addEventListener("input", () => {
  if (document.body.dataset.page === "market") {
    renderMarketItems(searchInput.value);
    return;
  }
  const subPondRows = document.getElementById("subPondRows");
  renderPonds(searchInput.value, subPondRows || pondRows);
});

document.querySelector(".notification")?.addEventListener("click", () => {
  document.querySelector(".alert-panel")?.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "center" });
});

let environmentChart;
if (currentPage !== "overview") {
  renderSubPage(currentPage);
} else {
  updateOverview();
  document.querySelector(".stats-grid").insertAdjacentHTML("afterend", planner.dashboardHtml());
  overviewPage.insertAdjacentHTML("beforeend", farm.reportHtml());
  renderPonds();
  environmentChart = window.AquaCharts.mount(document.getElementById("waterChartPanel"), {
    getPonds: () => ponds, getReadings: () => pondInspections,
    dayKey: (date) => window.AquaFarm.localDateTime(date).slice(0, 10)
  });
}
applyViewerMode();
})();
