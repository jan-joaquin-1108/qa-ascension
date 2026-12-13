#!/usr/bin/env node
// Restore, verify and update-check the pinned ISTQB reference documents.
// Source of truth: references/istqb/manifest.json. PDFs are not committed (see .gitignore).
//
// Commands:
//   restore         Download missing or corrupted documents; verify all against pinned SHA-256. (default)
//   verify          Offline: check every local file against its pinned SHA-256. No network.
//   check-updates   Look at the official pages for new, changed or removed documents. Writes nothing.
//   pin             Maintainer only: download documents that have no pinned SHA-256 yet and record
//                   filename, URLs, size, date and SHA-256 in the manifest.
//                   `pin --repin <key>` re-pins one document after a reviewed source change.
//
// Exit codes: 0 = all good, 1 = problems found (missing, corrupt, changed, unavailable), 2 = usage error.

import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REF_DIR = path.join(ROOT, "references", "istqb");
const MANIFEST = path.join(REF_DIR, "manifest.json");
const QUARANTINE = path.join(REF_DIR, ".quarantine");
const OFFICIAL_HOSTS = new Set(["istqb.org", "www.istqb.org"]);
const UA = "qa-ascension-reference-fetcher/1.0 (+reference restore script)";
const RETRIES = 4;
const TIMEOUT_MS = 90_000;

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const today = () => new Date().toISOString().slice(0, 10);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rel = (p) => path.relative(ROOT, p);

async function loadManifest() {
  return JSON.parse(await readFile(MANIFEST, "utf8"));
}
async function saveManifest(m) {
  await writeFile(MANIFEST, JSON.stringify(m, null, 2) + "\n");
}

function assertOfficial(url) {
  const host = new URL(url).hostname.toLowerCase();
  if (!OFFICIAL_HOSTS.has(host)) throw new Error(`refusing non-official host ${host} (${url})`);
}

// Structural PDF check without dependencies; deeper check via poppler's pdfinfo when installed.
function checkPdf(buf, expectedLength) {
  const problems = [];
  if (buf.length < 1024) problems.push(`too small (${buf.length} bytes)`);
  if (buf.subarray(0, 5).toString("latin1") !== "%PDF-") problems.push("missing %PDF- header");
  if (!buf.subarray(Math.max(0, buf.length - 2048)).toString("latin1").includes("%%EOF"))
    problems.push("missing %%EOF trailer (truncated?)");
  if (expectedLength != null && Number(expectedLength) !== buf.length)
    problems.push(`length ${buf.length} != Content-Length ${expectedLength}`);
  return problems;
}

let pdfinfoAvailable;
function deepCheck(file) {
  if (pdfinfoAvailable === undefined)
    pdfinfoAvailable = spawnSync("pdfinfo", ["-v"], { encoding: "utf8" }).error == null;
  if (!pdfinfoAvailable) return { skipped: true };
  const r = spawnSync("pdfinfo", [file], { encoding: "utf8" });
  if (r.status !== 0) return { ok: false, error: (r.stderr || "").trim() };
  const pages = Number(/^Pages:\s+(\d+)/m.exec(r.stdout)?.[1] ?? 0);
  return pages > 0 ? { ok: true, pages } : { ok: false, error: "no pages" };
}

function expectTextCheck(file, expectText) {
  if (!expectText?.length) return { skipped: true };
  const r = spawnSync("pdftotext", ["-l", "3", "-layout", file, "-"], { encoding: "utf8" });
  if (r.error) return { skipped: true };
  const text = r.stdout.replace(/\s+/g, " ");
  const missing = expectText.filter((t) => !text.includes(t));
  return missing.length ? { ok: false, missing } : { ok: true };
}

function filenameFrom(res) {
  const cd = res.headers.get("content-disposition") || "";
  const m = /filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i.exec(cd);
  if (m) return path.basename(decodeURIComponent(m[1] || m[2]).trim());
  return path.basename(decodeURIComponent(new URL(res.url).pathname));
}

