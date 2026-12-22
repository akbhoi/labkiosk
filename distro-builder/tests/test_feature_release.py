#!/usr/bin/env python3
"""
distro-builder/tools/feature-release.py: whether the monthly feature release
has anything to release, and as which version. feature-release.yml only runs
these steps.

    PYTHONPYCACHEPREFIX=/tmp/pyc python3 -m unittest discover -s distro-builder/tests
"""

import importlib.machinery
import importlib.util
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest

sys.dont_write_bytecode = True

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.dirname(ROOT)


def load(name, path):
    loader = importlib.machinery.SourceFileLoader(name, path)
    spec = importlib.util.spec_from_loader(name, loader)
    module = importlib.util.module_from_spec(spec)
    loader.exec_module(module)
    return module


feature = load("feature_release", os.path.join(ROOT, "tools", "feature-release.py"))


class Versions(unittest.TestCase):
    def test_the_last_feature_tag_is_the_newest_minor_not_a_security_rebuild(self):
        tags = ["v4.0.0", "v5.0.0", "v5.0.7", "v4.0.3", "v2.10.0", "v2.9.0", "v5.1.0-rc1", "notes"]
        self.assertEqual(feature.last_feature_tag(tags), "v5.0.0")
        self.assertIsNone(feature.last_feature_tag(["v5.0.1", "latest"]))

    def test_the_next_release_is_the_next_minor(self):
        self.assertEqual(feature.next_version("5.0.0", "v5.0.0", ["v5.0.0", "v5.0.7"]), ("5.1.0", True))
        self.assertEqual(feature.next_version("5.9.0", "v5.9.0", ["v5.9.0"]), ("5.10.0", True))

    def test_a_version_raised_by_hand_is_released_as_it_is(self):
        self.assertEqual(feature.next_version("6.0.0", "v5.3.0", ["v5.3.0", "v5.3.2"]), ("6.0.0", False))

    def test_a_version_behind_the_last_release_is_refused(self):
        with self.assertRaises(ValueError):
            feature.next_version("5.0.0", "v5.1.0", ["v5.1.0"])

    def test_a_next_minor_that_is_already_tagged_is_refused(self):
        with self.assertRaises(ValueError):
            feature.next_version("5.0.0", "v5.0.0", ["v5.0.0", "v5.1.0"])

    def test_a_malformed_version_is_refused(self):
        for value in ("5.0", "5.0.0\n", "v5.0.0", "5.0.0-rc1"):
            with self.assertRaises(ValueError):
                feature.parse_version(value)


class Plan(unittest.TestCase):
    def setUp(self):
        self.repo = tempfile.mkdtemp(prefix="feature-release-")
        self.addCleanup(shutil.rmtree, self.repo)
        self.git("init", "--quiet", "--initial-branch=main")
        self.git("config", "user.name", "Test")
        self.git("config", "user.email", "test@example.invalid")
        self.write(feature.VERSION_FILE, "5.0.0\n")
        self.write("distro-builder/config/package-lists/kiosk.list.chroot", "chromium\n")
        self.commit("first")
        self.git("tag", "v5.0.0")

    def git(self, *args):
        subprocess.run(["git", "-C", self.repo, *args], check=True, capture_output=True)

    def write(self, path, text):
        full = os.path.join(self.repo, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "w", encoding="utf-8", newline="\n") as handle:
            handle.write(text)

    def commit(self, message):
        self.git("add", "--all")
        self.git("commit", "--quiet", "--message", message)

    def test_nothing_is_released_when_nothing_changed(self):
        plan = feature.plan(self.repo)
        self.assertFalse(plan["release"])
        self.assertEqual((plan["lastTag"], plan["version"], plan["bump"]), ("v5.0.0", "5.1.0", True))

    def test_tests_docs_and_other_folders_change_no_image(self):
        self.write("distro-builder/tests/test_new.py", "pass\n")
        self.write("distro-builder/README.md", "notes\n")
        self.write("cloudflare-control/src/index.ts", "export {};\n")
        self.commit("not the image")
        self.assertFalse(feature.plan(self.repo)["release"])
        self.assertTrue(feature.plan(self.repo, force=True)["release"])

    def test_a_change_to_the_image_is_released_as_the_next_minor(self):
        self.write("distro-builder/config/package-lists/kiosk.list.chroot", "chromium\nvainfo\n")
        self.commit("image")
        plan = feature.plan(self.repo)
        self.assertTrue(plan["release"])
        self.assertEqual((plan["base"], plan["version"], plan["bump"]), ("5.0.0", "5.1.0", True))

    def test_a_security_rebuild_off_main_is_not_the_last_feature_release(self):
        self.git("checkout", "--quiet", "--detach")
        self.write(feature.VERSION_FILE, "5.0.1\n")
        self.commit("security rebuild")
        self.git("tag", "v5.0.1")
        self.git("checkout", "--quiet", "main")
        self.assertEqual(feature.plan(self.repo)["lastTag"], "v5.0.0")

    def test_the_cli_answers_json_and_fails_with_a_message(self):
        script = os.path.join(ROOT, "tools", "feature-release.py")
        ok = subprocess.run([sys.executable, "-I", script, "plan", "--repo", self.repo],
                            capture_output=True, text=True, check=False)
        self.assertEqual(ok.returncode, 0, ok.stderr)
        self.assertIn('"release": false', ok.stdout)
        self.write(feature.VERSION_FILE, "5.0\n")
        bad = subprocess.run([sys.executable, "-I", script, "plan", "--repo", self.repo],
                             capture_output=True, text=True, check=False)
        self.assertEqual(bad.returncode, 1)
        self.assertIn("not a release version", bad.stderr)


class Workflow(unittest.TestCase):
    def read(self, name):
        with open(os.path.join(REPO, ".github", "workflows", name), "r", encoding="utf-8") as handle:
            return handle.read()

    def test_the_security_rebuild_runs_on_sunday_at_six_in_kolkata(self):
        self.assertRegex(self.read("security-rebuild.yml"), r'(?m)^\s*- cron: "30 0 \* \* 0"\s*$')

    def test_the_feature_release_runs_on_the_first_monday_at_six_in_kolkata(self):
        text = self.read("feature-release.yml")
        self.assertRegex(text, r'(?m)^\s*- cron: "30 0 \* \* 1"\s*$')
        self.assertIn('TZ=Asia/Kolkata date +%-d', text)
        self.assertRegex(text, r'"\$day" -gt 7')

    def test_the_feature_release_starts_the_tagged_build(self):
        text = self.read("feature-release.yml")
        self.assertIn('gh workflow run build-iso.yml --repo "$GITHUB_REPOSITORY" --ref "v$VERSION"', text)
        self.assertTrue(re.search(r"(?m)^on:\n(?:.*\n)*?\s+workflow_dispatch:", self.read("build-iso.yml")))


if __name__ == "__main__":
    unittest.main()
