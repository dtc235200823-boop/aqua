(() => {
  const formatter = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 3 });
  const statusNames = { good: "Tốt", warning: "Cần theo dõi", critical: "Nguy cấp" };
  const kg = (grams) => formatter.format(grams / 1000);
  const dateLabel = (date) => new Date(date).toLocaleDateString("vi-VN");
  const normalize = (value) => String(value).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
  const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);

  const waterSource = { name: "FAO · Chất lượng nước và sức khỏe cá", href: "https://www.fao.org/fishery/docs/CDrom/aquaculture/a0844t/docrep/009/T1623E/T1623E03.htm", external: true };
  const feedSource = { name: "FAO · Quản lý thức ăn và chỉ số FCR", href: "https://www.fao.org/fishery/docs/CDrom/T583/root/19.pdf#page=4", external: true };
  const pondSource = { name: "FAO · Thực hành nuôi ao", href: "https://www.fao.org/4/t8598e/t8598e05.htm", external: true };
  const concepts = [
    ["DO", /\b(do|oxy hoa tan|oxygen hoa tan|dissolved oxygen)\b/, "DO là lượng oxy hòa tan trong nước, đo bằng mg/L. Tôm, cá cần oxy hòa tan để hô hấp. AquaSmart hiển thị DO cùng pH và nhiệt độ ở mục Giám sát môi trường.", "monitor.html"],
    ["pH", /\b(ph|do axit|do kiem)\b/, "pH biểu thị mức axit hay kiềm của nước. pH 7 là trung tính trong điều kiện thông thường; dưới 7 có tính axit, trên 7 có tính kiềm. AquaSmart ghi pH theo ao và thời điểm đo.", "monitor.html"],
    ["Nhiệt độ", /\bnhiet do\b/, "Nhiệt độ nước được ghi bằng °C. Nhiệt độ liên quan đến hoạt động của tôm cá và lượng oxy mà nước có thể hòa tan. AquaSmart lưu nhiệt độ cùng mỗi lần đo pH và DO.", "monitor.html"],
    ["FCR", /\b(fcr|he so chuyen doi thuc an)\b/, "FCR là hệ số chuyển đổi thức ăn. AquaSmart tính FCR = kg thức ăn đã dùng ÷ (kg thu hoạch − kg sinh khối khi thả). Ví dụ: dùng 66 kg thức ăn, sinh khối tăng từ 50 lên 100 kg thì FCR = 1,32. Chỉ số hiện khi vụ đã thu hoạch, có ghi thức ăn và sinh khối tăng.", "reports.html#cycleComparison"],
    ["Tỷ lệ sống", /\b(ty le song|ti le song|survival rate)\b/, "Trong AquaSmart, tỷ lệ sống = số con thu hoạch ÷ số con thả × 100%. Ví dụ: thu 800 con trên 1.000 con đã thả thì tỷ lệ sống là 80%. Cần ghi số con khi chốt vụ để tính.", "production.html"],
    ["Sinh khối", /\b(sinh khoi|biomass)\b/, "Sinh khối là tổng khối lượng tôm hoặc cá trong ao, tính bằng kg. Có thể ước tính sinh khối lúc thả bằng số con nhân với khối lượng trung bình mỗi con, rồi đổi sang kg. Đây là mốc đầu để tính FCR.", "production.html"],
    ["Thả giống", /\b(tha giong|con giong|stocking)\b/, "Thả giống là đưa tôm hoặc cá giống vào ao để bắt đầu vụ nuôi. Trong AquaSmart, mở vụ sẽ ghi ao, ngày thả, số con và sinh khối ban đầu.", "production.html"],
    ["Mật độ thả", /\b(mat do tha|mat do nuoi)\b/, "Mật độ thả cho biết số con giống trên một đơn vị diện tích hoặc thể tích. Ví dụ: thả 3.000 con vào ao 1.500 m² tương ứng 2 con/m². Có thể đối chiếu số con trong Sản xuất với diện tích ở Quản lý ao.", "ponds.html"],
    ["Vụ nuôi", /\b(vu nuoi|chu ky nuoi)\b/, "Vụ nuôi là quá trình theo dõi một đợt nuôi từ lúc thả giống đến lúc thu hoạch. AquaSmart gom ghi nhận cho ăn và kết quả thu hoạch vào cùng một vụ. Mỗi ao có tối đa một vụ đang mở.", "production.html"],
    ["Thu hoạch", /\b(chot thu hoach|thu hoach|san luong)\b/, "Thu hoạch là thu tôm cá ra khỏi ao. Sản lượng trong AquaSmart là khối lượng thu hoạch tính bằng kg. Khi chốt vụ, nhập khối lượng và có thể nhập thêm số con để tính tỷ lệ sống.", "production.html"],
    ["Tồn kho", /\b(ton kho|kho thuc an)\b/, "Tồn kho thức ăn là lượng còn lại sau khi lấy tổng lượng nhập trừ lượng đã xuất cho ăn, theo từng loại thức ăn. Một lần ghi cho ăn hợp lệ sẽ tự trừ tồn kho.", "production.html"],
    ["FIFO", /\b(fifo|nhap truoc xuat truoc)\b/, "FIFO nghĩa là nhập trước, xuất trước. AquaSmart lấy giá của lô thức ăn cũ nhất còn tồn để tính chi phí lượng đã dùng. Nếu một lần cho ăn dùng hết lô cũ, phần còn lại được tính theo giá của lô kế tiếp.", "production.html"],
    ["Chi phí thức ăn/kg thu hoạch", /\b(chi phi thuc an(?: (?:tren )?(?:moi )?kg thu hoach)?|gia von thuc an|chi phi moi kg)\b/, "Chi phí thức ăn trên mỗi kg thu hoạch = tổng chi phí thức ăn đã dùng trong vụ ÷ số kg thu hoạch. Báo cáo cần dữ liệu giá nhập đủ cho các lô đã dùng, và chỉ tính phần thức ăn.", "reports.html#cycleComparison"],
    ["Cảnh báo môi trường", /\b(canh bao|nguong|nguy cap)\b/, "Cảnh báo cho biết số đo đã vượt ngưỡng theo dõi hoặc ngưỡng nguy cấp của demo. AquaSmart xét DO, pH và nhiệt độ. Các ngưỡng minh họa cần điều chỉnh theo loài và điều kiện nuôi khi áp dụng thực tế.", "monitor.html"],
    ["Đo lại và đóng sự cố", /\b(do lai|su co|dong su co)\b/, "Đo lại là ghi một số đo mới cho cùng ao sau khi mở sự cố. Khi đóng hồ sơ, AquaSmart yêu cầu chọn bản ghi đo lại và ghi kết quả xử lý để đối chiếu với số đo ban đầu.", "incidents.html"],
    ["Mã QR truy xuất", /\b(qr|truy xuat)\b/, "Mã QR mở trang tóm tắt vụ thu hoạch khi điện thoại truy cập được địa chỉ chia sẻ. Trang có ao, loài, ngày thả, ngày thu, sản lượng và thống kê chăm sóc. AquaSmart cũng có mã tóm tắt dạng văn bản để quét ngoại tuyến.", "production.html"],
    ["Độ mặn", /\b(do man|salinity)\b/, "Độ mặn mô tả lượng muối hòa tan trong nước. Mức phù hợp thay đổi theo loài và giai đoạn nuôi. Bản AquaSmart hiện theo dõi DO, pH và nhiệt độ, nên trợ lý chưa có số đo độ mặn của ao.", "monitor.html"],
    ["Amoniac", /\b(amoniac|ammonia|nh3|tong nito amoniac)\b/, "Amoniac có thể tích tụ từ chất thải và chất hữu cơ phân hủy. Mức độc phụ thuộc vào dạng amoniac trong nước, chịu ảnh hưởng của pH và nhiệt độ. AquaSmart hiện chưa ghi số đo amoniac.", "monitor.html"],
    ["Sục khí", /\b(suc khi|may quat nuoc|aeration)\b/, "Sục khí tăng trao đổi oxy giữa không khí và nước hoặc phân phối oxy trong ao. AquaSmart ghi nhận DO để theo dõi diễn biến. Công tắc thiết bị trong demo là mô phỏng.", "equipment.html"]
  ];
  const references = new Map([
    ...["DO", "pH", "Nhiệt độ", "Amoniac", "Sục khí"].map((name) => [name, waterSource]),
    ...["FCR", "Chi phí thức ăn/kg thu hoạch"].map((name) => [name, feedSource]),
    ...["Độ mặn", "Mật độ thả", "Thả giống", "Vụ nuôi"].map((name) => [name, pondSource])
  ]);

  function conceptAnswer(matches) {
    const sources = [...new Set(matches.map(([name]) => references.get(name)).filter(Boolean))];
    return { text: matches.map(([, , body]) => body).join("\n\n"),
      links: [...matches.map(([name, , , href]) => ({ name, href })), ...sources] };
  }

  function explainConcept(question) {
    const text = normalize(question).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
    const action = /\b(la gi|la cai gi|nghia la gi|nghia gi|khai niem|dinh nghia|viet tat|giai thich|cach tinh|tinh the nao|tinh nhu the nao|tinh sao|cong thuc|khac nhau|khac gi|dung de lam gi|vi sao can|tai sao can)\b/.test(text)
      || /\btinh .{1,60} (nhu the nao|the nao|ra sao)\b/.test(text);
    if (/\b(ao nao|thap nhat|cao nhat|hien tai|hom nay|moi nhat|con bao nhieu|bao nhieu trong kho)\b/.test(text)) return null;
    if (/\bao\b/.test(text) && /\b(vi sao|tai sao)\b/.test(text) && /\b(canh bao|nguy cap|bat thuong)\b/.test(text)) return null;
    if (!action) {
      const match = concepts.find(([, alias]) => text && text.replace(alias, "").trim() === "");
      return match ? conceptAnswer([match]) : null;
    }
    // Prefer a longer term over another term contained in its wording.
    let remaining = text;
    const matches = [...concepts].sort((a, b) => (text.match(b[1])?.[0].length || 0) - (text.match(a[1])?.[0].length || 0))
      .filter(([, alias]) => {
        if (!alias.test(remaining)) return false;
        remaining = remaining.replace(alias, " ");
        return true;
      }).slice(0, 4);
    if (!matches.length) return null;
    return conceptAnswer(matches);
  }

  function localDateTime(date) {
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }

  function waterIssues(temperature, ph, oxygen) {
    const rules = [
      { name: "DO", value: Number(oxygen), unit: "mg/L", low: 6, high: null, severeLow: 4, severeHigh: null },
      { name: "Nhiệt độ", value: Number(temperature), unit: "°C", low: 20, high: 32, severeLow: 15, severeHigh: 35 },
      { name: "pH", value: Number(ph), unit: "", low: 6.5, high: 8.5, severeLow: 5.5, severeHigh: 9.5 }
    ];
    return rules.flatMap((rule) => {
      if (rule.value < rule.low) return [{ ...rule, direction: "dưới", limit: rule.value < rule.severeLow ? rule.severeLow : rule.low,
        status: rule.value < rule.severeLow ? "critical" : "warning" }];
      if (rule.high !== null && rule.value > rule.high) return [{ ...rule, direction: "trên", limit: rule.value > rule.severeHigh ? rule.severeHigh : rule.high,
        status: rule.value > rule.severeHigh ? "critical" : "warning" }];
      return [];
    });
  }

  function getPondStatus(temperature, ph, oxygen) {
    const issues = waterIssues(temperature, ph, oxygen);
    if (issues.some((issue) => issue.status === "critical")) return "critical";
    return issues.length ? "warning" : "good";
  }

  function downloadCsv(filename, rows) {
    const csv = rows.map((row) => row.map((value) => {
      const cell = typeof value === "string" && /^(?:\s*[=+@-]|[\t\r\n])/.test(value) ? "'" + value : String(value ?? "");
      return '"' + cell.replace(/"/g, '""') + '"';
    }).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function startingData(demoMode, ponds) {
    const empty = { cycles: [], movements: [] };
    if (!demoMode) return empty;
    const date = (days) => new Date(Date.now() - days * 86400000).toISOString();
    const pond = ponds.find((item) => item.id === 1);
    const demoCycle = pond ? {
      id: "demo-cycle", pondId: pond.id, pondName: pond.name, species: pond.species,
      started: date(28).slice(0, 10), count: 5000, initialGrams: 50000
    } : null;
    const archives = [
      { id: "sample-crop-tom", pondId: 2, pondName: "Ao Tôm 03", species: "Tôm sú", started: date(165).slice(0, 10),
        count: 3000, initialGrams: 15000, harvest: { grams: 115000, count: 2460, at: date(48) } },
      { id: "sample-crop-ca", pondId: 1, pondName: "Ao Cá 01", species: "Cá chép", started: date(205).slice(0, 10),
        count: 2200, initialGrams: 25000, harvest: { grams: 185000, count: 1980, at: date(67) } }
    ];
    return {
      cycles: [...(demoCycle ? [demoCycle] : []), ...archives],
      movements: [
        { product: "Thức ăn viên", delta: 240000, at: date(7) },
        ...archives.flatMap((cycle, i) => {
          const grams = [153000, 210000][i];
          const unitPrice = [23000, 18500][i];
          const product = "Thức ăn mẫu vụ trước";
          return [
            { product, delta: grams, unitPrice, at: date([60, 87][i]) },
            { product, delta: -grams, cycleId: cycle.id, costVnd: grams * unitPrice / 1000, at: cycle.harvest.at }
          ];
        }),
        ...(demoCycle ? [{ product: "Thức ăn viên", delta: -36000, at: date(1), cycleId: demoCycle.id }] : [])
      ].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    };
  }

  function getStock(movements) {
    const stock = new Map();
    for (const { product, delta } of movements) {
      const key = normalize(product);
      const item = stock.get(key) || { product, grams: 0 };
      stock.set(key, { ...item, grams: item.grams + delta });
    }
    return stock;
  }

  function forecastStock(movements, days = 7, overrideDailyKg = null, now = Date.now()) {
    const safeDays = Number.isFinite(days) && days > 0 ? days : 7;
    const since = now - safeDays * 86400000;
    const overrideGrams = Number.isFinite(overrideDailyKg) && overrideDailyKg > 0 ? overrideDailyKg * 1000 : null;
    const stock = [...getStock(movements).values()];
    return stock.map((item) => {
      const key = normalize(item.product);
      const recent = movements.filter((entry) => {
        if (normalize(entry.product) !== key || entry.delta >= 0) return false;
        const ts = Date.parse(entry.at);
        return Number.isFinite(ts) && ts >= since && ts <= now + 86400000;
      });
      const usedGrams = recent.reduce((sum, entry) => sum - entry.delta, 0);
      const historicalDailyGrams = usedGrams > 0 ? usedGrams / safeDays : 0;
      const dailyGrams = overrideGrams ?? historicalDailyGrams;
      const daysLeft = item.grams <= 0 ? 0 : (dailyGrams > 0 ? item.grams / dailyGrams : null);
      const depletionAt = item.grams > 0 && daysLeft !== null ? new Date(now + daysLeft * 86400000).toISOString() : null;
      const level = item.grams <= 0 ? "critical"
        : daysLeft === null ? "idle"
          : daysLeft <= 3 ? "critical"
            : daysLeft <= 7 ? "warning"
              : "good";
      return {
        product: item.product,
        grams: item.grams,
        usedGrams,
        feedCount: recent.length,
        dailyGrams,
        historicalDailyGrams,
        usingOverride: overrideGrams !== null,
        daysLeft,
        depletionAt,
        level
      };
    }).sort((a, b) => {
      const rank = (entry) => entry.grams <= 0 ? 1 : entry.daysLeft !== null ? 0 : 2;
      const diff = rank(a) - rank(b);
      if (diff !== 0) return diff;
      if (a.daysLeft !== null && b.daysLeft !== null) return a.daysLeft - b.daysLeft;
      return b.grams - a.grams;
    });
  }

  function feedingCost(movements, product, grams) {
    const lots = [];
    const key = normalize(product);
    let first = 0;
    function consume(quantity, priceNeeded) {
      let cost = 0;
      let known = true;
      while (quantity > 0 && first < lots.length) {
        const lot = lots[first];
        const used = Math.min(quantity, lot.grams);
        lot.grams -= used;
        quantity -= used;
        if (priceNeeded) {
          if (lot.price == null) known = false;
          else cost += (used / 1000) * lot.price;
        }
        if (!lot.grams) first++;
      }
      return known && quantity === 0 ? Math.round(cost) : null;
    }
    for (const entry of movements) {
      if (normalize(entry.product) !== key) continue;
      if (entry.delta > 0) lots.push({ grams: entry.delta, price: entry.unitPrice ?? null });
      else if (entry.delta < 0) consume(-entry.delta, false);
    }
    return consume(grams, true);
  }

  function cycleStats(cycle, movements) {
    const feedings = movements.filter((movement) => movement.cycleId === cycle.id);
    const feed = feedings.reduce((sum, movement) => sum - movement.delta, 0);
    const feedCost = feedings.length && feedings.every((entry) => Number.isFinite(entry.costVnd))
      ? feedings.reduce((sum, entry) => sum + entry.costVnd, 0) : null;
    const gain = cycle.harvest ? cycle.harvest.grams - cycle.initialGrams : 0;
    return { feed, feedings, feedCost, fcr: gain > 0 && feed > 0 ? feed / gain : null,
      survival: cycle.harvest?.count != null ? cycle.harvest.count / cycle.count * 100 : null };
  }

  const option = (id, label) => `<option value="${escape(id)}">${escape(label)}</option>`;
  const massInput = (label, name, min = "0.001") =>
    `<label class="form-field">${label}<input name="${name}" type="number" min="${min}" max="100000000" step="0.001" required></label>`;
  const formPanel = (id, name, fields, action) => `<form id="${id}" class="utility-card farm-form">
    <h2>${name}</h2>${fields}<button class="primary-button" type="submit">${action}</button></form>`;

  function create({ read, write, getPonds, getJournal, getReadings, latestReading, isAdmin, demoMode, showToast }) {
    let data;
    try { data = JSON.parse(read()); } catch { data = null; }
    if (!Array.isArray(data?.cycles) || !Array.isArray(data?.movements)) data = startingData(demoMode, getPonds());
    const activeCycles = () => data.cycles.filter((cycle) => !cycle.harvest);
    const pondName = (cycle) => getPonds().find((pond) => String(pond.id) === String(cycle.pondId))?.name || cycle.pondName;
    const hasActiveCycle = (id) => activeCycles().some((cycle) => String(cycle.pondId) === String(id));

    function publicRecord(cycle) {
      const end = localDateTime(new Date(cycle.harvest.at)).slice(0, 10);
      const careEntries = getJournal().filter((entry) => {
        const samePond = entry.pondId != null ? String(entry.pondId) === String(cycle.pondId) : entry.pond === pondName(cycle);
        const when = Date.parse(entry.when);
        return samePond && when >= new Date(cycle.started + "T00:00:00").getTime() && when <= Date.parse(cycle.harvest.at);
      });
      const careTypes = [0, 0, 0];
      for (const entry of careEntries) {
        const activity = normalize(entry.activity);
        if (/cho an|thuc an/.test(activity)) careTypes[0]++;
        else if (/oxy|moi truong|do nuoc|nhiet do|\bph\b/.test(activity)) careTypes[1]++;
        else careTypes[2]++;
      }
      return { v: 1, demo: demoMode, pond: pondName(cycle).slice(0, 90), species: cycle.species.slice(0, 90),
        start: cycle.started, end, kg: cycle.harvest.grams / 1000, care: careEntries.length, careTypes };
    }

    function completedCycles() {
      return data.cycles.filter((cycle) => cycle.harvest).map((cycle) => {
        const stats = cycleStats(cycle, data.movements);
        const record = publicRecord(cycle);
        return { id: cycle.id, public: record, count: cycle.count, initialKg: cycle.initialGrams / 1000,
          harvestCount: cycle.harvest.count, fcr: stats.fcr, survival: stats.survival, feedKg: stats.feed / 1000, feedCost: stats.feedCost,
          costPerKg: stats.feedCost !== null && record.kg > 0 ? stats.feedCost / record.kg : null,
          feedings: stats.feedings.map((entry) => ({ at: entry.at, kg: -entry.delta / 1000, product: entry.product, cost: entry.costVnd })) };
      });
    }

    function reportHtml() {
      const harvests = data.cycles.filter((cycle) => cycle.harvest);
      const grams = harvests.reduce((sum, cycle) => sum + cycle.harvest.grams, 0);
      const feed = data.movements.reduce((sum, movement) => sum + Math.max(0, -movement.delta), 0);
      const stock = [...getStock(data.movements).values()].reduce((sum, item) => sum + item.grams, 0);
      const lowForecasts = forecastStock(data.movements, 7).filter((item) => item.grams > 0 && item.daysLeft !== null && item.daysLeft <= 7);
      const forecastNotice = lowForecasts.length
        ? `<p class="farm-forecast-note">Dự báo 7 ngày: ${lowForecasts.map((item) => `${escape(item.product)} còn ~${formatter.format(Math.max(0.1, Number(item.daysLeft.toFixed(1))))} ngày`).join(" · ")}.</p>`
        : "";
      return `<section class="utility-card farm-summary">
        <header><h2>Số liệu từ nhật ký sản xuất</h2>${document.body.dataset.page === "production" ? "" : '<a href="production.html">Mở mục Sản xuất</a>'}</header>
        <dl><div><dt>Vụ đang nuôi</dt><dd>${activeCycles().length}</dd></div>
        <div><dt>Thức ăn đã dùng</dt><dd>${kg(feed)} kg</dd></div>
        <div><dt>Thức ăn tồn kho</dt><dd>${kg(stock)} kg</dd></div>
        <div><dt>Tổng thu hoạch</dt><dd>${kg(grams)} kg</dd></div></dl>
        ${forecastNotice}
      </section>`;
    }

    function exportCycles() {
      downloadCsv("aquasmart-san-xuat.csv", [
        ["Ao", "Loài", "Ngày thả", "Số con thả", "Sinh khối ban đầu (kg)", "Thức ăn (kg)", "Ngày thu", "Sản lượng (kg)", "Tỷ lệ sống (%)", "FCR"],
        ...data.cycles.map((cycle) => {
          const { feed, fcr, survival } = cycleStats(cycle, data.movements);
          return [pondName(cycle), cycle.species, cycle.started, cycle.count, cycle.initialGrams / 1000, feed / 1000,
            cycle.harvest ? localDateTime(new Date(cycle.harvest.at)).slice(0, 10) : "",
            cycle.harvest ? cycle.harvest.grams / 1000 : "", survival, fcr?.toFixed(2)];
        })
      ]);
      showToast("Đã xuất CSV vụ nuôi.");
    }

    function renderProduction(target) {
      const available = getPonds().filter((pond) => !hasActiveCycle(pond.id));
      const currentCycles = activeCycles();
      const stock = [...getStock(data.movements).values()];
      const stocked = stock.filter((item) => item.grams > 0);
      const today = localDateTime(new Date()).slice(0, 10);
      const cycleOptions = currentCycles.map((cycle) => option(cycle.id, pondName(cycle))).join("");
      const cycleSelect = `<label class="form-field">Vụ đang nuôi<select name="cycle" required>${cycleOptions}</select></label>`;
      const empty = (message, columns) => `<tr><td colspan="${columns}">${message}</td></tr>`;
      target.innerHTML = `
        <header class="sub-heading"><div><h1>Sản xuất</h1><p>Thả giống, quản lý kho thức ăn, ghi lần cho ăn và thu hoạch.</p></div>
        <button type="button" id="exportCycles" class="secondary-button" ${data.cycles.length ? "" : "disabled"}>Xuất CSV vụ nuôi</button></header>
        ${reportHtml()}
        ${isAdmin() ? `<div class="farm-forms">
          ${available.length ? formPanel("startCycle", "Mở vụ và thả giống", `
            <label class="form-field">Ao nuôi<select name="pond" required>${available.map((pond) => option(pond.id, pond.name)).join("")}</select></label>
            <label class="form-field">Ngày thả<input name="started" type="date" value="${today}" max="${today}" required></label>
            <label class="form-field">Số con thả<input name="count" type="number" min="1" max="1000000000" required></label>
            ${massInput("Sinh khối ban đầu (kg)", "initial", "0")}`, "Mở vụ") :
            '<section class="utility-card farm-form"><h2>Mở vụ và thả giống</h2><p>Mỗi ao có một vụ đang mở. Tạo ao mới hoặc kết thúc một vụ để tiếp tục.</p></section>'}
          ${formPanel("receiveFeed", "Nhập kho thức ăn", `
            <label class="form-field">Tên thức ăn<input name="product" list="feedProducts" required maxlength="70" placeholder="Ví dụ: Thức ăn viên"></label>
            <datalist id="feedProducts">${stock.map((item) => option(item.product, item.product)).join("")}</datalist>
            ${massInput("Khối lượng nhập (kg)", "weight")}
            <label class="form-field">Giá nhập (đ/kg, tùy chọn)<input name="unitPrice" type="number" min="0" max="100000000" step="1"></label>`, "Nhập kho")}
          ${cycleOptions && stocked.length ? formPanel("recordFeeding", "Ghi lần cho ăn", `${cycleSelect}
            <label class="form-field">Thức ăn<select name="product" required>${stocked.map((item) => option(item.product, item.product + " · " + kg(item.grams) + " kg")).join("")}</select></label>
            ${massInput("Khối lượng cho ăn (kg)", "weight")}`, "Lưu và trừ kho") :
            '<section class="utility-card farm-form"><h2>Ghi lần cho ăn</h2><p>Cần có vụ đang mở và thức ăn còn trong kho.</p></section>'}
          ${cycleOptions ? formPanel("harvestCycle", "Chốt thu hoạch", `${cycleSelect}
            ${massInput("Sản lượng thu hoạch (kg)", "weight", "0")}
            <label class="form-field">Số con thu hoạch (tùy chọn)<input name="count" type="number" min="0" max="1000000000"></label>`, "Chốt thu hoạch") :
            '<section class="utility-card farm-form"><h2>Chốt thu hoạch</h2><p>Vụ đang mở sẽ xuất hiện tại đây.</p></section>'}
        </div>` : ""}
        <section class="utility-card farm-table"><h2>Vụ nuôi</h2><div class="table-scroll">
          <table class="utility-table"><thead><tr><th>AO / LOÀI</th><th>THẢ GIỐNG</th><th>THỨC ĂN</th><th>THU HOẠCH</th><th>TỶ LỆ SỐNG</th><th>FCR</th><th>HỒ SƠ</th></tr></thead>
          <tbody>${data.cycles.map((cycle) => {
            const { feed, fcr, survival } = cycleStats(cycle, data.movements);
            return `<tr><td><strong>${escape(pondName(cycle))}</strong><br>${escape(cycle.species)}</td>
              <td>${escape(dateLabel(cycle.started + "T00:00:00"))}<br>${formatter.format(cycle.count)} con · ${kg(cycle.initialGrams)} kg</td>
              <td>${kg(feed)} kg</td><td>${cycle.harvest ? kg(cycle.harvest.grams) + " kg · " + dateLabel(cycle.harvest.at) : "Đang nuôi"}</td>
              <td>${survival === null ? "—" : formatter.format(survival) + "%"}</td><td>${fcr === null ? "—" : formatter.format(fcr)}</td>
              <td>${cycle.harvest ? `<button type="button" class="secondary-button" data-trace="${escape(cycle.id)}">Mã QR</button>` : "—"}</td></tr>`;
          }).join("") || empty("Chưa có vụ nuôi.", 7)}</tbody></table></div></section>
        <section class="utility-card farm-table" id="inventoryForecast">
          <header class="ops-heading">
            <div><h2>Dự báo tồn kho theo mức cho ăn</h2><p>Ước tính số ngày còn lại dựa trên lượng thức ăn đã xuất trong kỳ gần đây.</p></div>
            <div class="forecast-controls">
              <label class="form-field">Chu kỳ tính<select id="forecastWindow"><option value="7">7 ngày gần nhất</option><option value="14">14 ngày gần nhất</option><option value="30">30 ngày gần nhất</option></select></label>
              <label class="form-field">Mức thử nghiệm (kg/ngày)<input id="forecastRateOverride" type="number" min="0.1" max="100000" step="0.1" placeholder="Theo thực tế"></label>
            </div>
          </header>
          <p id="forecastBanner" class="forecast-alert" role="status" hidden></p>
          <div class="table-scroll"><table class="utility-table"><thead><tr><th>THỨC ĂN</th><th>TỒN HIỆN TẠI</th><th>ĐÃ DÙNG TRONG KỲ</th><th>MỨC TB / NGÀY</th><th>DỰ KIẾN CÒN</th><th>TRẠNG THÁI</th></tr></thead>
          <tbody id="forecastRows"></tbody></table></div>
        </section>
        <section class="utility-card farm-table"><h2>Tồn kho và lịch sử sử dụng</h2>
          <p>${stock.map((item) => escape(item.product) + " · " + kg(item.grams) + " kg").join(" / ") || "Chưa có thức ăn."}</p>
          <div class="table-scroll"><table class="utility-table"><thead><tr><th>NGÀY</th><th>THỨC ĂN</th><th>BIẾN ĐỘNG</th><th>HOẠT ĐỘNG</th></tr></thead>
          <tbody>${data.movements.slice(-15).reverse().map((entry) => {
            const cycle = data.cycles.find((item) => item.id === entry.cycleId);
            return `<tr><td>${dateLabel(entry.at)}</td><td>${escape(entry.product)}</td><td>${entry.delta > 0 ? "+" : "−"}${kg(Math.abs(entry.delta))} kg</td>
              <td>${cycle ? "Cho ăn · " + escape(pondName(cycle)) : "Nhập kho"}</td></tr>`;
          }).join("") || empty("Chưa có giao dịch.", 4)}</tbody></table></div></section>`;

      const forecastWindow = target.querySelector("#forecastWindow");
      const forecastRateOverride = target.querySelector("#forecastRateOverride");
      const forecastRows = target.querySelector("#forecastRows");
      const forecastBanner = target.querySelector("#forecastBanner");
      const forecastStatusLabels = {
        critical: "Nguy cấp",
        warning: "Sắp hết",
        good: "Ổn định",
        idle: "Chưa có dữ liệu"
      };
      function renderForecast() {
        const days = Number(forecastWindow.value) || 7;
        const overrideVal = forecastRateOverride.value.trim() === "" ? null : Number(forecastRateOverride.value);
        const overrideKg = Number.isFinite(overrideVal) && overrideVal > 0 ? overrideVal : null;
        const items = forecastStock(data.movements, days, overrideKg);
        const warnings = items.filter((item) => item.grams > 0 && item.daysLeft !== null && item.daysLeft <= 7);
        const depleted = items.filter((item) => item.grams <= 0);
        if (warnings.length || depleted.length) {
          const parts = [];
          if (warnings.length) {
            parts.push("Sắp hết trong 7 ngày: " + warnings.map((item) => `${item.product} (~${formatter.format(Math.max(0.1, Number(item.daysLeft.toFixed(1))))} ngày)`).join(", "));
          }
          if (depleted.length) {
            parts.push("Đã hết kho: " + depleted.map((item) => item.product).join(", "));
          }
          forecastBanner.textContent = parts.join(" · ") + ".";
          forecastBanner.hidden = false;
        } else {
          forecastBanner.hidden = true;
          forecastBanner.textContent = "";
        }
        forecastRows.innerHTML = items.map((item) => {
          const badgeClass = item.level === "idle" ? "task-status" : `status-badge ${item.level}`;
          const statusText = item.grams <= 0 ? "Hết hàng" : forecastStatusLabels[item.level];
          const daysText = item.grams <= 0 ? "0 ngày"
            : item.daysLeft === null ? "Chưa ghi nhận cho ăn"
              : `~${formatter.format(Math.max(0.1, Number(item.daysLeft.toFixed(1))))} ngày (${dateLabel(item.depletionAt)})`;
          const rateText = item.dailyGrams > 0
            ? `${kg(item.dailyGrams)} kg/ngày${item.usingOverride ? " (thử nghiệm)" : ""}`
            : "—";
          return `<tr>
            <td><strong>${escape(item.product)}</strong></td>
            <td>${kg(item.grams)} kg</td>
            <td>${kg(item.usedGrams)} kg (${item.feedCount} lần)</td>
            <td>${rateText}</td>
            <td>${daysText}</td>
            <td><span class="${badgeClass}">${item.level === "idle" ? "" : "<i></i>"}${statusText}</span></td>
          </tr>`;
        }).join("") || empty("Chưa có thức ăn để dự báo.", 6);
      }
      forecastWindow.addEventListener("change", renderForecast);
      forecastRateOverride.addEventListener("input", renderForecast);
      renderForecast();

      target.querySelector("#exportCycles").addEventListener("click", exportCycles);
      target.querySelectorAll("[data-trace]").forEach((button) => button.addEventListener("click", () => {
        const cycle = data.cycles.find((item) => item.id === button.dataset.trace && item.harvest);
        if (cycle) window.AquaHarvest.showQr(publicRecord(cycle));
      }));

      function onSubmit(id, update, message) {
        target.querySelector("#" + id)?.addEventListener("submit", async (event) => {
          event.preventDefault();
          if (!isAdmin()) return;
          const form = event.currentTarget;
          let next;
          try {
            next = update(form.elements);
          } catch (error) {
            showToast(error.message, true);
            return;
          }
          form.querySelector("button[type=submit]").disabled = true;
          if (await write(next)) {
            data = next;
            renderProduction(target);
            showToast(message);
          } else {
            form.querySelector("button[type=submit]").disabled = false;
          }
        });
      }

      onSubmit("startCycle", (fields) => {
        const pond = getPonds().find((item) => String(item.id) === fields.pond.value);
        if (!pond || hasActiveCycle(pond.id) || fields.started.value > today) throw new Error("Kiểm tra lại ao và ngày thả giống.");
        const cycle = { id: crypto.randomUUID(), pondId: pond.id, pondName: pond.name, species: pond.species,
          started: fields.started.value, count: fields.count.valueAsNumber, initialGrams: Math.round(fields.initial.valueAsNumber * 1000) };
        return { ...data, cycles: [cycle, ...data.cycles] };
      }, "Đã mở vụ nuôi.");

      onSubmit("receiveFeed", (fields) => {
        const name = fields.product.value.trim().replace(/\s+/g, " ");
        if (!name) throw new Error("Nhập tên loại thức ăn.");
        const product = getStock(data.movements).get(normalize(name))?.product || name;
        const entry = { product, delta: Math.round(fields.weight.valueAsNumber * 1000), at: new Date().toISOString(),
          unitPrice: fields.unitPrice.value === "" ? null : fields.unitPrice.valueAsNumber };
        return { ...data, movements: [...data.movements, entry] };
      }, "Đã nhập thức ăn vào kho.");

      onSubmit("recordFeeding", (fields) => {
        const cycle = activeCycles().find((item) => item.id === fields.cycle.value);
        const item = getStock(data.movements).get(normalize(fields.product.value));
        const grams = Math.round(fields.weight.valueAsNumber * 1000);
        if (!cycle || !item || grams > item.grams) throw new Error("Lượng thức ăn vượt tồn kho hoặc vụ đã kết thúc.");
        const entry = { product: item.product, delta: -grams, cycleId: cycle.id, at: new Date().toISOString(),
          costVnd: feedingCost(data.movements, item.product, grams) };
        return { ...data, movements: [...data.movements, entry] };
      }, "Đã ghi lần cho ăn và trừ tồn kho.");

      onSubmit("harvestCycle", (fields) => {
        const cycle = activeCycles().find((item) => item.id === fields.cycle.value);
        const count = fields.count.value === "" ? null : fields.count.valueAsNumber;
        if (!cycle || count > cycle.count) throw new Error("Số con thu hoạch không được lớn hơn số con đã thả.");
        const harvest = { grams: Math.round(fields.weight.valueAsNumber * 1000), count, at: new Date().toISOString() };
        return { ...data, cycles: data.cycles.map((item) => item === cycle ? { ...item, harvest } : item) };
      }, "Đã chốt thu hoạch và cập nhật báo cáo.");
    }

    function currentSnapshot() {
      return {
        ponds: getPonds().map((pond) => {
          const reading = latestReading(pond);
          return { name: pond.name, temperature: Number(pond.temperature), ph: Number(pond.ph), oxygen: Number(pond.do),
            status: statusNames[pond.status], measuredAt: reading?.checkedAt ?? null, readingId: reading?.id,
            simulated: reading?.source === "simulation" };
        }),
        stock: [...getStock(data.movements).values()].map((item) => ({ name: item.product, kg: item.grams / 1000 })),
        cycles: data.cycles.map((cycle) => {
          const result = cycleStats(cycle, data.movements);
          return { pond: pondName(cycle), feedKg: result.feed / 1000, harvestedKg: cycle.harvest ? cycle.harvest.grams / 1000 : null,
            survival: result.survival, fcr: result.fcr };
        })
      };
    }

    function localAnswer(question, snapshot) {
      const query = normalize(question);
      const named = snapshot.ponds.filter((pond) => query.includes(normalize(pond.name)));
      const looksLikeSpecificPond = /\bao\s+(?:(?:ca|tom)\s+)?\d+\b/.test(query);
      const detail = named.length ? named : snapshot.ponds;
      const water = (items) => items.map((pond) =>
        `• ${pond.name} · ${pond.status} · ${formatter.format(pond.temperature)} °C, pH ${formatter.format(pond.ph)}, DO ${formatter.format(pond.oxygen)} mg/L` +
        (pond.measuredAt ? " · " + new Date(pond.measuredAt).toLocaleString("vi-VN") : " · số đo trong hồ sơ ao")).join("\n");
      if (looksLikeSpecificPond && !named.length) return "Chưa tìm thấy ao theo tên trong câu hỏi. Hãy dùng tên ao ở trang Quản lý ao.";
      if (/canh bao|nguy cap|bat thuong|can theo doi/.test(query)) {
        const alerts = detail.filter((pond) => pond.status !== statusNames.good);
        return alerts.length ? water(alerts) + "\n\nNguồn: trạng thái hiện tại của ao theo ngưỡng demo." : "Không có ao nào trong phạm vi hỏi vượt ngưỡng cảnh báo demo.";
      }
      if (/thu hoach|ty le song|fcr|san luong/.test(query)) {
        const harvests = snapshot.cycles.filter((cycle) => cycle.harvestedKg !== null && (!named.length || named.some((pond) => pond.name === cycle.pond)));
        if (!harvests.length) return "Chưa có vụ đã chốt thu hoạch trong phạm vi hỏi.";
        return harvests.map((cycle) => `• ${cycle.pond} · thu ${formatter.format(cycle.harvestedKg)} kg, đã dùng ${formatter.format(cycle.feedKg)} kg thức ăn` +
          `, FCR ${cycle.fcr === null ? "chưa tính" : formatter.format(cycle.fcr)}` +
          (cycle.survival === null ? "" : `, tỷ lệ sống ${formatter.format(cycle.survival)}%`)).join("\n") + "\n\nNguồn: nhật ký sản xuất.";
      }
      if (/da (cho an|dung)|tieu thu|luong cho an/.test(query)) {
        const cycles = snapshot.cycles.filter((cycle) => !named.length || named.some((pond) => pond.name === cycle.pond));
        const consumed = cycles.reduce((sum, cycle) => sum + cycle.feedKg, 0);
        return `Đã ghi nhận ${formatter.format(consumed)} kg thức ăn qua ${cycles.length} vụ trong phạm vi hỏi. Nguồn: nhật ký Sản xuất.`;
      }
      if (/du bao|bao nhieu ngay|may ngay|bao lau|sap het|khi nao het/.test(query) && /ton kho|thuc an|kho|cam/.test(query)) {
        const forecasts = forecastStock(data.movements, 7);
        if (!forecasts.length) return "Kho chưa có dữ liệu thức ăn để dự báo.";
        return forecasts.map((item) => {
          if (item.grams <= 0) return `• ${item.product}: đã hết kho (0 kg)`;
          if (item.daysLeft === null) return `• ${item.product}: còn ${kg(item.grams)} kg, chưa có lần cho ăn trong 7 ngày gần đây`;
          return `• ${item.product}: còn ${kg(item.grams)} kg, TB ${kg(item.dailyGrams)} kg/ngày (7 ngày qua) → ước tính còn ~${formatter.format(Math.max(0.1, Number(item.daysLeft.toFixed(1))))} ngày (dự kiến hết ${dateLabel(item.depletionAt)})`;
        }).join("\n") + "\n\nNguồn: dự báo tồn kho theo mức cho ăn 7 ngày gần nhất.";
      }
      if (/ton kho|thuc an|kho/.test(query)) {
        return snapshot.stock.length ? snapshot.stock.map((item) => `• ${item.name}: ${formatter.format(item.kg)} kg`).join("\n") + "\n\nNguồn: tồn kho toàn trang trại." : "Kho chưa ghi nhận thức ăn.";
      }
      if (named.length || /nhiet do|chi so|\bph\b|\bdo\b|oxy|moi truong|so lieu/.test(query)) {
        if (/cao nhat|thap nhat/.test(query) && detail.length) {
          const field = /nhiet do/.test(query) ? "temperature" : /\bph\b/.test(query) ? "ph" : /\bdo\b|oxy/.test(query) ? "oxygen" : null;
          if (field) {
            const values = detail.map((pond) => pond[field]);
            const extreme = query.includes("cao nhat") ? Math.max(...values) : Math.min(...values);
            return water(detail.filter((pond) => pond[field] === extreme)) + "\n\nNguồn: số đo hiện tại.";
          }
        }
        return water(detail) || "Chưa có ao nuôi để tổng hợp số đo.";
      }
      if (/bao nhieu ao|tong quan|trang trai/.test(query)) {
        return `Đang quản lý ${snapshot.ponds.length} ao và có ${activeCycles().length} vụ đang nuôi. Nguồn: Quản lý ao và Sản xuất.`;
      }
      return "Mình chưa tìm được câu trả lời trong dữ liệu AquaSmart. Bạn có thể hỏi về DO, pH, FCR, tỷ lệ sống, thả giống, tồn kho hoặc cảnh báo của một ao.";
    }

    function explainAlert(question, snapshot) {
      const query = normalize(question);
      if (!/vi sao|tai sao|ly do|giai thich/.test(query) || !/canh bao|nguy cap|bat thuong|theo doi/.test(query)) return null;
      const named = snapshot.ponds.filter((pond) => query.includes(normalize(pond.name)));
      if (!named.length && /\bao\s+(?:(?:ca|tom)\s+)?\d+\b/.test(query)) return null;
      const rows = named.length ? named : snapshot.ponds.filter((pond) => pond.status !== statusNames.good);
      const links = [];
      const entries = rows.map((pond) => {
        const issues = waterIssues(pond.temperature, pond.ph, pond.oxygen);
        if (pond.readingId != null) links.push({ name: pond.name, id: pond.readingId });
        const checks = issues.map((issue) => `${issue.name} ${formatter.format(issue.value)} ${issue.unit}`.trim() +
          ` ở ${issue.direction} ngưỡng ${formatter.format(issue.limit)} ${issue.unit}`.trimEnd() + ` (${statusNames[issue.status]})`);
        return `${pond.name}${pond.simulated ? " · Mô phỏng" : ""}: ${checks.join("; ") || "số đo hiện tại trong ngưỡng demo"}.`
          + (pond.measuredAt ? ` Đo lúc ${new Date(pond.measuredAt).toLocaleString("vi-VN")}.` : " Nguồn: số đo trong hồ sơ ao.");
      });
      return { text: entries.length ? entries.join("\n") + "\n\nPhân loại theo ngưỡng minh họa của AquaSmart." : "Hiện không có ao nào vượt ngưỡng cảnh báo demo.", links };
    }

    function waterHistory(question) {
      const query = normalize(question);
      const metricText = normalize(question.replace(/(?<!\p{L})đo(?!\p{L})/giu, " "));
      const metric = /\boxy\b|\bDO\b/.test(question) ? { key: "do", label: "DO", unit: " mg/L" }
        : /\bph\b/.test(metricText) ? { key: "ph", label: "pH", unit: "" }
          : /\bnhiet do\b/.test(metricText) ? { key: "temperature", label: "Nhiệt độ", unit: " °C" }
            : /\b(do|oxy)\b/.test(metricText) ? { key: "do", label: "DO", unit: " mg/L" } : null;
      if (!metric || !/\b(trung binh|lich su|moi nhat|lan do cuoi)\b|\d+ ngay/.test(query)) return null;
      const selected = getPonds().filter((pond) => query.includes(normalize(pond.name)));
      if (!selected.length && /\bao\s+(?:(?:ca|tom)\s+)?\d+\b/.test(query)) return null;
      const ids = new Set(selected.map((pond) => String(pond.id)));
      const simulated = query.includes("mo phong");
      const days = Number(query.match(/(\d+) ngay/)?.[1] || 7);
      if (!Number.isInteger(days) || days < 1 || days > 365) return { text: "Hãy chọn khoảng từ 1 đến 365 ngày." };
      const latestOnly = /\b(moi nhat|lan do cuoi)\b/.test(query);
      const since = new Date();
      since.setDate(since.getDate() - days + 1);
      since.setHours(0, 0, 0, 0);
      const valid = getReadings().filter((row) =>
        (!ids.size || (row.pondId == null ? selected.some((pond) => row.pondName === pond.name) : ids.has(String(row.pondId)))) &&
        (simulated ? row.source === "simulation" : row.source !== "simulation") &&
        (latestOnly || Date.parse(row.checkedAt) >= since.getTime()))
        .sort((a, b) => Date.parse(b.checkedAt) - Date.parse(a.checkedAt));
      const scope = selected.length ? selected.map((pond) => pond.name).join(", ") : "toàn trang trại";
      if (!valid.length) return { text: `Chưa có bản ghi ${metric.label} phù hợp cho ${scope}. ${simulated ? "Đang lọc mẫu mô phỏng." : "Mẫu mô phỏng được loại khỏi phép tra cứu này."}`,
        links: [{ name: "Lịch sử kiểm tra", href: "monitor.html#inspectionHistory" }] };
      const latest = valid[0];
      const value = latestOnly ? Number(latest[metric.key])
        : valid.reduce((sum, row) => sum + Number(row[metric.key]), 0) / valid.length;
      const text = latestOnly
        ? `${metric.label} mới nhất ở ${latest.pondName}: ${formatter.format(value)}${metric.unit}, đo lúc ${new Date(latest.checkedAt).toLocaleString("vi-VN")}.`
        : `${metric.label} trung bình ${days} ngày ở ${scope}: ${formatter.format(value)}${metric.unit}, tính từ ${valid.length} bản ghi.`;
      return { text: text + (simulated ? " Nguồn: số đo mô phỏng." : " Nguồn: lịch sử kiểm tra, đã loại mẫu mô phỏng."),
        links: latest.id == null ? [{ name: "Lịch sử kiểm tra", href: "monitor.html#inspectionHistory" }] :
          [{ name: latestOnly ? latest.pondName : "Lần đo mới nhất · " + latest.pondName, id: latest.id }] };
    }

    function renderAssistant(target) {
      const questions = ["DO và pH là gì?", "FCR tính thế nào?", "DO trung bình 7 ngày của Ao Tôm 03?", "Ao nào có DO thấp nhất?", "Vì sao có cảnh báo?", "Kho còn bao nhiêu thức ăn?", "Kho dùng được bao nhiêu ngày?", "Vụ nào đã thu hoạch?"];
      target.innerHTML = `
        <header class="sub-heading"><div><h1>Trợ lý ao nuôi</h1><p>Hỏi bằng tiếng Việt về khái niệm nuôi trồng thủy sản hoặc số liệu đã lưu.</p></div></header>
        <div class="assistant-layout">
          <section class="utility-card assistant-card">
            <div class="assistant-modes"><strong>Khái niệm và dữ liệu</strong><button id="clearAssistant" type="button" class="secondary-button">Cuộc hỏi mới</button><label id="aiChoice" class="auth-remember" hidden>
            <input id="useModel" type="checkbox"><span>Diễn giải bằng AI qua Ollama</span></label></div>
            <div id="assistantResults" class="assistant-results" role="log" aria-live="polite" aria-label="Kết quả tra cứu">
              <p>Thử hỏi “DO là gì?”, “FCR tính thế nào?” hoặc hỏi về một ao cụ thể.</p>
            </div>
            <form id="assistantForm">
              <label class="form-field">Câu hỏi<textarea name="question" maxlength="350" rows="2" required placeholder="Ví dụ: Ao nào có DO thấp nhất?"></textarea></label>
              <button class="primary-button" type="submit">Gửi câu hỏi</button>
            </form>
          </section>
          <aside class="utility-card assistant-prompts"><h2>Câu hỏi gợi ý</h2>
            ${questions.map((question) => `<button type="button" class="secondary-button">${escape(question)}</button>`).join("")}
            <p>Trợ lý đọc số liệu hiện có. Cảnh báo dùng ngưỡng demo.</p>
          </aside>
        </div>`;
      const form = target.querySelector("#assistantForm");
      const results = target.querySelector("#assistantResults");
      const useModel = target.querySelector("#useModel");
      const clear = target.querySelector("#clearAssistant");
      let contextPond = "";
      clear.addEventListener("click", () => {
        contextPond = "";
        results.replaceChildren();
        form.elements.question.value = "";
        form.elements.question.focus();
      });
      fetch("api/assistant", { cache: "no-store" }).then(async (response) => {
        if (response.ok && (await response.json()).enabled) target.querySelector("#aiChoice").hidden = false;
      }).catch(() => {});
      target.querySelectorAll(".assistant-prompts button").forEach((button) => button.addEventListener("click", () => {
        form.elements.question.value = button.textContent;
        form.requestSubmit();
      }));
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const submit = form.querySelector("button");
        const question = form.elements.question.value.trim();
        if (!question || submit.disabled) return;
        const message = document.createElement("div");
        message.className = "assistant-turn";
        const userText = document.createElement("strong");
        userText.textContent = question;
        const answer = document.createElement("p");
        message.append(userText, answer);
        results.append(message);
        results.scrollTop = results.scrollHeight;
        form.elements.question.value = "";
        const query = normalize(question);
        const named = getPonds().filter((pond) => query.includes(normalize(pond.name)));
        const followup = !named.length && contextPond && /^\s*(con\s+|ao nay\b|the\s+)/.test(query)
          && /\b(do|ph|oxy|nhiet do|fcr|canh bao|ty le song)\b/.test(query);
        const shortReading = followup && /\b(do|ph|oxy|nhiet do)\b/.test(query) &&
          !/\b(la gi|trung binh|lich su|moi nhat|canh bao|vi sao|tai sao)\b|\d+ ngay/.test(query);
        const effectiveQuestion = followup ? `${question} ${contextPond}${shortReading ? " mới nhất" : ""}` : question;
        if (named.length === 1) contextPond = named[0].name;
        else if (named.length > 1 || /\b(ao nao|toan trang trai)\b/.test(query)) contextPond = "";
        const concept = explainConcept(effectiveQuestion);
        const snapshot = concept ? null : currentSnapshot();
        const missingMetric = /\b(do man|salinity|amoniac|ammonia|nh3|tong nito amoniac)\b/.test(normalize(effectiveQuestion));
        const explanation = concept || (missingMetric ? { text: "Hiện AquaSmart lưu DO, pH và nhiệt độ. Chưa có bản ghi độ mặn hoặc amoniac để tra cứu.",
          links: [{ name: "Lịch sử kiểm tra", href: "monitor.html#inspectionHistory" }] } : null) ||
          explainAlert(effectiveQuestion, snapshot) || waterHistory(effectiveQuestion);
        const lookup = explanation?.text || localAnswer(effectiveQuestion, snapshot);
        answer.textContent = lookup;
        if (explanation?.links.length) {
          const sources = document.createElement("ul");
          for (const source of explanation.links) {
            const item = document.createElement("li");
            const link = document.createElement("a");
            link.textContent = (source.external ? "Tài liệu · " : source.href ? "Xem trong dự án · " : "Xem bản ghi · ") + source.name;
            link.href = source.href || "monitor.html?reading=" + encodeURIComponent(source.id) + "#inspectionHistory";
            if (source.external) {
              link.target = "_blank";
              link.rel = "noopener noreferrer";
            }
            item.append(link);
            sources.append(item);
          }
          message.append(sources);
        }
        results.scrollTop = results.scrollHeight;
        if (explanation || !useModel.checked) return;
        submit.disabled = true;
        clear.disabled = true;
        answer.textContent = "Đang phân tích với Ollama…";
        try {
          const response = await fetch("api/assistant", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question: effectiveQuestion.slice(0, 350), snapshot: { ponds: snapshot.ponds.slice(0, 40),
              stock: snapshot.stock.slice(0, 40), cycles: snapshot.cycles.slice(0, 40) } })
          });
          const result = await response.json();
          if (!response.ok || !result.answer) throw new Error("Ollama không sẵn sàng");
          answer.textContent = "AI · Ollama\n" + result.answer + "\n\nTra cứu từ hệ thống\n" + lookup;
        } catch {
          answer.textContent = "Ollama chưa trả lời. Kết quả tra cứu từ hệ thống:\n" + lookup;
        } finally {
          submit.disabled = false;
          clear.disabled = false;
          results.scrollTop = results.scrollHeight;
        }
      });
    }

    function getPondData(pondId) {
      const targetId = String(pondId);
      const pondCycles = data.cycles
        .filter((cycle) => String(cycle.pondId) === targetId)
        .map((cycle) => ({ ...cycle, stats: cycleStats(cycle, data.movements) }));
      const cycleIds = new Set(pondCycles.map((cycle) => cycle.id));
      const pondMovements = data.movements
        .filter((movement) => movement.cycleId && cycleIds.has(movement.cycleId))
        .slice()
        .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
      return { cycles: pondCycles, movements: pondMovements };
    }

    function showCycleQr(cycleId) {
      const cycle = data.cycles.find((item) => item.id === cycleId && item.harvest);
      if (cycle) window.AquaHarvest.showQr(publicRecord(cycle));
    }

    return {
      hasActiveCycle,
      reportHtml,
      completedCycles,
      getPondData,
      showCycleQr,
      exportState: () => data,
      mount: (page, target) => {
        if (page === "production") renderProduction(target);
        else renderAssistant(target);
      }
    };
  }

  window.AquaFarm = { create, downloadCsv, forecastStock, getPondStatus, localDateTime, normalize };
})();

