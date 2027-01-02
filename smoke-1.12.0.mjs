// Offline check for the unpacked Worker Planner 1.12.0 bundle. Needs Node 22.24 or later.
// Usage: node smoke-1.12.0.mjs "/absolute/path/to/unpacked directory" [MODE gemini|mcpb]
// MODE: --fees, --guide NAME, --report, --forecast, --monthly or --svelte.
//
// Verify the pinned files before executing them with your local permissions.
// Review the code first. Node reopens these paths after the check. Use a private
// directory whose contents and parent directories other users cannot change.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { lstatSync, readFileSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";

const MANIFESTS = {
  gemini: { "gemini-extension.json": "de4d5eed0c9674381d848b07e0f4af83eff23a3463d3312fce05336201fb3019" },
  mcpb: { "manifest.json": "d3fc54e052fa63b3f9eb0410785b5a295e7b1a83f311814c10d44507424ef576" },
};
const FILES = {
  "LICENSE": "e50040d3e65743d8190ef804b93462ebbc8759d954a616d8d5dc54b27e5f6f7c",
  "THIRD-PARTY-NOTICES.txt": "ab6ac8a43c3646a94dd56315cd76bbfb950a0b6a53201791eae5b626c80a6202",
  "server.mjs": "8042f2f026fe14f25eb0e64c125b78ddf0d503a49a9786fa598d814e8dbeac49",
  "comparison.html": "8efa83a9b635672a7c528496cdf98aa5a51f3236d5cd867e41b2f34ebb115a00",
};
const MAX_FILE_BYTES = 16 * 1024 * 1024;
const MAX_OUTPUT_CHARS = 256 * 1024; // For the whole session, so it also bounds each line.
const TIMEOUT_MS = 15_000;
const PROTOCOL = "2025-11-25";
const SIZING = "compare_worker_counts";
const PLACEMENT = "choose_worker_placement";
// Known answers for 1 to 4 workers: [late at 60 s, late at 44 s, maxWaitMs, maxTotalMs, lastFinishMs].
const ROWS = [[5, 6, 105_000, 120_000, 130_000], [1, 5, 47_000, 62_000, 72_000], [0, 1, 20_000, 45_000, 45_000], [0, 1, 8_000, 45_000, 45_000]];

class Failure extends Error {} // Only these fixed messages are printed, never server output.
function check(condition, message) { if (!condition) throw new Failure(message); }

function verifyFiles(dir, format) {
  const folder = lstatSync(dir, { throwIfNoEntry: false });
  check(folder?.isDirectory(), "Choose a directory directly. The check rejects symbolic links.");
  check(process.platform === "win32" || !(folder.mode & 0o022), "Others can write to the directory. Use a private one.");
  for (const [name, hash] of Object.entries({ ...MANIFESTS[format], ...FILES })) {
    const file = lstatSync(join(dir, name), { throwIfNoEntry: false });
    check(file?.isFile(), `${name} is missing, a symlink or not a regular file.`);
    check(file.size <= MAX_FILE_BYTES, `${name} is too large.`);
    check(createHash("sha256").update(readFileSync(join(dir, name))).digest("hex") === hash, `${name} does not match 1.12.0.`);
  }
}

async function* readMessages(stdout) {
  let partial = "", total = 0;
  for await (const chunk of stdout.setEncoding("utf8")) {
    check((total += chunk.length) <= MAX_OUTPUT_CHARS, "The server sent too much output.");
    const lines = (partial + chunk).split("\n");
    partial = lines.pop();
    for (const line of lines) {
      let message;
      try { message = JSON.parse(line); } catch { throw new Failure("The server sent invalid JSON."); }
      check(message?.jsonrpc === "2.0", "The server sent an invalid JSON-RPC message.");
      yield message;
    }
  }
  throw new Failure("The server closed its output early.");
}

