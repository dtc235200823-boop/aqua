(() => {
  const dateKey = (date = new Date()) => window.AquaFarm.localDateTime(date).slice(0, 10);
  const statusOf = (task, today) => task.done ? "done" : task.due < today ? "late" : task.due === today ? "today" : "upcoming";
  const labels = { done: "Đã xong", late: "Quá hạn", today: "Hôm nay", upcoming: "Sắp đến" };
  const dateLabel = (key) => new Date(key + "T00:00:00").toLocaleDateString("vi-VN");

  function create({ read, write, getPonds, isAdmin, demoMode, escape, showToast }) {
    const ponds = getPonds();
    const stored = JSON.parse(read());
    let tasks = Array.isArray(stored) ? stored : [];
    if (!Array.isArray(stored) && demoMode) {
      const names = ["Kiểm tra DO buổi sáng", "Vệ sinh lưới lọc", "Kiểm tra bờ ao"];
      tasks = ponds.filter((pond) => [1, 2, 3].includes(pond.id)).map((pond) => {
        const due = new Date();
        due.setDate(due.getDate() + ({ 1: 0, 2: -1, 3: 2 })[pond.id]);
        return { id: "sample-" + pond.id, title: names[pond.id - 1], due: dateKey(due), pondId: pond.id, pondName: pond.name, done: false };
      });
    }

    const displayPond = (task) => getPonds().find((pond) => String(pond.id) === String(task.pondId))?.name || task.pondName;
    const needsAction = () => tasks.filter((task) => ["today", "late"].includes(statusOf(task, dateKey())));

    function dashboardHtml() {
      const action = needsAction();
      const overdue = action.filter((task) => statusOf(task, dateKey()) === "late").length;
      return `<a class="planner-shortcut" href="planner.html"><span><strong>Lịch công việc</strong><small>${action.length - overdue} việc hôm nay · ${overdue} việc quá hạn</small></span><b aria-hidden="true">${action.length}</b></a>`;
    }

    function mount(target) {
      target.innerHTML = `
        <header class="sub-heading"><div><h1>Lịch công việc</h1><p>Lên lịch chăm sóc, kiểm tra và theo dõi việc cần làm theo từng ao.</p></div></header>
        <div class="planner-metrics" id="plannerMetrics"></div>
        <div class="planner-layout">
          <section class="utility-card planner-list" aria-labelledby="plannerHeading">
            <header><h2 id="plannerHeading">Danh sách công việc</h2><label class="form-field">Trạng thái
              <select id="plannerFilter"><option value="open">Chưa hoàn tất</option><option value="all">Tất cả</option>
              <option value="today">Hôm nay</option><option value="late">Quá hạn</option><option value="upcoming">Sắp đến</option><option value="done">Đã xong</option></select></label></header>
            <ul id="plannerTasks"></ul>
          </section>
          ${isAdmin() ? `<form class="utility-card planner-form" id="plannerForm">
            <h2>Tạo công việc</h2>
            <label class="form-field">Tên công việc<input name="title" maxlength="120" required placeholder="Ví dụ: Đo pH buổi chiều"></label>
            <label class="form-field">Khu vực<select name="pond"><option value="">Toàn trang trại</option>
              ${getPonds().map((pond) => `<option value="${escape(pond.id)}">${escape(pond.name)}</option>`).join("")}</select></label>
            <label class="form-field">Ngày đến hạn<input name="due" type="date" min="1900-01-01" max="9999-12-31" value="${dateKey()}" required></label>
            <button class="primary-button" type="submit">Thêm công việc</button>
          </form>` : ""}
        </div>`;
      const list = target.querySelector("#plannerTasks");
      const filter = target.querySelector("#plannerFilter");
      const form = target.querySelector("#plannerForm");
      let working = false;
      function render(focusId) {
        const today = dateKey();
        const selected = filter.value;
        target.querySelector("#plannerMetrics").innerHTML = ["today", "late", "done"].map((status) =>
          `<div class="utility-card"><span>${labels[status]}</span><strong>${tasks.filter((task) => statusOf(task, today) === status).length}</strong></div>`).join("");
        const visible = [...tasks].sort((a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due)).filter((task) =>
          selected === "all" || (selected === "open" ? !task.done : statusOf(task, today) === selected));
        list.innerHTML = visible.map((task) => {
          const status = statusOf(task, today);
          return `<li class="task-row"><div><span class="task-status task-${status}">${labels[status]}</span>
            <h3>${escape(task.title)}</h3><p>${escape(displayPond(task))} · ${dateLabel(task.due)}</p></div>
            ${isAdmin() ? `<button class="secondary-button" type="button" data-task="${escape(task.id)}">${task.done ? "Mở lại" : "Hoàn tất"}</button>` : ""}</li>`;
        }).join("") || '<li class="planner-empty">Chưa có công việc trong nhóm này.</li>';
        if (focusId) (Array.from(list.querySelectorAll("[data-task]")).find((button) => button.dataset.task === focusId) || filter).focus();
      }
      async function commit(next, message, focusId) {
        if (working || !isAdmin()) return false;
        working = true;
        try {
          if (!await write(next)) return false;
          tasks = next;
          render(focusId);
          showToast(message);
          return true;
        } finally {
          working = false;
        }
      }
      filter.addEventListener("change", () => render());
      list.addEventListener("click", (event) => {
        const id = event.target.closest("[data-task]")?.dataset.task;
        const task = tasks.find((item) => item.id === id);
        if (!task) return;
        const done = !task.done;
        void commit(tasks.map((item) => item === task ? { ...item, done } : item),
          done ? "Đã hoàn tất công việc." : "Đã mở lại công việc.", id);
      });
      form?.addEventListener("submit", async (event) => {
        event.preventDefault();
        const title = form.elements.title.value.trim();
        if (!title) {
          showToast("Nhập tên công việc.", true);
          return;
        }
        const pond = getPonds().find((item) => String(item.id) === form.elements.pond.value);
        const task = { id: crypto.randomUUID(), title, due: form.elements.due.value, pondId: pond?.id ?? null,
          pondName: pond?.name || "Toàn trang trại", done: false };
        if (await commit([...tasks, task], "Đã thêm công việc.")) {
          form.reset();
          form.elements.due.value = dateKey();
          if (filter.value !== "open" && filter.value !== "all" && filter.value !== statusOf(task, dateKey())) {
            filter.value = "open";
            render();
          }
          form.elements.title.focus();
        }
      });
      render();
    }

    function getPondTasks(pondId) {
      const targetId = String(pondId);
      return tasks
        .filter((task) => task.pondId != null && String(task.pondId) === targetId)
        .slice()
        .sort((a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due));
    }

    return { dashboardHtml, mount, getPondTasks, exportState: () => tasks };
  }

  window.AquaPlanner = { create };
})();

