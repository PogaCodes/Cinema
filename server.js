require("dotenv").config();
const path = require("node:path");
const crypto = require("node:crypto");
const express = require("express");
const session = require("express-session");
const PgSession = require("connect-pg-simple")(session);
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { OAuth2Client } = require("google-auth-library");

const required = ["DATABASE_URL", "SESSION_SECRET", "ADMIN_USERNAME", "ADMIN_PASSWORD"];
for (const key of required) {
  if (!process.env[key]) {
    console.error("Missing required environment variable: " + key);
    process.exit(1);
  }
}
if (process.env.ADMIN_PASSWORD.length < 12) {
  console.error("ADMIN_PASSWORD must be at least 12 characters.");
  process.exit(1);
}

const app = express();
const production = process.env.NODE_ENV === "production";
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: production ? { rejectUnauthorized: false } : undefined,
  max: 10
});
const googleClientId = process.env.GOOGLE_CLIENT_ID || "";
const googleClient = googleClientId ? new OAuth2Client(googleClientId) : null;
const HALLS = [1, 2];
const SEATS = Array.from({ length: 5 }, (_, row) =>
  Array.from({ length: 8 }, (_, col) => String.fromCharCode(65 + row) + (col + 1))
).flat();

if (production) app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "1mb" }));
app.use((req, res, next) => {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && req.headers.origin) {
    try {
      if (new URL(req.headers.origin).host !== req.headers.host) {
        return res.status(403).json({ error: "Cross-origin request blocked." });
      }
    } catch {
      return res.status(403).json({ error: "Invalid request origin." });
    }
  }
  next();
});
app.use(session({
  name: "poga.sid",
  store: new PgSession({ pool, tableName: "poga_sessions", createTableIfMissing: true }),
  secret: process.env.SESSION_SECRET,
  proxy: production,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: production,
    sameSite: "lax",
    path: "/",
    maxAge: 8 * 60 * 60 * 1000
  }
}));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many sign-in attempts. Try again later." }
});
const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: "draft-7",
  legacyHeaders: false
});

