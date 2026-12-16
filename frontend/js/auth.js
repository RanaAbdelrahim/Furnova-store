/* auth.js — Login & Register pages.
   The browser validates first (fast feedback), then sends the form to the API. The server validates again,
   hashes the password with bcryptjs and answers with an HttpOnly cookie, so no token is ever handled here. */
(function () {
  const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
  bindPasswordToggles();
  document.querySelectorAll("dialog [data-close]").forEach(b => b.addEventListener("click", () => b.closest("dialog").close()));

  /* Where to go after logging in: ?next=cart.html (only plain local pages are accepted), else by role. */
  function destination(user) {
    const next = new URLSearchParams(location.search).get("next");
    if (next && /^[\w-]+\.html([?#].*)?$/.test(next) && (next !== "admin.html" || user.role === "admin")) return next;
    return user.role === "admin" ? "admin.html" : "dashboard.html";
  }
  const busy = (btn, on, label) => { btn.disabled = on; btn.textContent = on ? "Please wait…" : label; };

  const login = document.getElementById("loginForm");
  if (login) {
    const saved = localStorage.getItem("fs_remember_email"); if (saved) { login.email.value = saved; login.remember.checked = true; }
    login.addEventListener("submit", async e => {
      e.preventDefault();
      const ok = validateForm(login, {
        email: v => v.trim() ? (emailOk(v) || "Enter a valid email address.") : "Email is required.",
        password: v => v ? true : "Password is required."
      });
      if (!ok) { toast("Please fix the highlighted fields", "error"); return; }
      const btn = login.querySelector("[type=submit]"); busy(btn, true);
      try {
        const { user } = await Api.auth.login({ email: login.email.value.trim(), password: login.password.value });
        if (login.remember.checked) localStorage.setItem("fs_remember_email", login.email.value.trim()); else localStorage.removeItem("fs_remember_email");
        Auth.setHint(user);
        toast("Welcome back! Redirecting…", "success"); setTimeout(() => location.href = destination(user), 700);
      } catch (err) {
        busy(btn, false, "Log in");
        // 401 = wrong email or password (the server deliberately does not say which one)
        if (!showFieldErrors(login, err.errors)) { if (err.status === 401) showFieldErrors(login, { password: err.message }); }
        toast(err.message, "error");
      }
    });
    const dlg = document.getElementById("forgotDialog");
    document.getElementById("forgotLink").addEventListener("click", e => { e.preventDefault(); document.getElementById("fEmail").value = login.email.value; dlg.showModal(); });
    document.getElementById("forgotForm").addEventListener("submit", e => {
      e.preventDefault();
      if (!validateForm(e.target, { fEmail: v => v.trim() ? (emailOk(v) || "Enter a valid email address.") : "Email is required." })) return;
      dlg.close(); toast("Password reset by email is not available in this version. Please contact support.", "error");
    });
  }

  const reg = document.getElementById("registerForm");
  if (reg) {
    document.getElementById("termsLink").addEventListener("click", e => { e.preventDefault(); document.getElementById("termsDialog").showModal(); });
    reg.addEventListener("submit", async e => {
      e.preventDefault();
      const ok = validateForm(reg, {
        fullName: v => v.trim().length >= 3 || "Enter your full name (at least 3 characters).",
        email: v => v.trim() ? (emailOk(v) || "Enter a valid email address.") : "Email is required.",
        phone: v => /^\+?[\d\s-]{8,15}$/.test(v.trim()) || "Enter a valid phone number (8–15 digits).",
        password: v => v ? (v.length >= 8 || "Password must be at least 8 characters.") : "Password is required.",
        confirm: (v, f) => v ? (v === f.password.value || "Passwords do not match.") : "Please confirm your password.",
        terms: v => v || "You must accept the Terms and Conditions."
      });
      if (!ok) { toast("Please fix the highlighted fields", "error"); return; }
      const btn = reg.querySelector("[type=submit]"); busy(btn, true);
      try {
        const { user } = await Api.auth.register({ fullName: reg.fullName.value.trim(), email: reg.email.value.trim(), phone: reg.phone.value.trim(), password: reg.password.value });
        Auth.setHint(user);
        toast("Account created! Redirecting to your dashboard…", "success"); setTimeout(() => location.href = destination(user), 1100);
      } catch (err) {
        busy(btn, false, "Create account");
        showFieldErrors(reg, err.errors); // e.g. "An account with this email already exists."
        toast(err.message, "error");
      }
    });
  }
})();
