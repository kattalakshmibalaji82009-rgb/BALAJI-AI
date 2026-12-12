import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { animate, inView } from "https://esm.sh/motion@12.23.24";

// ---------- SUPABASE CONFIGURATION ----------

const SUPABASE_URL = "https://unqzpiyyaumrsiaytbmg.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_TP9xZUVFai-2c3dD2O3n7w_3PaXYdl5";

const configured =
  SUPABASE_URL.startsWith("https://") &&
  SUPABASE_ANON_KEY.startsWith("sb_publishable_") &&
  !SUPABASE_ANON_KEY.includes("PASTE_");

const supabase = configured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const $ = id => document.getElementById(id);

let mode = "login";
let currentProfile = null;
let recoveryMode = false;

// ---------- TOOLS ----------

const tools = [
  ["📄", "PDF Hub", "Merge, split, rotate and organize PDF files."],
  ["🖼️", "Image Tools", "Resize, crop and compress images."],
  ["🔤", "Text Tools", "Word count, character count and text formatting."],
  ["▦", "QR Code Studio", "Create QR codes for text and links."],
  ["🧮", "Smart Calculator Hub", "Percentage, GST, unit and everyday calculations."],
  ["🎓", "Student Hub", "Notes, quizzes, timetable and flashcards."],
  ["📑", "Resume Builder", "Create a professional resume."],
  ["🧾", "Business Tools", "Invoices, receipts, quotations and expenses."],
  ["🗂️", "Personal File Manager", "Organize your personal workspace files."],
  ["🔐", "Password Tools", "Password strength checker and generator."],
  ["💻", "Online Code Playground", "Write and preview HTML, CSS and JavaScript."],
  ["⌨️", "Typing Practice", "Practice typing and measure your speed."],
  ["⏱️", "Productivity Hub", "Tasks, focus sessions and daily planning."],
  ["🎨", "Designer Tools", "Color palettes, gradients and CSS shadows."],
  ["🏷️", "Barcode & Label Studio", "Create printable labels and barcodes."],
  ["📚", "Diploma Study Library", "Study resources organized by branch and semester."],
  ["🧩", "Template Studio", "Use editable templates published by admins."],
  ["🔔", "Notification Center", "View platform announcements."],
  ["🛡️", "Account & Security Center", "Review your account and security information."]
];

// ---------- ANIMATIONS ----------

const reduceMotion =
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const ease = [0.22, 1, 0.36, 1];

const springSettings = {
  type: "spring",
  stiffness: 280,
  damping: 26,
  mass: 0.8
};

function setupRevealAnimations(root = document) {
  const elements = root.querySelectorAll(".reveal, .tool-card");

  if (reduceMotion) {
    elements.forEach(element => {
      element.style.opacity = "1";
      element.style.transform = "none";
    });
    return;
  }

  elements.forEach((element, index) => {
    if (element.dataset.revealReady) return;

    element.dataset.revealReady = "true";

    inView(element, () => {
      animate(
        element,
        { opacity: [0, 1], y: [22, 0] },
        {
          duration: 0.65,
          delay: Math.min(index * 0.025, 0.2),
          ease
        }
      );
    }, { amount: "some", once: true });
  });
}

function setupMagneticButtons() {
  if (reduceMotion || !window.matchMedia("(pointer: fine)").matches) {
    return;
  }

  document.querySelectorAll(".btn, .icon-btn").forEach(button => {
    if (button.dataset.magnetic) return;

    button.dataset.magnetic = "true";

    button.addEventListener("pointermove", event => {
      const rect = button.getBoundingClientRect();
      const dx = event.clientX - rect.left - rect.width / 2;
      const dy = event.clientY - rect.top - rect.height / 2;

      animate(button, {
        x: dx * 0.1,
        y: dy * 0.1
      }, springSettings);
    });

    button.addEventListener("pointerleave", () => {
      animate(button, { x: 0, y: 0 }, springSettings);
    });
  });
}

function setupScrollProgress() {
  const bar = $("scrollProgress");
  let scheduled = false;

  function update() {
    const maxScroll =
      document.documentElement.scrollHeight - window.innerHeight;

    const progress = maxScroll > 0
      ? window.scrollY / maxScroll
      : 0;

    bar.style.transform =
      `scaleX(${Math.min(1, Math.max(0, progress))})`;

    scheduled = false;
  }

  window.addEventListener("scroll", () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });

  update();
}

function switchView(callback) {
  if (!document.startViewTransition || reduceMotion) {
    callback();
    return;
  }

  document.startViewTransition(callback);
}

