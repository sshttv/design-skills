"""Build from a reviewed candidate. Only a new version branch can publish."""
import hashlib
import os
from pathlib import Path
import subprocess
import sys
import json
import re
import optical_release as r

git = lambda *args: subprocess.check_output(["git",*args],text=True).strip()
def run(*args):
    subprocess.run(args, check=True)


def candidate(ref,head,base):
    match = re.fullmatch(r"refs/heads/release/optical-gradients/v("+r.SV+r")",ref)
    r.require(match, "Expected a versioned release branch")
    version=match[1]
    r.require(git("rev-list","--parents","-n","1",head).split()==[head,base],
              "Release candidate must be one commit on current main")
    changes = set(git("diff","--no-renames","--name-only",base,head).splitlines())
    r.require(changes=={str(r.DOC),str(r.JS)}, "The candidate may change only the two skill files")
    for file in changes:
        r.require(git("ls-tree",head,"--",file).startswith("100644 blob "), "Expected plain files")
    old=json.loads(git("show",base+":"+str(r.MANIFESTS[0])))["version"]
    r.require(r.numbers(version)>r.numbers(old),"Expected a new version")
    r.require(not git("tag","--list",r.NAME+"-v"+version),"This version is tagged already")
    return version


def main():
    command=sys.argv[1]
    r.require(command in ("test","publish"), "Unknown command")
    os.chdir(r.ROOT)
    head=git("rev-parse","HEAD")
    ref=os.getenv("GITHUB_REF","")
    live=(os.getenv("GITHUB_REPOSITORY")=="sshttv/design-skills" and
          os.getenv("GITHUB_EVENT_NAME")=="push" and ref.startswith("refs/heads/release/optical-gradients/"))
    if live:
        r.require(head==os.environ["GITHUB_SHA"],"Unexpected checkout")
        base=git("rev-parse","refs/remotes/origin/main")
        version=candidate(ref,head,base)
    else:
        r.require(command=="test","Only release branches can publish")
        version=json.loads(r.MANIFESTS[0].read_text())["version"]
    digest=r.assemble(r.ROOT,version)
    print(r.NAME, version, digest)
    if command=="test":
        if os.getenv("GITHUB_OUTPUT"):
            with open(os.environ["GITHUB_OUTPUT"],"a") as f:
                print("digest="+digest,file=f)
        return
    r.require(digest==os.environ["TESTED_DIGEST"],"Build differs from tested ZIP")
    r.require(git("ls-remote","origin",ref).split()[0]==head, "Candidate has changed")
    tag=r.NAME+"-v"+version
    run("git","config","user.name","github-actions[bot]")
    run("git","config","user.email","41898282+github-actions[bot]@users.noreply.github.com")
    run("git","add","--",str(r.ARCHIVE),*map(str,r.READMES),*map(str,r.MANIFESTS))
    run("git","commit","-m","Release Optical Gradients "+version)
    run("git","tag",tag)
    run("git","push","--atomic","origin","HEAD:refs/heads/main","refs/tags/"+tag)
    url="https://github.com/sshttv/design-skills/raw/refs/tags/"+tag+"/"+str(r.ARCHIVE)
    notes=f"[Download Optical Gradients {version}]({url})\n\n[Installation and usage](https://github.com/sshttv/design-skills/blob/{tag}/{r.GUIDE})\n\nSHA-256 `{digest}`"
    run("gh","release","create",tag,str(r.ARCHIVE),"--verify-tag","--title","Optical Gradients "+version,"--notes",notes)


if __name__=="__main__":
    main()
