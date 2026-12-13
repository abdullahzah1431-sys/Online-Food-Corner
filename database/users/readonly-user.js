// database/users/readonly-user.js - ACCESS CONTROL bonus (Feature 7)
// Creates a MongoDB user that can only READ the foodorder database.
// Run: npm run db:readonly-user   (from the backend folder)
// The password comes from READONLY_PASSWORD in backend/.env - it is never written in the code.
const { connectDB, client, DB_NAME } = require("../../backend/config/db");

async function createReadOnlyUser(password) {
  await client.db("admin").command({
    createUser: "reportViewer",
    pwd: password,
    roles: [{ role: "read", db: DB_NAME }],
  });
  console.log(`Created MongoDB user 'reportViewer' with role 'read' on '${DB_NAME}'`);
}

async function main() {
  try {
    const password = process.env.READONLY_PASSWORD;
    if (!password) throw new Error("READONLY_PASSWORD is missing in backend/.env");
    await connectDB();
    await createReadOnlyUser(password);
  } catch (err) {
    if (err.code === 51003) console.log("User 'reportViewer' already exists (read-only)");
    else { console.error("Could not create the user:", err.message); process.exitCode = 1; }
  } finally {
    await client.close();
  }
  console.log("Test in Compass: mongodb://reportViewer:<READONLY_PASSWORD>@localhost:27017/?authSource=admin");
  console.log("Reading works; inserting fails with 'not authorized' (when authorization is enabled).");
}

main();
