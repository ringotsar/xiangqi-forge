"""Offline tests for the release provenance and artifact gates."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
SHA = "a" * 40
GH = '''#!/usr/bin/env python3
import json, os, pathlib, shutil, sys
root = pathlib.Path(os.environ["FIXTURES"])
args = sys.argv[1:]
if args[0] == "api":
    path = args[-1].split("?")[0].split("/")
    run, attempt = path[5], path[7]
    name = f"{run}-{attempt}-jobs.json" if path[-1] == "jobs" else f"{run}-{attempt}.json"
    f = root / name
    if not f.exists(): sys.exit(1)
    print(f.read_text())
elif args[:2] == ["run", "download"]:
    name = args[args.index("--name") + 1]
    run = args[2]
    if (name == "xiangqi-forge-dist" and run != "10") or (name.startswith("xiangqi-forge-beta-release-") and run != "20"):
        sys.exit(1)
    dest = pathlib.Path(args[args.index("--dir") + 1])
    source = root / name
    if not source.is_dir(): sys.exit(1)
    shutil.copytree(source, dest)
else:
    sys.exit(1)
'''


class PromotionTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.fixtures = self.root / "fixtures"
        self.fixtures.mkdir()
        bin_dir = self.root / "bin"
        bin_dir.mkdir()
        gh = bin_dir / "gh"
        gh.write_text(GH)
        gh.chmod(0o755)
        self.artifact = self.fixtures / "xiangqi-forge-dist"
        (self.artifact / "dist").mkdir(parents=True)
        (self.artifact / "dist" / "index.html").write_text("<html>release</html>")
        index_hash = hashlib.sha256(b"<html>release</html>").hexdigest()
        (self.artifact / "dist.sha256").write_text(f"{index_hash}  dist/index.html\n")
        # The digest hashes the sorted, relative sha256sum manifest.
        self.digest = hashlib.sha256(f"{index_hash}  ./index.html\n".encode()).hexdigest()
        self.write_json("10-1.json", {"path": ".github/workflows/ci.yml", "event": "push", "head_branch": "main", "status": "completed", "conclusion": "success", "head_sha": SHA})
        self.write_json("10-1-jobs.json", [{"jobs": [{"name": "Verify Alpha deployment", "conclusion": "success"}]}])
        self.write_json("20-1.json", {"path": ".github/workflows/promote.yml", "event": "workflow_dispatch", "head_branch": "main", "status": "completed", "conclusion": "success"})
        self.write_json("20-1-jobs.json", [{"jobs": [{"name": "Verify Beta deployment", "conclusion": "success"}]}])
        self.receipt = self.fixtures / "xiangqi-forge-beta-release-1"
        self.receipt.mkdir()
        self.metadata = {"schema": 1, "target": "beta", "beta_run_id": "20", "beta_attempt": "1", "alpha_run_id": "10", "alpha_attempt": "1", "sha": SHA, "digest": self.digest}
        self.write_receipt()
        self.env = os.environ | {"PATH": f"{bin_dir}:{os.environ['PATH']}", "FIXTURES": str(self.fixtures), "GITHUB_REPOSITORY": "owner/repo", "SOURCE_ATTEMPT": "1", "RUNNER_TEMP": str(self.root / "runner"), "GITHUB_OUTPUT": str(self.root / "output")}
        Path(self.env["RUNNER_TEMP"]).mkdir()

    def write_json(self, name, data):
        (self.fixtures / name).write_text(json.dumps(data))

    def write_receipt(self):
        (self.receipt / "release.json").write_text(json.dumps(self.metadata))

    def resolve(self, target="production", source="20"):
        env = self.env | {"TARGET": target, "SOURCE_RUN_ID": source}
        return subprocess.run(["bash", ".github/ci/resolve-release.sh"], cwd=ROOT, env=env, text=True, capture_output=True)

    def test_beta_and_production_use_original_artifact(self):
        result = self.resolve()
        self.assertEqual(result.returncode, 0, result.stderr)
        output = Path(self.env["GITHUB_OUTPUT"]).read_text()
        self.assertIn(f"sha={SHA}\n", output)
        self.assertIn(f"digest={self.digest}\n", output)
        self.assertIn("alpha_run_id=10\nalpha_attempt=1\n", output)

    def test_beta_accepts_verified_alpha(self):
        result = self.resolve("beta", "10")
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_selected_attempts_resolve_their_own_receipts(self):
        # The build artifact is shared by every attempt of a CI run; each attempt
        # carries its own Beta receipt, and that receipt is what pins it.
        shutil.copy(self.fixtures / "10-1.json", self.fixtures / "10-2.json")
        shutil.copy(self.fixtures / "10-1-jobs.json", self.fixtures / "10-2-jobs.json")
        shutil.copy(self.fixtures / "20-1.json", self.fixtures / "20-2.json")
        shutil.copy(self.fixtures / "20-1-jobs.json", self.fixtures / "20-2-jobs.json")
        self.metadata.update(beta_attempt="2", alpha_attempt="2")
        receipt2 = self.fixtures / "xiangqi-forge-beta-release-2"
        receipt2.mkdir()
        (receipt2 / "release.json").write_text(json.dumps(self.metadata))
        self.env["SOURCE_ATTEMPT"] = "2"
        result = self.resolve()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("alpha_attempt=2", Path(self.env["GITHUB_OUTPUT"]).read_text())

    def test_alpha_id_is_not_a_production_source(self):
        self.assertNotEqual(self.resolve(source="10").returncode, 0)

    def test_beta_attempt_must_be_verified(self):
        self.write_json("20-1-jobs.json", [{"jobs": [{"name": "Verify Beta deployment", "conclusion": "failure"}]}])
        self.assertNotEqual(self.resolve().returncode, 0)

    def test_beta_run_must_succeed(self):
        self.write_json("20-1.json", {"path": ".github/workflows/promote.yml", "event": "workflow_dispatch", "head_branch": "main", "status": "completed", "conclusion": "failure"})
        self.assertNotEqual(self.resolve().returncode, 0)

    def test_alpha_attempt_must_be_verified(self):
        self.write_json("10-1-jobs.json", [{"jobs": []}])
        self.assertNotEqual(self.resolve("beta", "10").returncode, 0)

    def test_second_attempt_downloads_the_shared_build(self):
        # Only the fixed artifact name exists in the fixtures. A name embedding
        # the attempt would fail this download, which is exactly what blocked the
        # 2026-11-23 partial re-run of a `main` run.
        self.write_json("10-2.json", {"path": ".github/workflows/ci.yml", "event": "push", "head_branch": "main", "status": "completed", "conclusion": "success", "head_sha": SHA})
        self.write_json("10-2-jobs.json", [{"jobs": [{"name": "Verify Alpha deployment", "conclusion": "success"}]}])
        self.env["SOURCE_ATTEMPT"] = "2"
        result = self.resolve("beta", "10")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("alpha_attempt=2", Path(self.env["GITHUB_OUTPUT"]).read_text())

    def test_missing_beta_receipt_or_expired_build_fails(self):
        shutil.rmtree(self.receipt)
        self.assertNotEqual(self.resolve().returncode, 0)
        self.receipt.mkdir()
        self.write_receipt()
        shutil.rmtree(self.artifact)
        self.assertNotEqual(self.resolve().returncode, 0)

    def test_wrong_attempt_or_sha_in_receipt_fails(self):
        for key, value in [("beta_attempt", "2"), ("sha", "b" * 40)]:
            old = self.metadata[key]
            self.metadata[key] = value
            self.write_receipt()
            self.assertNotEqual(self.resolve().returncode, 0)
            self.metadata[key] = old

    def test_changed_artifact_is_rejected_even_with_updated_manifest(self):
        (self.artifact / "dist" / "other.txt").write_text("different")
        self.assertNotEqual(self.resolve().returncode, 0)

    def test_alpha_failure_and_wrong_beta_target_are_rejected(self):
        self.write_json("10-1.json", {"path": ".github/workflows/ci.yml", "event": "push", "head_branch": "main", "status": "completed", "conclusion": "failure", "head_sha": SHA})
        self.assertNotEqual(self.resolve().returncode, 0)
        self.metadata["target"] = "production"
        self.write_receipt()
        self.assertNotEqual(self.resolve().returncode, 0)

    def test_corrupt_manifest_fails(self):
        (self.artifact / "dist" / "index.html").write_text("corrupt")
        self.assertNotEqual(self.resolve("beta", "10").returncode, 0)

    def test_legacy_artifact_without_manifest_is_accepted_with_warning(self):
        (self.artifact / "dist.sha256").unlink()
        result = self.resolve("beta", "10")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("::warning::", result.stderr)

    def test_verifier_fetches_original_build_and_checks_digest(self):
        bun = self.root / "bin" / "bun"
        bun.write_text('#!/usr/bin/env bash\nprintf "%s\\n" "$@" > "$BUN_ARGS"\n')
        bun.chmod(0o755)
        env = self.env | {"ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1", "EXPECTED_DIGEST": self.digest, "DEPLOYMENT_URL": "https://beta.example", "BUN_ARGS": str(self.root / "bun_args")}
        result = subprocess.run(["bash", ".github/ci/verify-release.sh"], cwd=ROOT, env=env, text=True, capture_output=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        args = (self.root / "bun_args").read_text()
        self.assertIn("https://beta.example", args)
        self.assertIn("--dist", args)
        shutil.rmtree(Path(env["RUNNER_TEMP"]))
        Path(env["RUNNER_TEMP"]).mkdir()
        env["EXPECTED_DIGEST"] = "0" * 64
        (self.root / "bun_args").unlink()
        result = subprocess.run(["bash", ".github/ci/verify-release.sh"], cwd=ROOT, env=env, text=True, capture_output=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse((self.root / "bun_args").exists())

    def test_invalid_or_malicious_input_is_rejected(self):
        for source in ["0", "20;echo bad", "../20"]:
            self.assertNotEqual(self.resolve(source=source).returncode, 0)


if __name__ == "__main__":
    unittest.main()
