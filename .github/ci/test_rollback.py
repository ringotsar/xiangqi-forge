"""Exercise the rollback scripts without GitHub or Cloudflare credentials."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
OLD_DEPLOY = "11111111-1111-1111-1111-111111111111"
OLD_VERSION = "22222222-2222-2222-2222-222222222222"
NEW_DEPLOY = "33333333-3333-3333-3333-333333333333"
NEW_VERSION = "44444444-4444-4444-4444-444444444444"
OTHER_DEPLOY = "55555555-5555-5555-5555-555555555555"
HASH = "a" * 64
BUN = '''#!/usr/bin/env python3
import json, os, pathlib, sys
args = sys.argv[1:]
with open(os.environ["CALLS"], "a") as f: f.write(json.dumps(args) + "\\n")
status = pathlib.Path(os.environ["STATUS_FILE"])
if args[:3] == ["run", "wrangler", "deployments"]:
    if not status.exists(): sys.exit(1)
    print(status.read_text())
elif args[:3] == ["run", "wrangler", "deploy"]:
    if os.environ.get("FAIL_DEPLOY"): sys.exit(1)
    status.write_text(json.dumps({"id": os.environ["NEW_DEPLOY"], "versions": [{"version_id": os.environ["NEW_VERSION"], "percentage": 100}]}))
    print("Current Version ID: " + os.environ["NEW_VERSION"])
elif args[:3] == ["run", "wrangler", "rollback"]:
    status.write_text(json.dumps({"id": "66666666-6666-6666-6666-666666666666", "versions": [{"version_id": args[3], "percentage": 100}]}))
elif args[0].endswith("capture-index.ts"):
    if os.environ.get("FAIL_CAPTURE"): sys.exit(1)
    print(os.environ["HASH"])
elif args[0] == "scripts/ci/verify-deployment.ts":
    if os.environ.get("FAIL_VERIFY"): sys.exit(1)
else:
    sys.exit(1)
'''
GH = '''#!/usr/bin/env python3
import os, pathlib, sys
if sys.argv[1] != "api" or not sys.argv[-1].endswith("/approvals"): sys.exit(1)
print(pathlib.Path(os.environ["APPROVALS_FILE"]).read_text())
'''


def deployment(id_, version, percentage=100):
    return {"id": id_, "versions": [{"version_id": version, "percentage": percentage}]}


def approval(target="production", state="approved", type_="User"):
    return {"state": state, "user": {"type": type_}, "environments": [{"name": target + "-rollback"}]}


class RollbackTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.tmp = Path(self.temp.name)
        bin_dir = self.tmp / "bin"
        bin_dir.mkdir()
        for name, content in [("bun", BUN), ("gh", GH)]:
            path = bin_dir / name
            path.write_text(content)
            path.chmod(0o755)
        self.status = self.tmp / "status.json"
        self.status.write_text(json.dumps(deployment(OLD_DEPLOY, OLD_VERSION)))
        self.approvals = self.tmp / "approvals.json"
        self.approvals.write_text("[]")
        self.calls = self.tmp / "calls"
        self.env = os.environ | {
            "PATH": f"{bin_dir}:{os.environ['PATH']}", "STATUS_FILE": str(self.status), "APPROVALS_FILE": str(self.approvals), "CALLS": str(self.calls),
            "NEW_DEPLOY": NEW_DEPLOY, "NEW_VERSION": NEW_VERSION, "HASH": HASH, "TARGET": "production", "RELEASE_SHA": "a" * 40,
            "DEPLOYMENT_URL": "https://example.test", "GITHUB_WORKSPACE": str(ROOT), "GITHUB_REPOSITORY": "owner/repo", "GITHUB_RUN_ID": "123", "GITHUB_RUN_ATTEMPT": "1",
            "RUNNER_TEMP": str(self.tmp), "GITHUB_OUTPUT": str(self.tmp / "output"), "GITHUB_STEP_SUMMARY": str(self.tmp / "summary"),
            "CLOUDFLARE_ACCOUNT_ID": "account", "CLOUDFLARE_API_TOKEN": "token",
        }

    def script(self, name):
        return subprocess.run(["bash", str(ROOT / ".github/ci" / name)], env=self.env, cwd=ROOT, text=True, capture_output=True)

    def read_outputs(self):
        return dict(line.split("=", 1) for line in Path(self.env["GITHUB_OUTPUT"]).read_text().splitlines())

    def deploy_and_prepare(self):
        result = self.script("deploy-with-rollback.sh")
        self.assertEqual(result.returncode, 0, result.stderr)
        out = self.read_outputs()
        self.assertEqual(out["previous_version"], OLD_VERSION)
        self.assertEqual(out["new_version"], NEW_VERSION)
        self.assertEqual(out["previous_index_hash"], HASH)
        self.env.update({key.upper(): value for key, value in out.items()})
        result = self.script("prepare-rollback.sh")
        self.assertEqual(result.returncode, 0, result.stderr)
        out = self.read_outputs()
        self.env["APPROVAL_COUNT"] = out["approval_count"]
        self.env["PREPARE_ATTEMPT"] = out["attempt"]

    def test_approved_rollback_restores_previous_version_and_verifies(self):
        self.deploy_and_prepare()
        self.approvals.write_text(json.dumps([approval()]))
        result = self.script("execute-rollback.sh")
        self.assertEqual(result.returncode, 0, result.stderr)
        calls = self.calls.read_text()
        self.assertIn(OLD_VERSION, calls)
        self.assertIn('--index-sha256', calls)
        self.assertIn(HASH, calls)
        self.assertIn('Approve and deploy', Path(self.env["GITHUB_STEP_SUMMARY"]).read_text())

    def test_three_targets_use_the_correct_worker_and_approval(self):
        for target, worker in [("alpha", "xiangqi-forge-alpha"), ("beta", "xiangqi-forge-beta"), ("production", "xiangqi-forge")]:
            self.env["TARGET"] = target
            self.status.write_text(json.dumps(deployment(OLD_DEPLOY, OLD_VERSION)))
            self.approvals.write_text("[]")
            self.calls.write_text("")
            Path(self.env["GITHUB_OUTPUT"]).unlink(missing_ok=True)
            self.deploy_and_prepare()
            self.approvals.write_text(json.dumps([approval(target=target)]))
            result = self.script("execute-rollback.sh")
            self.assertEqual(result.returncode, 0, result.stderr)
            calls = [json.loads(line) for line in self.calls.read_text().splitlines()]
            rollback = next(call for call in calls if call[:3] == ["run", "wrangler", "rollback"])
            self.assertEqual(rollback[rollback.index("--name") + 1], worker)

    def test_failed_deploy_does_not_create_rollback_outputs(self):
        self.env["FAIL_DEPLOY"] = "1"
        self.assertNotEqual(self.script("deploy-with-rollback.sh").returncode, 0)
        self.assertFalse(Path(self.env["GITHUB_OUTPUT"]).exists())

    def test_no_approval_or_automatic_bot_approval_never_rolls_back(self):
        self.deploy_and_prepare()
        for records in [[], [approval(type_="Bot")], [approval(target="beta")], [approval(state="rejected")]]:
            self.approvals.write_text(json.dumps(records))
            result = self.script("execute-rollback.sh")
            self.assertNotEqual(result.returncode, 0)
        self.assertNotIn('"rollback"', self.calls.read_text())

    def test_old_approval_cannot_authorize_a_new_request(self):
        self.approvals.write_text(json.dumps([approval()]))
        self.deploy_and_prepare()
        self.assertNotEqual(self.script("execute-rollback.sh").returncode, 0)
        self.assertNotIn('"rollback"', self.calls.read_text())

    def test_previous_attempt_approval_cannot_be_reused(self):
        self.deploy_and_prepare()
        self.approvals.write_text(json.dumps([approval()]))
        self.env["GITHUB_RUN_ATTEMPT"] = "2"
        self.assertNotEqual(self.script("execute-rollback.sh").returncode, 0)
        self.assertNotIn('"rollback"', self.calls.read_text())

    def test_concurrent_deployment_prevents_rollback(self):
        self.deploy_and_prepare()
        self.approvals.write_text(json.dumps([approval()]))
        self.status.write_text(json.dumps(deployment(OTHER_DEPLOY, NEW_VERSION)))
        self.assertNotEqual(self.script("execute-rollback.sh").returncode, 0)
        self.assertNotIn('"rollback"', self.calls.read_text())

    def test_missing_baseline_still_deploys_but_never_offers_rollback(self):
        self.status.unlink()
        result = self.script("deploy-with-rollback.sh")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn('"deploy"', self.calls.read_text())
        self.assertFalse(Path(self.env["GITHUB_OUTPUT"]).exists())

    def test_unreadable_old_page_and_split_traffic_disable_rollback(self):
        for bad in ["page", "split"]:
            if bad == "page":
                self.env["FAIL_CAPTURE"] = "1"
            else:
                self.env.pop("FAIL_CAPTURE")
                self.status.write_text(json.dumps(deployment(OLD_DEPLOY, OLD_VERSION, 50)))
            result = self.script("deploy-with-rollback.sh")
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertFalse(Path(self.env["GITHUB_OUTPUT"]).exists())

    def test_rollback_verification_failure_is_reported(self):
        self.deploy_and_prepare()
        self.approvals.write_text(json.dumps([approval()]))
        self.env["FAIL_VERIFY"] = "1"
        self.assertNotEqual(self.script("execute-rollback.sh").returncode, 0)
        self.assertIn('"rollback"', self.calls.read_text())


if __name__ == "__main__":
    unittest.main()
