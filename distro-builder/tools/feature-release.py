#!/usr/bin/env python3
"""
Plan the monthly feature release (feature-release.yml): whether main has
anything new for the image since its last feature release, and the version
to release it as.

A feature release is a tag vX.Y.0 on main; security rebuilds are patches of
one (vX.Y.1, ...) on commits no branch carries. The next feature release is
the next minor of the newest one on main, unless main already carries a
version that has no tag yet (a major raised by hand, such as 6.0.0): that
version is released as it is. Nothing is released when no file the image is
built from changed since the last feature release, because the release would
be the newest security rebuild under a new number.

    python3 distro-builder/tools/feature-release.py plan --repo .
"""

import argparse
import json
import os
import re
import subprocess
import sys

VERSION_FILE = "distro-builder/config/includes.chroot/usr/share/labkiosk/version"
STABLE_TAG = re.compile(r"^[vV]([0-9]{1,4})\.([0-9]{1,4})\.([0-9]{1,4})\Z")
VERSION = re.compile(r"^([0-9]{1,4})\.([0-9]{1,4})\.([0-9]{1,4})\Z")

# The files a release image is built from. Tests and documentation change no
# image, so a month of only those releases nothing.
IMAGE_SOURCE = (
    "distro-builder",
    ":(exclude)distro-builder/tests",
    ":(exclude)*.md",
)


def git(repo, *args):
    result = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True, check=False)
    if result.returncode not in (0, 1):
        raise RuntimeError(f"git {' '.join(args)} failed: {result.stderr.strip()}")
    return result


def parse_version(text):
    match = VERSION.match(text)
    if not match:
        raise ValueError(f"{text!r} is not a release version such as 5.1.0")
    return tuple(int(part) for part in match.groups())


def last_feature_tag(tags):
    """The newest vX.Y.0 tag of `tags`, or None."""
    features = []
    for tag in tags:
        match = STABLE_TAG.match(tag.strip())
        if match and int(match.group(3)) == 0:
            features.append((tuple(int(part) for part in match.groups()), tag.strip()))
    return max(features)[1] if features else None


def next_version(current, last_tag, all_tags):
    """
    The version to release and whether main's files must be bumped to it.
    `current` is the version main carries, `last_tag` its newest feature tag
    and `all_tags` every tag of the repository.
    """
    carried = parse_version(current)
    taken = {tag.strip().lstrip("vV") for tag in all_tags}
    if current not in taken:
        if last_tag is not None and carried <= parse_version(last_tag.lstrip("vV")):
            raise ValueError(f"main carries {current}, older than its last feature release {last_tag}")
        return current, False
    major, minor, _ = carried
    version = f"{major}.{minor + 1}.0"
    if version in taken:
        raise ValueError(f"main carries {current} and the next minor {version} is already tagged; "
                         "raise the version on main by hand")
    return version, True


def plan(repo, force=False):
    with open(os.path.join(repo, VERSION_FILE), "r", encoding="utf-8") as handle:
        current = handle.read().strip()
    merged = git(repo, "tag", "--merged", "HEAD").stdout.split()
    every = git(repo, "tag", "--list").stdout.split()
    last = last_feature_tag(merged)
    if last is None:
        changed = True
    else:
        changed = git(repo, "diff", "--quiet", last, "HEAD", "--", *IMAGE_SOURCE).returncode == 1
    version, bump = next_version(current, last, every)
    release = changed or force
    if not changed and not force:
        reason = f"Nothing the image is built from changed on main since {last}."
    elif not changed:
        reason = f"Nothing the image is built from changed since {last}, but the run was forced."
    else:
        reason = f"The image's source changed since {last}." if last else "No feature release yet."
    return {
        "release": release,
        "lastTag": last or "",
        "base": current,
        "version": version,
        "bump": bump,
        "reason": reason,
    }


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.strip().splitlines()[0])
    sub = parser.add_subparsers(dest="command", required=True)
    plan_parser = sub.add_parser("plan", help="whether to release, and as which version, as JSON")
    plan_parser.add_argument("--repo", default=".")
    plan_parser.add_argument("--force", action="store_true",
                             help="release even when the image's source did not change")
    args = parser.parse_args(argv)
    try:
        print(json.dumps(plan(args.repo, force=args.force)))
    except (OSError, RuntimeError, ValueError) as error:
        print(f"feature-release.py: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