setupScrollProgress();
setupMagneticButtons();
setupRevealAnimations();

// ---------- THEME ----------

const savedTheme = localStorage.getItem("balaji-theme");

if (savedTheme) {
  document.documentElement.dataset.theme = savedTheme;
}

$("themeBtn").addEventListener("click", () => {
  const next =
    document.documentElement.dataset.theme === "light"
      ? "dark"
      : "light";

  document.documentElement.dataset.theme = next;
  localStorage.setItem("balaji-theme", next);
});

// ---------- MESSAGES ----------

function showToast(message) {
  $("toast").textContent = message;
  $("toast").classList.remove("hidden");

  setTimeout(() => {
    $("toast").classList.add("hidden");
  }, 3200);
}

function showAuthMessage(message) {
  $("authMessage").textContent = message;
  $("authMessage").classList.remove("hidden");
}

function hideAuthMessage() {
  $("authMessage").classList.add("hidden");
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// ---------- AUTH SCREEN MODE ----------

function setMode(nextMode) {
  mode = nextMode;
  recoveryMode = false;

  $("authForm").classList.remove("hidden");
  $("recoveryForm").classList.add("hidden");

  $("authTitle").textContent =
    mode === "login"
      ? "Welcome back."
      : "Create your account.";

  $("authSubtitle").textContent =
    mode === "login"
      ? "Log in to continue to your workspace."
      : "Register to request access to BALAJI HUB.";

  $("nameField").classList.toggle("hidden", mode === "login");
  $("fullName").required = mode === "register";

  $("password").autocomplete =
    mode === "login" ? "current-password" : "new-password";

  $("forgotRow").classList.toggle("hidden", mode !== "login");

  $("submitBtn").innerHTML =
    mode === "login"
      ? 'Log in <span>→</span>'
      : 'Create account <span>→</span>';

  $("switchText").textContent =
    mode === "login"
      ? "Don't have an account?"
      : "Already registered?";

  $("switchMode").textContent =
    mode === "login" ? "Create account" : "Log in";

  $("switchRow").classList.remove("hidden");
  $("authNote").classList.remove("hidden");
  hideAuthMessage();
}

$("switchMode").addEventListener("click", event => {
  event.preventDefault();

  setMode(mode === "login" ? "register" : "login");
});

// ---------- FORGOT PASSWORD ----------

$("forgotPasswordLink").addEventListener("click", async event => {
  event.preventDefault();

  if (!supabase) {
    showAuthMessage(
      "Supabase setup is incomplete. Check the URL and publishable key in app.js."
    );
    return;
  }

  const email = $("email").value.trim();

  if (!email) {
    showAuthMessage("Enter your registered email address first.");
    $("email").focus();
    return;
  }

  const button = $("forgotPasswordLink");
  button.textContent = "Sending...";
  button.style.pointerEvents = "none";

  try {
    const redirectTo =
      window.location.origin + window.location.pathname;

    const { error } = await supabase.auth.resetPasswordForEmail(
      email,
      { redirectTo }
    );

    if (error) throw error;

    showAuthMessage(
      "If this email is registered, a password reset link will be sent. Check your inbox."
    );
  } catch (error) {
    showAuthMessage(
      error.message || "Unable to send the password reset email."
    );
  } finally {
    button.textContent = "Forgot password?";
    button.style.pointerEvents = "";
  }
});

// ---------- PASSWORD RECOVERY CALLBACK ----------

function showRecoveryScreen() {
  recoveryMode = true;

  $("authForm").classList.add("hidden");
  $("recoveryForm").classList.remove("hidden");

  $("authTitle").textContent = "Choose a new password.";
  $("authSubtitle").textContent =
    "Enter and confirm your new password.";

  $("switchRow").classList.add("hidden");
  $("authNote").classList.add("hidden");
  $("forgotRow").classList.add("hidden");

  hideAuthMessage();
}

if (supabase) {
  supabase.auth.onAuthStateChange(event => {
    if (event === "PASSWORD_RECOVERY") {
      showRecoveryScreen();
    }
  });
}

// ---------- SAVE NEW PASSWORD ----------

$("recoveryForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!supabase) {
    showAuthMessage("Supabase is not configured.");
    return;
  }

  const password = $("newPassword").value;
  const confirmPassword = $("confirmNewPassword").value;

  if (password.length < 8) {
    showAuthMessage("Your new password must have at least 8 characters.");
    return;
  }

  if (password !== confirmPassword) {
    showAuthMessage("The passwords do not match.");
    return;
  }

  const button = $("updatePasswordBtn");
  button.disabled = true;
  button.textContent = "Updating...";

  try {
    const { error } = await supabase.auth.updateUser({
      password
    });

    if (error) throw error;

    await supabase.auth.signOut();

    $("newPassword").value = "";
    $("confirmNewPassword").value = "";

    setMode("login");
    showAuthMessage(
      "Password updated successfully. You can now log in with your new password."
    );
  } catch (error) {
    showAuthMessage(
      error.message || "Unable to update your password."
    );
  } finally {
    button.disabled = false;
    button.textContent = "Update password →";
  }
});

