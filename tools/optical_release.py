"""Validate a release request and assemble the public Optical Gradients package.

The source export stays in a private workspace. Only SKILL.md (English) and
scripts/map.cjs may cross from that workspace into a release branch.
"""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import argparse
import hashlib
import json
import re

NAME = "optical-gradients"
BASE = Path("plugins") / NAME
SKILL = BASE / "skills" / NAME
DOC = SKILL / "SKILL.md"
JS = SKILL / "scripts/map.cjs"
MANIFESTS = tuple(BASE / f".{client}-plugin/plugin.json" for client in ("claude", "codex"))
ARCHIVE = Path("downloads") / (NAME + ".zip")
README = Path("README.md")
GUIDE = BASE / "README.md"
READMES = (README, GUIDE)
ROOT = Path(__file__).resolve().parents[1]
VERSION = r"(?:0|[1-9][0-9]{0,5})"
SV = rf"{VERSION}\.{VERSION}\.{VERSION}"


def require(ok, error):
    if not ok:
        raise ValueError(error)


def semver(s):
    text = str(s).strip()
    if text.count(".") == 1:
        text += ".0"
    require(re.fullmatch(SV, text), "Expected a numeric release version")
    return text


def numbers(version):
    return tuple(map(int, semver(version).split(".")))


def request(props, current):
    if (props.get("Author") != "Mine" or props.get("Status") != "Active"
            or props.get("Visibility") != "Public" or props.get("Skill name") != NAME
            or not props.get("Release")):
        return None
    release = semver(props["Release"])
    if release != semver(props.get("Version")) or numbers(release) <= numbers(current):
        return None
    return release


def extract(export, page, version):
    """Use the sole complete fenced JavaScript block in a private export."""
    require(export["id"].replace("-", "") == page.replace("-", ""), "Wrong source page")
    require(not export.get("files") and not export.get("directories"), "Unexpected attachments")
    text = export["markdown"]
    require(text.count("```javascript\n") == 1, "Expected exactly one renderer")
    guide, block = text.split("```javascript\n")
    code, end, rest = block.partition("\n```")
    require(end and not rest.strip() and "```" not in code, "Truncated or ambiguous renderer")
    require(('"version":"' + version + '"') in guide, "Guide version mismatch")
    require(('version:"' + version + '"') in code, "Renderer version mismatch")
    return (code + "\n").encode()


def validate(guide, script, version):
    require(semver(version) == version, "Expected major.minor.patch")
    md = guide.decode("utf-8")
    js = script.decode("utf-8")
    for data in (md, js):
        require(not re.search(r"[\u0400-\u04ff]|[\x00\r]|notion(?:[-_ ]page|://|[-_]file|\.(?:com|so))|collection://|user://|/Users/|/home/[^/]+/|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:ghp_|github_pat_|ntn_|sk-)[A-Za-z0-9_-]{15,}|BEGIN .*PRIVATE KEY", data, re.I), "Private or non-English content")
    require(md.startswith("---\nname: optical-gradients\n") and md.count('\n---\n') == 1, "Wrong skill")
    require(f'  version: "{version}"\n---' in md and f'# Optical Gradients {version}\n' in md
            and f'"version":"{version}"' in md, "Public instructions have a different version")
    require('engine:"optical-gradients",version:"'+version+'"' in js, "Engine version mismatch")
    require(all(x in md for x in ('--preflight','--select','--balance','--deliver','--render','4096','Never substitute')), "Incomplete instructions")
    require(js.endswith("\n") and len(js) > 10000, "Incomplete renderer")


def assemble(root, version):
    guide, script = [(root / entry).read_bytes() for entry in (DOC, JS)]
    validate(guide, script, version)
    old = [json.loads((root / p).read_text()) for p in MANIFESTS]
    previous = old[0]["version"]
    require(all(o["version"] == previous and o["name"] == NAME for o in old), "Manifests disagree")
    require(numbers(version) >= numbers(previous), "Refusing a downgrade")
    # Validate both pages before writing either. Only this skill's current
    # download and samples move forward. Historical tags stay pinned.
    updated = {}
    prefix = f"https://github.com/sshttv/design-skills/raw/refs/tags/{NAME}-v"
    before, after = f"{prefix}{previous}/", f"{prefix}{version}/"
    for page in READMES:
        text = (root / page).read_text()
        link = f"[Download Optical Gradients {previous}]({before}{ARCHIVE})"
        require(text.count(link) == 1, f"Missing or ambiguous pinned download in {page}")
        updated[page] = text.replace(
            link, f"[Download Optical Gradients {version}]({after}{ARCHIVE})"
        ).replace(f"]({before}", f"]({after}")
    for file, obj in zip(MANIFESTS, old):
        obj["version"] = version
        (root / file).write_text(json.dumps(obj, indent=2, ensure_ascii=False)+"\n")
    for page, text in updated.items():
        (root / page).write_text(text)
    package = root / ARCHIVE
    items = {f"{NAME}/SKILL.md": guide, f"{NAME}/scripts/map.cjs": script}
    with ZipFile(package, "w") as z:
        for key, data in items.items():
            info = ZipInfo(key, date_time=(2026,1,1,0,0,0))
            info.external_attr = 0o100644 << 16
            z.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(package) as z:
        require(z.namelist() == list(items) and all(z.read(k) == v for k,v in items.items()), "Corrupt ZIP")
    return hashlib.sha256(package.read_bytes()).hexdigest()


def main():
    cmd = argparse.ArgumentParser(description=__doc__)
    sub = cmd.add_subparsers(dest="command", required=True)
    build = sub.add_parser("build")
    build.add_argument("version")
    prepare = sub.add_parser("prepare")
    prepare.add_argument("private_input", type=Path)
    prepare.add_argument("expected_id")
    prepare.add_argument("english", type=Path)
    prepare.add_argument("output", type=Path)
    args = cmd.parse_args()
    if args.command == "build":
        print(assemble(ROOT, args.version))
        return
    data = json.loads(args.private_input.read_text())
    current = json.loads((ROOT / MANIFESTS[0]).read_text())["version"]
    target = request(data["properties"], current)
    if not target:
        print("No eligible release")
        return
    code = extract(data["export"], args.expected_id, target)
    doc = args.english.read_bytes()
    validate(doc, code, target)
    args.output.mkdir()
    (args.output / "scripts").mkdir()
    (args.output / "scripts/map.cjs").write_bytes(code)
    (args.output / "SKILL.md").write_bytes(doc)
    print(json.dumps({"version":target, "renderer_sha256":hashlib.sha256(code).hexdigest()}))


if __name__ == "__main__":
    main()