function customerOnly(req, res, next) {
  if (!req.session?.user) return res.status(401).json({ error: "Please sign in first." });
  next();
}
function adminOnly(req, res, next) {
  if (!req.session?.admin) return res.status(401).json({ error: "Administrator sign-in required." });
  next();
}
function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ""));
}
function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  const [y, m, d] = value.split("-").map(Number);
  const check = new Date(Date.UTC(y, m - 1, d));
  return check.getUTCFullYear() === y && check.getUTCMonth() === m - 1 && check.getUTCDate() === d;
}
function makeSession(req, res, kind, user, status = 200) {
  req.session.regenerate((error) => {
    if (error) return res.status(500).json({ error: "Could not start a session." });
    req.session[kind] = user;
    req.session.save((saveError) => {
      if (saveError) return res.status(500).json({ error: "Could not save your session." });
      res.status(status).json({ ok: true, [kind]: user });
    });
  });
}
function publicMovie(row) {
  return {
    id: row.id,
    title: row.title,
    genre: row.genre,
    duration: row.duration,
    age: row.age,
    year: row.year,
    poster: row.poster_url,
    emoji: row.emoji,
    description: row.description,
    status: row.status,
    screenings: row.screenings || [],
    active: row.active !== false
  };
}
async function createSeats(screeningId, client = pool) {
  for (const seat of SEATS) {
    await client.query(
      "INSERT INTO pc_seats(screening_id,seat_code) VALUES($1,$2) ON CONFLICT DO NOTHING",
      [screeningId, seat]
    );
  }
}
async function initDatabase() {
  const statements = [
    "CREATE TABLE IF NOT EXISTS pc_admins (id UUID PRIMARY KEY, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())",
    "CREATE TABLE IF NOT EXISTS pc_customers (id UUID PRIMARY KEY, full_name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password_hash TEXT, google_sub TEXT UNIQUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())",
    "CREATE TABLE IF NOT EXISTS pc_movies (id UUID PRIMARY KEY, title TEXT NOT NULL, genre TEXT NOT NULL DEFAULT 'Other', duration INTEGER NOT NULL CHECK(duration BETWEEN 1 AND 500), age TEXT NOT NULL DEFAULT 'All ages', year INTEGER NOT NULL, poster_url TEXT NOT NULL DEFAULT '', emoji TEXT NOT NULL DEFAULT '🎬', description TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'now_showing' CHECK(status IN ('now_showing','coming_soon')), active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())",
    "CREATE TABLE IF NOT EXISTS pc_screenings (id UUID PRIMARY KEY, movie_id UUID NOT NULL REFERENCES pc_movies(id) ON DELETE RESTRICT, show_date DATE NOT NULL, show_time TIME NOT NULL, starts_at TIMESTAMPTZ NOT NULL, hall INTEGER NOT NULL CHECK(hall IN (1,2)), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(show_date,show_time,hall))",
    "CREATE TABLE IF NOT EXISTS pc_bookings (id UUID PRIMARY KEY, booking_code TEXT NOT NULL UNIQUE, screening_id UUID NOT NULL REFERENCES pc_screenings(id) ON DELETE RESTRICT, user_id UUID NOT NULL REFERENCES pc_customers(id) ON DELETE RESTRICT, customer_name TEXT NOT NULL, customer_email TEXT NOT NULL, seats TEXT[] NOT NULL, status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed','cancelled')), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), cancelled_at TIMESTAMPTZ)",
    "CREATE TABLE IF NOT EXISTS pc_seats (screening_id UUID NOT NULL REFERENCES pc_screenings(id) ON DELETE CASCADE, seat_code TEXT NOT NULL, booking_id UUID REFERENCES pc_bookings(id) ON DELETE SET NULL, PRIMARY KEY(screening_id,seat_code))",
    "CREATE INDEX IF NOT EXISTS pc_screenings_start_idx ON pc_screenings(starts_at)",
    "CREATE INDEX IF NOT EXISTS pc_bookings_user_idx ON pc_bookings(user_id,created_at DESC)",
    "CREATE INDEX IF NOT EXISTS pc_bookings_screening_idx ON pc_bookings(screening_id)"
  ];
  for (const sql of statements) await pool.query(sql);

  const adminHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
  await pool.query(
    "INSERT INTO pc_admins(id,username,password_hash) VALUES($1,$2,$3) ON CONFLICT(username) DO NOTHING",
    [crypto.randomUUID(), process.env.ADMIN_USERNAME.trim(), adminHash]
  );

  const count = await pool.query("SELECT COUNT(*)::int AS count FROM pc_movies");
  if (count.rows[0].count === 0) {
    const demos = [
      ["The Midnight Garden", "Fantasy", 112, "12+", 2026, "🌙", "A hidden garden appears only after midnight. One curious visitor discovers that every flower keeps a secret.", "now_showing"],
      ["Orbit: The Lost Signal", "Adventure", 104, "7+", 2026, "🚀", "A young crew follows a mysterious signal beyond the edge of their known universe.", "now_showing"],
      ["The Little Big Mystery", "Comedy", 91, "All ages", 2027, "🕵️", "A tiny detective, a very large mystery, and one unexpectedly clever cat.", "coming_soon"]
    ];
    for (let index = 0; index < demos.length; index++) {
      const item = demos[index];
      const id = crypto.randomUUID();
      await pool.query(
        "INSERT INTO pc_movies(id,title,genre,duration,age,year,emoji,description,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
        [id, ...item]
      );
      if (item[7] === "now_showing") {
        const seedTime = index === 0 ? "17:00" : "19:30";
        const seedHall = index === 0 ? 1 : 2;
        await pool.query(
          "INSERT INTO pc_screenings(id,movie_id,show_date,show_time,starts_at,hall) VALUES($1,$2,CURRENT_DATE+2,$3::time,((CURRENT_DATE+2)+$3::time) AT TIME ZONE 'Europe/Riga',$4) ON CONFLICT DO NOTHING",
          [crypto.randomUUID(), id, seedTime, seedHall]
        );
        const screening = await pool.query("SELECT id FROM pc_screenings WHERE movie_id=$1 ORDER BY created_at DESC LIMIT 1", [id]);
        if (screening.rowCount) await createSeats(screening.rows[0].id);
      }
    }
  }

  const screenings = await pool.query("SELECT id FROM pc_screenings");
  for (const row of screenings.rows) await createSeats(row.id);
}

