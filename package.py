"""Wrap the published planner in a reproducible Gemini CLI release. No network or installs."""
from hashlib import sha256
import json
from pathlib import Path
import sys
from zipfile import ZipFile, ZipInfo

PLANNER = "970f6fee169f1931ddf4d798e19eb445b8e54eb86086937ae61d7f80fd2098d7"
FILES = ("server.mjs", "comparison.html", "LICENSE", "THIRD-PARTY-NOTICES.txt")
MANIFEST = "gemini-extension.json"


def package(source, destination):
    with source.open("rb") as bundle:
        if sha256(bundle.read()).hexdigest() != PLANNER:
            raise SystemExit("Expected the original Worker Planner 1.2.0 MCPB.")
        bundle.seek(0)
        with ZipFile(bundle) as archive:
            files = {name: archive.read(name) for name in FILES}
    files[MANIFEST] = Path(__file__).with_name(MANIFEST).read_bytes()
    config = json.loads(files[MANIFEST])
    if config["name"] != "primitive-worker-planner" or config["version"] != "1.2.0":
        raise SystemExit("Expected the primitive-worker-planner 1.2.0 manifest.")
    with ZipFile(destination, "x") as archive:
        for name, data in files.items():
            member = ZipInfo(name)
            member.create_system = 3
            member.external_attr = 0o100644 << 16
            archive.writestr(member, data)
    print(sha256(destination.read_bytes()).hexdigest(), destination.name)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Usage: python3 package.py planner.mcpb extension.zip")
    package(Path(sys.argv[1]), Path(sys.argv[2]))
