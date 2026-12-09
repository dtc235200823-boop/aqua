(() => {
  const number = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
  const date = (value) => new Date(value.length === 10 ? value + "T00:00:00" : value).toLocaleDateString("vi-VN");
  const html = (value) => String(value ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const money = (value) => value == null ? "Chưa đủ giá nhập" : number.format(value) + " đ";
  const amount = (value) => value == null ? "—" : number.format(value);
  const careLabels = ["Cho ăn", "Môi trường", "Chăm sóc khác"];
  const careDetails = (data) => data.careTypes?.flatMap((count, i) => count ? [careLabels[i] + ": " + number.format(count)] : []).join(" · ") || "";
  const loopback = (host) => !host || host === "localhost" || host === "[::1]" || host.startsWith("127.");

  function encode(record) {
    return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(record))))
      .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  }

  function decode(hash) {
    if (!/^[\w-]{1,1500}$/.test(hash)) return null;
    try {
      const bytes = Uint8Array.from(atob(hash.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
      const data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
      if (data.v !== 1 || typeof data.demo !== "boolean" ||
          ![data.pond, data.species].every((value) => typeof value === "string" && value.length > 0 && value.length <= 90) ||
          ![data.start, data.end].every((value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))) ||
          data.start > data.end || !Number.isFinite(data.kg) || data.kg < 0 ||
          !Number.isSafeInteger(data.care) || data.care < 0 || (data.careTypes !== undefined &&
          (!Array.isArray(data.careTypes) || data.careTypes.length !== careLabels.length ||
          !data.careTypes.every((count) => Number.isSafeInteger(count) && count >= 0) ||
          data.careTypes.reduce((sum, count) => sum + count, 0) !== data.care))) return null;
      return data;
    } catch {
      return null;
    }
  }

  function summary(data) {
    return `<dl class="trace-facts"><div><dt>Ao nuôi</dt><dd>${html(data.pond)}</dd></div>
      <div><dt>Loài nuôi</dt><dd>${html(data.species)}</dd></div>
      <div><dt>Ngày thả giống</dt><dd>${date(data.start)}</dd></div>
      <div><dt>Ngày thu hoạch</dt><dd>${date(data.end)}</dd></div>
      <div><dt>Sản lượng</dt><dd>${number.format(data.kg)} kg</dd></div>
      <div><dt>Nhật ký chăm sóc</dt><dd>${number.format(data.care)} bản ghi</dd></div></dl>
      ${careDetails(data) ? `<p>${careDetails(data)}</p>` : ""}`;
  }

  function publicPage() {
    const target = document.getElementById("traceContent");
    if (!target) return;
    const record = decode(location.hash.slice(1));
    target.innerHTML = record
      ? `<h1>Hồ sơ thu hoạch</h1><p>${record.demo ? "Dữ liệu minh họa · " : ""}Bản tóm tắt được chia sẻ từ AquaSmart.</p>${summary(record)}`
      : "<h1>Hồ sơ thu hoạch</h1><p>Đường dẫn thiếu dữ liệu hoặc đã bị thay đổi. Hãy quét lại mã QR từ hồ sơ vụ nuôi.</p>";
  }

  function compare(target, getCycles, showCosts) {
    const cycles = getCycles();
    target.innerHTML = `<section class="utility-card farm-table v4-comparison" id="cycleComparison">
      <header class="ops-heading"><div><h2>So sánh vụ nuôi</h2><p>Đối chiếu vụ đã thu hoạch và mở dữ liệu nguồn cho từng chỉ số.</p></div></header>
      ${cycles.length < 2 ? "<p>Cần ít nhất hai vụ đã thu hoạch để so sánh.</p>" : `
        <div class="history-filters compare-filters"><label class="form-field">Vụ thứ nhất<select id="cycleLeft"></select></label>
          <label class="form-field">Vụ thứ hai<select id="cycleRight"></select></label></div>
        <div id="compareResults"></div>`}
      </section>`;
    if (cycles.length < 2) return;
    const left = target.querySelector("#cycleLeft");
    const right = target.querySelector("#cycleRight");
    for (const select of [left, right]) {
      select.innerHTML = cycles.map((cycle) =>
        `<option value="${html(cycle.id)}">${html(cycle.public.pond)} · ${date(cycle.public.end)}</option>`).join("");
    }
    right.selectedIndex = 1;
    const cell = (value, details) => `<details><summary>${value}</summary><div class="metric-source">${details}</div></details>`;
    const metric = (cycle, key) => {
      const launch = `Thả ${number.format(cycle.count)} con, sinh khối ${number.format(cycle.initialKg)} kg · ${date(cycle.public.start)}.`;
      const harvest = `Thu ${number.format(cycle.public.kg)} kg · ${date(cycle.public.end)}.`;
      const entries = cycle.feedings.length ? `<ul>${cycle.feedings.map((entry) =>
        `<li>${date(entry.at)} · ${html(entry.product)} · ${number.format(entry.kg)} kg${showCosts ? " · " + money(entry.cost) : ""}</li>`).join("")}</ul>` : "<p>Chưa có lần cho ăn.</p>";
      if (key === "yield") return cell(`${number.format(cycle.public.kg)} kg`, harvest);
      if (key === "survival") return cell(cycle.survival == null ? "—" : amount(cycle.survival) + "%",
        launch + (cycle.harvestCount == null ? " Chưa ghi số con thu hoạch." : ` Thu ${number.format(cycle.harvestCount)} con.`));
      if (key === "fcr") return cell(amount(cycle.fcr),
        `${launch} ${harvest} Đã dùng ${number.format(cycle.feedKg)} kg thức ăn.${entries}`);
      return cell(cycle.costPerKg == null ? "Chưa đủ dữ liệu" : money(cycle.costPerKg) + "/kg",
        `${harvest} Chi phí thức ăn của vụ: ${money(cycle.feedCost)}.${entries}`);
    };
    const render = () => {
      if (left.value === right.value) {
        target.querySelector("#compareResults").innerHTML = "<p>Chọn hai vụ khác nhau.</p>";
        return;
      }
      const pair = [left, right].map((select) => cycles.find((cycle) => cycle.id === select.value));
      const metrics = [["yield", "Sản lượng"], ["survival", "Tỷ lệ sống"], ["fcr", "FCR"]];
      if (showCosts) metrics.push(["cost", "Chi phí thức ăn/kg thu"]);
      target.querySelector("#compareResults").innerHTML = `<div class="table-scroll"><table class="utility-table compare-table">
        <thead><tr><th>Chỉ số</th>${pair.map((cycle) => `<th>${html(cycle.public.pond)} · ${date(cycle.public.end)}</th>`).join("")}</tr></thead>
        <tbody>${metrics.map(([key, label]) => `<tr><th scope="row">${label}</th>${pair.map((cycle) => `<td>${metric(cycle, key)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table></div>`;
    };
    left.addEventListener("change", render);
    right.addEventListener("change", render);
    render();
  }

  function showQr(record) {
    let dialog = document.querySelector("#traceDialog");
    if (dialog) dialog.remove();
    dialog = document.createElement("dialog");
    dialog.id = "traceDialog";
    dialog.className = "equipment-dialog trace-dialog";
    dialog.setAttribute("aria-labelledby", "traceTitle");
    const local = loopback(location.hostname);
    const sameSite = new URL("trace.html", location.href);
    const buildLink = (url) => {
      const destination = new URL(url);
      destination.hash = encode(record);
      return destination.href;
    };
    dialog.innerHTML = `<div class="equipment-dialog-body"><header class="ops-heading"><h2 id="traceTitle">Mã QR hồ sơ thu hoạch</h2>
      <button type="button" class="equipment-dialog-close" aria-label="Đóng">×</button></header>
      ${summary(record)}
      <label class="form-field">Nội dung mã QR<select id="traceMode">
        <option value="link">Mở trang hồ sơ</option><option value="text">Tóm tắt ngoại tuyến</option>
      </select></label>
      <label class="form-field" id="traceDestination">Địa chỉ trang hồ sơ<select id="traceTarget"></select></label>
      <p id="traceAccess" role="status"></p>
      <div class="trace-code"><canvas aria-label="Mã QR hồ sơ thu hoạch" role="img"></canvas></div>
      <p id="traceError" role="status"></p><div class="trace-actions">
        <a class="secondary-button action-link" id="traceOpen" target="_blank" rel="noopener">Mở hồ sơ chia sẻ</a>
        <button type="button" id="traceCopy" class="secondary-button">Sao chép liên kết</button>
        <a class="primary-button action-link" id="traceDownload" download="aquasmart-qr.png">Tải mã PNG</a>
      </div><p id="traceCopyStatus" role="status"></p><input type="url" id="traceCopyFallback" aria-label="Liên kết hồ sơ" readonly hidden></div>`;
    document.body.append(dialog);
    const select = dialog.querySelector("#traceMode");
    const destination = dialog.querySelector("#traceTarget");
    const access = dialog.querySelector("#traceAccess");
    const open = dialog.querySelector("#traceOpen");
    const copyStatus = dialog.querySelector("#traceCopyStatus");
    const fallback = dialog.querySelector("#traceCopyFallback");
    let chosen = false;
    function addTarget(url, label, kind) {
      const option = new Option(label, url);
      option.dataset.kind = kind;
      destination.add(option);
    }
    addTarget(sameSite.href, local ? "Máy đang chạy AquaSmart" : "Website đang mở", local ? "local" : "web");
    select.value = local ? "text" : "link";
    function render() {
      const kind = destination.selectedOptions[0]?.dataset.kind;
      const linked = select.value === "link";
      const shared = buildLink(destination.value || sameSite);
      open.href = shared;
      fallback.value = shared;
      fallback.hidden = true;
      copyStatus.textContent = "";
      dialog.querySelector("#traceDestination").hidden = !linked;
      access.textContent = !linked ? (local && destination.options.length === 1 ?
        "Chưa phát hiện địa chỉ web cho điện thoại. Bạn vẫn có thể quét tóm tắt ngoại tuyến." : "Mã hiển thị tóm tắt trực tiếp khi quét.") :
        kind === "lan" ? "Điện thoại cần cùng Wi-Fi với máy đang chạy AquaSmart." :
        kind === "local" ? "Địa chỉ này chỉ mở trên máy đang chạy AquaSmart." : "Điện thoại có thể mở hồ sơ nếu truy cập được website này.";
      const content = linked ? shared : [
        record.demo ? "AquaSmart (demo)" : "AquaSmart", record.pond + " · " + record.species,
        "Thả: " + date(record.start), "Thu: " + date(record.end) + " · " + number.format(record.kg) + " kg",
        "Nhật ký chăm sóc: " + record.care, careDetails(record)
      ].filter(Boolean).join("\n");
      const canvas = dialog.querySelector("canvas");
      const download = dialog.querySelector("#traceDownload");
      try {
        qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
        const code = qrcode(0, "M");
        code.addData(content, "Byte");
        code.make();
        const size = code.getModuleCount();
        const cellSize = Math.max(4, Math.floor(360 / (size + 8)));
        canvas.width = canvas.height = (size + 8) * cellSize;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#000";
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            if (code.isDark(y, x)) ctx.fillRect((x + 4) * cellSize, (y + 4) * cellSize, cellSize, cellSize);
          }
        }
        canvas.hidden = download.hidden = false;
        download.href = canvas.toDataURL("image/png");
        dialog.querySelector("#traceError").textContent = "";
      } catch {
        canvas.hidden = download.hidden = true;
        download.removeAttribute("href");
        dialog.querySelector("#traceError").textContent = "Không thể tạo mã cho nội dung hiện tại.";
      }
    }
    select.addEventListener("change", () => { chosen = true; render(); });
    destination.addEventListener("change", () => { chosen = true; render(); });
    dialog.querySelector("#traceCopy").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(open.href);
        copyStatus.textContent = "Đã sao chép liên kết hồ sơ.";
      } catch {
        fallback.hidden = false;
        fallback.select();
        copyStatus.textContent = "Sao chép liên kết đã chọn.";
      }
    });
    dialog.querySelector("button").addEventListener("click", () => dialog.close());
    dialog.showModal();
    render();
    if (local) fetch("api/trace-targets", { cache: "no-store" }).then(async (response) => {
      if (!response.ok || !dialog.open) return;
      const targets = await response.json();
      if (!Array.isArray(targets) || !dialog.open) return;
      for (const target of targets) {
        if (!target || !URL.canParse(target.url)) continue;
        const url = new URL(target.url);
        if (url.username || url.password || !["http:", "https:"].includes(url.protocol) || loopback(url.hostname)) continue;
        addTarget(url.href, String(target.label), target.kind);
      }
      if (!chosen && destination.options.length > 1) {
        destination.selectedIndex = 1;
        select.value = "link";
      }
      render();
    }).catch(() => {});
  }

  window.AquaHarvest = { compare, showQr };
  publicPage();
  window.addEventListener("hashchange", publicPage);
})();

