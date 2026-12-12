
"use strict";

/* =================================
   BALAJI HUB - FRONTEND CONTROLLER
================================= */

/* Backend URL will be added after deployment */
const API_BASE = "https://balaji-ai-vcs3.onrender.com";

/* =================================
   TOOL DIRECTORY
================================= */

const tools = [
  ["📄", "PDF Hub"],
  ["🖼️", "Image Tools"],
  ["📝", "Text Tools"],
  ["📱", "QR Code Studio"],
  ["🧮", "Calculator Hub"],
  ["🎓", "Student Hub"],
  ["📃", "Resume Builder"],
  ["💼", "Business Tools"],
  ["📁", "File Manager"],
  ["🔐", "Password Tools"],
  ["💻", "Code Playground"],
  ["⌨️", "Typing Practice"],
  ["⏱️", "Productivity Hub"],
  ["🎨", "Designer Tools"],
  ["🏷️", "Barcode Studio"],
  ["📚", "Study Library"],
  ["🧩", "Template Studio"],
  ["🔔", "Notifications"],
  ["⚙️", "Account Security"]
];

/* =================================
   BACKGROUND THEMES
================================= */

function setBackground(name) {
  const background = document.getElementById("background");

  if (!background) return;

  background.className = "";

  if (name !== "default") {
    background.classList.add("bg-" + name);
  }

  document.querySelectorAll(".bg-option").forEach(button => {
    button.classList.remove("active");

    const theme = button.textContent.trim().toLowerCase();

    const selected = {
      blue: "default",
      silver: "silver",
      neon: "neon",
      ribbons: "ribbons",
      topo: "topo",
      "ai grid": "ai"
    };

    if (selected[theme] === name) {
      button.classList.add("active");
    }
  });

  try {
    localStorage.setItem("balajiTheme", name);
  } catch (error) {
    console.warn("Theme preference could not be saved.");
  }
}

/* =================================
   LOGIN / REGISTER PAGE SWITCHING
================================= */

function showLogin() {
  document.getElementById("register").classList.add("hidden");
  document.getElementById("login").classList.remove("hidden");
}

function showRegister() {
  document.getElementById("login").classList.add("hidden");
  document.getElementById("register").classList.remove("hidden");
}

/* =================================
   BACKEND CONNECTION
================================= */

async function apiRequest(endpoint, data = {}) {
  if (API_BASE === "YOUR_BACKEND_URL") {
    throw new Error("Backend is not connected yet. We'll configure it in a later step.");
  }

  const response = await fetch(API_BASE + endpoint, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(data)
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || "Request failed.");
  }

  return result;
}

/* =================================
   REGISTRATION
================================= */

async function register() {
  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim().toLowerCase();
  const password = document.getElementById("regPassword").value;

  if (!name || !email || !password) {
    alert("Please fill in all fields.");
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    alert("Please enter a valid email address.");
    return;
  }

  if (password.length < 10) {
    alert("Please use a password with at least 10 characters.");
    return;
  }

  try {
    await apiRequest("/api/register", {
      name,
      email,
      password
    });

    alert("Registration submitted! Your account will be reviewed by an administrator.");

    document.getElementById("regName").value = "";
    document.getElementById("regEmail").value = "";
    document.getElementById("regPassword").value = "";

    showLogin();

  } catch (error) {
    alert(error.message);
  }
}

/* =================================
   LOGIN
================================= */

async function login() {
  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;

  if (!email || !password) {
    alert("Enter your email and password.");
    return;
  }

  try {
    const result = await apiRequest("/api/login", {
      email,
      password
    });

    if (result.status === "pending") {
      alert("Your registration is waiting for administrator approval.");
      return;
    }

    if (result.status === "rejected") {
      alert("Your registration was rejected. Contact the administrator.");
      return;
    }

    if (result.status === "disabled") {
      alert("Your account is disabled. Contact the administrator.");
      return;
    }

    if (!result.user || result.status !== "approved") {
      alert("Your account is not approved yet.");
      return;
    }

    openDashboard(result.user.name);

  } catch (error) {
    alert(error.message);
  }
}

/* =================================
   DASHBOARD
================================= */

function renderTools() {
  const container = document.getElementById("tools");

  if (!container) return;

  container.innerHTML = "";

  tools.forEach((tool, index) => {
    const card = document.createElement("div");
    card.className = "tool";
    card.style.animationDelay = (index * 35) + "ms";

    const emoji = document.createElement("span");
    emoji.className = "emoji";
    emoji.textContent = tool[0];

    const heading = document.createElement("h3");
    heading.textContent = tool[1];

    card.append(emoji, heading);
    container.appendChild(card);
  });
}

function openDashboard(name) {
  document.getElementById("auth").classList.add("hidden");
  document.getElementById("dashboard").classList.remove("hidden");

  document.getElementById("welcome").textContent =
    "Welcome, " + name + "!";

  renderTools();
}

/* =================================
   LOGOUT
================================= */

async function logout() {
  try {
    if (API_BASE !== "YOUR_BACKEND_URL") {
      await fetch(API_BASE + "/api/logout", {
        method: "POST",
        credentials: "include"
      });
    }
  } catch (error) {
    console.warn("Logout request failed.", error);
  }

  document.getElementById("dashboard").classList.add("hidden");
  document.getElementById("auth").classList.remove("hidden");

  document.getElementById("loginPassword").value = "";

  showLogin();
}

/* =================================
   DARK / LIGHT MODE
================================= */

function toggleTheme() {
  document.body.classList.toggle("light");

  try {
    localStorage.setItem(
      "balajiLightMode",
      document.body.classList.contains("light") ? "on" : "off"
    );
  } catch (error) {
    console.warn("Theme preference could not be saved.");
  }
}

/* =================================
   INITIALIZATION
================================= */

document.addEventListener("DOMContentLoaded", () => {
  renderTools();

  try {
    const savedTheme = localStorage.getItem("balajiTheme");

    if (savedTheme) {
      setBackground(savedTheme);
    }

    if (localStorage.getItem("balajiLightMode") === "on") {
      document.body.classList.add("light");
    }
  } catch (error) {
    console.warn("Preferences could not be loaded.");
  }
});

/* Make HTML button functions accessible */

window.setBackground = setBackground;
window.showLogin = showLogin;
window.showRegister = showRegister;
window.login = login;
window.register = register;
window.logout = logout;
window.toggleTheme = toggleTheme;
