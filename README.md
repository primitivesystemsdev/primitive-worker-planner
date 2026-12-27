# Worker Planner for Gemini CLI

A report takes 45 seconds. The request times out after ten. The report still
has to finish if the customer closes the tab. Where should it run?

This [Gemini CLI extension](https://geminicli.com/docs/extensions/reference/)
adds two local MCP tools. Use `choose_worker_placement` to decide where to
run a job and `compare_worker_counts` to check whether a queue can meet a
deadline. Neither tool starts jobs, inspects your project or provisions workers.

[Try a 90-second report offline](#try-a-90-second-report-offline) before you connect it.
Or [preview the report route without PostgreSQL](#preview-a-report-route-before-choosing-a-database).
You can also [try the six reports in a browser](https://primitivesystemsdev.github.io/examples/).

## Install for a project

Use Node.js 22.24.0 or newer and an existing Gemini CLI setup. Review the
[manifest](gemini-extension.json) and the [planner source][planner-source].
If you already have this planner connected, keep one copy.

Gemini CLI installs extensions for your user and enables them globally by
default. For a fresh install, run these commands from a trusted project to
limit the extension to that workspace. Stop on any error. Review the permission
prompt and keep your organization's extension policies in place.

```sh
gemini extensions install https://github.com/primitivesystemsdev/primitive-worker-planner --ref v1.2.0 &&
gemini extensions disable primitive-worker-planner --scope user &&
gemini extensions enable primitive-worker-planner --scope workspace
```

If the release download fails, decline a fallback clone. The Git checkout
contains the packager. The [release ZIP](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.2.0)
contains the bundled server.

Restart Gemini CLI. Use `/mcp` to check that `worker_planner` exposes
`choose_worker_placement` and `compare_worker_counts`. The planner needs no
API key or npm install. Gemini CLI's own sign-in and usage requirements still
apply.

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

## Preview a report route before choosing a database

Suppose the report needs live orders from your app. You have no queue yet.
The app and worker might run on different machines. Ask for a small test
before you decide where to run the worker.

> Call `choose_worker_placement` with these facts. Show me the local example.
> Stop before creating files, downloading anything or running commands.

```json
{
  "mayRunInRequest": false,
  "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false,
  "sharedPrivateDisk": false,
  "calculation": "other",
  "jobSize": "unknown",
  "data": "sensitive",
  "includeExample": true
}
```

Expect `database_queue` and a PostgreSQL starter. The planner only returns
instructions. Leave out `includeExample` for the decision alone. A queue that
already meets the deadline stays in place, even if you ask for an example.

Already tried saving a request? Skip setup. Confirm the original ID and
input under the original owner in the same database.

For a new demo, review the commands before deciding whether to run them.
The first may download First Worker 0.52.0. Use a new, empty private folder,
Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Review the generated
files before running the route test. It uses synthetic requests to check
rejections such as a missing owner or an oversized body. It needs no
database, service or `pg` package. It never saves a job or tests recovery.

For a shared private disk, the optional example instead walks through a
local forecast. If you already tried saving `demo-1`, confirm it from the
original folder with unchanged files. If confirmation returns `succeeded`,
skip the worker step. For `pending`, run it once only if no worker is active,
then confirm again. Stop on errors, a missing ID or a conflict even if the
command exits successfully.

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
or the [original 1.2.0 MCPB](#build-from-the-original-planner). If you use
the MCPB, check its digest below and unpack it as a ZIP into a new private
folder. Stop if the digest differs.
No model, account, npm install or editor configuration is needed.

Download [the 1.2.0 `smoke-1.2.mjs`](https://raw.githubusercontent.com/primitivesystemsdev/primitive-worker-planner/v1.2.0/smoke-1.2.mjs)
separately into an empty private folder. Review the script and server. Check
`shasum -a 256 smoke-1.2.mjs` on macOS or `sha256sum smoke-1.2.mjs` on Linux.
Stop unless the first column is

`94a2d422eff9531291c91175c6e37ad70fab0a0b5e1d2deba6025bd3129bef91`

Pass the absolute path to the folder containing `server.mjs`. Use `mcpb`
instead of `gemini` for the OpenCode bundle.

```sh
node smoke-1.2.mjs "/absolute/path/to/unpacked folder" --report gemini
```

This checks the selected manifest, chart and server before asking the local
planner about one synthetic 90-second job. It never runs the job. A 10-second
request cannot wait for it, even with an empty queue (`lateEvenWithoutWaiting: 1`).
The report must finish after the tab closes. Read `nextCheck` and `guide` for
the case that fits.

- `workingQueue` keeps the existing queue if it meets the completion deadline.
- `oneMachine` uses a shared private directory on persistent local disk.
- `liveOrders` keeps database access with a worker that can read the orders.
- `fixedSnapshot` compares two hosts for a small, non-sensitive TypeScript calculation.

For a first Next.js job, [try the offline report kit](https://github.com/primitivesystemsdev/examples/releases/tag/next-offline-c1dea2ef).
Follow its checksum and `START.md` instructions on macOS or Linux with
Node 24.24+ in the 24.x line.
Choose the orders test for `liveOrders` or the TypeScript test for `fixedSnapshot`.
Both recover a result after a lost reply with no live job.

## Verify the release offline

Use the **primitive-worker-planner.zip** [release asset](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.2.0).
Skip the automatic source archives.

The ZIP is unsigned. From the download directory, run
`shasum -a 256 primitive-worker-planner.zip` on macOS or
`sha256sum primitive-worker-planner.zip` on Linux. Stop unless the first
column matches this SHA-256 digest.

`83416fbd2bcd60a5624546d56c0377a26c64ffb18e928c9abe35e122245dcff8`

Extract the ZIP into a new private folder only you can change. To check
the Gemini extension, use [the verified script](#try-a-90-second-report-offline)
or a checkout of `v1.2.0`. Review it and the server before running them. Pass
the absolute path to the folder with `gemini-extension.json` and `server.mjs`.

```sh
node smoke-1.2.mjs "/absolute/path/to/unpacked folder"
```

It checks the manifest, server and chart bytes before starting the local
server with your permissions. It tests all six placement options and both
sample deadlines. It checks the optional examples without running their
commands. It needs no Gemini session.

For a 1.1.0 installation, use the original [1.1.0 checks](https://github.com/primitivesystemsdev/primitive-worker-planner/blob/a2d9e74851394b98aa3041d4969326581b22f8d8/README.md#verify-the-release-offline)
and [smoke.mjs](https://raw.githubusercontent.com/primitivesystemsdev/primitive-worker-planner/a2d9e74851394b98aa3041d4969326581b22f8d8/smoke.mjs)
for that version.

## Build from the original planner

Download the [original Worker Planner 1.2.0 MCPB](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.2.0/primitive-worker-planner-1.2.0.mcpb)
and check its SHA-256 digest before unpacking or building. Stop unless it matches

`970f6fee169f1931ddf4d798e19eb445b8e54eb86086937ae61d7f80fd2098d7`

Check out this repository at `v1.2.0`. In the checkout, use Python 3 with
the downloaded file in the parent directory.

```sh
python3 package.py ../primitive-worker-planner-1.2.0.mcpb rebuilt.zip
```

Compare the printed hash with the release hash. The packager checks the
pinned MCPB digest and copies the server, chart, license and third-party
notices unchanged. It adds only the Gemini manifest. It won't overwrite
an existing ZIP, install dependencies or make network requests.

## License

The [MIT license](LICENSE) covers this first-party example, including
`gemini-extension.json`, `package.py`, both smoke scripts and this guide.
The bundled [Worker Planner][planner-source]
retains its license and third-party notices.

[planner-source]: https://github.com/primitivesystemsdev/examples/tree/05fd160bfa74834143397724fcfea457cdef8975/examples/worker-planner
