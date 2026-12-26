# Worker Planner for Gemini CLI

A report takes 45 seconds. The request times out after ten. The report still
has to finish if the customer closes the tab. Where should it run?

This [Gemini CLI extension](https://geminicli.com/docs/extensions/reference/)
adds two local MCP tools. Use `choose_worker_placement` to decide where to
run a job and `compare_worker_counts` to check whether a queue can meet a
deadline. Neither tool starts jobs, inspects your project or provisions workers.

[Check the release offline](#verify-the-release-offline) before you connect it.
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
gemini extensions install https://github.com/primitivesystemsdev/primitive-worker-planner --ref v1.1.0 &&
gemini extensions disable primitive-worker-planner --scope user &&
gemini extensions enable primitive-worker-planner --scope workspace
```

If the release download fails, decline a fallback clone. The Git checkout
contains the packager. The [release ZIP](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.1.0)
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

## Verify the release offline

Use the **primitive-worker-planner.zip** [release asset](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.1.0).
Skip the automatic source archives.

The ZIP is unsigned. From the download directory, run
`shasum -a 256 primitive-worker-planner.zip` on macOS or
`sha256sum primitive-worker-planner.zip` on Linux. Stop unless the first
column matches this SHA-256 digest.

`99c9874f96ece162b1f4d2ad555bbc1338540d579c91ed672b46a179cd73aaf5`

Extract the ZIP into a new private folder only you can change. Review
[the offline check](smoke.mjs) and the server before running them. From a
checkout of `v1.1.0`, pass the absolute path of the folder that contains
`gemini-extension.json` and `server.mjs`.

```sh
node smoke.mjs "/absolute/path/to/unpacked folder"
```

It checks the manifest, server and chart bytes before starting the local
server with your permissions. It tests all six placement options and both
sample deadlines. It needs no Gemini session.

## Build from the original planner

Download the [original Worker Planner 1.1.0 MCPB](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.1.0/primitive-worker-planner-1.1.0.mcpb)
and check out this repository at `v1.1.0`. In the checkout, use Python 3
with the downloaded file in the parent directory.

```sh
python3 package.py ../primitive-worker-planner-1.1.0.mcpb rebuilt.zip
```

Compare the printed hash with the release hash. The packager checks the
pinned MCPB digest and copies the server, chart, license and third-party
notices unchanged. It adds only the Gemini manifest. It won't overwrite
an existing ZIP, install dependencies or make network requests.

## License

The [MIT license](LICENSE) covers this first-party example, including
`gemini-extension.json`, `package.py`, `smoke.mjs` and this guide.
The bundled [Worker Planner][planner-source]
retains its license and third-party notices.

[planner-source]: https://github.com/primitivesystemsdev/examples/tree/d477fc27abf4fe3a719aa46ff08e6ecc3e96d075/examples/worker-planner
