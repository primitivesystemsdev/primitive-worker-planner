# Worker Planner for Gemini CLI

Two workers finish the slowest report in 62 seconds. Three bring that down to
45 seconds. With a 44-second deadline, even an empty queue won't help.

Use this [Gemini CLI extension](https://geminicli.com/docs/extensions/reference/)
to check whether a separate process and a queue would meet your deadline. It
adds one local MCP tool, `compare_worker_counts`. It runs a simulation. It
doesn't start jobs, inspect your project or provision workers.

[Check the release offline](#verify-the-release-offline) before you connect it.
You can also [try the six reports in a browser](https://primitivesystemsdev.github.io/examples/).

## Install for a project

Use Node.js 22.24.0 or newer and an existing Gemini CLI setup. Review the
[manifest](gemini-extension.json) and the [planner source](https://github.com/primitivesystemsdev/examples/tree/37b93b13f012ce30a0721a33017f768aed8db354/examples/worker-planner).
If you already have this planner connected, keep one copy.

Gemini CLI installs extensions for your user and enables them globally by
default. For a fresh install, run these commands from a trusted project to
limit the extension to that workspace. Stop on any error. Review the permission
prompt and keep your organization's extension policies in place.

```sh
gemini extensions install https://github.com/primitivesystemsdev/primitive-worker-planner --ref v1.0.0 &&
gemini extensions disable primitive-worker-planner --scope user &&
gemini extensions enable primitive-worker-planner --scope workspace
```

If the release download fails, decline a fallback clone. The Git checkout
contains the packager. The [release ZIP](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.0.0)
contains the bundled server.

Restart Gemini CLI. Use `/mcp` to check that `worker_planner` exposes
`compare_worker_counts`. The planner needs no API key or npm install.
Gemini CLI's own sign-in and usage requirements still apply.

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

Use the **primitive-worker-planner.zip** [release asset](https://github.com/primitivesystemsdev/primitive-worker-planner/releases/tag/v1.0.0).
Skip the automatic source archives.

The ZIP is unsigned. Its SHA-256 is
`836e7b4eafb75058c658e37c4fd1b567f1d9e514d7ecfdcd00bd535152d74b19`.

Check the ZIP against that digest before extracting it into a private folder
only you can change. Review [the offline check](smoke.mjs) and the server
before running them. From this checkout, pass the absolute path of the
folder that contains `server.mjs`.

```sh
node smoke.mjs "/absolute/path/to/unpacked folder"
```

It checks the server and chart bytes, starts the local server with your
permissions and checks both sample deadlines. It needs no Gemini session.

## Build from the original planner

Download the [original Worker Planner 1.0.0 MCPB](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.0.0/primitive-worker-planner-1.0.0.mcpb)
and check out this repository at `v1.0.0`. In the checkout, use Python 3
with the downloaded file in the parent directory.

```sh
python3 package.py ../primitive-worker-planner-1.0.0.mcpb rebuilt.zip
```

Compare the printed hash with the release hash. The packager checks the
pinned MCPB digest and copies the server, chart, license and third-party
notices unchanged. It adds only the Gemini manifest. It won't overwrite
an existing ZIP, install dependencies or make network requests.

## License

The [MIT license](LICENSE) covers this first-party example, including
`gemini-extension.json`, `package.py`, `smoke.mjs` and this guide.
The bundled [Worker Planner](https://github.com/primitivesystemsdev/examples/tree/37b93b13f012ce30a0721a33017f768aed8db354/examples/worker-planner)
retains its license and third-party notices.
