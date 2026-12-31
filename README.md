# Worker Planner for Gemini CLI

Counting overdue bills takes 90 seconds. The request timed out after ten.
The customer closed the tab. Should they ask for the report again?

**Check the original request first.** If the save might have gone through,
keep the same worker, schema and database. For a [custom PostgreSQL report][query],
recheck access and call `confirm(pool, { owner, id, input })` with the owner
from the session, the original ID and unchanged input. Skip setup and submission
while you check. The planner can’t see the request.

This [Gemini CLI extension](https://geminicli.com/docs/extensions/reference/)
adds two local MCP tools. Use `choose_worker_placement` to decide where to
run a job and `compare_worker_counts` to check whether a queue can meet a
deadline. Neither tool starts jobs, inspects your project or provisions workers.

[Plan a monthly Next.js report](#plan-a-monthly-nextjs-report),
[try a SvelteKit latency report](#try-a-sveltekit-latency-report) or
[try a 90-second report offline](#try-a-90-second-report-offline) before you connect it.
[Try a first local worker](#recover-a-local-forecast) or
[choose between your own query and a sample route](#preview-a-report-route-before-choosing-a-database).
You can also [try the six reports in a browser](https://primitivesystemsdev.github.io/examples/).

## Install for a project

Use Node.js 22.24.0 or newer and an existing Gemini CLI setup. Review the
[manifest](gemini-extension.json) and the [planner source][planner-source].
If you already have this planner connected, keep one copy.

**Need this in just one project?** [Try the planner offline](#try-a-90-second-report-offline)
if you can’t allow it in other folders. Gemini CLI enables new extensions
by default. In Gemini CLI 0.74.1 on macOS, disabling Planner 1.5.0 for the
user covered folders under the home directory. A folder outside it still
showed the extension as enabled.

For a fresh install, start in a trusted project under your home directory.
Check your organization’s policy, review the permission prompt and stop
on any error.

If the release download fails, decline a fallback clone. The Git checkout
contains the packager. The [release ZIP](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.8.1)
contains the bundled server.

```sh
gemini extensions install https://github.com/primitivesystemsdev/primitive-worker-planner --ref v1.8.1 &&
gemini extensions disable primitive-worker-planner --scope user &&
gemini extensions enable primitive-worker-planner --scope workspace &&
gemini extensions list
```

Check the row for `primitive-worker-planner (1.8.1)`. Run
`gemini extensions list` again from another project before starting a chat.

| Where you run it | Enabled (User) | Enabled (Workspace) |
| --- | --- | --- |
| The chosen project or a folder inside it | false | true |
| Another project under your home directory | false | false |

Check any work folders on other drives too. If the extension is active
somewhere you don’t want it, remove it with
`gemini extensions uninstall primitive-worker-planner` and use the offline check.

Restart Gemini CLI. Use `/mcp` to check that `worker_planner` exposes
`choose_worker_placement` and `compare_worker_counts`. The planner needs no
API key or npm install. Gemini CLI's own sign-in and usage requirements still
apply.

## Plan a monthly Next.js report

**Already tried saving?** Skip setup. In the original app and account,
recheck access and call `await orderReport(id, month).confirm()` with the
original ID and month. In the November demo leave the box unchecked and
choose **Check report**. Keep those values out of chat.

The monthly orders example reads live PostgreSQL rows.
Keep a queue that already meets the deadline. Gemini may send prompts
and results to a model. Use only these sample facts.

> Call `choose_worker_placement` once with these synthetic facts. Show the
> recovery steps and the route check. Don’t download files or run shell commands.

```json
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": false,
  "calculation": "other", "jobSize": "unknown", "data": "sensitive",
  "exampleFor": "nextjs_monthly"
}
```

Omit `includeExample`. Expect `database_queue` and `nextReport`. Offline,
use the [matching 1.8.1 script and verified files](#try-a-90-second-report-offline)
to print `nextReport` directly without a model. For the MCPB use `mcpb`
instead of `gemini`.

```sh
node smoke-1.8.1.mjs "/absolute/path/to/unpacked folder" --monthly gemini
```

Only with approval, run the printed `plan` in the Next.js 16 TypeScript
app package. It may download First Worker. Use npm 11 and Node 24.24+
on 24.x or 26.15.1+ on 26.x. Stop on a refusal, error or unfamiliar output.
If a worker exists, skip setup. For a new worker, review `/reports` for
`PLAN_REPORTS` or `/api/reports` for `PLAN_API_REPORTS` when a reports
page exists. Check rewrites and permissions before [creating templates][monthly]
with separate approval. The plan starts no job.

## Choose where the report runs

Suppose the report compares thousands of delivery routes. A standalone
TypeScript function takes a few kilobytes of public travel times and returns
the three fastest routes. It reads no files and makes no network calls.
You have no queue or shared disk.

> Call `choose_worker_placement` with these facts. What should I compare
> before picking a host? Only explain the options.

```json
{
  "mayRunInRequest": false,
  "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false,
  "sharedPrivateDisk": false,
  "calculation": "standalone_typescript",
  "jobSize": "small",
  "data": "non_sensitive"
}
```

Check the tool call. It should suggest comparing a hosted Primitive job
with a worker that polls your database. Try the same facts with
`existingQueueMeetsDeadline` set to `true`. It should tell you to keep that
queue. Either way, the result includes a local check you can run.

Set `sharedPrivateDisk` to `true` only if both processes run on one machine
and can write to the same private directory on persistent local disk.
Use `"unknown"` if you're unsure about `jobSize` or `data`. Send only the
labels. Leave the report and its inputs out of the chat.

## Try a SvelteKit latency report

**Already tried to save or approve it?** Skip setup. In the original app,
choose **Check result**. For a hosted report, sign in as the original user
and check the same request. Don’t submit again or paste IDs into chat.

For a new report, try the [verified 1.8.1 script and files](#try-a-90-second-report-offline)
without Gemini. Use `mcpb` for the original MCPB.

```sh
node smoke-1.8.1.mjs "/absolute/path/to/unpacked folder" --svelte gemini
```

This checks both paths and prints the `svelteReport` for an app without
a shared disk. It runs none of the suggested commands.

In Gemini, use only synthetic facts. Ask for this example only if the
`choose_worker_placement` schema in `tools/list` includes `sveltekit_latency`
in `inputSchema.properties.exampleFor.enum`. If absent or unknown, use
[the seven facts above](#choose-where-the-report-runs) and stop at the
decision. Omit `includeExample` in both cases.

> Call `choose_worker_placement` once. Show the recovery check first.
> Don’t install anything, run commands or start a job.

```json
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": false,
  "calculation": "standalone_typescript", "jobSize": "small",
  "data": "non_sensitive", "exampleFor": "sveltekit_latency"
}
```

Expect `compare_hosted` and `svelteReport`. With permission, follow
`svelteReport.guide` to install the SDK and run the rehearsal. It simulates
a lost reply without a key or a hosted job. Expect `pending`, then 20
requests, p95 260 ms and 2 over budget.

If the app and worker share a private directory on one persistent local
disk, set `sharedPrivateDisk` to `true`. Expect `local_worker`. Follow the
local guide with permission. Save once at `/my-report` and stop Vite after
**Saved**. For a pending request with no active worker, use `svelteReport.run`
once from `app/`. Restart Vite and choose **Check result**.

## Preview a report route before choosing a database

Suppose the app and worker have separate disks and there’s no queue yet.
For a new **approved statement**, save an immutable snapshot with the owner,
revision and ordered inputs before returning 202. With permission,
edit a synthetic draft after saving and check that a retry produces the same
PDF. Recheck access to every page on download. Skip the live query and sample
route for this case.

> Call `choose_worker_placement` with these synthetic facts. Show me the
> recovery check and the two choices. Don’t download files or run commands.

```json
{
  "mayRunInRequest": false,
  "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false,
  "sharedPrivateDisk": false,
  "calculation": "other",
  "jobSize": "unknown",
  "data": "sensitive"
}
```

Expect `database_queue`. Read `nextCheck`. If an existing queue meets the
deadline, keep it.

**Your own query.** Skip the sample orders commands. [Use `--report`][setup]
for a read-only TypeScript query. The app and worker need the same primary.
Each attempt reads current rows. Keep the result within 64 KiB of JSON.

In the [disposable bills example][bills], save Alice’s `due-1` once. Mark her
October 11 bill paid before pickup. Confirm the original request. If it’s
pending and no worker is running, follow the worker steps and confirm again.
Expect one overdue bill instead of two. Bob should see `missing` for that ID.

**Sample orders.** Add `"includeExample": true` to the facts to preview the route.
With permission, start in an empty private folder with npm 11
and Node 24.24+ on 24.x or 26.15.1+ on 26.x. `example.setup` may download
First Worker 0.52.0. Review the generated route before running `example.test`.
The tests check that the route rejects requests without an owner. They need
no database and never save a job.

## Recover a local forecast

**Already tried saving the forecast?** Keep the generated files, including on
1.3.0. Skip setup and save. From the original folder containing
`forecast-worker/`, check `demo-1` against the unchanged input.

```sh
node forecast-worker/first-job/worker.mjs confirm demo-1 < forecast-worker/sample.json
```

If a failed pickup suggests a bare `first-job/` path, ignore it here. It can
show a different queue’s `demo-1`. Stop on an error, missing ID or conflict
even if confirmation exits successfully.

**First time?** To see the steps for one machine with a shared private disk,
use the [verified 1.8.1 script and unpacked ZIP](#try-a-90-second-report-offline).
For the matching MCPB, replace `gemini` with `mcpb`.

```sh
node smoke-1.8.1.mjs "/absolute/path/to/unpacked folder" --forecast gemini
```

This prints the planner’s instructions as JSON. It downloads nothing and runs
no job. Review the commands individually. To try them, use Bash or Zsh with
Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11.

1. With permission, run `setup` in a new empty private folder. It may download
   First Worker 0.64.0. Follow `review` before running generated code.
2. Run `save` once. Close the terminal. In the same folder, run `confirm` above.
3. Only for `pending` with no active worker, fix any previous failure and use
   `run` once. Confirm again even after an interruption. For `succeeded`, skip
   pickup and use `result`. Expect 623 stockouts in 10,000 simulated months
   and a total shortfall of 9,774.

## Try a report deadline

> Use compare_worker_counts with source "example", deadlineMs 60000 and
> maxWorkers 4. How many workers would finish all six jobs on time? What
> changes if the deadline drops to 44000 ms?

Check that the tool actually ran. At 60 seconds, two workers miss one
deadline by two seconds. Three workers meet all six. At 44 seconds, a
single report takes too long by itself. To keep a web request short, you
could return a job ID and check the result later. Meeting a 44-second
completion deadline would also require speeding up that report.

For your own estimate, use `source: "timings"` and up to 128 pairs of
`arrivalMs` and `runMs` in arrival order. Count from the first arrival.
Share only timings you can send to your coding agent. The simulation runs
on your machine, but the conversation and results can reach your model
provider. Leave customer data and project secrets out.

The planner assumes equal-speed workers and one queue in arrival order.
It compares up to 64 workers and excludes startup time, retries and contention.
Measure those in your own system before relying on an estimate.

To remove the extension, run `gemini extensions uninstall primitive-worker-planner`
and restart Gemini CLI.

## Try a 90-second report offline

Use Node 22.24 or later. Start with a [verified Gemini ZIP](#verify-the-release-offline)
or the [original 1.8.1 MCPB](#build-from-the-original-planner). If you use
the MCPB, check its digest below and unpack it as a ZIP into a new private
folder. Stop if the digest differs.
No model, account, npm install or editor configuration is needed.

Download [the 1.8.1 `smoke-1.8.1.mjs`](https://raw.githubusercontent.com/primitivesystemsdev/primitive-worker-planner/v1.8.1/smoke-1.8.1.mjs)
separately into an empty private folder. Review the script and server. Check
`shasum -a 256 smoke-1.8.1.mjs` on macOS or `sha256sum smoke-1.8.1.mjs` on Linux.
Stop unless the first column is

`cee48d9b88f46521e88f6765f2b259d971b26ed757276703492319ee7df4f55f`

Pass the absolute path to the folder containing `server.mjs`. Use `mcpb`
instead of `gemini` for the original MCPB.

```sh
node smoke-1.8.1.mjs "/absolute/path/to/unpacked folder" --report gemini
```

This checks all five files before asking the local planner about one
synthetic 90-second job. It never runs the job. A 10-second
request cannot wait for it, even with an empty queue (`lateEvenWithoutWaiting: 1`).
The report must finish after the tab closes. Read `nextCheck` and `guide` for
the case that fits.

- `workingQueue` keeps the existing queue if it meets the completion deadline.
- `oneMachine` uses a shared private directory on persistent local disk.
- `liveOrders` explains how to check a lost reply first and when to freeze an
  [approved statement](#preview-a-report-route-before-choosing-a-database) or read live rows.
- `fixedSnapshot` compares two hosts for a small, non-sensitive TypeScript calculation.

For a first Next.js job, [try the offline report kit](https://github.com/primitivesystemsdev/examples/releases/tag/next-offline-c1dea2ef).
Follow its checksum and `START.md` instructions on macOS or Linux with
Node 24.24+ in the 24.x line.
Choose the orders test for live rows or the TypeScript test for `fixedSnapshot`.
Both recover a result after a lost reply with no live job.

## Verify the release offline

Use the **primitive-worker-planner.zip** [release asset](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.8.1).
Skip the automatic source archives.

The ZIP is unsigned. From the download directory, run
`shasum -a 256 primitive-worker-planner.zip` on macOS or
`sha256sum primitive-worker-planner.zip` on Linux. Stop unless the first
column matches this SHA-256 digest.

`21fbce27c7c21c811b979b1bd313277ca22305ed914d3e18b9bb6ee68e3a3317`

Extract the ZIP into a new private folder only you can change. To check
the Gemini extension, use [the verified script](#try-a-90-second-report-offline)
or a checkout of `v1.8.1`. Review it and the server before running them. Pass
the absolute path to the folder with `gemini-extension.json` and `server.mjs`.

```sh
node smoke-1.8.1.mjs "/absolute/path/to/unpacked folder"
```

It checks all five files before starting the local server with your
permissions. It tests all six placement options and both
sample deadlines. It checks the optional examples without running their
commands. It needs no Gemini session.

Already on 1.5.0? Keep its [matching files and checks](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/v1.5.0/README.md#try-a-90-second-report-offline).
Its live query advice applies only if later edits should appear.

Keep the [1.4.0 ZIP](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.4.0)
or [1.4.0 MCPB](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.4.0/primitive-worker-planner-1.4.0.mcpb)
with the [1.4.0 checksums and instructions](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/v1.4.0/README.md#try-a-90-second-report-offline)
and [smoke-1.4.0.mjs](https://raw.githubusercontent.com/primitivesystemsdev/primitive-worker-planner/v1.4.0/smoke-1.4.0.mjs).
That version supports `--monthly` but lacks `--svelte`.

Keep the [1.3.1 ZIP](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.3.1)
or [1.3.1 MCPB](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.3.1/primitive-worker-planner-1.3.1.mcpb)
with the [1.3.1 checksums and instructions](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/v1.3.1/README.md#try-a-90-second-report-offline)
and [smoke-1.3.1.mjs](https://raw.githubusercontent.com/primitivesystemsdev/primitive-worker-planner/v1.3.1/smoke-1.3.1.mjs).
That version supports `--report` and `--forecast`. Omit `exampleFor`.

Already using 1.3.0? Keep the [1.3.0 ZIP](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.3.0)
or [1.3.0 MCPB](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.3.0/primitive-worker-planner-1.3.0.mcpb)
with the [1.3.0 instructions](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/v1.3.0/README.md#try-a-90-second-report-offline)
and [smoke-1.3.mjs](https://raw.githubusercontent.com/primitivesystemsdev/primitive-worker-planner/v1.3.0/smoke-1.3.mjs).
The new script checks 1.8.1 only.

For the [1.2.0 ZIP](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.2.0)
or [1.2.0 MCPB](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.2.0/primitive-worker-planner-1.2.0.mcpb),
keep the [1.2.0 instructions](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/v1.2.0/README.md#verify-the-release-offline)
and [smoke-1.2.mjs](https://raw.githubusercontent.com/primitivesystemsdev/primitive-worker-planner/v1.2.0/smoke-1.2.mjs).
For a 1.1.0 installation, use the original [1.1.0 checks](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/a2d9e74851394b98aa3041d4969326581b22f8d8/README.md#verify-the-release-offline)
and [smoke.mjs](https://raw.githubusercontent.com/primitivesystemsdev/primitive-worker-planner/a2d9e74851394b98aa3041d4969326581b22f8d8/smoke.mjs)
for that version.

## Build from the original planner

Download the [original Worker Planner 1.8.1 MCPB](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.8.1/primitive-worker-planner-1.8.1.mcpb)
and check its SHA-256 digest before unpacking or building. Stop unless it matches

`6fe02af73ebd099fd9789db487246bb8782cf79af4d8b3615e5818d1552fda47`

Both formats contain the same `server.mjs` with SHA-256
`545c3665c935ad7263f558cf2e89c529f54a054f8b4b95a9abc7d5939d3aab37`.

Check out this repository at `v1.8.1`. In the checkout, use Python 3 with
the downloaded file in the parent directory.

```sh
python3 package.py ../primitive-worker-planner-1.8.1.mcpb rebuilt.zip
```

Compare the printed hash with the release hash. The packager checks the
pinned MCPB digest and copies the server, chart, license and third-party
notices unchanged. It adds only the Gemini manifest. It won't overwrite
an existing ZIP, install dependencies or make network requests.

## License

The [MIT license](LICENSE) covers this first-party example, including
`gemini-extension.json`, `package.py`, the smoke scripts and this guide.
The bundled [Worker Planner][planner-source]
retains its license and third-party notices.

[planner-source]: https://github.com/primitivesystemsdev/examples/tree/worker-planner-v1.8.1/examples/worker-planner
[query]: https://github.com/primitivesystemsdev/examples/blob/fce29af429c2030d625591dd95323ed5e98e5de8/examples/postgres-report/README.md#use-your-own-tables
[setup]: https://github.com/primitivesystemsdev/examples/blob/fce29af429c2030d625591dd95323ed5e98e5de8/examples/first-worker-package/README.md#bring-your-own-postgresql-query
[bills]: https://github.com/primitivesystemsdev/examples/blob/fce29af429c2030d625591dd95323ed5e98e5de8/examples/postgres-report/README.md#try-a-query
[monthly]: https://github.com/primitivesystemsdev/examples/blob/34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8/examples/next-postgres/README.md#add-one-app-router-route