app.get("/api/config", (req, res) => {
  res.json({ googleClientId, halls: HALLS, seatRows: 5, seatsPerRow: 8, cancellationMinutes: 60 });
});
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, service: "Poga Cinema" });
  } catch {
    res.status(503).json({ ok: false });
  }
});
app.get("/api/movies", async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT m.*, COALESCE((SELECT json_agg(json_build_object('id',s.id,'date',to_char(s.show_date,'YYYY-MM-DD'),'time',to_char(s.show_time,'HH24:MI'),'hall',s.hall) ORDER BY s.starts_at) FROM pc_screenings s WHERE s.movie_id=m.id AND s.starts_at>NOW()),'[]'::json) AS screenings FROM pc_movies m WHERE m.active=TRUE ORDER BY CASE m.status WHEN 'now_showing' THEN 0 ELSE 1 END,m.created_at DESC"
    );
    res.json({
      movies: result.rows.map(publicMovie),
      categories: [...new Set(result.rows.map((row) => row.genre).filter(Boolean))].sort()
    });
  } catch (error) { next(error); }
});

app.post("/api/account/register", loginLimiter, async (req, res, next) => {
  const name = String(req.body?.name || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  if (name.length < 2 || name.length > 70 || !validEmail(email) || password.length < 8 || password.length > 100) {
    return res.status(400).json({ error: "Enter a valid name, email and a password of at least 8 characters." });
  }
  try {
    const hash = await bcrypt.hash(password, 12);
    const id = crypto.randomUUID();
    await pool.query(
      "INSERT INTO pc_customers(id,full_name,email,password_hash) VALUES($1,$2,$3,$4)",
      [id, name, email, hash]
    );
    makeSession(req, res, "user", { id, name, email }, 201);
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ error: "An account with this email already exists." });
    next(error);
  }
});
app.post("/api/account/login", loginLimiter, async (req, res, next) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const found = await pool.query("SELECT id,full_name,email,password_hash FROM pc_customers WHERE email=$1", [email]);
    if (!found.rowCount || !found.rows[0].password_hash || !await bcrypt.compare(String(req.body?.password || ""), found.rows[0].password_hash)) {
      return res.status(401).json({ error: "Incorrect email or password." });
    }
    const row = found.rows[0];
    makeSession(req, res, "user", { id: row.id, name: row.full_name, email: row.email });
  } catch (error) { next(error); }
});
app.post("/api/account/google", loginLimiter, async (req, res, next) => {
  if (!googleClient) return res.status(503).json({ error: "Google sign-in has not been configured yet." });
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: String(req.body?.credential || ""), audience: googleClientId });
    const payload = ticket.getPayload();
    if (!payload?.email || !payload.email_verified || !payload.sub) {
      return res.status(401).json({ error: "Google did not provide a verified email address." });
    }
    const email = payload.email.toLowerCase();
    const found = await pool.query("SELECT id,full_name,email,google_sub FROM pc_customers WHERE email=$1 OR google_sub=$2 LIMIT 1", [email, payload.sub]);
    let user;
    if (found.rowCount) {
      const row = found.rows[0];
      if (row.google_sub && row.google_sub !== payload.sub) return res.status(409).json({ error: "This account is linked to another Google account." });
      const name = row.full_name || payload.name || email.split("@")[0];
      await pool.query("UPDATE pc_customers SET google_sub=$1 WHERE id=$2", [payload.sub, row.id]);
      user = { id: row.id, name, email: row.email };
    } else {
      const id = crypto.randomUUID();
      const name = String(payload.name || email.split("@")[0]).slice(0, 70);
      await pool.query("INSERT INTO pc_customers(id,full_name,email,google_sub) VALUES($1,$2,$3,$4)", [id, name, email, payload.sub]);
      user = { id, name, email };
    }
    makeSession(req, res, "user", user);
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ error: "That Google account is already linked." });
    next(error);
  }
});
app.get("/api/account/me", customerOnly, async (req, res, next) => {
  try {
    const result = await pool.query("SELECT id,full_name,email FROM pc_customers WHERE id=$1", [req.session.user.id]);
    if (!result.rowCount) return res.status(401).json({ error: "Account not found." });
    const row = result.rows[0];
    req.session.user = { id: row.id, name: row.full_name, email: row.email };
    res.json({ user: req.session.user });
  } catch (error) { next(error); }
});
app.post("/api/account/logout", customerOnly, (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie("poga.sid");
    res.json({ ok: true });
  });
});
app.get("/api/account/bookings", customerOnly, async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT b.booking_code,b.seats,b.status,b.created_at,b.cancelled_at,to_char(s.show_date,'YYYY-MM-DD') AS show_date,to_char(s.show_time,'HH24:MI') AS show_time,s.starts_at,s.hall,m.title AS movie_title FROM pc_bookings b JOIN pc_screenings s ON s.id=b.screening_id JOIN pc_movies m ON m.id=s.movie_id WHERE b.user_id=$1 ORDER BY b.created_at DESC",
      [req.session.user.id]
    );
    res.json({ bookings: result.rows.map((row) => ({
      code: row.booking_code, seats: row.seats, status: row.status, createdAt: row.created_at,
      cancelledAt: row.cancelled_at, date: row.show_date, time: row.show_time, startsAt: row.starts_at,
      hall: row.hall, movie: row.movie_title
    })) });
  } catch (error) { next(error); }
});
app.get("/api/screenings/:id/seats", async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT x.seat_code,(x.booking_id IS NOT NULL) AS occupied FROM pc_seats x JOIN pc_screenings s ON s.id=x.screening_id JOIN pc_movies m ON m.id=s.movie_id WHERE x.screening_id=$1 AND m.active=TRUE ORDER BY x.seat_code",
      [req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ error: "Screening not found." });
    res.json({ seats: result.rows, capacity: SEATS.length });
  } catch (error) { next(error); }
});
app.post("/api/bookings", customerOnly, bookingLimiter, async (req, res, next) => {
  const screeningId = String(req.body?.screeningId || "");
  const selectedSeats = Array.isArray(req.body?.seats) ? req.body.seats : [];
  if (!screeningId || selectedSeats.length < 1 || selectedSeats.length > 7 ||
      new Set(selectedSeats).size !== selectedSeats.length ||
      selectedSeats.some((seat) => !SEATS.includes(seat))) {
    return res.status(400).json({ error: "Choose between 1 and 7 different available seats." });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const screening = await client.query(
      "SELECT id,starts_at FROM pc_screenings WHERE id=$1 AND starts_at>NOW() FOR UPDATE",
      [screeningId]
    );
    if (!screening.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Screening not found or it has already started." });
    }
    const locked = await client.query(
      "SELECT seat_code FROM pc_seats WHERE screening_id=$1 AND seat_code=ANY($2::text[]) AND booking_id IS NULL FOR UPDATE SKIP LOCKED",
      [screeningId, selectedSeats]
    );
    if (locked.rowCount !== selectedSeats.length) {
      await client.query("ROLLBACK");
      return res.status(409).json({ error: "One or more selected seats have just been booked. Refresh the seat map." });
    }
    const user = req.session.user;
    const id = crypto.randomUUID();
    const code = "POGA-" + crypto.randomBytes(5).toString("hex").toUpperCase();
    await client.query(
      "INSERT INTO pc_bookings(id,booking_code,screening_id,user_id,customer_name,customer_email,seats) VALUES($1,$2,$3,$4,$5,$6,$7)",
      [id, code, screeningId, user.id, user.name, user.email, selectedSeats]
    );
    const updated = await client.query(
      "UPDATE pc_seats SET booking_id=$1 WHERE screening_id=$2 AND seat_code=ANY($3::text[]) AND booking_id IS NULL",
      [id, screeningId, selectedSeats]
    );
    if (updated.rowCount !== selectedSeats.length) throw new Error("Seat reservation changed during confirmation.");
    await client.query("COMMIT");
    res.status(201).json({ booking: { code, screeningId, seats: selectedSeats, status: "confirmed", name: user.name, email: user.email } });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    next(error);
  } finally { client.release(); }
});

