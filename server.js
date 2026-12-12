
import express from "express";
import helmet from "helmet";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import rateLimit from "express-rate-limit";
import pg from "pg";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual
} from "node:crypto";
import { promisify } from "node:util";

dotenv.config();

const scrypt = promisify(scryptCallback);
const app = express();
const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const PgSession = connectPgSimple(session);

const required = [
  "DATABASE_URL",
  "SESSION_SECRET",
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD"
];

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing environment variable: ${key}`);
  }
}

if (process.env.SESSION_SECRET.length < 32) {
  throw new Error("SESSION_SECRET must be at least 32 characters.");
}

if (process.env.ADMIN_PASSWORD.length < 12) {
  throw new Error("ADMIN_PASSWORD must be at least 12 characters.");
}

/* DATABASE CONNECTION */

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 10
});

pool.on("error", error => {
  console.error("Unexpected database error:", error.message);
});

/* PASSWORD HASHING */

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = await scrypt(password, salt, 64);

  return `${salt}:${Buffer.from(derived).toString("hex")}`;
}

async function verifyPassword(password, stored) {
  if (!stored || !stored.includes(":")) return false;

  const [salt, hash] = stored.split(":");
  const expected = Buffer.from(hash, "hex");
  const actual = Buffer.from(await scrypt(password, salt, 64));

  return expected.length === actual.length &&
    timingSafeEqual(expected, actual);
}

/* DATABASE INITIALIZATION */

async function initializeDatabase() {
  await pool.query(`
    CREATE EXTENSION IF NOT EXISTS pgcrypto;

    CREATE TABLE IF NOT EXISTS public.app_users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'viewer'
        CHECK (role IN ('owner','viewer')),
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','approved','rejected','disabled')),
      must_change_password BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS public.activity_logs (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      user_id UUID REFERENCES public.app_users(id) ON DELETE SET NULL,
      event_type TEXT NOT NULL,
      details JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  // Convert existing delegated Admin accounts to Viewer.
  await pool.query(`
    ALTER TABLE public.app_users
    DROP CONSTRAINT IF EXISTS app_users_role_check;

    UPDATE public.app_users
    SET role = 'viewer',
        updated_at = now()
    WHERE role = 'admin';

    ALTER TABLE public.app_users
    ADD CONSTRAINT app_users_role_check
    CHECK (role IN ('owner', 'viewer'));
  `);

  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  const passwordHash = await hashPassword(process.env.ADMIN_PASSWORD);

  const existing = await pool.query(
    "SELECT id FROM public.app_users WHERE email = $1",
    [email]
  );

  if (existing.rowCount === 0) {
    await pool.query(
      `INSERT INTO public.app_users
       (full_name, email, password_hash, role, status)
       VALUES ($1, $2, $3, 'owner', 'approved')`,
      ["Main Admin", email, passwordHash]
    );

    console.log("Main Admin account created.");
  } else {
    await pool.query(
      `UPDATE public.app_users
       SET password_hash = $1,
           role = 'owner',
           status = 'approved',
           updated_at = now()
       WHERE email = $2`,
      [passwordHash, email]
    );

    console.log("Main Admin credentials synchronized.");
  }
}





/* MIDDLEWARE */

app.set("trust proxy", 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      scriptSrcAttr: ["'unsafe-inline'"]
    }
  }
}));

app.use(express.json({ limit: "1mb" }));

app.use(session({
  name: "balaji.sid",
  store: new PgSession({
    pool,
    tableName: "user_sessions",
    createTableIfMissing: true
  }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 8
  }
}));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false
});

/* HELPER FUNCTIONS */

async function logActivity(userId, eventType, details = {}) {
  await pool.query(
    `INSERT INTO public.activity_logs
     (user_id,event_type,details)
     VALUES ($1,$2,$3)`,
    [userId || null, eventType, JSON.stringify(details)]
  );
}

function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({
      message: "Please log in first."
    });
  }

  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.user ||
      !["owner", "admin"].includes(req.session.user.role)) {
    return res.status(403).json({
      message: "Administrator access required."
    });
  }

  next();
}

function requireOwner(req, res, next) {
  if (req.session.user?.role !== "owner") {
    return res.status(403).json({
      message: "Main Admin access required."
    });
  }

  next();
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.full_name,
    email: user.email,
    role: user.role,
    status: user.status,
    mustChangePassword: user.must_change_password
  };
}

/* HEALTH CHECK */

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    application: "BALAJI HUB"
  });
});

/* REGISTRATION */

app.post("/api/register", registerLimiter, async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 100 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      password.length < 10 ||
      password.length > 128
    ) {
      return res.status(400).json({
        message: "Enter valid details and a password of at least 10 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await hashPassword(password);

    const result = await pool.query(
      `INSERT INTO public.app_users
       (full_name,email,password_hash,role,status)
       VALUES ($1,$2,$3,'viewer','pending')
       RETURNING id`,
      [name.trim(), normalizedEmail, passwordHash]
    );

    await logActivity(
      result.rows[0].id,
      "registration_submitted"
    );

    res.status(201).json({
      message: "Registration submitted. Wait for administrator approval.",
      status: "pending"
    });

  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "An account with this email already exists."
      });
    }

    console.error("Registration error:", error.message);

    res.status(500).json({
      message: "Registration could not be completed."
    });
  }
});

/* LOGIN */