function checkPlan(result, deadlineMs, firstOnTimeSlots, lateEvenWithoutWaiting) {
  const label = `The ${deadlineMs} ms example`;
  const { comparisons, ...summary } = result.structuredContent ?? {};
  check(!result.isError && isDeepStrictEqual(summary, {
    source: "example", deadlineMs, maxWorkers: 4, count: 6, lateEvenWithoutWaiting, firstOnTimeSlots,
  }), `${label} returned the wrong summary.`);
  check(Array.isArray(comparisons) && comparisons.length === 4, `${label} needs four comparisons.`);
  for (const [i, [late60, late44, maxWaitMs, maxTotalMs, lastFinishMs]] of ROWS.entries()) {
    // With six jobs the nearest-rank p95 is the largest observation.
    check(isDeepStrictEqual(comparisons[i], {
      slots: i + 1, late: deadlineMs === 60_000 ? late60 : late44,
      maxWaitMs, p95WaitMs: maxWaitMs, maxTotalMs, p95TotalMs: maxTotalMs, lastFinishMs,
    }), `${label} returned a different result with ${i+1} workers.`);
  }
}

// Compare text and structured responses without running any of the returned commands.
async function checkExample(call, input, plain) {
  const { path } = plain.structuredContent;
  const off = await call({ ...input, includeExample: false });
  check(isDeepStrictEqual(off, plain), "Declining an example changed the decision.");
  const requested = await call({ ...input, includeExample: true });
  if (!["database_queue", "local_worker", "compare_hosted"].includes(path)) {
    check(isDeepStrictEqual(requested, plain), "An unnecessary walkthrough was offered.");
    return;
  }
  const { example, ...decision } = requested.structuredContent ?? {};
  check(!requested.isError && example && isDeepStrictEqual(decision, plain.structuredContent),
    "An example changed the placement decision.");
  const text = [plain.content[0].text, "", ...Object.values(example)].join("\n");
  check(isDeepStrictEqual(requested.content, [{ type: "text", text }]) &&
    !/--submit|--deploy|--upload|DATABASE_URL/.test(text),
    "Unexpected text or hosted action in a local example.");
  check(/permission.*empty private folder/.test(example.before), "Expected a permission reminder.");
  const cli = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@";
  if (path === "database_queue") {
    check(isDeepStrictEqual(Object.keys(example),
      ["existingJob", "before", "setup", "review", "test", "expected", "limits", "next"]) &&
      /skip setup.*original ID and input.*original owner/.test(example.existingJob) &&
      example.before.startsWith("These commands only preview the sample orders route. Skip them for your own query.") &&
      /no database, service or pg package/.test(example.before) &&
      example.setup === cli + "0.52.0 --init --postgres" &&
      /synthetic requests/.test(example.review) &&
      example.test === "node --test postgres-worker/server/route.test.mjs" &&
      /without an owner.*oversized bodies/.test(example.expected) &&
      /does not save a job, run a worker or test a database/.test(example.limits) &&
      /separate approval.*disposable local database/.test(example.next),
      "Expected a route preview with no database and a separate recovery path.");
    return;
  }
  check(example.setup === cli + "0.64.0 --init --forecast" &&
    /Do not save it again.*confirm.*original folder.*conflict/.test(example.existingJob) &&
    /folder containing forecast-worker\/.*different queue/.test(example.reopen) &&
    /succeeded, skip work-checked.*pending with no active worker.*confirm again even if work-checked fails/.test(example.pending) &&
    /623 stockouts.*9,774/.test(example.expected), "Expected a recoverable local forecast.");
  for (const [key, action] of Object.entries({
    save: "request", confirm: "confirm", run: "work-checked", result: "result-checked",
  })) {
    check(example[key] === `node forecast-worker/first-job/worker.mjs ${action} demo-1 < forecast-worker/sample.json`,
      "Unexpected forecast step.");
  }
  if (path === "compare_hosted") {
    check(/already exists or if staging fails/.test(example.beforeStage) &&
      example.stage === "(cd ./forecast-worker && " + cli + "0.64.0 --stage-job demo-1 measure review < sample.json)" &&
      example.compare === cli + "0.64.0 --compare-job forecast-worker/review < forecast-worker/sample.json" &&
      /matchesSavedResult true.*separate approval/.test(example.match), "Expected a local comparison only.");
  } else {
    check(isDeepStrictEqual(Object.keys(example), [
      "existingJob", "before", "setup", "review", "save", "reopen", "confirm",
      "pending", "run", "succeeded", "result", "expected",
    ]), "Unexpected steps for a local worker.");
    return example;
  }
}