async function cancelBooking(code, userId = null, isAdmin = false) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      "SELECT b.id,b.status,b.user_id,s.starts_at FROM pc_bookings b JOIN pc_screenings s ON s.id=b.screening_id WHERE upper(b.booking_code)=upper($1) FOR UPDATE OF b",
      [code]
    );
    if (!result.rowCount || (!isAdmin && result.rows[0].user_id !== userId)) {
      await client.query("ROLLBACK");
      return { status: 404, error: "Booking not found." };
    }
    const booking = result.rows[0];
    if (booking.status !== "confirmed") {
      await client.query("ROLLBACK");
      return { status: 409, error: "This booking is already cancelled." };
    }
    const minutesLeft = (new Date(booking.starts_at).getTime() - Date.now()) / 60000;
    if (!isAdmin && minutesLeft < 60) {
      await client.query("ROLLBACK");
      return { status: 403, error: "Bookings can only be cancelled at least 1 hour before the movie." };
    }
    await client.query("UPDATE pc_seats SET booking_id=NULL WHERE booking_id=$1", [booking.id]);
    await client.query("UPDATE pc_bookings SET status='cancelled',cancelled_at=NOW() WHERE id=$1", [booking.id]);
    await client.query("COMMIT");
    return { status: 200, ok: true };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally { client.release(); }
}
app.post("/api/account/bookings/:code/cancel", customerOnly, async (req, res, next) => {
  try {
    const result = await cancelBooking(req.params.code, req.session.user.id, false);
    res.status(result.status).json(result);
  } catch (error) { next(error); }
});

