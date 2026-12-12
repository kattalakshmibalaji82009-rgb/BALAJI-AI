
"use strict";

/* BALAJI HUB - FRONTEND CONTROLLER */

const API_BASE = "";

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

let currentUser = null;

/* BACKGROUND THEMES */

function setBackground(name) {
  const background = document.getElementById("background");
  if (!background) return;

  background.className = "";

  if (name !== "default") {
    background.classList.add("bg-" + name);
  }

  document.querySelectorAll(".bg-option").forEach(button => {
    button.classList.remove("active");

    const selected = {
      "blue": "default",
      "silver": "silver",
      "neon": "neon",
      "ribbons": "ribbons",
      "topo": "topo",
      "ai grid": "ai"
    };

    if (selected[button.textContent.trim().toLowerCase()] === name) {
      button.classList.add("active");
    }
  });

  try {
    localStorage.setItem("balajiTheme", name);
  } catch (error) {
    console.warn("Theme preference could not be saved.");
  }
}

/* LOGIN / REGISTER SWITCHING */

function showLogin() {
  document.getElementById("register").classList.add("hidden");
  document.getElementById("login").classList.remove("hidden");
}

function showRegister() {
  document.getElementById("login").classList.add("hidden");
  document.getElementById("register").classList.remove("hidden");
}

/* API REQUEST */

async function requestAPI(endpoint, options = {}) {
  const response = await fetch(API_BASE + endpoint, {
    credentials: "include",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {})
    }
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(result.message || "Request failed.");
    error.status = response.status;
    error.data = result;
    throw error;
  }

  return result;
}

async function apiRequest(endpoint, data = {}) {
  return requestAPI(endpoint, {
    method: "POST",
    body: JSON.stringify(data)
  });
}

/* REGISTRATION */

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
    await apiRequest("/api/register", { name, email, password });

    alert("Registration submitted. Wait for Main Admin approval.");

    document.getElementById("regName").value = "";
    document.getElementById("regEmail").value = "";
    document.getElementById("regPassword").value = "";

    showLogin();
  } catch (error) {
    alert(error.message);
  }
}

/* LOGIN */

async function login() {
  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;

  if (!email || !password) {
    alert("Enter your email and password.");
    return;
  }

  try {
    const result = await apiRequest("/api/login", { email, password });

    if (result.user && result.status === "approved") {
      openDashboard(result.user);
      return;
    }

    alert("Your account is not approved yet.");
  } catch (error) {
    const status = error.data?.status;

    if (status === "pending") {
      alert("Your registration is waiting for Main Admin approval.");
    } else if (status === "rejected") {
      alert("Your registration was rejected. Contact the Main Admin.");
    } else if (status === "disabled") {
      alert("Your account is disabled. Contact the Main Admin.");
    } else {
      alert(error.message);
    }
  }
}

/* DASHBOARD TOOLS */

 function renderTools() {
  const container = document.getElementById("tools");
  if (!container) return;

  container.replaceChildren();

  tools.forEach((tool, index) => {
    const card = document.createElement("div");
    card.className = "tool";
    card.style.animationDelay = (index * 35) + "ms";
    card.style.cursor = "pointer";

    const emoji = document.createElement("span");
    emoji.className = "emoji";
    emoji.textContent = tool[0];

    const heading = document.createElement("h3");
    heading.textContent = tool[1];

    card.append(emoji, heading);

    card.addEventListener("click", () => {
      if (tool[1] === "PDF Hub") {
        openPDFHub();
      } else {
        alert(tool[1] + " is not available yet. We will build it next.");
      }
    });

    container.appendChild(card);
  });
}


/* OPEN DASHBOARD */

function openDashboard(user) {
  currentUser = user;

  document.getElementById("auth").classList.add("hidden");
  document.getElementById("dashboard").classList.remove("hidden");

  document.getElementById("welcome").textContent =
    "Welcome, " + user.name + "!";

  const adminPanel = document.getElementById("adminPanel");

  if (user.role === "owner") {
    adminPanel.classList.remove("hidden");
    loadAdminUsers();
  } else {
    adminPanel.classList.add("hidden");
  }

  renderTools();
}

/* MAIN ADMIN: LOAD VIEWERS */