async function checkMonthly(call, facts) {
  const input = { ...facts, calculation: "other", jobSize: "unknown", data: "sensitive", exampleFor: "nextjs_monthly" };
  const reply = await call(input);
  const { path, reason, nextCheck, guide, nextReport } = reply.structuredContent ?? {};
  check(!reply.isError && path === "database_queue" && /recovery.*stop before setup/.test(nextCheck) &&
    isDeepStrictEqual(Object.keys(nextReport ?? {}), ["recovery", "before", "plan", "refused", "found", "missing"]),
    "Expected the monthly report plan after recovery.");
  const text = [reason, nextCheck, guide, "", ...Object.values(nextReport)].join("\n");
  check(isDeepStrictEqual(reply.content, [{ type: "text", text }]) &&
    /same account.*orderReport\(id, month\)\.confirm\(\).*unchecked/.test(nextReport.recovery) &&
    /ask before downloading/.test(nextReport.before) &&
    nextReport.plan === "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --plan-next-report --json" &&
    /stop true and setupAuthorized false.*REFUSED_.*stop/.test(nextReport.refused) &&
    /REVIEW_EXISTING_WORKER.*Skip setup/.test(nextReport.found) &&
    /REVIEW_BEFORE_SETUP.*workerStatus missing.*PLAN_REPORTS uses \/reports.*PLAN_API_REPORTS.*\/api\/reports.*Ask separately/.test(nextReport.missing) &&
    text.split("npx ").length === 2 && !/--init|--submit|--deploy|--upload|DATABASE_URL|saveOnce/.test(text),
    "Expected only a read-only plan and separate setup approval.");
  const reuse = await call({ ...input, existingQueueMeetsDeadline: true });
  check(!reuse.isError && reuse.structuredContent?.path === "existing_queue" && !reuse.structuredContent.nextReport,
    "Expected to keep a working queue.");
  check((await call({ ...input, includeExample: false })).isError === true, "Expected conflicting selectors to fail.");
  return nextReport;
}

async function checkSvelte(call, facts) {
  const input = { ...facts, exampleFor: "sveltekit_latency" };
  const base = "https://github.com/primitivesystemsdev/examples/blob/main/examples/";
  let rehearsal;
  for (const sharedPrivateDisk of [true, false]) {
    const reply = await call({ ...input, sharedPrivateDisk });
    const { path, reason, nextCheck, guide, svelteReport: report } = reply.structuredContent ?? {};
    const fields = sharedPrivateDisk
      ? ["existingJob", "confirm", "before", "guide", "save", "run", "check", "expected"]
      : ["existingJob", "originalCheck", "before", "guide", "run", "expected"];
    check(!reply.isError && path === (sharedPrivateDisk ? "local_worker" : "compare_hosted") &&
      isDeepStrictEqual(Object.keys(report ?? {}), fields) && /original request first and stop/.test(nextCheck),
      "Expected recovery before the SvelteKit walkthrough.");
    const text = [reason, nextCheck, guide, "", ...Object.values(report)].join("\n");
    check(isDeepStrictEqual(reply.content, [{ type: "text", text }]) &&
      /ask permission/.test(report.before) && /20 requests.*260 ms.*2 over budget/.test(report.expected),
      "Expected a permission check and the synthetic latency result.");
    if (sharedPrivateDisk) {
      check(/do not save again/.test(report.existingJob) &&
        report.confirm === "node ../my-report/first-job/worker.mjs confirm latency-1 < ../my-report/sample.json" &&
        report.guide === base + "own-function/sv/README.md#start-a-new-app-with-a-report-page" &&
        report.run === "node ../my-report/first-job/worker.mjs work-checked latency-1 --timeout-ms 60000 < ../my-report/sample.json",
        "Expected confirmation before local pickup.");
    } else {
      check(/original request.*Do not submit again/.test(report.existingJob) &&
        /original user.*read-only/.test(report.originalCheck) && /no key and spend nothing/.test(report.before) &&
        report.guide === base + "sveltekit-hosted-report/README.md#try-a-lost-reply" &&
        report.run === "node --no-global-search-paths examples/sveltekit-hosted-report/rehearse.mjs" &&
        !/latency-1|work-checked|--submit|--deploy/.test(text), "Expected only the offline lost-reply rehearsal.");
      rehearsal = report;
    }
  }
  const reuse = await call({ ...input, existingQueueMeetsDeadline: true });
  check(!reuse.isError && reuse.structuredContent?.path === "existing_queue" && !reuse.structuredContent.svelteReport,
    "Expected the working queue to replace the rehearsal.");
  return rehearsal;
}