async function fetchWithRetry(url, { method = "GET", text = false } = {}) {
  assertOfficial(url);
  let lastErr;
  for (let attempt = 1; attempt <= RETRIES; attempt++) {
    try {
      const res = await fetch(url, {
        method,
        redirect: "follow",
        headers: { "user-agent": UA },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      assertOfficial(res.url);
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      if (!res.ok) return { res, permanent: true };
      if (method === "HEAD") return { res };
      if (text) return { res, text: await res.text() };
      const buf = Buffer.from(await res.arrayBuffer());
      const problems = checkPdf(buf, res.headers.get("content-length"));
      if (problems.some((p) => p.startsWith("length") || p.includes("truncated")))
        throw new Error(`incomplete download: ${problems.join("; ")}`);
      return { res, buf, problems };
    } catch (err) {
      lastErr = err;
      if (String(err.message).startsWith("refusing")) throw err;
      if (attempt < RETRIES) {
        const wait = 1000 * 2 ** (attempt - 1);
        console.warn(`    retry ${attempt}/${RETRIES - 1} in ${wait / 1000}s: ${err.message}`);
        await sleep(wait);
      }
    }
  }
  throw lastErr;
}

async function quarantine(doc, buf, reason) {
  await mkdir(QUARANTINE, { recursive: true });
  const out = path.join(QUARANTINE, `${doc.key}.${Date.now()}.pdf`);
  await writeFile(out, buf);
  return `${reason}; kept for review at ${rel(out)}`;
}

async function localState(doc) {
  if (!doc.localPath) return { state: "unpinned" };
  const file = path.join(ROOT, doc.localPath);
  if (!existsSync(file)) return { state: "missing", file };
  const buf = await readFile(file);
  if (!doc.sha256) return { state: "unpinned", file };
  return sha256(buf) === doc.sha256 ? { state: "ok", file } : { state: "corrupt", file };
}

// ---- commands ---------------------------------------------------------------------------------

async function verify(m) {
  let bad = 0;
  for (const doc of m.documents) {
    const s = await localState(doc);
    const issues = [];
    if (s.state === "ok") {
      const deep = deepCheck(s.file);
      if (deep.ok === false) issues.push(`unreadable: ${deep.error}`);
      const id = expectTextCheck(s.file, doc.validation?.expectText);
      if (id.ok === false) issues.push(`identity text missing: ${id.missing.join(", ")}`);
    }
    const flag = s.state === "ok" && !issues.length ? "ok" : s.state === "ok" ? "invalid" : s.state;
    if (flag !== "ok") bad++;
    console.log(`  ${flag.padEnd(8)} ${doc.key}${issues.length ? ` (${issues.join("; ")})` : ""}`);
  }
  reportUnavailable(m);
  console.log(bad ? `\n${bad} document(s) need attention. Run: npm run references:restore` : "\nAll documents verified.");
  return bad === 0;
}

async function restore(m) {
  let failed = 0;
  for (const doc of m.documents) {
    const s = await localState(doc);
    if (s.state === "ok") {
      console.log(`  ok       ${doc.key}`);
      continue;
    }
    if (s.state === "unpinned") {
      console.log(`  skip     ${doc.key} (no pinned checksum; maintainer must run \`pin\`)`);
      failed++;
      continue;
    }
    const why = s.state === "corrupt" ? "checksum mismatch, re-downloading" : "missing, downloading";
    console.log(`  fetch    ${doc.key} (${why})`);
    try {
      let got;
      for (const url of [doc.directUrl, doc.downloadUrl].filter(Boolean)) {
        try {
          got = await fetchWithRetry(url);
          if (!got.permanent) break;
        } catch (err) {
          got = { error: err };
        }
      }
      if (!got || got.error || got.permanent)
        throw new Error(got?.error?.message ?? `HTTP ${got?.res?.status} from official source`);
      const actual = sha256(got.buf);
      if (actual !== doc.sha256) {
        failed++;
        console.log(`  CHANGED  ${doc.key}: ${await quarantine(doc, got.buf, `source now serves a different file (sha256 ${actual.slice(0, 12)}…, pinned ${doc.sha256.slice(0, 12)}…)`)}; pinned version NOT replaced`);
        continue;
      }
      await mkdir(path.dirname(s.file), { recursive: true });
      const tmp = `${s.file}.part`;
      await writeFile(tmp, got.buf);
      await rename(tmp, s.file);
      console.log(`  restored ${doc.key}`);
    } catch (err) {
      failed++;
      console.log(`  FAILED   ${doc.key}: ${err.message} (official page: ${doc.sourcePage})`);
    }
  }
  reportUnavailable(m);
  console.log(failed ? `\n${failed} document(s) not restored.` : "\nReference collection restored and verified.");
  return failed === 0;
}

async function pin(m, repinKey) {
  const targets = m.documents.filter((d) => (repinKey ? d.key === repinKey : !d.sha256));
  if (repinKey && !targets.length) throw new Error(`unknown key ${repinKey}`);
  for (const doc of targets) {
    console.log(`  pin      ${doc.key}`);
    const got = await fetchWithRetry(doc.downloadUrl);
    if (got.permanent) {
      console.log(`  FAILED   ${doc.key}: HTTP ${got.res.status}`);
      continue;
    }
    const filename = filenameFrom(got.res);
    const finalUrl = got.res.url;
    const localPath = path.posix.join("references/istqb", doc.directory, filename);
    const file = path.join(ROOT, localPath);
    await mkdir(path.dirname(file), { recursive: true });
    if (repinKey && doc.localPath && doc.localPath !== localPath) await rm(path.join(ROOT, doc.localPath), { force: true });
    await writeFile(file, got.buf);
    const deep = deepCheck(file);
    Object.assign(doc, {
      filename,
      localPath,
      directUrl: finalUrl.includes("/wp-content/uploads/") ? finalUrl : null,
      downloadDate: today(),
      sizeBytes: got.buf.length,
      sha256: sha256(got.buf),
    });
    doc.validation = {
      ...doc.validation,
      status: got.problems.length || deep.ok === false ? "failed" : "structure-ok",
      checkedOn: today(),
      notes: [...got.problems, ...(deep.ok === false ? [`pdfinfo: ${deep.error}`] : [])],
    };
    console.log(`           -> ${localPath} (${got.buf.length} bytes${deep.pages ? `, ${deep.pages} pages` : ""})`);
  }
  await saveManifest(m);
  console.log(`\nPinned ${targets.length} document(s). Review each file's identity, then record it in the manifest.`);
  return true;
}

async function checkUpdates(m) {
  let findings = 0;
  const note = (msg) => {
    findings++;
    console.log(`  ! ${msg}`);
  };
  const pinnedIds = new Map(m.documents.map((d) => [new URL(d.downloadUrl).searchParams.get("download_id"), d]));
  const pages = [...new Set(m.certifications.map((c) => c.sourcePage))];
  for (const page of pages) {
    const cert = m.certifications.find((c) => c.sourcePage === page);
    console.log(`\n${cert.id}  ${page}`);
    const got = await fetchWithRetry(page, { text: true }).catch((e) => ({ error: e }));
    if (got.error || got.permanent) {
      note(`page unreachable: ${got.error?.message ?? `HTTP ${got.res.status}`}`);
      continue;
    }
    const html = got.text;
    const title = /<title>([^<]*)<\/title>/i.exec(html)?.[1]?.trim() ?? "";
    console.log(`  page title: ${title}`);
    const ids = new Set([...html.matchAll(/download_id=(\d+)/g)].map((x) => x[1]));
    for (const id of ids) if (!pinnedIds.has(id)) note(`new download on page (download_id=${id}): not in manifest, review and pin deliberately`);
    for (const d of m.documents.filter((d) => d.sourcePage === page)) {
      const id = new URL(d.downloadUrl).searchParams.get("download_id");
      if (!ids.has(id)) note(`${d.key}: no longer linked from page`);
    }
  }
  if (m.certificationIndex) {
    console.log(`\nCertification index  ${m.certificationIndex}`);
    const idx = await fetchWithRetry(m.certificationIndex, { text: true }).catch((e) => ({ error: e }));
    if (idx.error || idx.permanent) note(`index unreachable: ${idx.error?.message ?? `HTTP ${idx.res.status}`}`);
    else {
      const pagesOnIndex = new Set([...idx.text.matchAll(/href="(https:\/\/istqb\.org\/certifications\/[^"#?]+)"/g)].map((x) => x[1]));
      for (const c of m.certifications.filter((c) => c.updateWatch)) {
        const re = new RegExp(c.updateWatch.indexPattern, "i");
        for (const pg of pagesOnIndex)
          if (re.test(pg) && !c.updateWatch.knownPages.includes(pg))
            note(`${c.id}: unknown certification page ${pg}; possible new version (pinned ${c.targetSyllabusVersion})`);
        if (![...pagesOnIndex].includes(c.sourcePage)) note(`${c.id}: pinned page no longer listed on the certification index`);
      }
    }
  }
  console.log("\nPer-document source check (HEAD):");
  for (const d of m.documents) {
    try {
      const { res, permanent } = await fetchWithRetry(d.downloadUrl, { method: "HEAD" });
      if (permanent) {
        note(`${d.key}: download link returns HTTP ${res.status}`);
        continue;
      }
      const name = filenameFrom(res);
      const len = Number(res.headers.get("content-length"));
      const changes = [];
      if (d.filename && name !== d.filename) changes.push(`filename ${d.filename} -> ${name}`);
      if (d.sizeBytes && len && len !== d.sizeBytes) changes.push(`size ${d.sizeBytes} -> ${len}`);
      if (changes.length) note(`${d.key}: source changed (${changes.join(", ")}); pinned version kept`);
      else console.log(`  = ${d.key}`);
    } catch (err) {
      note(`${d.key}: ${err.message}`);
    }
  }
  console.log(findings ? `\n${findings} finding(s). Nothing was downloaded or replaced.` : "\nNo source changes detected.");
  return findings === 0;
}

function reportUnavailable(m) {
  if (!m.unavailable?.length) return;
  console.log(`\nNot officially available (${m.unavailable.length}):`);
  for (const u of m.unavailable) console.log(`  - ${u.certificationId} ${u.documentType}: ${u.reason}`);
}

// ---- main -------------------------------------------------------------------------------------

const [cmd = "restore", ...rest] = process.argv.slice(2);
const commands = {
  restore: (m) => restore(m),
  verify: (m) => verify(m),
  "check-updates": (m) => checkUpdates(m),
  pin: (m) => {
    const i = rest.indexOf("--repin");
    return pin(m, i >= 0 ? rest[i + 1] : null);
  },
};
if (!commands[cmd]) {
  console.error(`usage: node scripts/istqb-references.mjs [${Object.keys(commands).join("|")}]`);
  process.exit(2);
}
const ok = await commands[cmd](await loadManifest());
process.exit(ok ? 0 : 1);