// ---------- LOGIN AND REGISTRATION ----------

$("authForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!supabase) {
    showAuthMessage(
      "Backend setup is incomplete. Check your Supabase URL and publishable key in app.js."
    );
    return;
  }

  const email = $("email").value.trim();
  const password = $("password").value;

  const submitButton = $("submitBtn");
  submitButton.disabled = true;
  submitButton.textContent = "Please wait...";

  try {
    if (mode === "register") {
      const fullName = $("fullName").value.trim();

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName
          }
        }
      });

      if (error) throw error;

      if (data.session) {
        await supabase.auth.signOut();
      }

      showAuthMessage(
        data.session
          ? "Registration received. Your account is waiting for administrator approval."
          : "Registration was received. Check your email if confirmation is enabled, then wait for administrator approval."
      );

    } else {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email,
          password
        });

      if (error) throw error;

      await loadDashboard(data.user);
    }

  } catch (error) {
    showAuthMessage(
      error.message || "Unable to complete the request."
    );
  } finally {
    submitButton.disabled = false;

    submitButton.innerHTML =
      mode === "login"
        ? 'Log in <span>→</span>'
        : 'Create account <span>→</span>';
  }
});

// ---------- DASHBOARD ----------

async function loadDashboard(user) {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id,email,full_name,role,status")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    await supabase.auth.signOut();

    throw new Error(
      "Your account profile is not ready. Contact the administrator."
    );
  }

  currentProfile = profile;

  // Record successful logins only. Never store passwords or tokens.
  const { error: activityError } = await supabase
    .from("login_activity")
    .insert({
      user_id: user.id,
      event_type: "login_success",
      user_agent: navigator.userAgent
    });

  if (activityError) {
    console.warn("Login activity could not be recorded:", activityError.message);
  }

  switchView(() => {
    $("authView").classList.add("hidden");
    $("appView").classList.remove("hidden");
    $("logoutBtn").classList.remove("hidden");
  });

  $("welcomeText").textContent =
    `Welcome, ${profile.full_name || profile.email}`;

  $("rolePill").textContent = profile.role.toUpperCase();
  $("roleStat").textContent = profile.role;
  $("statusStat").textContent = profile.status;

  const approved = profile.status === "approved";

  const isAdmin =
    ["owner", "admin"].includes(profile.role) && approved;

  $("pendingPanel").classList.toggle("hidden", approved);
  $("toolsSection").classList.toggle("hidden", !approved);
  $("adminSection").classList.toggle("hidden", !isAdmin);

  renderTools();
  setupRevealAnimations($("appView"));

  if (isAdmin) {
    await loadAdminDashboard();
  }
}

// ---------- TOOL CARDS ----------

function renderTools() {
  const search = $("searchTools").value.toLowerCase();
  const grid = $("toolGrid");

  grid.innerHTML = "";

  const filtered = tools.filter(tool =>
    `${tool[1]} ${tool[2]}`.toLowerCase().includes(search)
  );

  filtered.forEach(tool => {
    const card = document.createElement("article");
    card.className = "tool-card";

    card.innerHTML = `
      <div class="tool-icon">${tool[0]}</div>
      <h3>${escapeHTML(tool[1])}</h3>
      <p>${escapeHTML(tool[2])}</p>
      <span class="tool-open">OPEN WORKSPACE →</span>
    `;

    card.addEventListener("click", () => openTool(tool[1]));
    grid.appendChild(card);
  });

  if (!filtered.length) {
    grid.innerHTML =
      '<div class="empty">No matching tools found.</div>';
  }

  setupRevealAnimations(grid);
}

$("searchTools").addEventListener("input", renderTools);

// These are workspace placeholders; individual tool features
// still need their own implementation.
function openTool(name) {
  const workspace = $("workspace");

  workspace.classList.remove("hidden");

  workspace.innerHTML = `
    <div class="section-heading">
      <div>
        <div class="eyebrow">BALAJI HUB TOOL</div>
        <h2>${escapeHTML(name)}</h2>
      </div>
      <button class="btn secondary" id="closeWorkspace">Close</button>
    </div>
    <p class="muted">
      This workspace is reserved for the ${escapeHTML(name)} feature.
    </p>
    <div class="message">
      This tool's full processing features still need their own implementation.
    </div>
  `;

  $("closeWorkspace").addEventListener("click", () => {
    workspace.classList.add("hidden");
  });

  workspace.scrollIntoView({
    behavior: reduceMotion ? "auto" : "smooth",
    block: "start"
  });
}

