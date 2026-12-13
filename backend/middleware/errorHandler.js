// middleware/errorHandler.js - turns errors into clear JSON messages instead of crashing.

// Translate common MongoDB errors into messages a user can understand
function dbErrorMessage(err) {
  if (err.code === 121) return "Rejected by $jsonSchema validator (invalid data)";
  if (err.code === 11000) return "Email already exists (unique index)";
  if (err.name === "BSONError") return "Invalid id";
  return err.message;
}

function notFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Last safety net: any error that reaches here gets a clear response
function errorHandler(err, req, res, next) {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body is not valid JSON" });
  }
  console.error("Unexpected error:", err.message);
  res.status(500).json({ error: "Something went wrong on the server" });
}

module.exports = { dbErrorMessage, notFound, errorHandler };
