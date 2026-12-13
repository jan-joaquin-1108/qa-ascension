#!/usr/bin/env node
// Builds the app, serves the production build with `vite preview`, runs Cypress, then stops the server.
import { spawn, spawnSync } from "node:child_process";

const run = (cmd, args) => spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32" });

if (!process.argv.includes("--no-build")) {
  const b = run("npx", ["vite", "build"]);
  if (b.status !== 0) process.exit(b.status ?? 1);
}
const server = spawn("npx", ["vite", "preview", "--port", "4173", "--strictPort"], { stdio: "ignore", detached: true });
const stop = () => {
  try {
    process.kill(-server.pid);
  } catch {}
};
process.on("exit", stop);

let up = false;
for (let i = 0; i < 60 && !up; i++) {
  try {
    up = (await fetch("http://localhost:4173/")).ok;
  } catch {
    await new Promise((r) => setTimeout(r, 500));
  }
}
if (!up) {
  console.error("preview server did not start on :4173");
  process.exit(1);
}
const extra = process.argv.slice(2).filter((a) => a !== "--no-build");
const c = run("npx", ["cypress", "run", ...extra]);
stop();
process.exit(c.status ?? 1);
