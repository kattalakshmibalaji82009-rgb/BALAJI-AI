
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { animate, inView } from "https://esm.sh/motion@12.23.24";

const SUPABASE_URL = "https://unqzpiyyaumrsiaytbmg.supabase.co/rest/v1/";
const SUPABASE_ANON_KEY = "sb_publishable_TP9xZUVFai-2c3dD2O3n7w_3PaXYdl5";

const configured =
  SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("YOUR_") &&
  !SUPABASE_ANON_KEY.includes("YOUR_");

const supabase = configured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const $ = id => document.getElementById(id);
let currentProfile = null;
let mode = "login";

const tools = [
  ["📄", "PDF Hub", "Merge, split, rotate and organize PDF files."],
  ["🖼️", "Image Tools", "Resize, crop and compress images."],
  ["🔤", "Text Tools", "Word count and text formatting."],
  ["▦", "QR Code Studio", "Create QR codes."],
  ["🧮", "Smart Calculator Hub", "Percentage, GST and unit calculations."],
  ["🎓", "Student Hub", "Notes, quizzes, timetable and flashcards."],
  ["📑", "Resume Builder", "Create professional resumes."],
  ["🧾", "Business Tools", "Invoices, receipts and expenses."],
  ["🗂️", "Personal File Manager", "Organize personal files."],
  ["🔐", "Password Tools", "Password strength checker."],
  ["💻", "Online Code Playground", "Write and preview code."],
  ["⌨️", "Typing Practice", "Practice typing."],
  ["⏱️", "Productivity Hub", "Tasks and daily planning."],
  ["🎨", "Designer Tools", "Palettes, gradients and CSS shadows."],
  ["🏷️", "Barcode & Label Studio", "Create printable labels."],
  ["📚", "Diploma Study Library", "Study resources by branch and semester."],
  ["🧩", "Template Studio", "Editable templates."],
  ["🔔", "Notification Center", "Platform announcements."],
  ["🛡️", "Account & Security Center", "Account and security information."]
];

// ---------------- ANIMATIONS ----------------

const reduceMotion =
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const ease = [0.22, 1, 0.36, 1];

const spring = {
  type: "spring",
  stiffness: 280,
  damping: 26,
  mass: 0.8
};

function setupReveal(root = document) {
  const elements = root.querySelectorAll(".reveal, .tool-card");

  elements.forEach((element, index) => {
    if (element.dataset.revealReady) return;
    element.dataset.revealReady = "true";

    if (reduceMotion) {
      element.style.opacity = "1";
      element.style.transform = "none";
      return;
    }

    inView(element, () => {
      animate(
        element,
        { opacity: [0, 1], y: [22, 0] },
        {
          duration: 0.7,
          delay: Math.min(index * 0.025, 0.2),
          ease
        }
      );
    }, { amount: "some", once: true });
  });
}

function setupMagneticButtons() {
  if (reduceMotion ||
      !window.matchMedia("(pointer: fine)").matches) return;

  document.querySelectorAll(".btn, .icon-btn").forEach(button => {
    if (button.dataset.magnetic) return;
    button.dataset.magnetic = "true";

    button.addEventListener("pointermove", event => {
      const rect = button.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;

      animate(button, { x: x * 0.1, y: y * 0.1 }, spring);
    });

    button.addEventListener("pointerleave", () => {
      animate(button, { x: 0, y: 0 }, spring);
    });
  });
}

function setupProgress() {
  const bar = $("scrollProgress");
  if (!bar) return;

  let scheduled = false;

  function update() {
    const max =
      document.documentElement.scrollHeight - window.innerHeight;

    const progress = max > 0 ? window.scrollY / max : 0;
    bar.style.transform =
      `scaleX(${Math.max(0, Math.min(1, progress))})`;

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

function changeView(callback) {
  if (!document.startViewTransition || reduceMotion) {
    callback();
    return;
  }

  document.startViewTransition(callback);
}

setupProgress();
setupReveal();
setupMagneticButtons();

// ---------------- THEME ----------------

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

// ---------------- MESSAGES ----------------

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

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// ---------------- LOGIN / REGISTER ----------------

function setMode(next) {
  mode = next;

  $("authTitle").textContent =
    mode === "login" ? "Welcome back." : "Create your account.";

  $("authSubtitle").textContent =
    mode === "login"
      ? "Log in to continue to your workspace."
      : "Create an account and request access.";

  $("nameField").classList.toggle("hidden", mode === "login");
  $("fullName").required = mode === "register";

  $("password").autocomplete =
    mode === "login" ? "current-password" : "new-password";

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

  $("authMessage").classList.add("hidden");
}

$("switchMode").addEventListener("click", event => {
  event.preventDefault();
  setMode(mode === "login" ? "register" : "login");
});

$("authForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!supabase) {
    showAuthMessage(
      "Please configure your Supabase URL and public key in app.js."
    );
    return;
  }

  const email = $("email").value.trim();
  const password = $("password").value;

  $("submitBtn").disabled = true;
  $("submitBtn").textContent = "Please wait...";

  try {
    if (mode === "register") {
      const fullName = $("fullName").value.trim();

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName }
        }
      });

      if (error) throw error;

      if (!data.session) {
        showAuthMessage(
          "Registration was received, but no session was created. Check that email confirmation is disabled in Supabase."
        );
        return;
      }

      // Account is created as pending by the database trigger.
      // Sign out immediately so the new user cannot use the session.
      await supabase.auth.signOut();

      showAuthMessage(
        "Registration successful! Your account is waiting for administrator approval. You can log in after approval."
      );

      setMode("login");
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
    showAuthMessage(error.message || "Unable to complete request.");
  } finally {
    $("submitBtn").disabled = false;

    $("submitBtn").innerHTML =
      mode === "login"
        ? 'Log in <span>→</span>'
        : 'Create account <span>→</span>';
  }
});

