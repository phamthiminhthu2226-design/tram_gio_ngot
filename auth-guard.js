(function () {
  const RETURN_TO_KEY = "tgn_redirect_after_login";
  const REASON_KEY = "tgn_auth_reason";

  function getCurrentUser() {
    try {
      const raw = localStorage.getItem("tgn_current_user");
      if (!raw) return null;
      const user = JSON.parse(raw);
      return user && (user.name || user.email || user.uid) ? user : null;
    } catch (_) {
      return null;
    }
  }

  function getAccountLabel() {
    const user = getCurrentUser();
    if (!user) return "Khách dùng thử";
    return (
      localStorage.getItem("tgn_user_name") ||
      localStorage.getItem("tgn_account_name") ||
      user.name ||
      user.email ||
      "Thành viên"
    );
  }

  function getAuthSession() {
    const user = getCurrentUser();
    const isLoggedIn = Boolean(user);
    return {
      isLoggedIn,
      label: isLoggedIn ? getAccountLabel() : "Khách dùng thử"
    };
  }

  function syncTopbarAuth() {
    const badge = document.getElementById("sessionBadge");
    const loginBtn = document.getElementById("loginBtn") || document.getElementById("loginLink");
    const logoutBtn = document.getElementById("logoutBtn");
    const { isLoggedIn, label } = getAuthSession();

    if (badge) badge.textContent = label;
    if (loginBtn) loginBtn.hidden = isLoggedIn;
    if (logoutBtn) logoutBtn.hidden = !isLoggedIn;
  }

  function setRedirectTarget(targetUrl, reason) {
    const fallback = window.location.pathname.split("/").pop() || "tiet_kiem.html";
    const nextPath = targetUrl || fallback;
    sessionStorage.setItem(RETURN_TO_KEY, nextPath);
    if (reason) sessionStorage.setItem(REASON_KEY, reason);
  }

  function consumeRedirectTarget(defaultUrl = "tiet_kiem.html") {
    const nextPath = sessionStorage.getItem(RETURN_TO_KEY) || defaultUrl;
    sessionStorage.removeItem(RETURN_TO_KEY);
    sessionStorage.removeItem(REASON_KEY);
    return nextPath;
  }

  function requireAuthOrRedirect(targetUrl, reason = "Bạn cần đăng nhập để sử dụng chức năng này.") {
    if (getCurrentUser()) return true;
    setRedirectTarget(targetUrl, reason);
    window.location.href = "login.html";
    return false;
  }

  function clearSessionAndGoLogin() {
    [
      "tgn_current_user",
      "tgn_user_name",
      "tgn_account_name",
      "tgn_user_mode",
      "tgn_demo_user"
    ].forEach((k) => localStorage.removeItem(k));

    sessionStorage.removeItem(RETURN_TO_KEY);
    sessionStorage.removeItem(REASON_KEY);

    if (typeof window.tgnSignOut === "function") {
      Promise.resolve(window.tgnSignOut())
        .catch(() => {})
        .finally(() => window.location.replace("login.html"));
      return;
    }
    window.location.replace("login.html");
  }

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-requires-auth='true']");
    if (!el) return;
    if (getCurrentUser()) return;
    e.preventDefault();
    const href = el.getAttribute("href") || el.dataset.target || "tiet_kiem.html";
    const reason = el.dataset.authReason || "Bạn cần đăng nhập để mở chức năng này.";
    requireAuthOrRedirect(href, reason);
  });

  window.TGNAuth = {
    getCurrentUser,
    getAccountLabel,
    getAuthSession,
    syncTopbarAuth,
    setRedirectTarget,
    consumeRedirectTarget,
    requireAuthOrRedirect,
    clearSessionAndGoLogin,
    REASON_KEY
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", syncTopbarAuth, { once: true });
  } else {
    syncTopbarAuth();
  }
  window.addEventListener("pageshow", syncTopbarAuth);
  window.addEventListener("storage", syncTopbarAuth);
})();