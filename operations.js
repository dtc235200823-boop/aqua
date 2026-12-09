(() => {
  const levels = { good: "Tốt", warning: "Cần theo dõi", critical: "Nguy cấp" };
  const format = (value) => Number(value).toLocaleString("vi-VN", { maximumFractionDigits: 1 });
  const dateTime = (value) => new Date(value).toLocaleString("vi-VN");
  const measures = (row) => `${format(row.temperature)} °C · pH ${format(row.ph)} · DO ${format(row.do)} mg/L`;
  const readingHref = (id) => `monitor.html?reading=${encodeURIComponent(id)}#inspectionHistory`;

  function create({ read, write, getPonds, getReadings, latest, escape, isAdmin, demoMode, saveSamples, showToast }) {
    const saved = JSON.parse(read());
    let incidents = Array.isArray(saved) ? saved : [];
    const forPond = (items, pondId) => items.filter((item) => String(item.pondId) === String(pondId));

    function mountIncidents(target) {
      let preselect = new URLSearchParams(location.search).get("pond");
      let filter = "open";
      let pending = false;
      async function persist(next, message) {
        if (pending || !isAdmin()) return false;
        pending = true;
        try {
          if (!await write(next)) return false;
          incidents = next;
          render();
          showToast(message);
          return true;
        } finally {
          pending = false;
        }
      }

      function render() {
        const ponds = getPonds();
        const open = incidents.filter((item) => !item.resolvedAt);
        const items = incidents.filter((item) => filter === "all" || (filter === "open" ? !item.resolvedAt : item.resolvedAt));
        const available = ponds.filter((pond) => !forPond(open, pond.id).length);
        const options = available.map((pond) => `<option value="${escape(pond.id)}">${escape(pond.name)}</option>`).join("");
        target.innerHTML = `
          <header class="sub-heading"><div><h1>Xử lý sự cố</h1><p>Ghi lại cảnh báo, việc kiểm tra và kết quả đo lại theo từng ao.</p></div>
            <a class="secondary-button action-link" href="monitor.html">Mở giám sát</a></header>
          <div class="ops-metrics"><div class="utility-card"><span>Đang xử lý</span><strong>${open.length}</strong></div>
            <div class="utility-card"><span>Đã đóng</span><strong>${incidents.length - open.length}</strong></div></div>
          <div class="planner-layout">
            <section class="utility-card ops-list"><header class="ops-heading"><h2>Hồ sơ sự cố</h2>
              <label class="form-field">Trạng thái<select id="caseFilter"><option value="open">Đang xử lý</option>
              <option value="closed">Đã đóng</option><option value="all">Tất cả</option></select></label></header>
              <div id="caseRows">${items.map((item) => {
                const rechecks = forPond(getReadings(), item.pondId).filter((row) =>
                  row.id != null && row.source !== "simulation" && Date.parse(row.checkedAt) >= Date.parse(item.openedAt));
                const source = item.source;
                return `<article class="case-row" id="incident-${escape(item.id)}">
                  <span class="task-status ${item.resolvedAt ? "task-done" : "task-today"}">${item.resolvedAt ? "Đã đóng" : "Đang xử lý"}</span>
                  <h3>${escape(item.title)}</h3><p><strong>${escape(item.pondName)}</strong> · ${dateTime(item.openedAt)}</p>
                  <p>Số đo khi tạo việc: ${escape(measures(source))} · ${levels[source.status]}${source.simulated ? " · Mô phỏng" : ""}</p>
                  ${source.readingId == null ? "" : `<a href="${escape(readingHref(source.readingId))}">Xem lần đo ban đầu</a>`}
                  ${item.resolvedAt ? `<div class="case-result"><strong>Kết quả xử lý</strong>
                    <p>${escape(item.outcome)}</p><p>Đo lại: ${escape(measures(item.recheck))} · ${dateTime(item.recheck.checkedAt)}</p>
                    <a href="${escape(readingHref(item.recheck.id))}">Mở bản ghi đo lại</a></div>` : `
                    ${getPonds().some((pond) => String(pond.id) === String(item.pondId)) ? `<a class="secondary-button action-link" href="monitor.html?pond=${encodeURIComponent(item.pondId)}&amp;case=${encodeURIComponent(item.id)}#inspectionEntry">Ghi số đo lại</a>` : ""}
                    ${isAdmin() ? `<form data-close-case="${escape(item.id)}" class="case-close">
                      <label class="form-field">Lần đo lại<select name="recheck" required><option value="">Chọn bản ghi</option>
                        ${rechecks.map((row) => `<option value="${escape(row.id)}">${escape(dateTime(row.checkedAt) + " · " + measures(row))}</option>`).join("")}</select></label>
                      <label class="form-field">Kết quả xử lý<textarea name="outcome" maxlength="400" rows="2" required></textarea></label>
                      <button class="primary-button" ${rechecks.length ? "" : "disabled"}>Đóng sự cố</button>
                      ${rechecks.length ? "" : "<small>Cần ghi một lần đo lại cho ao sau khi tạo việc.</small>"}</form>` : ""}
                  `}</article>`;
              }).join("") || "<p>Chưa có sự cố trong nhóm này.</p>"}</div>
            </section>
            ${isAdmin() ? `<form class="utility-card planner-form" id="openIncident">
              <h2>Tạo việc kiểm tra</h2>
              <label class="form-field">Ao nuôi<select name="pond" required><option value="">Chọn ao</option>${options}</select></label>
              <p id="caseSnapshot"></p>
              <label class="form-field">Việc cần làm<input name="title" maxlength="120" required value="Kiểm tra lại chỉ số nước"></label>
              <button class="primary-button" ${available.length ? "" : "disabled"}>Tạo việc</button>
            </form>` : ""}
          </div>`;
        const control = target.querySelector("#caseFilter");
        control.value = filter;
        control.addEventListener("change", () => { filter = control.value; render(); target.querySelector("#caseFilter").focus(); });
        const form = target.querySelector("#openIncident");
        if (form) {
          const pick = form.elements.pond;
          if (available.some((pond) => String(pond.id) === preselect)) pick.value = preselect;
          const preview = () => {
            const pond = ponds.find((item) => String(item.id) === pick.value);
            target.querySelector("#caseSnapshot").textContent = pond ? measures(pond) + " · " + levels[pond.status] : "Chọn ao để lấy số đo hiện tại.";
          };
          preview();
          pick.addEventListener("change", preview);
          form.addEventListener("submit", async (event) => {
            event.preventDefault();
            const pond = available.find((item) => String(item.id) === pick.value);
            const title = form.elements.title.value.trim();
            if (!pond || !title) return showToast("Chọn ao và nhập nội dung kiểm tra.", true);
            const reading = latest(pond);
            const issue = { id: crypto.randomUUID(), pondId: pond.id, pondName: pond.name, title, openedAt: new Date().toISOString(),
              source: { temperature: pond.temperature, ph: pond.ph, do: pond.do, status: pond.status, readingId: reading?.id,
                simulated: reading?.source === "simulation" } };
            preselect = "";
            filter = "open";
            await persist([issue, ...incidents], "Đã tạo việc kiểm tra.");
          });
        }
        target.querySelectorAll("[data-close-case]").forEach((form) => form.addEventListener("submit", async (event) => {
          event.preventDefault();
          const issue = incidents.find((item) => item.id === form.dataset.closeCase && !item.resolvedAt);
          if (!issue) return;
          const outcome = form.elements.outcome.value.trim();
          const reading = forPond(getReadings(), issue.pondId).find((row) => String(row.id) === form.elements.recheck.value &&
            row.source !== "simulation" && Date.parse(row.checkedAt) >= Date.parse(issue.openedAt));
          if (!outcome || !reading) return showToast("Chọn lần đo lại và nhập kết quả xử lý.", true);
          filter = "closed";
          await persist(incidents.map((item) => item === issue ? { ...item, resolvedAt: new Date().toISOString(), outcome,
            recheck: { id: reading.id, checkedAt: reading.checkedAt, temperature: reading.temperature, ph: reading.ph, do: reading.do } } : item),
          "Đã đóng sự cố và lưu lần đo lại.");
        }));
      }
      render();
      const focus = location.hash.startsWith("#incident-") ? document.getElementById(location.hash.slice(1)) : null;
      focus?.scrollIntoView({ block: "center" });
    }

    function mountSimulator(target) {
      if (!demoMode) return;
      const ponds = getPonds();
      if (!ponds.length) return;
      target.querySelector(".sub-heading").insertAdjacentHTML("afterend", `<section class="utility-card sim-panel" id="simulator">
        <header class="ops-heading"><div><span class="task-status task-today">Mô phỏng</span><h2>Cảm biến DO</h2>
          <p>Chạy kịch bản oxy hòa tan giảm dần trong khoảng 7 giây.</p></div>
          <a class="secondary-button action-link" href="incidents.html">Xử lý sự cố</a></header>
        <div class="sim-controls"><label class="form-field">Ao mô phỏng<select id="simPond">
          ${ponds.map((pond) => `<option value="${escape(pond.id)}">${escape(pond.name)}</option>`).join("")}</select></label>
          <button id="simStart" class="primary-button" type="button">Chạy mô phỏng</button>
          <button id="simSave" class="secondary-button" type="button" disabled>Lưu chuỗi và tạo việc</button></div>
        <div class="sim-chart" role="img" aria-label="Chưa có số đo mô phỏng" id="simChart"></div>
        <p id="simStatus" role="status">Số đo chỉ vào lịch sử demo khi bạn chọn lưu chuỗi.</p>
      </section>`);
      const panel = target.querySelector("#simulator");
      const selection = panel.querySelector("#simPond");
      const start = panel.querySelector("#simStart");
      const save = panel.querySelector("#simSave");
      const chart = panel.querySelector("#simChart");
      const live = panel.querySelector("#simStatus");
      let samples = [];
      let generation = 0;
      const render = () => {
        if (!samples.length) chart.replaceChildren();
        else {
          const sample = samples.at(-1);
          chart.insertAdjacentHTML("beforeend", `<div class="sim-bar"><strong>${format(sample.do)}</strong>
            <span class="bar-${sample.status}" style="--reading:${sample.do / 8 * 100}%"></span><small>Mẫu ${samples.length}</small></div>`);
        }
        chart.setAttribute("aria-label", "DO mô phỏng (mg/L): " + samples.map((sample) => format(sample.do)).join(", "));
      };
      selection.addEventListener("change", () => {
        samples = [];
        save.disabled = true;
        live.textContent = "Sẵn sàng chạy kịch bản cho ao đã chọn.";
        delete live.dataset.level;
        render();
      });
      start.addEventListener("click", async () => {
        const pond = ponds.find((item) => String(item.id) === selection.value);
        if (!pond) return;
        start.disabled = selection.disabled = save.disabled = true;
        const run = ++generation;
        samples = [];
        render();
        for (const oxygen of [7.2, 6.6, 5.8, 5, 4.2, 3.5, 2.9]) {
          if (run !== generation || !panel.isConnected) return;
          const sample = { do: oxygen, temperature: pond.temperature, ph: pond.ph, checkedAt: new Date().toISOString(), source: "simulation" };
          sample.status = window.AquaFarm.getPondStatus(sample.temperature, sample.ph, oxygen);
          samples.push(sample);
          live.textContent = `DO ${format(oxygen)} mg/L · ${levels[sample.status]} · Mô phỏng`;
          live.dataset.level = sample.status;
          render();
          if (samples.length < 7) await new Promise((resolve) => setTimeout(resolve, 1000));
        }
        start.disabled = selection.disabled = false;
        save.disabled = !isAdmin();
      });
      save.addEventListener("click", async () => {
        if (!samples.length || !demoMode || !isAdmin()) return;
        save.disabled = start.disabled = selection.disabled = true;
        try {
          if (await saveSamples(selection.value, samples)) location.assign("incidents.html?pond=" + encodeURIComponent(selection.value));
        } finally {
          save.disabled = start.disabled = selection.disabled = false;
        }
      });
    }

    function plannerHtml() {
      const open = incidents.filter((issue) => !issue.resolvedAt);
      if (!open.length) return "";
      return `<section class="utility-card farm-table"><h2>Việc kiểm tra từ sự cố</h2><ul>${open.map((issue) =>
        `<li><a href="incidents.html#incident-${encodeURIComponent(issue.id)}">${escape(issue.title)} · ${escape(issue.pondName)}</a></li>`).join("")}</ul></section>`;
    }

    return {
      mountIncidents,
      mountSimulator,
      plannerHtml,
      hasOpenIncident: (id) => forPond(incidents, id).some((issue) => !issue.resolvedAt),
      getPondIncidents: (id) => forPond(incidents, id).slice().sort((a, b) => Date.parse(b.openedAt) - Date.parse(a.openedAt)),
      exportState: () => incidents
    };
  }
  window.AquaOps = { create };
})();

