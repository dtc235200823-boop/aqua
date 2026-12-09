(() => {
  const REMEMBER_KEY = "aquasmart-remember-session";
  const DEMO_SESSION = "aquasmart-demo-session";
  const DEMO_DATA = "aquasmart-demo-data-v2";
  const VERSIONED_KEYS = new Set(["aquasmart-production", "aquasmart-tasks", "aquasmart-incidents"]);
  const DATA_TABLE = "aquasmart_user_data";
  const authPage = document.body.dataset.authPage === "true";
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const loginTab = document.getElementById("loginTab");
  const registerTab = document.getElementById("registerTab");
  const loginSwitch = document.getElementById("loginSwitch");
  const registerSwitch = document.getElementById("registerSwitch");
  const title = document.getElementById("authTitle");
  const message = document.getElementById("authMessage");
  let supabaseClient;
  let currentUser = null;
  let demoMode = false;
  let cloudData = new Map();
  const localVersions = new Map();

  function showMessage(text, isError = true) {
    if (!message) return;
    message.textContent = text;
    message.classList.toggle("error", isError);
  }

  function getDataSyncErrorMessage(error) {
    if (error?.code === "PGRST205") {
      return `Bảng ${DATA_TABLE} chưa được tạo. Hãy chạy supabase/schema.sql trong Supabase SQL Editor.`;
    }
    return error?.message || "Lỗi kết nối Supabase.";
  }

  function showProtectedPageError(error) {
    const container = document.querySelector(".content") || document.body;
    const alert = document.createElement("section");
    alert.className = "utility-card backend-setup-error";
    alert.setAttribute("role", "alert");
    alert.textContent = `Không thể khởi động AquaSmart: ${error.message || "lỗi kết nối Supabase."}`;
    container.prepend(alert);
  }

  function authStorage() {
    return {
      getItem(key) {
        return sessionStorage.getItem(key) || localStorage.getItem(key);
      },
      setItem(key, value) {
        const remember = localStorage.getItem(REMEMBER_KEY) !== "false";
        const target = remember ? localStorage : sessionStorage;
        const other = remember ? sessionStorage : localStorage;
        target.setItem(key, value);
        other.removeItem(key);
      },
      removeItem(key) {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      }
    };
  }

  function normalizeEmail(email) {
    return email.trim().toLocaleLowerCase("en-US");
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function mapUser(user) {
    if (!user) return null;
    return {
      id: user.id,
      email: user.email || "",
      name: String(user.user_metadata?.name || "").trim() || user.email?.split("@")[0] || "Người dùng",
      role: user.app_metadata?.role === "admin" ? "admin" : "viewer"
    };
  }

  function syncProfiles(user) {
    document.querySelectorAll(".profile").forEach((profile) => {
      const avatar = profile.querySelector(".avatar");
      const name = profile.querySelector(".profile-copy strong");
      const email = profile.querySelector(".profile-copy span");
      const welcomeName = document.getElementById("welcomeName");
      const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toLocaleUpperCase("vi");
      if (avatar) avatar.textContent = initials;
      const topAvatar = document.querySelector(".top-avatar");
      if (topAvatar) topAvatar.textContent = initials;
      if (name) name.textContent = user.name;
      if (email) email.textContent = demoMode ? "Dữ liệu trên trình duyệt" : user.email;
      if (welcomeName) welcomeName.textContent = demoMode ? "trang trại demo" : user.name.split(/\s+/).slice(-1)[0];
      if (!profile.querySelector(".auth-logout")) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "auth-logout";
        button.textContent = "Thoát";
        button.setAttribute("aria-label", "Đăng xuất");
        button.addEventListener("click", async () => {
          try {
            if (demoMode) sessionStorage.removeItem(DEMO_SESSION);
            else {
              const { error } = await supabaseClient.auth.signOut({ scope: "local" });
              if (error) throw error;
            }
            window.location.replace(new URL("auth.html", window.location.href).href);
          } catch (error) {
            const toast = document.getElementById("toast");
            if (toast) {
              toast.textContent = `Không thể đăng xuất: ${error.message}`;
              toast.className = "toast show error";
            }
          }
        });
        profile.append(button);
      }
    });
  }

  function getCurrentUser() {
    return currentUser;
  }

  function isAdmin() {
    return currentUser?.role === "admin";
  }

  function demoData() {
    try {
      return JSON.parse(localStorage.getItem(DEMO_DATA)) || {};
    } catch {
      return {};
    }
  }

  function readAppData(key) {
    const value = demoMode ? demoData()[key] : cloudData.get(key)?.data_value;
    if (VERSIONED_KEYS.has(key) && demoMode) localVersions.set(key, JSON.stringify(value));
    return value === undefined ? null : JSON.stringify(value);
  }

  function saveDemoData(entries) {
    const latest = demoData();
    const change = Object.fromEntries(entries);
    const versioned = entries.filter(([key]) => VERSIONED_KEYS.has(key));
    if (versioned.some(([key]) => JSON.stringify(latest[key]) !== localVersions.get(key))) {
      throw new Error("Dữ liệu vừa thay đổi ở tab khác. Tải lại trang trước khi tiếp tục.");
    }
    localStorage.setItem(DEMO_DATA, JSON.stringify({ ...latest, ...change }));
    for (const [key, value] of versioned) localVersions.set(key, JSON.stringify(value));
  }

  async function saveAppDataBatch(entries) {
    if (!isAdmin()) throw new Error("Tài khoản chỉ có quyền xem. Chỉ tài khoản Admin mới được chỉnh dữ liệu.");
    if (!currentUser) throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
    if (!Array.isArray(entries) || entries.some((entry) => !Array.isArray(entry) || entry.length !== 2)) {
      throw new Error("Dữ liệu cần đồng bộ không hợp lệ.");
    }

    if (demoMode) {
      if (navigator.locks) await navigator.locks.request(DEMO_DATA, () => saveDemoData(entries));
      else saveDemoData(entries);
      return;
    }

    const rows = entries.map(([dataKey, dataValue]) => ({
      user_id: currentUser.id,
      data_key: dataKey,
      data_value: dataValue,
      updated_at: new Date().toISOString()
    }));
    const table = supabaseClient.from(DATA_TABLE);
    if (rows.length === 1 && VERSIONED_KEYS.has(rows[0].data_key)) {
      const [row] = rows;
      const saved = cloudData.get(row.data_key);
      if (saved) row.updated_at = new Date(Math.max(Date.now(), Date.parse(saved.updated_at) + 1)).toISOString();
      const result = await (saved
        ? table.update(row).eq("user_id", row.user_id).eq("data_key", row.data_key).eq("updated_at", saved.updated_at)
        : table.insert(row)).select("data_key").maybeSingle();
      if (result.error?.code === "23505" || (!result.error && !result.data)) {
        throw new Error("Dữ liệu vừa thay đổi. Tải lại trang trước khi tiếp tục.");
      }
      if (result.error) throw new Error(getDataSyncErrorMessage(result.error));
      cloudData.set(row.data_key, row);
      return;
    }

    const { error } = await table.upsert(rows, { onConflict: "user_id,data_key" });
    if (error) throw new Error(getDataSyncErrorMessage(error));
    for (const row of rows) cloudData.set(row.data_key, row);
  }

  async function replaceDemoData(nextData) {
    if (!demoMode) throw new Error("Chỉ hỗ trợ khôi phục dữ liệu ở chế độ demo.");
    if (!isAdmin()) throw new Error("Tài khoản chỉ có quyền xem.");
    if (!nextData || typeof nextData !== "object" || Array.isArray(nextData)) {
      throw new Error("Dữ liệu sao lưu không hợp lệ.");
    }
    const write = () => {
      localStorage.setItem(DEMO_DATA, JSON.stringify(nextData));
      localVersions.clear();
      for (const key of VERSIONED_KEYS) {
        if (Object.hasOwn(nextData, key)) localVersions.set(key, JSON.stringify(nextData[key]));
      }
    };
    if (navigator.locks) await navigator.locks.request(DEMO_DATA, write);
    else write();
  }

  async function resetDemoData() {
    if (!demoMode) throw new Error("Chỉ hỗ trợ đặt lại dữ liệu ở chế độ demo.");
    if (!isAdmin()) throw new Error("Tài khoản chỉ có quyền xem.");
    const clear = () => {
      localStorage.removeItem(DEMO_DATA);
      localVersions.clear();
    };
    if (navigator.locks) await navigator.locks.request(DEMO_DATA, clear);
    else clear();
  }

  async function syncAppData() {
    if (!currentUser) throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
    const { data, error } = await supabaseClient
      .from(DATA_TABLE)
      .select("data_key,data_value,updated_at").eq("user_id", currentUser.id);
    if (error) throw new Error(`Không tải được dữ liệu từ Supabase: ${getDataSyncErrorMessage(error)}`);

    cloudData = new Map((data || []).map((row) => [row.data_key, row]));
  }

  async function updateCurrentUser(name, email) {
    if (!currentUser) throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
    if (demoMode) throw new Error("Hồ sơ demo dùng chung một tên hiển thị.");
    const normalizedEmail = normalizeEmail(email);
    const normalizedName = name.trim();
    if (!normalizedName || !isValidEmail(normalizedEmail)) {
      throw new Error("Vui lòng nhập họ tên và email hợp lệ.");
    }

    const emailConfirmationRequired = normalizedEmail !== currentUser.email;
    const updates = { data: { name: normalizedName } };
    if (emailConfirmationRequired) updates.email = normalizedEmail;
    const { data, error } = await supabaseClient.auth.updateUser(updates);
    if (error) throw new Error(error.message);
    currentUser = mapUser(data.user);
    syncProfiles(currentUser);
    return { user: currentUser, emailConfirmationRequired };
  }

  async function loadConfiguration() {
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = new URL("supabase-config.js", window.location.href).href;
      script.addEventListener("load", resolve, { once: true });
      script.addEventListener("error", () => reject(new Error("Không tải được tệp supabase-config.js.")), { once: true });
      document.head.append(script);
    });

    const config = window.AQUASMART_SUPABASE_CONFIG;
    if (!config || typeof config.url !== "string" || typeof config.anonKey !== "string" ||
        !config.url.trim() || !config.anonKey.trim()) {
      throw new Error("Hãy điền Supabase URL và publishable/anon key trong supabase-config.js.");
    }

    const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
    supabaseClient = createClient(config.url.trim(), config.anonKey.trim(), {
      auth: {
        storage: authStorage(),
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    });
  }

  function setRememberPreference() {
    const remember = document.getElementById("rememberMe")?.checked !== false;
    localStorage.setItem(REMEMBER_KEY, remember ? "true" : "false");
  }

  function selectForm(isRegister) {
    loginForm.hidden = isRegister;
    registerForm.hidden = !isRegister;
    loginSwitch.hidden = isRegister;
    registerSwitch.hidden = !isRegister;
    title.textContent = isRegister ? "Tạo tài khoản" : "Đăng nhập";
    message.textContent = "";
    message.classList.remove("error");
  }

  async function handleLogin(event) {
    event.preventDefault();
    const email = normalizeEmail(loginForm.elements.email.value);
    const password = loginForm.elements.password.value;
    if (!isValidEmail(email) || !password) {
      showMessage("Vui lòng nhập email hợp lệ và mật khẩu.");
      return;
    }
    const submitButton = loginForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = "Đang đăng nhập...";
    try {
      if (!await window.aquaAuthReady || !supabaseClient) {
        showMessage("Không thể kết nối máy chủ xác thực Supabase. Hãy kiểm tra mạng và tải lại trang.");
        return;
      }
      setRememberPreference();
      const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
      if (error) {
        const message = error.code === "invalid_credentials"
          ? "Email hoặc mật khẩu không chính xác."
          : `Không thể đăng nhập: ${error.message}`;
        throw new Error(message);
      }
      sessionStorage.removeItem(DEMO_SESSION);
      window.location.replace(new URL("index.html", window.location.href).href);
    } catch (error) {
      showMessage(error.message || "Không thể đăng nhập.");
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Đăng nhập";
    }
  }

  async function handleRegister(event) {
    event.preventDefault();
    const name = registerForm.elements.name.value.trim();
    const email = normalizeEmail(registerForm.elements.email.value);
    const password = registerForm.elements.password.value;
    const confirmPassword = registerForm.elements.confirmPassword.value;
    if (!name || !isValidEmail(email) || !password) {
      showMessage("Vui lòng điền tên, email hợp lệ và mật khẩu.");
      return;
    }
    if (password.length < 8) {
      showMessage("Mật khẩu cần có ít nhất 8 ký tự.");
      return;
    }
    if (password !== confirmPassword) {
      showMessage("Mật khẩu nhập lại không khớp.");
      return;
    }
    const submitButton = registerForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = "Đang tạo tài khoản...";
    try {
      if (!await window.aquaAuthReady || !supabaseClient) {
        showMessage("Không thể kết nối máy chủ xác thực Supabase. Hãy kiểm tra mạng và tải lại trang.");
        return;
      }
      setRememberPreference();
      const { data, error } = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
          data: { name, role: "viewer" },
          emailRedirectTo: new URL("auth.html", window.location.href).href
        }
      });
      if (error) {
        if (error.code === "user_already_exists") {
          throw new Error("Email này đã được đăng ký. Hãy đăng nhập.");
        }
        throw error;
      }
      if (!data.session) {
        selectForm(false);
        loginForm.elements.email.value = email;
        showMessage("Hãy kiểm tra hộp thư để xác nhận tài khoản, sau đó đăng nhập.", false);
        return;
      }
      sessionStorage.removeItem(DEMO_SESSION);
      showMessage("Tạo tài khoản thành công. Đang mở AquaSmart...", false);
      window.location.replace(new URL("index.html", window.location.href).href);
    } catch (error) {
      showMessage(error.message || "Không thể tạo tài khoản.");
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Tạo tài khoản";
    }
  }

  if (authPage) {
    const rememberCheckbox = document.getElementById("rememberMe");
    if (rememberCheckbox && localStorage.getItem(REMEMBER_KEY) === "false") {
      rememberCheckbox.checked = false;
    }
    loginTab.addEventListener("click", () => selectForm(false));
    registerTab.addEventListener("click", () => selectForm(true));
    loginForm.addEventListener("submit", handleLogin);
    registerForm.addEventListener("submit", handleRegister);
    document.querySelectorAll("[data-password-toggle]").forEach((button) => {
      button.addEventListener("click", () => {
        const input = button.parentElement.querySelector("input");
        const visible = input.type === "password";
        input.type = visible ? "text" : "password";
        button.classList.toggle("is-visible", visible);
        button.setAttribute("aria-label", visible ? "Ẩn mật khẩu" : "Hiện mật khẩu");
      });
    });
  }

  async function bootstrap() {
    try {
      const url = new URL(window.location.href);
      if (!authPage && url.searchParams.get("demo") === "1") {
        sessionStorage.setItem(DEMO_SESSION, "true");
        url.searchParams.delete("demo");
        history.replaceState(null, "", url);
      }
      demoMode = !authPage && sessionStorage.getItem(DEMO_SESSION) === "true";
      if (demoMode) {
        currentUser = { id: "local-demo", name: "Trang trại demo", email: "", role: "admin" };
        window.aquaAuth = { getCurrentUser, isAdmin, demoMode, updateCurrentUser, readAppData, saveAppDataBatch, replaceDemoData, resetDemoData };
        syncProfiles(currentUser);
        return true;
      }
      await loadConfiguration();
      const { data, error } = await supabaseClient.auth.getSession();
      if (error) throw error;
      const session = data.session;

      if (authPage) {
        if (session) {
          sessionStorage.removeItem(DEMO_SESSION);
          window.location.replace(new URL("index.html", window.location.href).href);
          return false;
        }
        return true;
      }

      if (!session) {
        window.location.replace(new URL("auth.html", window.location.href).href);
        return false;
      }

      currentUser = mapUser(session.user);
      window.aquaAuth = { getCurrentUser, isAdmin, demoMode, updateCurrentUser, readAppData, saveAppDataBatch, replaceDemoData, resetDemoData };
      await syncAppData();
      syncProfiles(currentUser);
      supabaseClient.auth.onAuthStateChange((_event, nextSession) => {
        const nextUser = mapUser(nextSession?.user);
        if (!nextUser || nextUser.id !== currentUser.id || nextUser.role !== currentUser.role) {
          window.location.replace(new URL(nextUser ? window.location.href : "auth.html", window.location.href).href);
          return;
        }
        currentUser = nextUser;
        syncProfiles(currentUser);
      });
      return true;
    } catch (error) {
      if (authPage) showMessage(error.message || "Không thể khởi động xác thực Supabase.");
      else showProtectedPageError(error);
      return false;
    }
  }

  window.aquaAuthReady = bootstrap();
})();
