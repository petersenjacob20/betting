import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import path from "node:path";

async function cleanupNextArtifacts() {
  const root = process.cwd();
  const targets = [".next/server/app/insights", ".next"];

  for (const target of targets) {
    const fullPath = path.join(root, target);
    try {
      await rm(fullPath, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 120,
      });
    } catch {
      // Ignore cleanup errors so startup can still proceed.
    }
  }
}

async function main() {
  await cleanupNextArtifacts();

  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [nextBin, "dev"], {
    stdio: "inherit",
    env: process.env,
  });

  child.on("exit", (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 0);
  });
}

main();
