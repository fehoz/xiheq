// xiheq: port report
// Reports on .env variables: bad *_PORT values, duplicate keys, export prefixes.
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const VERSION = "0.3.6";

export type Status = "ok" | "fix" | "warn";
export interface Finding { variable: number; status: Status; text: string; fixed: string }

const SECRET = /(SECRET|TOKEN|PASSWORD|KEY)/i;

/** Parse "[export ]KEY = value"; returns null for a line that is not an assignment. */
export function parseLine(line: string): { key: string; value: string; exported: boolean; spaced: boolean } | null {
  const m = /^(export\s+)?([A-Za-z_][A-Za-z0-9_]*)(\s*)=(\s*)(.*)$/.exec(line.trim());
  if (!m) return null;
  return { key: m[2], value: m[5], exported: !!m[1], spaced: m[3] !== "" || m[4] !== "" };
}

export function analyze(text: string): Finding[] {
  const out: Finding[] = [];
  const seen = new Set<string>();
  for (const raw of text.replace(/^﻿/, "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const p = parseLine(line);
    const n = out.length + 1;
    if (!p) { out.push({ variable: n, status: "warn", text: line, fixed: line }); continue; }
    const bare = p.value.replace(/^(["'])(.*)\1$/, "$2");
    let status: Status = "ok";
    const quoteOpen = /^["']/.test(p.value) && !/^(["']).*\1$/.test(p.value);
    if (seen.has(p.key) || quoteOpen) status = "warn";
    else if (/PORT$/i.test(p.key) && !(/^\d+$/.test(bare) && +bare >= 1 && +bare <= 65535)) status = "warn";
    else if (p.exported || p.spaced) status = "fix";
    seen.add(p.key);
    const shown = SECRET.test(p.key) ? `${p.key}=***` : `${p.key}=${p.value}`;
    out.push({ variable: n, status, text: shown, fixed: status === "warn" ? line : `${p.key}=${p.value}` });
  }
  return out;
}

export function run(argv: string[]): number {
  let quiet = false, stdin = false, strict = false, fix = false;
  const paths: string[] = [];
  for (const a of argv) {
    if (a === "--quiet") quiet = true;
    else if (a === "--stdin" || a === "-") stdin = true;
    else if (a === "--strict") strict = true;
    else if (a === "--fix") fix = true;
    else if (a.startsWith("--")) { console.error("xiheq: unknown flag " + a); return 2; }
    else paths.push(a);
  }
  if (!stdin && paths.length !== 1) { console.error("usage: xiheq [--strict] [--stdin] [--quiet] [--fix] FILE"); return 2; }
  let text: string;
  try { text = readFileSync(stdin ? 0 : paths[0], "utf8"); }
  catch (e) { console.error("xiheq: cannot read input: " + (e as Error).message); return 2; }
  const all = analyze(text);
  const bad = all.findIndex((f) => f.status !== "ok");
  if (!quiet) for (const f of strict ? (bad < 0 ? [] : [all[bad]]) : all) {
    console.log(`xiheq: variable ${f.variable}: ${f.status} - ${f.text.slice(0, 70)}`);
  }
  if (fix && !stdin) writeFileSync(paths[0] + ".fixed", all.map((f) => f.fixed + "\n").join(""));
  return bad < 0 ? 0 : 1;
}

export function selfTest(): void {
  const eq = (a: unknown, b: unknown) => { if (a !== b) throw new Error(`expected ${String(b)}, got ${String(a)}`); };
  const st = (t: string) => analyze(t).map((f) => f.status).join(",");
  eq(st("PORT=8080\nHOST=x\n"), "ok,ok");
  eq(st("PORT=0\n"), "warn");
  eq(st("DB_PORT=abc\n"), "warn");
  eq(st("export A=1\nB = 2\n"), "fix,fix");
  eq(st("A=1\nA=2\n"), "ok,warn");
  eq(st("# c\n\nnot an assignment\n"), "warn");
  eq(st('A="open\n'), "warn");
  eq(analyze("API_KEY=abc\n")[0].text, "API_KEY=***");
  eq(analyze("export A = 1\n")[0].fixed, "A=1");
  eq(run([]), 2);
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  if (process.argv.includes("--self-test")) { selfTest(); console.log("self-test ok"); process.exit(0); }
  process.exit(run(process.argv.slice(2)));
}