// Hash the actual Markdown replies. The same five guides ship in both formats.
const GUIDES = {
  recover: "d2d4c213e471afce70b9aedd470184d2f126bd0bfb3821520747e67b080621e8",
  node: "a44845ba634e22cc5958eebdd5654bd7a464d30a3a672e1676572dc4370b0f04",
  python: "de26af4b37f8a545ff8e8655e6adcc34b9ed19dcd0df9fe234158405769551e0",
  next: "de5163d9d8aabe28cdaef35951c914e98ea764b5541f7fbb44bf1ba7d38fac8f",
  hosted: "249b196ecb1e4c7aba3392b1733f79efe07cb648c83972de31c8ddf8092308e0",
};

const guideUri = name => `primitive-worker://guides/${name}.md`;

async function readGuides(request, names) {
  const { resources } = await request("resources/list", {});
  check(Array.isArray(resources) && resources.length === 6 &&
    resources.some(item => item.uri === "ui://primitive-worker-planner/comparison.html"),
    "Expected five offline guides and the queue chart.");
  const guides = {};
  for (const name of names) {
    const uri = guideUri(name), mimeType = "text/markdown";
    check(resources.some(item => item.name === name && item.uri === uri && item.mimeType === mimeType),
      "A guide was missing from the resource list.");
    const { contents } = await request("resources/read", { uri });
    const text = contents?.[0]?.text;
    check(typeof text === "string" && isDeepStrictEqual(contents, [{ uri, mimeType, text }]) &&
      createHash("sha256").update(text).digest("hex") === GUIDES[name], "Unexpected guide contents.");
    guides[name] = text;
  }
  return guides;
}

// Read only the JSON fixtures. Never evaluate the guide's code or run its commands.
function checkFees(guide) {
  const sample = /^cat > sample\.json <<'EOF'\n(.+)\nEOF$/m.exec(guide);
  const expected = /^cat > expected\.json <<'EOF'\n(.+)\nEOF$/m.exec(guide);
  check(sample && expected, "Missing fee example.");
  const { thresholdCents, feeCents, orders } = JSON.parse(sample[1]);
  const chargedIds = orders.filter(order => order.cents > thresholdCents).map(order => order.id);
  const result = { chargedOrders: chargedIds.length, totalFeeCents: chargedIds.length * feeCents };
  check(orders.some(order => order.id === "B" && order.cents === thresholdCents) &&
    isDeepStrictEqual(chargedIds, ["C", "D"]) && result.totalFeeCents === 500 &&
    isDeepStrictEqual(result, JSON.parse(expected[1])), "The fee calculation differs from the guide.");
  return { thresholdCents, feeCents, chargedIds, ...result };
}

