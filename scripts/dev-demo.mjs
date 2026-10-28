// Runs the app against a temporary in-memory MongoDB, so you can try it without Atlas.
// All data is lost when you stop it. Usage: npm run dev:demo
import { spawn } from "node:child_process";
import { MongoMemoryServer } from "mongodb-memory-server";

console.log("Starting in-memory MongoDB (first run downloads the MongoDB binary)…");
const mongo = await MongoMemoryServer.create();
console.log("In-memory MongoDB ready. Data will NOT be saved after you stop this.");

const child = spawn("npx", ["next", "dev", ...process.argv.slice(2)], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, MONGODB_URI: mongo.getUri(), MONGODB_DB: "calorie_tracker_demo" },
});

const stop = async () => {
  child.kill();
  await mongo.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
child.on("exit", async (code) => {
  await mongo.stop();
  process.exit(code ?? 0);
});
