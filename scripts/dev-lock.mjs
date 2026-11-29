#!/usr/bin/env node
/**
 * 개발 서버 중복 실행 방지.
 *
 * 같은 프로젝트에서 next dev 가 여러 개 뜨면 .next 폴더를 서로 덮어써
 * ENOENT(.next/server/.../page.js) 나 "missing required error components" 오류가 난다.
 *
 *   node scripts/dev-lock.mjs dev     잠금을 잡고 next dev 실행 (이미 실행 중이면 중단)
 *   node scripts/dev-lock.mjs check   실행 중인 dev 서버가 있으면 실패 (build 전에 사용)
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const lockPath = join(root, ".dev-server.lock");
const PORT = process.env.PORT || "3000";

function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === "EPERM"; // 존재하지만 권한 없음 → 살아 있음
  }
}

/** 살아 있는 잠금이면 그 정보를, 없거나 끊긴 잠금이면 null (끊긴 잠금은 정리) */
function readActiveLock() {
  if (!existsSync(lockPath)) return null;
  try {
    const lock = JSON.parse(readFileSync(lockPath, "utf8"));
    if (Number.isInteger(lock.pid) && isAlive(lock.pid)) return lock;
  } catch {
    // 깨진 잠금 파일 → 정리
  }
  rmSync(lockPath, { force: true });
  return null;
}

function failRunning(lock, action) {
  console.error(
    [
      "",
      `  ✖ 개발 서버가 이미 실행 중입니다 (PID ${lock.pid}, http://localhost:${lock.port}, ${lock.startedAt} 시작).`,
      `    ${action}`,
      "    - 기존 서버를 그대로 쓰려면 위 주소로 접속하세요.",
      "    - 다시 띄우려면 기존 서버가 떠 있는 터미널에서 Ctrl+C 로 끈 뒤 실행하세요.",
      "",
    ].join("\n"),
  );
  process.exit(1);
}

const mode = process.argv[2];

if (mode === "check") {
  const lock = readActiveLock();
  if (lock) failRunning(lock, "dev 서버가 켜진 상태로 build 하면 .next 폴더가 깨집니다.");
  process.exit(0);
}

if (mode !== "dev") {
  console.error("사용법: node scripts/dev-lock.mjs <dev|check>");
  process.exit(2);
}

const existing = readActiveLock();
if (existing) failRunning(existing, "같은 프로젝트에서 두 번째 서버를 띄우면 .next 폴더가 깨집니다.");

writeFileSync(lockPath, JSON.stringify({ pid: process.pid, port: PORT, startedAt: new Date().toLocaleString("ko-KR") }));

let cleaned = false;
function cleanup() {
  if (cleaned) return;
  cleaned = true;
  // 다른 프로세스가 잡은 잠금은 건드리지 않는다
  try {
    const lock = JSON.parse(readFileSync(lockPath, "utf8"));
    if (lock.pid === process.pid) rmSync(lockPath, { force: true });
  } catch {
    // 이미 없음
  }
}

const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");
// -p 를 명시하면 포트가 사용 중일 때 다른 포트로 몰래 넘어가지 않고 오류로 멈춘다
const child = spawn(process.execPath, [nextBin, "dev", "-p", PORT, ...process.argv.slice(3)], {
  cwd: root,
  stdio: "inherit",
});

child.on("exit", (code, signal) => {
  cleanup();
  process.exit(code ?? (signal ? 1 : 0));
});
process.on("exit", cleanup);
// Ctrl+C(SIGINT)는 콘솔이 자식(next)에게도 직접 보내므로 자식이 끝날 때까지 기다린다
process.on("SIGINT", () => {});
// 그 외 종료 신호는 자식에게 전달
for (const sig of ["SIGTERM", "SIGHUP"]) process.on(sig, () => child.kill(sig));
