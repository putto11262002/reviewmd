#!/usr/bin/env bun

import { existsSync } from "fs";
import { resolve } from "path";
import { spawn } from "child_process";
import { startServer } from "./server.ts";

const DEFAULT_PORT = 8083;

function openBrowser(url: string) {
  const platform = process.platform;
  let command: string;

  switch (platform) {
    case "darwin":
      command = "open";
      break;
    case "win32":
      command = "start";
      break;
    default:
      command = "xdg-open";
  }

  spawn(command, [url], { detached: true, stdio: "ignore" }).unref();
}

async function waitForEnterKey(url: string): Promise<void> {
  console.log("\n💡 Press Enter to open in browser, or Ctrl+C to stop");

  // Check if stdin is a TTY (terminal)
  if (!process.stdin.isTTY) {
    return;
  }

  if (typeof process.stdin.setRawMode === "function") {
    process.stdin.setRawMode(true);
  }

  process.stdin.resume();
  process.stdin.setEncoding("utf8");

  return new Promise((resolve) => {
    const onData = (key: string) => {
      // Enter key
      if (key === "\r" || key === "\n") {
        console.log("🌐 Opening browser...");
        openBrowser(url);
        cleanup();
      }
      // Ctrl+C
      if (key === "\u0003") {
        cleanup();
        process.exit();
      }
    };

    const cleanup = () => {
      process.stdin.removeListener("data", onData);
      if (typeof process.stdin.setRawMode === "function") {
        process.stdin.setRawMode(false);
      }
      process.stdin.pause();
    };

    process.stdin.on("data", onData);
  });
}

function printUsage() {
  console.log(`
reviewmd - Review markdown files with inline comments

Usage:
  reviewmd <path-to-markdown-file> [options]

Options:
  -p, --port <port>  Port to run the server on (default: ${DEFAULT_PORT})
  -h, --help         Show this help message

Examples:
  reviewmd README.md
  reviewmd ./docs/guide.md --port 3000
`);
}

function parseArgs(args: string[]): { filePath: string; port: number } | null {
  const filteredArgs = args.slice(2); // Remove 'bun' and script path

  if (filteredArgs.length === 0 || filteredArgs.includes("-h") || filteredArgs.includes("--help")) {
    printUsage();
    return null;
  }

  let filePath: string | null = null;
  let port = DEFAULT_PORT;

  for (let i = 0; i < filteredArgs.length; i++) {
    const arg = filteredArgs[i];

    if (arg === "-p" || arg === "--port") {
      const portArg = filteredArgs[++i];
      if (!portArg || isNaN(parseInt(portArg))) {
        console.error("Error: Invalid port number");
        return null;
      }
      port = parseInt(portArg);
    } else if (!arg.startsWith("-")) {
      filePath = arg;
    }
  }

  if (!filePath) {
    console.error("Error: No markdown file specified");
    printUsage();
    return null;
  }

  return { filePath, port };
}

async function main() {
  const parsed = parseArgs(process.argv);

  if (!parsed) {
    process.exit(1);
  }

  const { filePath, port: requestedPort } = parsed;
  const absolutePath = resolve(filePath);

  if (!existsSync(absolutePath)) {
    console.error(`Error: File not found: ${absolutePath}`);
    process.exit(1);
  }

  if (!absolutePath.endsWith(".md")) {
    console.error("Error: File must be a markdown file (.md)");
    process.exit(1);
  }

  console.log(`\n📄 Reviewing: ${absolutePath}`);
  console.log(`🔍 Finding available port starting from ${requestedPort}...`);

  const actualPort = await startServer(absolutePath, requestedPort);
  const url = `http://localhost:${actualPort}`;

  console.log(`\n✅ Server running at ${url}`);

  await waitForEnterKey(url);
}

main();
