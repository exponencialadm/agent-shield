#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { ExponencialAgentShield } from "../lib/index.mjs";

const baseUrl = process.env.EXP_AGENT_SHIELD_BASE || process.env.EXP_ADMIN_BASE || "https://exponencialadm.net";
const token = process.env.EXP_AGENT_SHIELD_TOKEN || process.env.EXP_AGENT_TOKEN || "";

function usage() {
  console.log(`Agent Shield CLI

Usage:
  agent-shield signup --email <email> --org <name> [--use-case <text>] [--label <name>]
  agent-shield screen --text <text> [--topics <text>] [--mode block|flag]
  agent-shield screen --file <path> [--topics <text>]
  agent-shield feedback --result <uuid> --outcome good|false_positive|false_negative|missed_injection|too_strict|too_lenient|other
  agent-shield batch --file <json> [--schedule-at <iso>]
  agent-shield result --result <uuid>
  agent-shield stats [--days 30]
  agent-shield billing [--days 30]
  agent-shield quota --sync 1000 --batch 5000 --max-items 100 --reason <text>
  agent-shield api-keys

Environment:
  EXP_AGENT_TOKEN or EXP_AGENT_SHIELD_TOKEN  Bearer token returned by signup.
  EXP_AGENT_SHIELD_BASE                     Defaults to https://exponencialadm.net.

Notes:
  signup prints the token once. Store it in your secret manager, not in source code.`);
}

function arg(name, fallback = "") {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

function has(name) {
  return process.argv.includes(name);
}

async function readText() {
  if (arg("--text")) return arg("--text");
  if (arg("--file")) return await readFile(arg("--file"), "utf8");
  return "";
}

async function main() {
  const cmd = process.argv[2] || "";
  if (!cmd || has("--help") || has("-h")) {
    usage();
    return;
  }

  if (cmd === "signup") {
    const email = arg("--email");
    const name = arg("--org") || arg("--organization") || arg("--company");
    if (!email || !name) throw new Error("signup requires --email and --org");
    const out = await ExponencialAgentShield.signup({
      email,
      label: arg("--label", "agent-shield-cli"),
      organization: {
        name,
        website: arg("--website"),
        industry: arg("--industry"),
        companySize: arg("--company-size"),
        contactName: arg("--contact-name"),
        contactEmail: arg("--contact-email", email),
        billingEmail: arg("--billing-email", email),
        useCase: arg("--use-case"),
      },
    }, { baseUrl });
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  const shield = new ExponencialAgentShield({ token, baseUrl });
  if (cmd === "screen") {
    const text = await readText();
    if (!text.trim()) throw new Error("screen requires --text or --file");
    console.log(JSON.stringify(await shield.screen({
      text,
      allowedTopics: arg("--topics"),
      mode: arg("--mode", "block"),
      externalId: arg("--external-id"),
      metadata: arg("--metadata") ? JSON.parse(arg("--metadata")) : {},
    }), null, 2));
    return;
  }
  if (cmd === "feedback") {
    const resultId = arg("--result");
    if (!resultId) throw new Error("feedback requires --result");
    console.log(JSON.stringify(await shield.feedback(resultId, {
      outcome: arg("--outcome", "other"),
      helpful: has("--helpful") ? true : has("--not-helpful") ? false : undefined,
      verdictCorrect: has("--correct") ? true : has("--incorrect") ? false : undefined,
      notes: arg("--notes"),
    }), null, 2));
    return;
  }
  if (cmd === "batch") {
    const file = arg("--file");
    if (!file) throw new Error("batch requires --file containing JSON array or {items}");
    const raw = JSON.parse(await readFile(file, "utf8"));
    const items = Array.isArray(raw) ? raw : raw.items;
    console.log(JSON.stringify(await shield.batch({ items, scheduleAt: arg("--schedule-at"), runAfter: arg("--run-after") }), null, 2));
    return;
  }
  if (cmd === "result") {
    console.log(JSON.stringify(await shield.getResult(arg("--result")), null, 2));
    return;
  }
  if (cmd === "stats") {
    console.log(JSON.stringify(await shield.stats({ days: Number(arg("--days", "30")) || 30, apiKeyId: arg("--api-key") }), null, 2));
    return;
  }
  if (cmd === "billing") {
    console.log(JSON.stringify(await shield.billing({ days: Number(arg("--days", "30")) || 30 }), null, 2));
    return;
  }
  if (cmd === "quota") {
    console.log(JSON.stringify(await shield.requestQuota({
      syncDaily: Number(arg("--sync", "0")) || undefined,
      batchDaily: Number(arg("--batch", "0")) || undefined,
      batchMaxItems: Number(arg("--max-items", "0")) || undefined,
      reason: arg("--reason"),
      contactEmail: arg("--contact-email"),
    }), null, 2));
    return;
  }
  if (cmd === "api-keys") {
    console.log(JSON.stringify(await shield.listApiKeys(), null, 2));
    return;
  }
  throw new Error(`unknown command: ${cmd}`);
}

main().catch((err) => {
  console.error(err.body ? JSON.stringify(err.body, null, 2) : err.message);
  process.exit(1);
});