async function checkTypescript(call, facts) {
  const input = { ...facts, exampleFor: "typescript_function" };
  const choices = {};
  for (const sharedPrivateDisk of [false, true]) {
    const reply = await call({ ...input, sharedPrivateDisk });
    const { path, reason, nextCheck, guide, example } = reply.structuredContent ?? {};
    const flag = sharedPrivateDisk ? "--check-input" : "--check-stage-input";
    check(!reply.isError && path === (sharedPrivateDisk ? "local_worker" : "compare_hosted") &&
      example?.checkInput === `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.1 ${flag} < sample.json` &&
      /original owner.*read-only.*Do not submit again/.test(example.existingJob) &&
      /separate explicit approval/.test(example.review), "Unexpected TypeScript checks.");
    const { existingJob, ...steps } = example;
    const text = [existingJob, "", reason, nextCheck, guide, "", ...Object.values(steps)].join("\n");
    check(isDeepStrictEqual(reply.content, [{ type: "text", text }]), "Expected recovery before the TypeScript trial.");
    choices[sharedPrivateDisk ? "oneMachine" : "separateDisks"] = { path, reason, inputCheck: flag };
  }
  const reuse = await call({ ...input, existingQueueMeetsDeadline: true });
  check(!reuse.isError && reuse.structuredContent?.path === "existing_queue" && !reuse.structuredContent.example,
    "Expected to keep a working queue without a new trial.");
  choices.workingQueue = { path: reuse.structuredContent.path, reason: reuse.structuredContent.reason };
  return choices;
}

async function checkPlacement(request, mode) {
  const facts = {
    mayRunInRequest: false, existingQueueMeetsDeadline: false, mayRunInBrowser: false, sharedPrivateDisk: false,
    calculation: "standalone_typescript", jobSize: "small", data: "non_sensitive",
  };
  const call = input => request("tools/call", { name: PLACEMENT, arguments: input });
  if (!mode || mode === "--fees") {
    const names = mode ? ["recover", "node", "hosted"] : Object.keys(GUIDES);
    const guides = await readGuides(request, names);
    const fees = checkFees(guides.node);
    const choices = await checkTypescript(call, facts);
    if (mode) return { guides: names.map(guideUri), fees, choices };
  }
  if (!mode || mode === "--monthly") {
    const monthly = await checkMonthly(call, facts);
    if (mode) return monthly;
  }
  if (!mode || mode === "--svelte") {
    const rehearsal = await checkSvelte(call, facts);
    if (mode) return rehearsal;
  }
  const report = mode === "--report";
  const cases = mode === "--forecast" ? [
    [{ sharedPrivateDisk: true }, "local_worker"],
  ] : report ? [
    [{ existingQueueMeetsDeadline: true }, "existing_queue", "workingQueue"],
    [{ sharedPrivateDisk: true }, "local_worker", "oneMachine"],
    [{ calculation: "other", data: "unknown", jobSize: "unknown" }, "database_queue", "liveOrders"],
    [{}, "compare_hosted", "fixedSnapshot"],
  ] : [
    [{}, "compare_hosted"],
    [{ existingQueueMeetsDeadline: true }, "existing_queue"],
    [{ existingQueueMeetsDeadline: true, calculation: "other", data: "sensitive", jobSize: "unknown" }, "existing_queue"],
    [{ mayRunInRequest: true }, "inline"],
    [{ mayRunInBrowser: true }, "browser"],
    [{ sharedPrivateDisk: true }, "local_worker"],
    [{ calculation: "other", data: "sensitive", jobSize: "unknown" }, "database_queue"],
    [{ calculation: "other", data: "unknown", jobSize: "unknown" }, "database_queue"],
    [{ calculation: "other", jobSize: "small" }, "database_queue"],
    [{ calculation: "other", jobSize: "large" }, "database_queue"],
    [{ data: "sensitive" }, "database_queue"],
    [{ data: "unknown" }, "database_queue"],
    [{ jobSize: "unknown" }, "database_queue"],
  ];
  const choices = {};
  for (const [change, expected, label] of cases) {
    const input = { ...facts, ...change };
    const result = await call(input);
    const { path, reason, nextCheck, guide } = result.structuredContent ?? {};
    const text = result.content?.[0]?.text;
    check(!result.isError && path === expected && typeof text === "string" &&
      [reason, nextCheck, guide].every(value => typeof value === "string" && value.trim() && text.includes(value)),
      `Expected a ${expected} result with a reason, next check and guide.`);
    check(isDeepStrictEqual(result.structuredContent, { path, reason, nextCheck, guide }) &&
      isDeepStrictEqual(result.content, [{ type: "text", text: [reason, nextCheck, guide].join("\n") }]),
      "Expected only the decision by default.");
    // The sample orders preview and a developer's own live query use different workers.
    if (path === "database_queue" && input.calculation === "other" && input.jobSize !== "large") {
      check(/^If a save is uncertain, skip setup and do not resubmit.*original owner, ID and input.*original store and stop/.test(nextCheck) &&
        /approved statement.*immutable snapshot.*revision and ordered inputs before returning 202.*unchanged PDF.*access to every page/.test(nextCheck) &&
        /Only if later edits.*read-only TypeScript query on live PostgreSQL.*one primary.*newer rows.*64 KiB/.test(nextCheck) &&
        /change one matching row before pickup.*Only the owner/.test(nextCheck) &&
        guide.endsWith("#will-the-job-finish-if-the-customer-never-retries"),
        "Expected recovery, then separate checks for approved statements and live rows.");
    } else {
      check(!/approved statement|slow query link/.test(nextCheck), "Unexpected live-query advice for this job.");
    }
    if (mode === "--forecast") return checkExample(call, input, result);
    if (!report) await checkExample(call, input, result);
    if (label) choices[label] = { path, reason, nextCheck, guide };
  }
  if (report) return choices;
  check((await call({ ...facts, includeExample: "true" })).isError === true,
    "Expected a non-boolean example flag to be rejected.");
  const { data, ...missing } = facts;
  check((await call(missing)).isError === true, "Expected a missing sensitivity label to be rejected.");
}

