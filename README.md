# Worker Planner for Gemini CLI

Your first TypeScript report takes 90 seconds. The request times out after
ten and the customer can close the tab. Where should the calculation run?

**Already tried to save it?** Skip setup. [Check the original request][recover]
as its owner with the same ID and input. Never submit again to check.
The planner can’t see your queue.

[Try the fee report offline](#check-a-fee-report-offline) or
[install the extension](#install-for-a-project). Two local MCP tools help
you [choose a worker](#choose-where-the-report-runs) and
[compare queue delays](#try-a-report-deadline). Neither reads project files
or starts a job. You can also [test the 90-second report offline](#try-a-90-second-report-offline).

## Check a fee report offline

Suppose the report charges 250 cents per order **above** 10,000 cents.
Which orders count? Start with the [verified script and unpacked files](#verify-the-release-offline)
and Node 22.24 or later. For the original MCPB, replace `gemini` with `mcpb`.

```sh
node smoke-1.12.0.mjs "/absolute/path/to/unpacked folder" --fees gemini
```

The script starts a local stdio server with an empty environment.
It reads three bundled guides and does the arithmetic on the Node guide’s
four synthetic orders. B is exactly 10,000. Only C and D count. Expect
`chargedOrders: 2` and `totalFeeCents: 500`. It checks the answer against
the guide without running the example code.

Assume the full TypeScript report uses a small, non-sensitive snapshot
and must finish after the tab closes. The script sends `choose_worker_placement`
only the [placement facts and example name](#choose-where-the-report-runs).
No order data goes to the tool.

| Setup | Decision |
| --- | --- |
| Separate disks, no queue | `compare_hosted` — compare Primitive with a worker polling your database. |
| App and worker share a private directory on one persistent local disk | `local_worker` — try the Node example on that machine. |
| Your queue already meets the deadline | `existing_queue` — keep it. |

To see how to save the sample and check it after reopening the terminal,
print the Node guide. The script runs none of its commands.

```sh
node smoke-1.12.0.mjs "/absolute/path/to/unpacked folder" --guide node gemini
```

Swap `node` after `--guide` for `recover` (lost reply), `hosted` (TypeScript
input check), `python` (FastAPI) or `next` (Next.js). Get separate approval
before downloading packages, running code, uploading anything or spending credit.

## Install for a project

Use Node.js 22.24.0 or newer and an existing Gemini CLI setup. Review the
[manifest](gemini-extension.json) and the [planner source][planner-source].
If you already have this planner connected, keep one copy.

**Need this in just one project?** [Try the planner offline](#verify-the-release-offline)
if you can’t allow it in other folders. [Gemini CLI](https://geminicli.com/docs/extensions/reference/)
enables new extensions by default. In Gemini CLI 0.74.1 on macOS, disabling Planner 1.5.0 for the
user covered folders under the home directory. A folder outside it still
showed the extension as enabled.

For a fresh install, start in a trusted project under your home directory.
Check your organization’s policy, review the permission prompt and stop
on any error.

If the release download fails, decline a fallback clone. The Git checkout
contains the packager. The [release ZIP](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.12.0)
contains the bundled server.

```sh
gemini extensions install https://github.com/primitivesystemsdev/primitive-worker-planner --ref v1.12.0 &&
gemini extensions disable primitive-worker-planner --scope user &&
gemini extensions enable primitive-worker-planner --scope workspace &&
gemini extensions list
```

Look for `primitive-worker-planner (1.12.0)`. Run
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

## Choose where the report runs

Try the same decision in Gemini CLI with a new report. Assume a small,
non-sensitive snapshot and a pure TypeScript function with no runtime
imports, network calls, files or side effects. Gemini can send prompts and
results to a model. Share only the labels, never code, IDs or job data.

> Call `choose_worker_placement` once with these facts. Explain how to check
> the input before choosing a host. Don’t run commands or change files.

```json
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": false,
  "calculation": "standalone_typescript", "jobSize": "small",
  "data": "non_sensitive", "exampleFor": "typescript_function"
}
```

Expect `compare_hosted` and a local `--check-stage-input` step. Change only
`sharedPrivateDisk` to `true` for the one-machine setup above. Expect
`local_worker` and `--check-input`. Neither check verifies privacy or the
function. For the decision alone, omit `exampleFor`. Never combine it
with `includeExample`. Use `"unknown"` for unmeasured size or uncertain
sensitivity. The planner’s `small` assumes a request up to 256 KiB including
wrappers, an answer up to 64 KiB and a run comfortably under an hour.

If [MCP resource tools](https://geminicli.com/docs/tools/mcp-resources/) are
available, ask Gemini to list resources on `worker_planner` and read only
`primitive-worker://guides/node.md` to explain why B pays no fee. Ask it
to leave files alone and run no commands.
Check the tool calls. If the guide is missing, use `--guide node` offline.

For other examples, try [Next.js](#plan-a-monthly-nextjs-report),
[SvelteKit](#try-a-sveltekit-latency-report), a [local forecast](#recover-a-local-forecast),
[a PostgreSQL route](#preview-a-report-route-before-choosing-a-database)
or [the reports in a browser](https://primitivesystemsdev.github.io/examples/).

## Plan a monthly Next.js report

**Already tried saving?** Skip setup. In the original app and account,
recheck access and call `await orderReport(id, month).confirm()` with the
original ID and month. In the November demo leave the box unchecked and
choose **Check report**. Keep those values out of chat.

For new monthly orders from live PostgreSQL rows, ask for the same
[placement check](#choose-where-the-report-runs) with these synthetic facts.

```json
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": false,
  "calculation": "other", "jobSize": "unknown", "data": "sensitive",
  "exampleFor": "nextjs_monthly"
}
```

Expect `database_queue`. Print `nextReport` offline with the
[verified files](#verify-the-release-offline).

```sh
node smoke-1.12.0.mjs "/absolute/path/to/unpacked folder" --monthly gemini
```

With approval, run the printed `plan` in the Next.js 16 TypeScript package.
It may download First Worker 0.92.1. Use npm 11 and Node 24.24+ on 24.x
or 26.15.1+ on 26.x. Require one JSON object with `schemaVersion: 1`,
`stop: true` and `setupAuthorized: false`. Stop on errors or inconsistencies.

Exit 0 can mean an existing worker. Keep it and skip setup. Only for
exit 0, `ok: true`, `workerStatus: missing` and `nextStep: REVIEW_BEFORE_SETUP`,
review `/reports` or `/api/reports` against the plan. Check rewrites and
permissions. [Creating templates][monthly] needs separate approval.

## Try a SvelteKit latency report

**Already tried to save or approve it?** Skip setup. In the original app,
choose **Check result**. For a hosted report, sign in as the original user
and check the same request. Don’t submit again or paste IDs into chat.

For a new report, try the [verified 1.12.0 script and files](#verify-the-release-offline)
without Gemini. Use `mcpb` for the original MCPB.

```sh
node smoke-1.12.0.mjs "/absolute/path/to/unpacked folder" --svelte gemini
```

The script checks both paths and prints the steps for separate disks.
In Gemini, change `exampleFor` in the [TypeScript example](#choose-where-the-report-runs)
to `"sveltekit_latency"` only if the tool lists that option. Otherwise omit
`exampleFor` and stop at the decision.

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

**Already tried saving?** Keep the worker, schema and database. For a
[custom PostgreSQL report][query], recheck access and call
`confirm(pool, { owner, id, input })` with the session owner, original ID and
unchanged input. Skip setup and submission.

Suppose the app and worker have separate disks and there’s no queue yet.
For a new **approved statement**, save an immutable snapshot with the owner,
revision and ordered inputs before returning 202. With permission,
edit a synthetic draft after saving and check that a retry produces the same
PDF. Recheck access to every page on download. Skip the live query and sample
route for this case.

For live rows, use the [monthly report facts](#plan-a-monthly-nextjs-report)
without `exampleFor`. Expect `database_queue` and read `nextCheck`.
Keep a queue that already meets the deadline.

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

**First time?** Preview the steps with the [verified files](#verify-the-release-offline).

```sh
node smoke-1.12.0.mjs "/absolute/path/to/unpacked folder" --forecast gemini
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

Use the [verified 1.12.0 files](#verify-the-release-offline). Replace
`gemini` with `mcpb` for the original MCPB.

```sh
node smoke-1.12.0.mjs "/absolute/path/to/unpacked folder" --report gemini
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

Use Node 22.24 or later. No model, account, npm install or editor setup
is needed. Download one unsigned bundle and the script separately into a
new private folder. Skip GitHub’s automatic source archives.

Check each file with `shasum -a 256 FILENAME` on macOS or
`sha256sum FILENAME` on Linux. Stop unless the SHA-256 values match.

- [primitive-worker-planner.zip](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.12.0)
  for Gemini CLI — `a9545dec9a778b827ec7a7b58ccbcb46026da2dc7b6e4e94ad3b87210d54b40e`
- Or use the [original 1.12.0 MCPB](#build-from-the-original-planner)
  and its digest below. Use `mcpb` in place of `gemini` in the examples.
- [smoke-1.12.0.mjs](https://raw.githubusercontent.com/primitivesystemsdev/primitive-worker-planner/v1.12.0/smoke-1.12.0.mjs)
  for either bundle — `f0f3c58df46ce3d146766d9a75aefe2881c1759ee67986aab57d1d3907a49c8b`

Unpack the verified bundle as a ZIP into its own new private folder.
Review the script and server. From the script directory, pass the absolute
path to the folder containing `server.mjs`. The script checks five files
before starting the server with your permissions.

[Check the fee report](#check-a-fee-report-offline) with either bundle. For all
checks on the Gemini ZIP, omit the mode.

```sh
node smoke-1.12.0.mjs "/absolute/path/to/unpacked folder"
```

This checks all five guides, the fee calculation, six placement options,
the Next.js and SvelteKit examples and two sample deadlines.

<details>
<summary>Checks for older releases</summary>

Keep the [1.8.1 ZIP](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.8.1)
or [1.8.1 MCPB](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.8.1/primitive-worker-planner-1.8.1.mcpb)
with its [original checksums](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/v1.8.1/README.md#try-a-90-second-report-offline)
and [smoke-1.8.1.mjs](https://raw.githubusercontent.com/primitivesystemsdev/primitive-worker-planner/v1.8.1/smoke-1.8.1.mjs).
The 1.12.0 script rejects earlier releases.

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

For the [1.2.0 ZIP](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.2.0)
or [1.2.0 MCPB](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.2.0/primitive-worker-planner-1.2.0.mcpb),
keep the [1.2.0 instructions](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/v1.2.0/README.md#verify-the-release-offline)
and [smoke-1.2.mjs](https://raw.githubusercontent.com/primitivesystemsdev/primitive-worker-planner/v1.2.0/smoke-1.2.mjs).
For a 1.1.0 installation, use the original [1.1.0 checks](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/a2d9e74851394b98aa3041d4969326581b22f8d8/README.md#verify-the-release-offline)
and [smoke.mjs](https://raw.githubusercontent.com/primitivesystemsdev/primitive-worker-planner/a2d9e74851394b98aa3041d4969326581b22f8d8/smoke.mjs)
for that version.

</details>

## Build from the original planner

Download the [original Worker Planner 1.12.0 MCPB](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.12.0/primitive-worker-planner-1.12.0.mcpb)
and check its SHA-256 digest before unpacking or building. Stop unless it matches

`4bc29fc8667fe74a5c52a134090cc4f70dbf68889d264365155a0554128c667a`

Both formats contain the same `server.mjs` with SHA-256
`8042f2f026fe14f25eb0e64c125b78ddf0d503a49a9786fa598d814e8dbeac49`.

Check out this repository at `v1.12.0`. In the checkout, use Python 3 with
the downloaded file in the parent directory.

```sh
python3 package.py ../primitive-worker-planner-1.12.0.mcpb rebuilt.zip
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

[planner-source]: https://github.com/primitivesystemsdev/examples/tree/worker-planner-v1.12.0/examples/worker-planner
[query]: https://github.com/primitivesystemsdev/examples/blob/fce29af429c2030d625591dd95323ed5e98e5de8/examples/postgres-report/README.md#use-your-own-tables
[setup]: https://github.com/primitivesystemsdev/examples/blob/fce29af429c2030d625591dd95323ed5e98e5de8/examples/first-worker-package/README.md#bring-your-own-postgresql-query
[bills]: https://github.com/primitivesystemsdev/examples/blob/fce29af429c2030d625591dd95323ed5e98e5de8/examples/postgres-report/README.md#try-a-query
[monthly]: https://github.com/primitivesystemsdev/examples/blob/422754104dae0df7c689f46cec90ccb4b0da0347/examples/first-worker-package/README.md#add-a-background-worker-to-nextjs
[recover]: https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.12.0/worker-pilot/agent/recover.md