async function loadAdminUsers() {
  if (currentUser?.role !== "owner") {
    alert("Main Admin access required.");
    return;
  }

  const message = document.getElementById("adminMessage");
  const container = document.getElementById("adminUsers");

  message.textContent = "Loading users...";
  container.replaceChildren();

  try {
    const result = await requestAPI("/api/admin/users");

    const users = Array.isArray(result)
      ? result
      : (result.users || []);

    if (!users.length) {
      message.textContent = "No registered users found.";
      return;
    }

    message.textContent = "Registered accounts: " + users.length;

    users.forEach(user => {
      const card = document.createElement("div");
      card.className = "user-card";

      const name = document.createElement("strong");
      name.textContent = user.name || "Unnamed user";

      const email = document.createElement("p");
      email.textContent = user.email || "";

      const role = document.createElement("p");
      role.textContent = "Role: " + (user.role || "viewer");

      const status = document.createElement("p");
      status.textContent = "Status: " + (user.status || "unknown");

      card.append(name, email, role, status);

      if (user.role !== "owner") {
        const actions = document.createElement("div");
        actions.className = "user-actions";

        if (user.status !== "approved") {
          actions.appendChild(
            makeUserButton("Approve", user.id, "approved")
          );
        }

        if (user.status !== "rejected") {
          actions.appendChild(
            makeUserButton("Reject", user.id, "rejected", true)
          );
        }

        if (user.status !== "disabled") {
          actions.appendChild(
            makeUserButton("Disable", user.id, "disabled", true)
          );
        }

        card.appendChild(actions);
      } else {
        const protectedText = document.createElement("p");
        protectedText.textContent = "Main Admin account";
        card.appendChild(protectedText);
      }

      container.appendChild(card);
    });
  } catch (error) {
    message.textContent = "Could not load users: " + error.message;
  }
}

/* CREATE USER ACTION BUTTON */

function makeUserButton(label, userId, status, danger = false) {
  const button = document.createElement("button");

  button.textContent = label;

  if (danger) {
    button.classList.add("reject");
  }

  button.addEventListener("click", () => {
    updateUserStatus(userId, status, button);
  });

  return button;
}

/* MAIN ADMIN: UPDATE VIEWER STATUS */

async function updateUserStatus(userId, status, button) {
  if (currentUser?.role !== "owner") {
    alert("Main Admin access required.");
    return;
  }

  const confirmed = confirm("Change this account status to " + status + "?");
  if (!confirmed) return;

  button.disabled = true;

  try {
    await requestAPI(
      "/api/admin/users/" + encodeURIComponent(userId) + "/status",
      {
        method: "PATCH",
        body: JSON.stringify({ status })
      }
    );

    alert("Account status updated.");
    await loadAdminUsers();
  } catch (error) {
    button.disabled = false;
    alert("Could not update account: " + error.message);
  }
}

/* LOGOUT */

async function logout() {
  try {
    await apiRequest("/api/logout");
  } catch (error) {
    console.warn("Logout request failed.", error);
  }

  currentUser = null;

  document.getElementById("dashboard").classList.add("hidden");
  document.getElementById("adminPanel").classList.add("hidden");
  document.getElementById("auth").classList.remove("hidden");

  document.getElementById("loginPassword").value = "";

  showLogin();
}

/* DARK / LIGHT MODE */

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

/* INITIALIZATION */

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
/* =================================
   PDF HUB FUNCTIONS
================================= */

let currentPdfUrl = null;
let mergedPdfBytes = null;
let mergedPdfUrl = null;

function openPDFHub() {
  document.getElementById("pdfHub").classList.remove("hidden");
  document.getElementById("pdfHub").scrollIntoView({
    behavior: "smooth"
  });
}

function closePDFHub() {
  document.getElementById("pdfHub").classList.add("hidden");

  const viewer = document.getElementById("pdfViewer");
  viewer.src = "about:blank";
  viewer.classList.add("hidden");

  if (currentPdfUrl) {
    URL.revokeObjectURL(currentPdfUrl);
    currentPdfUrl = null;
  }
}

function pdfStatus(message) {
  document.getElementById("pdfStatus").textContent = message;
}

function checkPdfLibrary() {
  if (!window.PDFLib) {
    throw new Error("PDF library did not load. Check your internet connection or script settings.");
  }
}

