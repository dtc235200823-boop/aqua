(() => {
  const locale = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
  const dates = new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "numeric" });
  const metrics = {
    do: { label: "Oxy hòa tan (DO)", unit: "mg/L", color: "#147d67", area: "#60c0a344", low: 0, high: 10, step: 2 },
    ph: { label: "pH", unit: "", color: "#7443aa", area: "#af8ce748", low: 4, high: 12, step: 2 },
    temperature: { label: "Nhiệt độ", unit: "°C", color: "#396fb5", area: "#76abeb48", low: 16, high: 36, step: 4 }
  };

  function mount(panel, { getPonds, getReadings, dayKey }) {
    const canvas = panel.querySelector("#environmentChart");
    const ctx = canvas.getContext("2d");
    const graph = canvas.parentElement;
    const metricSelect = panel.querySelector("#chartMetric");
    const pondSelect = panel.querySelector("#chartPond");
    const daysSelect = panel.querySelector("#chartDays");
    const simulation = panel.querySelector("#chartSimulation");
    const output = panel.querySelector("#chartReadout");
    const latest = panel.querySelector("#chartLatest");
    const latestDate = panel.querySelector("#chartLatestDate");
    const count = panel.querySelector("#chartCount");
    const empty = panel.querySelector("#chartEmpty");
    const rows = panel.querySelector("#chartValues");
    let points = [];
    let metric = metrics.do;
    let selected = -1;
    let plot = null;
    let pending = 0;
    const format = (value) => locale.format(value) + (metric.unit ? " " + metric.unit : "");

    function rebuild() {
      const previous = pondSelect.value;
      pondSelect.replaceChildren(new Option("Tất cả ao", ""));
      const ponds = getPonds();
      for (const pond of ponds) pondSelect.add(new Option(pond.name, String(pond.id)));
      const current = ponds.find((pond) => String(pond.id) === previous);
      pondSelect.value = current ? previous : "";
      const days = Number(daysSelect.value);
      const now = new Date();
      metric = metrics[metricSelect.value];
      const groups = new Map();
      points = Array.from({ length: days }, (_, index) => {
        const date = new Date(now);
        date.setDate(now.getDate() - days + index + 1);
        const samples = new Map();
        groups.set(dayKey(date), samples);
        return { label: dates.format(date), full: date.toLocaleDateString("vi-VN"), samples, value: null };
      });
      for (const record of getReadings()) {
        const id = record.pondId != null ? String(record.pondId) : ponds.find((pond) => pond.name === record.pondName)?.id?.toString();
        if (current && id !== previous) continue;
        if (!simulation.checked && record.source === "simulation") continue;
        const value = Number(record[metricSelect.value]);
        const when = Date.parse(record.checkedAt);
        if (record[metricSelect.value] == null || !Number.isFinite(value) || !Number.isFinite(when)) continue;
        const samples = groups.get(dayKey(new Date(when)));
        if (!samples) continue;
        const key = id || record.pondName;
        if (!samples.has(key) || samples.get(key).when < when) samples.set(key, { value, when });
      }
      for (const point of points) {
        const samples = [...point.samples.values()];
        if (samples.length) point.value = samples.reduce((sum, entry) => sum + entry.value, 0) / samples.length;
      }
      const available = points.filter((point) => point.value !== null);
      const last = available.at(-1);
      latest.textContent = last ? format(last.value) : "—";
      latestDate.textContent = last ? "Số liệu ngày " + last.full : "Chưa có dữ liệu";
      count.textContent = `${available.length}/${days} ngày có số đo`;
      graph.hidden = !last;
      empty.hidden = Boolean(last);
      panel.querySelector("#chartData").hidden = !last;
      canvas.setAttribute("aria-label", `Biểu đồ ${metric.label} trong ${days} ngày, ${available.length} ngày có số đo. Dùng phím trái, phải hoặc chạm để xem từng ngày.`);
      rows.replaceChildren(...points.map((point) => {
        const row = document.createElement("tr");
        for (const text of [point.full, point.value === null ? "Chưa có số đo" : format(point.value), point.samples.size]) {
          const cell = row.insertCell();
          cell.textContent = text;
        }
        return row;
      }));
      selectPoint(last ? points.lastIndexOf(last) : -1);
    }

    function selectPoint(index) {
      selected = index;
      const point = points[index];
      if (point) {
        output.textContent = point.value === null ? `${point.full} · Chưa có số đo` :
          `${point.full} · ${metric.label} ${format(point.value)} · ${point.samples.size} ao`;
      } else {
        output.textContent = "Không có điểm dữ liệu";
      }
      schedule();
    }

    function schedule() {
      if (!pending) pending = requestAnimationFrame(() => {
        pending = 0;
        draw();
      });
    }

    function draw() {
      if (!ctx || graph.hidden || !points.length) { plot = null; return; }
      const { width, height } = canvas.getBoundingClientRect();
      if (width < 100 || height < 100) return;
      const ratio = Math.min(devicePixelRatio || 1, 3);
      const w = Math.round(width * ratio);
      const h = Math.round(height * ratio);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const left = 42, right = width - 21, top = 28, bottom = height - 32;
      plot = { left, right };
      const values = points.map((point) => point.value).filter(Number.isFinite);
      const low = Math.min(metric.low, Math.floor(Math.min(...values) / metric.step) * metric.step);
      const high = Math.max(metric.high, Math.ceil(Math.max(...values) / metric.step) * metric.step);
      const x = (index) => left + (right - left) * index / (points.length - 1);
      const y = (value) => bottom - (bottom - top) * (value - low) / (high - low);
      ctx.font = "12px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#4b6661";
      ctx.textAlign = "left";
      ctx.fillText(metric.unit || "pH", 8, 12);
      for (let step = 0; step <= 4; step++) {
        const value = low + ((high - low) * step / 4);
        const lineY = y(value);
        ctx.strokeStyle = "#dbe9e3";
        ctx.beginPath();
        ctx.moveTo(left, lineY);
        ctx.lineTo(right, lineY);
        ctx.stroke();
        ctx.textAlign = "right";
        ctx.fillText(locale.format(value), left - 8, lineY);
      }
      ctx.textAlign = "center";
      const labelEvery = Math.ceil((points.length - 1) / (width < 400 ? 4 : 7));
      for (let i = 0; i < points.length; i++) {
        if ((i % labelEvery === 0 && i <= points.length - 1 - labelEvery) || i === points.length - 1) {
          ctx.fillText(points[i].label, x(i), height - 12);
        }
      }
      const segments = [];
      let segment = [];
      points.forEach((point, index) => {
        if (point.value === null) { if (segment.length) segments.push(segment); segment = []; }
        else segment.push({ x: x(index), y: y(point.value) });
      });
      if (segment.length) segments.push(segment);
      const fade = ctx.createLinearGradient(0, top, 0, bottom);
      fade.addColorStop(0, metric.area);
      fade.addColorStop(1, "#ffffff00");
      for (const line of segments) {
        ctx.beginPath();
        line.forEach((point) => ctx.lineTo(point.x, point.y));
        ctx.strokeStyle = metric.color;
        ctx.lineWidth = 2.6;
        ctx.lineJoin = "round";
        ctx.stroke();
        ctx.lineTo(line.at(-1).x, bottom);
        ctx.lineTo(line[0].x, bottom);
        ctx.closePath();
        ctx.fillStyle = fade;
        ctx.fill();
        for (const point of line) {
          ctx.beginPath();
          ctx.arc(point.x, point.y, 3, 0, 2 * Math.PI);
          ctx.fillStyle = metric.color;
          ctx.fill();
        }
      }
      const focus = points[selected];
      if (!focus) return;
      ctx.strokeStyle = "#69847b";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(x(selected), top);
      ctx.lineTo(x(selected), bottom);
      ctx.stroke();
      ctx.setLineDash([]);
      if (focus.value !== null) {
        ctx.beginPath();
        ctx.arc(x(selected), y(focus.value), 6, 0, 2 * Math.PI);
        ctx.fillStyle = metric.color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
      }
    }

    function pointer(event) {
      if (!plot || (event.type === "pointermove" && event.pointerType !== "mouse")) return;
      const x = event.clientX - canvas.getBoundingClientRect().left;
      const index = Math.round((x - plot.left) / (plot.right - plot.left) * (points.length - 1));
      const next = Math.max(0, Math.min(points.length - 1, index));
      if (next !== selected) selectPoint(next);
    }

    canvas.addEventListener("pointermove", pointer);
    canvas.addEventListener("click", pointer);
    canvas.addEventListener("keydown", (event) => {
      const offsets = { ArrowLeft: selected - 1, ArrowRight: selected + 1, Home: 0, End: points.length - 1 };
      if (!Object.hasOwn(offsets, event.key)) return;
      event.preventDefault();
      selectPoint(Math.max(0, Math.min(points.length - 1, offsets[event.key])));
    });
    for (const control of [metricSelect, pondSelect, daysSelect, simulation]) control.addEventListener("change", rebuild);
    new ResizeObserver(schedule).observe(canvas);
    rebuild();
    return { update: rebuild };
  }

  window.AquaCharts = { mount };
})();