async function talk(child, mode, guideName) {
  const messages = readMessages(child.stdout);
  const send = message => child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", ...message })}\n`);
  let id = 0;
  async function request(method, params) {
    send({ id: ++id, method, params });
    for (;;) {
      const { value: message } = await messages.next();
      if (typeof message.method === "string" && !("id" in message)) continue; // Notification.
      check(message.id === id && message.result && !message.error, `${method} failed.`);
      return message.result;
    }
  }
  const hello = await request("initialize", {
    protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: "worker-planner-smoke", version: "1.12.0" },
  });
  check(hello.protocolVersion === PROTOCOL && hello.serverInfo?.name === "primitive-worker-planner" &&
    hello.serverInfo.version === "1.12.0", "The server returned an unexpected identity or protocol version.");
  send({ method: "notifications/initialized" });
  if (mode === "--guide") return (await readGuides(request, [guideName]))[guideName];
  const { tools } = await request("tools/list", {});
  check(Array.isArray(tools) && tools.length === 2 && [SIZING, PLACEMENT].every(name =>
    tools.some(tool => tool?.name === name && tool.annotations?.readOnlyHint === true)),
    "Expected only the two read-only planner tools.");
  const schema = tools.find(tool => tool.name === PLACEMENT).inputSchema;
  check(schema?.properties?.includeExample?.type === "boolean" && !schema.required.includes("includeExample"),
    "Expected an optional boolean includeExample flag.");
  const selector = schema.properties.exampleFor;
  check(selector && isDeepStrictEqual(selector.enum, ["nextjs_monthly", "sveltekit_latency", "fastify_approved", "postgres_bills", "fastapi_csv", "nicegui_invoice", "lambda_forecast",
    "typescript_function", "python_function"]) &&
    !schema.required.includes("exampleFor"), "Expected the nine optional 1.12.0 selectors.");
  const choices = await checkPlacement(request, mode);
  if (mode && mode !== "--report") return choices;
  if (mode === "--report") {
    const runMs = 90_000, deadlineMs = 10_000;
    const input = { source: "timings", deadlineMs, maxWorkers: 1, jobs: [{ arrivalMs: 0, runMs }] };
    const result = await request("tools/call", { name: SIZING, arguments: input });
    const { lateEvenWithoutWaiting } = result.structuredContent ?? {};
    check(!result.isError && lateEvenWithoutWaiting === 1, "Expected the report to miss the request deadline.");
    return { runMs, deadlineMs, lateEvenWithoutWaiting, choices };
  }
  for (const [deadlineMs, first, tooLong] of [[60_000, 3, 0], [44_000, null, 1]]) {
    const input = { source: "example", deadlineMs, maxWorkers: 4 };
    checkPlan(await request("tools/call", { name: SIZING, arguments: input }), deadlineMs, first, tooLong);
  }
}

