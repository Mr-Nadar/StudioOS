const mongoose = require("mongoose");

/** Escape user input before using it inside a RegExp. */
function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Case-insensitive "contains" regex built from untrusted input. */
function searchRegex(term) {
  return new RegExp(escapeRegExp(String(term).trim()), "i");
}

function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

/** Today as YYYY-MM-DD (dates are stored as strings across the app). */
function today() {
  return new Date().toISOString().split("T")[0];
}

function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split("T")[0];
}

/**
 * Wrap an async controller: turns thrown errors into JSON responses.
 * Mongoose validation / cast errors become 400s instead of 500s.
 */
function handle(fn) {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (err) {
      const status =
        err.status ||
        (err.name === "ValidationError" || err.name === "CastError" ? 400 : 500);
      if (status === 500) console.error(err);
      res.status(status).json({ success: false, error: err.message });
    }
  };
}

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

/** Copy only the listed keys that are present (not undefined) in `source`. */
function pick(source, keys) {
  const out = {};
  for (const k of keys) if (source[k] !== undefined) out[k] = source[k];
  return out;
}

module.exports = { escapeRegExp, searchRegex, isValidId, today, addDays, handle, httpError, pick };