app.post("/api/admin/login", loginLimiter, async (req, res, next) => {
  try {
    const username = String(req.body?.username || "").trim();
    const result = await pool.query("SELECT id,username,password_hash FROM pc_admins WHERE username=$1", [username]);
    if (!result.rowCount || !await bcrypt.compare(String(req.body?.password || ""), result.rows[0].password_hash)) {
      return res.status(401).json({ error: "Incorrect administrator username or password." });
    }
    makeSession(req, res, "admin", { id: result.rows[0].id, username: result.rows[0].username });
  } catch (error) { next(error); }
});
app.get("/api/admin/me", (req, res) => req.session?.admin ? res.json({ admin: req.session.admin }) : res.status(401).json({ error: "Not signed in." }));
app.post("/api/admin/logout", adminOnly, (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie("poga.sid");
    res.json({ ok: true });
  });
});
app.get("/api/admin/movies", adminOnly, async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT m.*,COALESCE((SELECT json_agg(json_build_object('id',s.id,'date',to_char(s.show_date,'YYYY-MM-DD'),'time',to_char(s.show_time,'HH24:MI'),'hall',s.hall) ORDER BY s.starts_at) FROM pc_screenings s WHERE s.movie_id=m.id AND s.starts_at>NOW()),'[]'::json) AS screenings FROM pc_movies m ORDER BY m.created_at DESC"
    );
    res.json({ movies: result.rows.map(publicMovie) });
  } catch (error) { next(error); }
});
function validMovie(movie) {
  const title = String(movie?.title || "").trim();
  const description = String(movie?.description || "").trim();
  const duration = Number(movie?.duration);
  const year = Number(movie?.year);
  const status = String(movie?.status || "now_showing");
  const poster = String(movie?.poster || "").trim();
  const genre = String(movie?.genre || "Other").trim();
  if (!title || title.length > 100 || description.length > 1500 ||
      !Number.isInteger(duration) || duration < 1 || duration > 500 ||
      !Number.isInteger(year) || year < 1900 || year > 2100 ||
      !["now_showing", "coming_soon"].includes(status) || genre.length < 1 || genre.length > 40 ||
      poster.length > 2048 || (poster && !/^https:\/\/[^ ]+$/i.test(poster))) return null;
  return { title, description, duration, year, status, poster, genre, age: String(movie.age || "All ages").slice(0, 12), emoji: String(movie.emoji || "🎬").slice(0, 8) };
}
app.post("/api/admin/movies", adminOnly, async (req, res, next) => {
  const movie = validMovie(req.body);
  if (!movie) return res.status(400).json({ error: "Check the movie details. Poster links must use HTTPS." });
  try {
    const id = crypto.randomUUID();
    await pool.query(
      "INSERT INTO pc_movies(id,title,genre,duration,age,year,poster_url,emoji,description,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
      [id, movie.title, movie.genre, movie.duration, movie.age, movie.year, movie.poster, movie.emoji, movie.description, movie.status]
    );
    res.status(201).json({ id });
  } catch (error) { next(error); }
});
app.put("/api/admin/movies/:id", adminOnly, async (req, res, next) => {
  const movie = validMovie(req.body);
  if (!movie) return res.status(400).json({ error: "Check the movie details. Poster links must use HTTPS." });
  try {
    const result = await pool.query(
      "UPDATE pc_movies SET title=$2,genre=$3,duration=$4,age=$5,year=$6,poster_url=$7,emoji=$8,description=$9,status=$10 WHERE id=$1 AND active=TRUE RETURNING id",
      [req.params.id, movie.title, movie.genre, movie.duration, movie.age, movie.year, movie.poster, movie.emoji, movie.description, movie.status]
    );
    if (!result.rowCount) return res.status(404).json({ error: "Movie not found." });
    res.json({ ok: true });
  } catch (error) { next(error); }
});
app.delete("/api/admin/movies/:id", adminOnly, async (req, res, next) => {
  try {
    const result = await pool.query("UPDATE pc_movies SET active=FALSE WHERE id=$1 AND active=TRUE RETURNING id", [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: "Movie not found." });
    res.json({ ok: true });
  } catch (error) { next(error); }
});
app.post("/api/admin/screenings", adminOnly, async (req, res, next) => {
  const movieId = String(req.body?.movieId || "");
  const date = String(req.body?.date || "");
  const time = String(req.body?.time || "");
  const hall = Number(req.body?.hall);
  if (!movieId || !validDate(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !HALLS.includes(hall)) {
    return res.status(400).json({ error: "Choose a valid movie, date, time and hall." });
  }
  try {
    const future = await pool.query(
      "SELECT (($1::date+$2::time) AT TIME ZONE 'Europe/Riga')>NOW() AS yes",
      [date, time]
    );
    if (!future.rows[0].yes) return res.status(400).json({ error: "Showtime must be in the future." });
    const id = crypto.randomUUID();
    const result = await pool.query(
      "INSERT INTO pc_screenings(id,movie_id,show_date,show_time,starts_at,hall) VALUES($1,$2,$3::date,$4::time,($3::date+$4::time) AT TIME ZONE 'Europe/Riga',$5) ON CONFLICT(show_date,show_time,hall) DO NOTHING RETURNING id",
      [id, movieId, date, time, hall]
    );
    if (!result.rowCount) return res.status(409).json({ error: "That hall already has a screening at this time." });
    await createSeats(id);
    res.status(201).json({ id });
  } catch (error) {
    if (error.code === "23503") return res.status(404).json({ error: "Movie not found." });
    next(error);
  }
});
app.delete("/api/admin/screenings/:id", adminOnly, async (req, res, next) => {
  try {
    const existing = await pool.query("SELECT 1 FROM pc_bookings WHERE screening_id=$1 LIMIT 1", [req.params.id]);
    if (existing.rowCount) return res.status(409).json({ error: "A screening with booking history cannot be deleted." });
    const result = await pool.query("DELETE FROM pc_screenings WHERE id=$1 RETURNING id", [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: "Screening not found." });
    res.json({ ok: true });
  } catch (error) { next(error); }
});
app.get("/api/admin/bookings", adminOnly, async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT b.booking_code,b.customer_name,b.customer_email,b.seats,b.status,b.created_at,to_char(s.show_date,'YYYY-MM-DD') AS show_date,to_char(s.show_time,'HH24:MI') AS show_time,s.hall,m.title AS movie_title FROM pc_bookings b JOIN pc_screenings s ON s.id=b.screening_id JOIN pc_movies m ON m.id=s.movie_id ORDER BY b.created_at DESC"
    );
    res.json({ bookings: result.rows.map((row) => ({
      code: row.booking_code, name: row.customer_name, email: row.customer_email, seats: row.seats,
      status: row.status, createdAt: row.created_at, date: row.show_date, time: row.show_time,
      hall: row.hall, movie: row.movie_title
    })) });
  } catch (error) { next(error); }
});
app.post("/api/admin/bookings/:code/cancel", adminOnly, async (req, res, next) => {
  try {
    const result = await cancelBooking(req.params.code, null, true);
    res.status(result.status).json(result);
  } catch (error) { next(error); }
});

app.use(express.static(path.join(__dirname), { dotfiles: "ignore", index: "index.html" }));
app.get("*", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? error.status : 500;
  res.status(status).json({ error: status < 500 || !production ? error.message : "An unexpected server error occurred." });
});

const port = Number(process.env.PORT || 3000);
initDatabase()
  .then(() => app.listen(port, () => console.log("Poga Cinema running on port " + port)))
  .catch((error) => {
    console.error("Database initialisation failed:", error);
    process.exit(1);
  });
process.on("SIGTERM", async () => {
  await pool.end();
  process.exit(0);
});