// ---------- ADMIN DASHBOARD ----------

async function loadAdminDashboard() {
  const { data: users, error } = await supabase
    .from("profiles")
    .select("id,email,full_name,role,status,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    $("pendingUsers").textContent = error.message;
    return;
  }

  const pending = users.filter(user => user.status === "pending");

  $("pendingUsers").innerHTML = pending.length
    ? renderUserTable(pending, true)
    : '<div class="empty">No pending registrations.</div>';

  $("allUsers").innerHTML = renderUserTable(users, false);

  const { data: logs, error: logError } = await supabase
    .from("login_activity")
    .select("event_type,created_at,user_id")
    .order("created_at", { ascending: false })
    .limit(30);

  if (logError) {
    $("activity").textContent = logError.message;
    return;
  }

  const emailById = Object.fromEntries(
    users.map(user => [user.id, user.email])
  );

  $("activity").innerHTML = logs.length
    ? `
      <div style="overflow-x:auto">
        <table class="table">
          <thead>
            <tr><th>Account</th><th>Event</th><th>Time</th></tr>
          </thead>
          <tbody>
            ${logs.map(log => `
              <tr>
                <td>${escapeHTML(emailById[log.user_id] || "Unknown")}</td>
                <td>${escapeHTML(log.event_type)}</td>
                <td>${new Date(log.created_at).toLocaleString()}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `
    : '<div class="empty">No activity recorded yet.</div>';
}

function renderUserTable(users, showApproval) {
  return `
    <div style="overflow-x:auto">
      <table class="table">
        <thead>
          <tr>
            <th>Name / Email</th>
            <th>Role</th>
            <th>Status</th>
            ${showApproval ? "<th>Actions</th>" : ""}
          </tr>
        </thead>
        <tbody>
          ${users.map(user => `
            <tr>
              <td>
                ${escapeHTML(user.full_name || "—")}<br>
                <span class="muted">${escapeHTML(user.email)}</span>
              </td>
              <td>${escapeHTML(user.role)}</td>
              <td>${escapeHTML(user.status)}</td>
              ${showApproval ? `
                <td>
                  <button class="btn primary"
                          data-approve="${escapeHTML(user.id)}">
                    Approve
                  </button>
                  <button class="btn secondary"
                          data-reject="${escapeHTML(user.id)}">
                    Reject
                  </button>
                </td>
              ` : ""}
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

document.addEventListener("click", async event => {
  const approveButton = event.target.closest("[data-approve]");
  const rejectButton = event.target.closest("[data-reject]");

  if (!approveButton && !rejectButton) return;

  if (!currentProfile ||
      !["owner", "admin"].includes(currentProfile.role) ||
      currentProfile.status !== "approved") {
    showToast("You are not authorized to do that.");
    return;
  }

  const button = approveButton || rejectButton;
  const userId = button.dataset.approve || button.dataset.reject;
  const newStatus = approveButton ? "approved" : "rejected";

  const { error } = await supabase
    .from("profiles")
    .update({ status: newStatus })
    .eq("id", userId);

  if (error) {
    showToast(error.message);
  } else {
    showToast(`Account ${newStatus}.`);
    await loadAdminDashboard();
  }
});

// ---------- LOGOUT ----------

$("logoutBtn").addEventListener("click", async () => {
  if (supabase) {
    await supabase.auth.signOut();
  }

  currentProfile = null;

  switchView(() => {
    $("appView").classList.add("hidden");
    $("authView").classList.remove("hidden");
    $("logoutBtn").classList.add("hidden");
  });

  $("workspace").classList.add("hidden");
  $("email").value = "";
  $("password").value = "";

  setMode("login");
});

// ---------- RESTORE EXISTING SESSION ----------

if (supabase) {
  const {
    data: { session },
    error
  } = await supabase.auth.getSession();

  if (error) {
    showAuthMessage(error.message);
  } else if (session?.user) {
    try {
      await loadDashboard(session.user);
    } catch (error) {
      showAuthMessage(error.message);
    }
  }
} else {
  showAuthMessage(
    "Supabase setup is incomplete. Check the URL and publishable key in app.js."
  );
}

setupMagneticButtons();