// ---------------- DASHBOARD ----------------

async function loadDashboard(user) {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id,email,full_name,role,status")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    await supabase.auth.signOut();
    throw new Error("Account profile not found.");
  }

  if (profile.status !== "approved") {
    await supabase.auth.signOut();

    throw new Error(
      profile.status === "pending"
        ? "Your account is waiting for administrator approval."
        : "Your account is not approved. Contact the administrator."
    );
  }

  currentProfile = profile;

  await supabase.from("login_activity").insert({
    user_id: user.id,
    event_type: "login_success",
    user_agent: navigator.userAgent
  });

  changeView(() => {
    $("authView").classList.add("hidden");
    $("appView").classList.remove("hidden");
    $("logoutBtn").classList.remove("hidden");
  });

  $("welcomeText").textContent =
    `Welcome, ${profile.full_name || profile.email}`;

  $("rolePill").textContent = profile.role.toUpperCase();
  $("roleStat").textContent = profile.role;
  $("statusStat").textContent = "Approved";

  const isAdmin = ["owner", "admin"].includes(profile.role);

  $("pendingPanel").classList.add("hidden");
  $("toolsSection").classList.remove("hidden");
  $("adminSection").classList.toggle("hidden", !isAdmin);

  renderTools();
  setupReveal($("appView"));

  if (isAdmin) {
    await loadAdminDashboard();
  }
}

// ---------------- TOOLS ----------------

function renderTools() {
  const query = $("searchTools").value.toLowerCase();
  const grid = $("toolGrid");

  grid.innerHTML = "";

  const filtered = tools.filter(tool =>
    `${tool[1]} ${tool[2]}`.toLowerCase().includes(query)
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

  setupReveal(grid);
}

$("searchTools").addEventListener("input", renderTools);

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
      The ${escapeHTML(name)} workspace is ready for its feature module.
    </p>
    <div class="message">
      This is currently a tool placeholder. Its actual processing features
      still need to be implemented.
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

// ---------------- ADMIN DASHBOARD ----------------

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
      </table></div>`
    : '<div class="empty">No login activity yet.</div>';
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
                  data-approve="${user.id}">Approve</button>
                <button class="btn secondary"
                  data-reject="${user.id}">Reject</button>
              </td>` : ""}
          </tr>
        `).join("")}
      </tbody>
    </table></div>
  `;
}

document.addEventListener("click", async event => {
  const approve = event.target.closest("[data-approve]");
  const reject = event.target.closest("[data-reject]");

  if (!approve && !reject) return;

  const button = approve || reject;
  const userId = button.dataset.approve || button.dataset.reject;
  const status = approve ? "approved" : "rejected";

  const { error } = await supabase
    .from("profiles")
    .update({ status })
    .eq("id", userId);

  if (error) {
    showToast(error.message);
  } else {
    showToast(`Account ${status}.`);
    await loadAdminDashboard();
  }
});

// ---------------- LOGOUT / SESSION ----------------

$("logoutBtn").addEventListener("click", async () => {
  if (supabase) await supabase.auth.signOut();

  currentProfile = null;

  changeView(() => {
    $("appView").classList.add("hidden");
    $("authView").classList.remove("hidden");
    $("logoutBtn").classList.add("hidden");
  });

  $("workspace").classList.add("hidden");
  $("email").value = "";
  $("password").value = "";

  setMode("login");
});

if (supabase) {
  const { data: { session } } = await supabase.auth.getSession();

  if (session?.user) {
    try {
      await loadDashboard(session.user);
    } catch (error) {
      showAuthMessage(error.message);
    }
  }

  supabase.auth.onAuthStateChange((_event, session) => {
    if (!session) {
      $("appView").classList.add("hidden");
      $("authView").classList.remove("hidden");
      $("logoutBtn").classList.add("hidden");
    }
  });
}