function downloadPDF(bytes, filename) {
  const blob = new Blob([bytes], {
    type: "application/pdf"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function getPdfDocument(file) {
  checkPdfLibrary();

  if (!file || file.type !== "application/pdf") {
    throw new Error("Please select a valid PDF file.");
  }

  const bytes = await file.arrayBuffer();
  return PDFLib.PDFDocument.load(bytes);
}

/* VIEW PDF */

async function viewPDF() {
  try {
    const file = document.getElementById("viewPdfFile").files[0];

    if (!file) {
      throw new Error("Choose a PDF file first.");
    }

    if (file.type !== "application/pdf") {
      throw new Error("Please select a valid PDF file.");
    }

    if (currentPdfUrl) {
      URL.revokeObjectURL(currentPdfUrl);
    }

    currentPdfUrl = URL.createObjectURL(file);

    const viewer = document.getElementById("pdfViewer");
    viewer.src = currentPdfUrl;
    viewer.classList.remove("hidden");

    pdfStatus("PDF opened. Use the viewer controls to read it.");
  } catch (error) {
    pdfStatus(error.message);
  }
}

/* MERGE PDFS */
function previewMergedPDF() {
  if (!mergedPdfUrl) {
    pdfStatus("Please merge PDFs first.");
    return;
  }

  const viewer = document.getElementById("pdfViewer");
  viewer.src = mergedPdfUrl;
  viewer.classList.remove("hidden");

  viewer.scrollIntoView({ behavior: "smooth" });
}

function downloadMergedPDF() {
  if (!mergedPdfBytes) {
    pdfStatus("Please merge PDFs first.");
    return;
  }

  downloadPDF(mergedPdfBytes, "merged-document.pdf");
}

async function mergePDFs() {
  try {
    checkPdfLibrary();

    const files = Array.from(
      document.getElementById("mergePdfFiles").files
    );

    if (files.length < 2) {
      throw new Error("Select at least two PDF files.");
    }

    const merged = await PDFLib.PDFDocument.create();

    for (const file of files) {
      pdfStatus("Adding " + file.name + "...");

      const source = await getPdfDocument(file);
      const pages = await merged.copyPages(
        source,
        source.getPageIndices()
      );

      pages.forEach(page => merged.addPage(page));
    }

    mergedPdfBytes = await merged.save();

if (mergedPdfUrl) {
  URL.revokeObjectURL(mergedPdfUrl);
}

mergedPdfUrl = URL.createObjectURL(
  new Blob([mergedPdfBytes], { type: "application/pdf" })
);

document.getElementById("pdfResult").classList.remove("hidden");

pdfStatus("PDF merged successfully! Preview or download it.");
  } catch (error) {
    pdfStatus("Merge failed: " + error.message);
  }
}

/* PARSE PAGE NUMBERS */

function parsePageNumbers(value, totalPages) {
  const pages = new Set();

  const parts = value.split(",").map(item => item.trim());

  for (const part of parts) {
    if (!part) continue;

    if (part.includes("-")) {
      const range = part.split("-");

      if (range.length !== 2) {
        throw new Error("Invalid page range.");
      }

      const start = Number(range[0]);
      const end = Number(range[1]);

      if (
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        start < 1 ||
        end > totalPages ||
        start > end
      ) {
        throw new Error("Check your page range.");
      }

      for (let page = start; page <= end; page++) {
        pages.add(page - 1);
      }
    } else {
      const page = Number(part);

      if (
        !Number.isInteger(page) ||
        page < 1 ||
        page > totalPages
      ) {
        throw new Error("Page number is outside the PDF.");
      }

      pages.add(page - 1);
    }
  }

  if (!pages.size) {
    throw new Error("Enter the page numbers to extract.");
  }

  return Array.from(pages).sort((a, b) => a - b);
}

/* SPLIT PDF */

async function splitPDF() {
  try {
    const file = document.getElementById("splitPdfFile").files[0];
    const pageText = document.getElementById("splitPages").value.trim();

    if (!file) {
      throw new Error("Choose a PDF file.");
    }

    if (!pageText) {
      throw new Error("Enter the page numbers.");
    }

    const source = await getPdfDocument(file);
    const pageNumbers = parsePageNumbers(
      pageText,
      source.getPageCount()
    );

    const output = await PDFLib.PDFDocument.create();

    const copiedPages = await output.copyPages(
      source,
      pageNumbers
    );

    copiedPages.forEach(page => output.addPage(page));

    const bytes = await output.save();

    downloadPDF(bytes, "split-document.pdf");

    pdfStatus("Selected pages exported successfully.");
  } catch (error) {
    pdfStatus("Split failed: " + error.message);
  }
}

/* ROTATE PDF */

async function rotatePDF() {
  try {
    const file = document.getElementById("rotatePdfFile").files[0];
    const degrees = Number(
      document.getElementById("rotateDegrees").value
    );

    if (!file) {
      throw new Error("Choose a PDF file.");
    }

    if (
      !Number.isInteger(degrees) ||
      degrees % 90 !== 0
    ) {
      throw new Error("Enter a rotation of 90, 180, 270, or 360 degrees.");
    }

    const pdf = await getPdfDocument(file);
    const pages = pdf.getPages();

    pages.forEach(page => {
      const current = page.getRotation().angle;
      page.setRotation(
        PDFLib.degrees((current + degrees) % 360)
      );
    });

    const bytes = await pdf.save();

    downloadPDF(bytes, "rotated-document.pdf");

    pdfStatus("PDF pages rotated successfully.");
  } catch (error) {
    pdfStatus("Rotation failed: " + error.message);
  }
}

/* HTML BUTTON FUNCTIONS */

window.setBackground = setBackground;
window.showLogin = showLogin;
window.showRegister = showRegister;
window.login = login;
window.register = register;
window.logout = logout;
window.toggleTheme = toggleTheme;
window.loadAdminUsers = loadAdminUsers;

window.openPDFHub = openPDFHub;
window.closePDFHub = closePDFHub;
window.viewPDF = viewPDF;
window.mergePDFs = mergePDFs;
window.splitPDF = splitPDF;
window.rotatePDF = rotatePDF;
window.previewMergedPDF = previewMergedPDF;
window.downloadMergedPDF = downloadMergedPDF;