app.post("/api/login", loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        message: "Enter your email and password."
      });
    }

    const result = await pool.query(
      "SELECT * FROM public.app_users WHERE email = $1",
      [email.trim().toLowerCase()]
    );

    const user = result.rows[0];

    if (!user || !(await verifyPassword(password, user.password_hash))) {
      await logActivity(user?.id, "failed_login");

      return res.status(401).json({
        message: "Incorrect email or password."
      });
    }

    if (user.status !== "approved") {
      await logActivity(user.id, "login_blocked", {
        status: user.status
      });

      return res.status(403).json({
        message: "Account status: " + user.status,
        status: user.status
      });
    }

    await new Promise((resolve, reject) => {
      req.session.regenerate(error => {
        if (error) reject(error);
        else resolve();
      });
    });

    req.session.user = publicUser(user);

    await logActivity(user.id, "successful_login");

    res.json({
      message: "Login successful.",
      status: "approved",
      user: publicUser(user)
    });

  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      message: "Login could not be completed."
    });
  }
});

/* CURRENT ACCOUNT */

app.get("/api/me", requireLogin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id,full_name,email,role,status,must_change_password
       FROM public.app_users WHERE id = $1`,
      [req.session.user.id]
    );

    if (!result.rows[0] || result.rows[0].status !== "approved") {
      req.session.destroy(() => {});

      return res.status(403).json({
        message: "Account access is unavailable."
      });
    }

    req.session.user = publicUser(result.rows[0]);

    res.json({ user: req.session.user });

  } catch (error) {
    console.error("Account error:", error.message);

    res.status(500).json({
      message: "Could not load account."
    });
  }
});

/* LOGOUT */

app.post("/api/logout", requireLogin, async (req, res) => {
  try {
    await logActivity(req.session.user.id, "logout");

    req.session.destroy(error => {
      if (error) {
        return res.status(500).json({
          message: "Logout failed."
        });
      }

      res.clearCookie("balaji.sid", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
      });

      res.json({ message: "Logged out successfully." });
    });

  } catch (error) {
    console.error("Logout error:", error.message);

    res.status(500).json({
      message: "Logout failed."
    });
  }
});

/* ADMIN: VIEW USERS */

app.get("/api/admin/users", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id,full_name,email,role,status,created_at
       FROM public.app_users
       ORDER BY created_at DESC`
    );

    res.json({ users: result.rows });

  } catch (error) {
    res.status(500).json({
      message: "Could not load users."
    });
  }
});

/* ADMIN: CHANGE USER STATUS */

app.patch("/api/admin/users/:id/status", requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ["approved", "rejected", "disabled"];

    if (!allowed.includes(status)) {
      return res.status(400).json({
        message: "Invalid account status."
      });
    }

    const result = await pool.query(
      "SELECT id,role FROM public.app_users WHERE id = $1",
      [req.params.id]
    );

    const target = result.rows[0];

    if (!target) {
      return res.status(404).json({
        message: "Account not found."
      });
    }

    if (target.role === "owner") {
      return res.status(403).json({
        message: "The Main Admin account is protected."
      });
    }

    if (
      target.role === "admin" &&
      req.session.user.role !== "owner"
    ) {
      return res.status(403).json({
        message: "Only Main Admin can manage delegated admins."
      });
    }

    await pool.query(
      `UPDATE public.app_users
       SET status = $1,updated_at = now()
       WHERE id = $2`,
      [status, target.id]
    );

    await logActivity(req.session.user.id, "account_status_changed", {
      targetUserId: target.id,
      status
    });

    res.json({
      message: "Account status updated."
    });

  } catch (error) {
    res.status(500).json({
      message: "Account update failed."
    });
  }
});

/* OWNER: ROLE MANAGEMENT */

app.patch("/api/admin/users/:id/role", requireOwner, async (req, res) => {
  try {
    const { role } = req.body;

    if (!["admin", "viewer"].includes(role)) {
      return res.status(400).json({
        message: "Invalid role."
      });
    }

    const result = await pool.query(
      `UPDATE public.app_users
       SET role = $1,updated_at = now()
       WHERE id = $2 AND role <> 'owner'
       RETURNING id`,
      [role, req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Account not found or protected."
      });
    }

    await logActivity(req.session.user.id, "role_changed", {
      targetUserId: req.params.id,
      role
    });

    res.json({
      message: "Role updated."
    });

  } catch (error) {
    res.status(500).json({
      message: "Role update failed."
    });
  }
});

/* ADMIN: ACTIVITY HISTORY */

app.get("/api/admin/activity", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT l.id,l.event_type,l.details,l.created_at,
              u.full_name,u.email
       FROM public.activity_logs l
       LEFT JOIN public.app_users u ON u.id = l.user_id
       ORDER BY l.created_at DESC
       LIMIT 200`
    );

    res.json({ activities: result.rows });

  } catch (error) {
    res.status(500).json({
      message: "Could not load activity history."
    });
  }
});

/* SERVE FRONTEND */

app.get("/", (req, res) => {
  res.sendFile(path.join(ROOT_DIR, "index.html"));
});

app.get("/app.js", (req, res) => {
  res.sendFile(path.join(ROOT_DIR, "app.js"));
});

/* ERROR HANDLER */

app.use((error, req, res, next) => {
  console.error("Server error:", error.message);

  if (res.headersSent) return next(error);

  res.status(500).json({
    message: "An unexpected server error occurred."
  });
});

/* START SERVER */

async function startServer() {
  await initializeDatabase();

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BALAJI HUB running on port ${PORT}`);
  });
}

startServer().catch(error => {
  console.error("Server startup failed:", error);
  process.exit(1);
});