async function runServer(dir, mode, guideName) {
  const child = spawn(process.execPath, ["--max-old-space-size=80", join(dir, "server.mjs")], {
    cwd: dir, shell: false, windowsHide: true, stdio: ["pipe", "pipe", "ignore"],
    env: { NODE_V8_COVERAGE: undefined }, // Empty. Node would otherwise copy this one variable from the parent.
  });
  let timer;
  const stopped = new Promise((_, reject) => {
    const stop = message => () => reject(new Failure(message));
    child.on("error", stop("The server could not be started or stopped."));
    child.on("exit", stop("The server exited early."));
    timer = setTimeout(stop("The server timed out."), TIMEOUT_MS);
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(signal, stop("Interrupted."));
    child.stdin.on("error", stop("The server closed its input early."));
  });
  try {
    return await Promise.race([talk(child, mode, guideName), stopped]);
  } finally {
    clearTimeout(timer);
    if (child.pid && child.exitCode === null && child.signalCode === null) {
      const exited = once(child, "exit");
      child.kill("SIGKILL");
      await exited;
    }
    child.stdin?.destroy();
    child.stdout?.destroy();
  }
}

try {
  const [major, minor] = process.versions.node.split(".").map(Number);
  check(major > 22 || (major === 22 && minor >= 24), "Use Node 22.24 or later.");
  const args = process.argv.slice(2);
  const mode = args[1];
  const guideName = mode === "--guide" ? args[2] : undefined;
  const format = args.length === 1 ? "gemini" : args.at(-1);
  const valid = mode === "--guide"
    ? args.length === 4 && Object.hasOwn(GUIDES, guideName)
    : args.length === 3 && ["--fees", "--report", "--forecast", "--monthly", "--svelte"].includes(mode);
  check((args.length === 1 || valid) && Object.hasOwn(MANIFESTS, format) && isAbsolute(args[0]),
    'Usage: node smoke-1.12.0.mjs "/absolute/path/to/unpacked directory" [MODE gemini|mcpb]. ' +
    'Use --fees, --guide NAME (recover, node, hosted, python or next), --report, --forecast, --monthly or --svelte.');
  const dir = resolve(args[0]);
  verifyFiles(dir, format);
  const result = await runServer(dir, mode, guideName);
  if (mode === "--guide") process.stdout.write(result);
  else if (mode) console.log(JSON.stringify(result, null, 2));
  else console.log("PASS. Files match 1.12.0. Five guides, the fee example, all six placement paths and the Next.js and SvelteKit checks passed. The example needs 3 workers at 60 s and has no fit at 44 s.");
} catch (error) {
  console.error(`Failed. ${error instanceof Failure ? error.message : `Unexpected local error (${error?.code ?? "no code"}).`}`);
  process.exitCode = 1;
}
