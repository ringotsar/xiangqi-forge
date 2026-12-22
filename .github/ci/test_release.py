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

    def test_verify_release_supports_design_profile(self):
        design_artifact = self.fixtures / "xiangqi-forge-design-dist"
        (design_artifact / "design-dist").mkdir(parents=True)
        (design_artifact / "design-dist" / "index.html").write_text("<html>design</html>")
        index_hash = hashlib.sha256(b"<html>design</html>").hexdigest()
        (design_artifact / "design-dist.sha256").write_text(
            f"{index_hash}  design-dist/index.html\n"
        )
        design_digest = hashlib.sha256(f"{index_hash}  ./index.html\n".encode()).hexdigest()
        bun = self.root / "bin" / "bun"
        bun.write_text('#!/usr/bin/env bash\nprintf "%s\\n" "$@" > "$BUN_ARGS"\n')
        bun.chmod(0o755)
        env = self.env | {
            "ALPHA_RUN_ID": "10",
            "ALPHA_ATTEMPT": "1",
            "EXPECTED_DIGEST": design_digest,
            "ARTIFACT_NAME": "xiangqi-forge-design-dist",
            "ARTIFACT_SUBDIR": "design-dist",
            "ARTIFACT_MANIFEST": "design-dist.sha256",
            "VERIFY_PROFILE": "design",
            "DEPLOYMENT_URL": "https://design.example",
            "BUN_ARGS": str(self.root / "bun_args"),
        }
        result = subprocess.run(
            ["bash", ".github/ci/verify-release.sh"],
            cwd=ROOT,
            env=env,
            text=True,
            capture_output=True,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        args = (self.root / "bun_args").read_text()
        self.assertIn("--profile\ndesign\n", args)
        self.assertIn("https://design.example", args)


class DesignPromotionTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.fixtures = self.root / "fixtures"
        self.fixtures.mkdir()
        bin_dir = self.root / "bin"
        bin_dir.mkdir()
        gh = bin_dir / "gh"
        gh.write_text(
            '''#!/usr/bin/env python3
import json, os, pathlib, shutil, sys
root = pathlib.Path(os.environ["FIXTURES"])
args = sys.argv[1:]
if args[0] == "api":
    endpoint = args[-1]
    base_path, _, query = endpoint.partition("?")
    if base_path.endswith("/deployments"):
        env_name = "design-alpha" if "environment=design-alpha" in query else "design"
        f = root / f"deployments-{env_name}.json"
    elif "/deployments/" in base_path and base_path.endswith("/statuses"):
        dep_id = base_path.split("/deployments/")[1].split("/")[0]
        f = root / f"deployment-{dep_id}-statuses.json"
    elif base_path.endswith("/actions/artifacts"):
        f = root / "design-release-artifacts.json"
    elif base_path.endswith("/git/ref/tags/design-production-verified"):
        f = root / "git-ref-design-tag.json"
    elif "/git/tags/" in base_path:
        tag_sha = base_path.split("/git/tags/")[1]
        f = root / f"git-tag-{tag_sha}.json"
    elif base_path.endswith("/actions/workflows/ci.yml/runs"):
        head_sha = [p.split("=", 1)[1] for p in query.split("&") if p.startswith("head_sha=")][0]
        f = root / f"runs-{head_sha}.json"
    elif "/actions/runs/" in base_path:
        parts = base_path.split("/")
        run = parts[5]
        if len(parts) > 6 and parts[6] == "attempts":
            attempt = parts[7]
            f = root / (f"{run}-{attempt}-jobs.json" if parts[-1] == "jobs" else f"{run}-{attempt}.json")
        else:
            candidate = root / f"{run}.json"
            f = candidate if candidate.exists() else root / f"{run}-1.json"
    else:
        sys.exit(1)
    if not f.exists():
        print("gh: Not Found (HTTP 404)", file=sys.stderr)
        sys.exit(1)
    raw = f.read_text()
    if '"__not_found__": true' in raw:
        print("gh: Not Found (HTTP 404)", file=sys.stderr)
        sys.exit(1)
    if "--slurp" in args:
        parsed = json.loads(raw)
        if base_path.endswith("/deployments"):
            slurped = (
                parsed
                if isinstance(parsed, list) and parsed and isinstance(parsed[0], list)
                else [parsed]
            )
        else:
            slurped = parsed if isinstance(parsed, list) else [parsed]
        print(json.dumps(slurped))
    else:
        print(raw)
elif args[:2] == ["run", "download"]:
    name = args[args.index("--name") + 1]
    run = args[2]
    src = root / f"artifact-{run}-{name}"
    if not src.is_dir():
        sys.exit(1)
    shutil.copytree(src, pathlib.Path(args[args.index("--dir") + 1]))
else:
    sys.exit(1)
'''
        )
        gh.chmod(0o755)
        bun = bin_dir / "bun"
        bun.write_text(
            '''#!/usr/bin/env python3
import json, os, pathlib, sys
flags = json.loads((pathlib.Path(os.environ["FIXTURES"]) / "design-changed.json").read_text())
key = f"{sys.argv[-2]}..{sys.argv[-1]}"
mode = flags.get(key, True)
if mode == "fail":
    print("simulated design-scope failure", file=sys.stderr)
    sys.exit(3)
if mode == "bogus":
    print("design-changed=maybe")
    sys.exit(0)
print(f"design-changed={'true' if mode else 'false'}")
'''
        )
        bun.chmod(0o755)
        git = bin_dir / "git"
        git.write_text(
            '''#!/usr/bin/env python3
import json, os, pathlib, sys
ancestors = json.loads((pathlib.Path(os.environ["FIXTURES"]) / "ancestors.json").read_text())
key = f"{sys.argv[-2]}..{sys.argv[-1]}"
sys.exit(0 if ancestors.get(key, False) else 1)
'''
        )
        git.chmod(0o755)
        self.sha_prod = "1" * 40
        self.sha_release = "2" * 40
        self.sha_ancestor = "3" * 40
        self.write_json("design-changed.json", {})
        self.write_json("ancestors.json", {})
        self.write_json("deployments-design.json", [])
        self.write_json("deployments-design-alpha.json", [])
        self.write_json("design-release-artifacts.json", {"artifacts": []})
        self.digest_10 = self.make_design_artifact("10", "<html>v10</html>")
        self.write_json(
            "10-1.json",
            {
                "path": ".github/workflows/ci.yml",
                "event": "push",
                "head_branch": "main",
                "status": "completed",
                "conclusion": "success",
                "head_sha": self.sha_release,
            },
        )
        self.write_json(
            "10-1-jobs.json",
            [{"jobs": [{"name": "Verify Design Alpha deployment", "conclusion": "success"}]}],
        )
        self.runner_temp = self.root / "runner"
        self.runner_temp.mkdir()
        self.output = self.root / "output"
        self.env = os.environ | {
            "PATH": f"{bin_dir}:{os.environ['PATH']}",
            "FIXTURES": str(self.fixtures),
            "GITHUB_REPOSITORY": "owner/repo",
            "RUNNER_TEMP": str(self.runner_temp),
            "GITHUB_OUTPUT": str(self.output),
        }

    def write_json(self, name, data):
        (self.fixtures / name).write_text(json.dumps(data))

    def make_design_artifact(self, run_id, html):
        dest = self.fixtures / f"artifact-{run_id}-xiangqi-forge-design-dist"
        (dest / "design-dist").mkdir(parents=True)
        (dest / "design-dist" / "index.html").write_text(html)
        index_hash = hashlib.sha256(html.encode()).hexdigest()
        (dest / "design-dist.sha256").write_text(f"{index_hash}  design-dist/index.html\n")
        return hashlib.sha256(f"{index_hash}  ./index.html\n".encode()).hexdigest()

    def write_design_production_receipt(self, sha, run_id="40", attempt="1", verify="success"):
        """Install a verified Design production receipt (promote run 40 by default)."""
        self.write_json(
            "design-release-artifacts.json",
            {
                "artifacts": [
                    {
                        "id": 77,
                        "name": "xiangqi-forge-design-release",
                        "expired": False,
                        "created_at": "2026-12-21T00:00:00Z",
                        "workflow_run": {"id": int(run_id), "run_attempt": int(attempt)},
                    }
                ]
            },
        )
        self.write_json(
            f"{run_id}-{attempt}.json",
            {
                "path": ".github/workflows/promote.yml",
                "event": "workflow_dispatch",
                "head_branch": "main",
                "status": "completed",
                "conclusion": "success",
                "head_sha": "9" * 40,
            },
        )
        self.write_json(
            f"{run_id}-{attempt}-jobs.json",
            [{"jobs": [{"name": "Verify Design deployment", "conclusion": verify}]}],
        )
        dest = self.fixtures / f"artifact-{run_id}-xiangqi-forge-design-release"
        dest.mkdir(exist_ok=True)
        (dest / "release.json").write_text(
            json.dumps(
                {
                    "schema": 1,
                    "target": "design",
                    "promote_run_id": run_id,
                    "promote_attempt": attempt,
                    "design_run_id": "10",
                    "design_attempt": "1",
                    "sha": sha,
                    "digest": self.digest_10,
                }
            )
        )

    def write_design_production_tag(
        self, sha, message_sha=None, run_id="40", attempt="1", verify="success", pruned=False
    ):
        """Install the non-expiring annotated `design-production-verified` tag fixture."""
        tag_sha = "a" * 40
        self.write_json(
            "git-ref-design-tag.json",
            {
                "ref": "refs/tags/design-production-verified",
                "object": {"type": "tag", "sha": tag_sha},
            },
        )
        self.write_json(
            f"git-tag-{tag_sha}.json",
            {
                "object": {"type": "commit", "sha": sha},
                "message": json.dumps(
                    {
                        "schema": 1,
                        "target": "design",
                        "promote_run_id": run_id,
                        "promote_attempt": attempt,
                        "design_run_id": "10",
                        "design_attempt": "1",
                        "sha": sha if message_sha is None else message_sha,
                        "digest": self.digest_10,
                    }
                ),
            },
        )
        if pruned:
            self.write_json(f"{run_id}-{attempt}.json", {"__not_found__": True})
        else:
            self.write_json(
                f"{run_id}-{attempt}.json",
                {
                    "path": ".github/workflows/promote.yml",
                    "event": "workflow_dispatch",
                    "head_branch": "main",
                    "status": "completed",
                    "conclusion": "success",
                    "head_sha": "9" * 40,
                },
            )
            self.write_json(
                f"{run_id}-{attempt}-jobs.json",
                [{"jobs": [{"name": "Verify Design deployment", "conclusion": verify}]}],
            )

    def resolve_design(self, extra_env):
        if self.output.exists():
            self.output.unlink()
        shutil.rmtree(self.runner_temp, ignore_errors=True)
        self.runner_temp.mkdir()
        return subprocess.run(
            ["bash", ".github/ci/resolve-design-release.sh"],
            cwd=ROOT,
            env=self.env | extra_env,
            text=True,
            capture_output=True,
        )

    def test_design_target_promotes_verified_design_alpha(self):
        result = self.resolve_design({"TARGET": "design", "SOURCE_RUN_ID": "10", "SOURCE_ATTEMPT": "1"})
        self.assertEqual(result.returncode, 0, result.stderr)
        out = self.output.read_text()
        self.assertIn("should_deploy=true\n", out)
        self.assertIn(f"sha={self.sha_release}\n", out)
        self.assertIn(f"digest={self.digest_10}\n", out)

    def test_design_target_rejects_unverified_run(self):
        self.write_json("10-1-jobs.json", [{"jobs": []}])
        result = self.resolve_design({"TARGET": "design", "SOURCE_RUN_ID": "10", "SOURCE_ATTEMPT": "1"})
        self.assertNotEqual(result.returncode, 0)

    def test_production_skips_design_when_unchanged_since_last_deploy(self):
        self.write_design_production_receipt(self.sha_prod)
        self.write_json("design-changed.json", {f"{self.sha_prod}..{self.sha_release}": False})
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.output.read_text(), "should_deploy=false\n")

    def test_production_skips_design_when_release_is_ancestor_of_production(self):
        # An independent `target=design` promotion may publish a newer commit than an
        # older Beta promoted afterward; skip instead of downgrading the live charter.
        self.write_design_production_receipt(self.sha_prod)
        self.write_json("ancestors.json", {f"{self.sha_release}..{self.sha_prod}": True})
        self.write_json("design-changed.json", {f"{self.sha_prod}..{self.sha_release}": True})
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.output.read_text(), "should_deploy=false\n")

    def test_production_deploys_same_run_when_charter_changed(self):
        self.write_design_production_receipt(self.sha_prod)
        self.write_json("design-changed.json", {f"{self.sha_prod}..{self.sha_release}": True})
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        out = self.output.read_text()
        self.assertIn("should_deploy=true\n", out)
        self.assertIn("design_run_id=10\n", out)

    def test_production_paginates_design_alpha_deployments_across_pages(self):
        # Simulate `--paginate --slurp` returning two pages where the matching ancestor
        # sits on page 2 (beyond the first 100 deployments).
        newer_non_ancestor = "5" * 40
        self.write_json("10-1-jobs.json", [{"jobs": []}])
        self.write_design_production_receipt(self.sha_prod)
        self.write_json(
            "design-changed.json",
            {
                f"{self.sha_prod}..{self.sha_release}": True,
                f"{self.sha_ancestor}..{self.sha_release}": False,
            },
        )
        self.write_json(
            "deployments-design-alpha.json",
            [
                [{"id": 200, "sha": newer_non_ancestor}],
                [{"id": 9, "sha": self.sha_ancestor}],
            ],
        )
        self.write_json(
            "deployment-9-statuses.json",
            [{"state": "inactive"}, {"state": "success"}],
        )
        self.write_json(
            "ancestors.json",
            {
                f"{newer_non_ancestor}..{self.sha_release}": False,
                f"{self.sha_ancestor}..{self.sha_release}": True,
            },
        )
        self.write_json(
            f"runs-{self.sha_ancestor}.json",
            {"workflow_runs": [{"id": 30, "run_attempt": 1}]},
        )
        self.write_json(
            "30-1.json",
            {
                "path": ".github/workflows/ci.yml",
                "event": "push",
                "head_branch": "main",
                "status": "completed",
                "conclusion": "success",
                "head_sha": self.sha_ancestor,
            },
        )
        self.write_json(
            "30-1-jobs.json",
            [{"jobs": [{"name": "Verify Design Alpha deployment", "conclusion": "success"}]}],
        )
        digest_30 = self.make_design_artifact("30", "<html>ancestor</html>")
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        out = self.output.read_text()
        self.assertIn("should_deploy=true\n", out)
        self.assertIn("design_run_id=30\n", out)
        self.assertIn(f"digest={digest_30}\n", out)

    def test_production_reuses_ancestor_verified_design_alpha_when_app_run_skipped_design(self):
        self.write_json("10-1-jobs.json", [{"jobs": []}])
        self.write_design_production_receipt(self.sha_prod)
        self.write_json(
            "design-changed.json",
            {
                f"{self.sha_prod}..{self.sha_release}": True,
                f"{self.sha_ancestor}..{self.sha_release}": False,
            },
        )
        self.write_json("deployments-design-alpha.json", [{"id": 9, "sha": self.sha_ancestor}])
        self.write_json(
            "deployment-9-statuses.json",
            [{"state": "inactive"}, {"state": "success"}],
        )
        self.write_json("ancestors.json", {f"{self.sha_ancestor}..{self.sha_release}": True})
        self.write_json(
            f"runs-{self.sha_ancestor}.json",
            {"workflow_runs": [{"id": 30, "run_attempt": 1}]},
        )
        self.write_json(
            "30-1.json",
            {
                "path": ".github/workflows/ci.yml",
                "event": "push",
                "head_branch": "main",
                "status": "completed",
                "conclusion": "success",
                "head_sha": self.sha_ancestor,
            },
        )
        self.write_json(
            "30-1-jobs.json",
            [{"jobs": [{"name": "Verify Design Alpha deployment", "conclusion": "success"}]}],
        )
        digest_30 = self.make_design_artifact("30", "<html>ancestor</html>")
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        out = self.output.read_text()
        self.assertIn("should_deploy=true\n", out)
        self.assertIn("design_run_id=30\n", out)
        self.assertIn(f"digest={digest_30}\n", out)

    def test_production_recovers_earlier_inactive_success_after_newer_failed_deploy_on_same_sha(self):
        # A newer failed deploy on the same ancestor SHA must not poison `seen_shas` and
        # hide an earlier verified deployment that GitHub later marked `inactive`.
        self.write_json("10-1-jobs.json", [{"jobs": []}])
        self.write_design_production_receipt(self.sha_prod)
        self.write_json(
            "design-changed.json",
            {
                f"{self.sha_prod}..{self.sha_release}": True,
                f"{self.sha_ancestor}..{self.sha_release}": False,
            },
        )
        self.write_json(
            "deployments-design-alpha.json",
            [
                {"id": 12, "sha": self.sha_ancestor},
                {"id": 9, "sha": self.sha_ancestor},
            ],
        )
        self.write_json("deployment-12-statuses.json", [{"state": "failure"}])
        self.write_json(
            "deployment-9-statuses.json",
            [{"state": "inactive"}, {"state": "success"}],
        )
        self.write_json("ancestors.json", {f"{self.sha_ancestor}..{self.sha_release}": True})
        self.write_json(
            f"runs-{self.sha_ancestor}.json",
            {"workflow_runs": [{"id": 30, "run_attempt": 1}]},
        )
        self.write_json(
            "30-1.json",
            {
                "path": ".github/workflows/ci.yml",
                "event": "push",
                "head_branch": "main",
                "status": "completed",
                "conclusion": "success",
                "head_sha": self.sha_ancestor,
            },
        )
        self.write_json(
            "30-1-jobs.json",
            [{"jobs": [{"name": "Verify Design Alpha deployment", "conclusion": "success"}]}],
        )
        digest_30 = self.make_design_artifact("30", "<html>ancestor</html>")
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        out = self.output.read_text()
        self.assertIn("should_deploy=true\n", out)
        self.assertIn("design_run_id=30\n", out)
        self.assertIn(f"digest={digest_30}\n", out)

    def test_production_deduplicates_candidate_shas_in_design_alpha_fallback(self):
        # Historical duplicate successful deployments on the same unverified SHA must be
        # skipped on the second occurrence without querying statuses again.
        unverified_sha = "4" * 40
        self.write_json("10-1-jobs.json", [{"jobs": []}])
        self.write_design_production_receipt(self.sha_prod)
        self.write_json(
            "design-changed.json",
            {
                f"{self.sha_prod}..{self.sha_release}": True,
                f"{unverified_sha}..{self.sha_release}": False,
                f"{self.sha_ancestor}..{self.sha_release}": False,
            },
        )
        self.write_json(
            "deployments-design-alpha.json",
            [
                {"id": 11, "sha": unverified_sha},
                {"id": 12, "sha": unverified_sha},
                {"id": 9, "sha": self.sha_ancestor},
            ],
        )
        # Only id 11 gets a status fixture: if id 12 were queried, the stub `gh` would exit 1.
        self.write_json(
            "deployment-11-statuses.json",
            [{"state": "inactive"}, {"state": "success"}],
        )
        self.write_json(
            f"runs-{unverified_sha}.json",
            {"workflow_runs": [{"id": 29, "run_attempt": 1}]},
        )
        self.write_json(
            "29-1.json",
            {
                "path": ".github/workflows/ci.yml",
                "event": "push",
                "head_branch": "main",
                "status": "completed",
                "conclusion": "success",
                "head_sha": unverified_sha,
            },
        )
        self.write_json("29-1-jobs.json", [{"jobs": []}])
        self.write_json(
            "deployment-9-statuses.json",
            [{"state": "inactive"}, {"state": "success"}],
        )
        self.write_json(
            "ancestors.json",
            {
                f"{unverified_sha}..{self.sha_release}": True,
                f"{self.sha_ancestor}..{self.sha_release}": True,
            },
        )
        self.write_json(
            f"runs-{self.sha_ancestor}.json",
            {"workflow_runs": [{"id": 30, "run_attempt": 1}]},
        )
        self.write_json(
            "30-1.json",
            {
                "path": ".github/workflows/ci.yml",
                "event": "push",
                "head_branch": "main",
                "status": "completed",
                "conclusion": "success",
                "head_sha": self.sha_ancestor,
            },
        )
        self.write_json(
            "30-1-jobs.json",
            [{"jobs": [{"name": "Verify Design Alpha deployment", "conclusion": "success"}]}],
        )
        digest_30 = self.make_design_artifact("30", "<html>ancestor</html>")
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        out = self.output.read_text()
        self.assertIn("should_deploy=true\n", out)
        self.assertIn("design_run_id=30\n", out)
        self.assertIn(f"digest={digest_30}\n", out)

    def test_production_ignores_design_environment_deployment_sha(self):
        # Regression: the `design` environment deployment carries the dispatch commit
        # (`github.sha` on main), not the promoted release. Even when it equals the
        # release SHA with a success status, production must not skip the deploy on
        # that basis alone — only a verified production receipt may skip it.
        self.write_json("deployments-design.json", [{"id": 5, "sha": self.sha_release}])
        self.write_json("deployment-5-statuses.json", [{"state": "success"}])
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        out = self.output.read_text()
        self.assertIn("should_deploy=true\n", out)
        self.assertIn("design_run_id=10\n", out)

    def test_production_does_not_skip_on_unverified_receipt(self):
        # A receipt whose promotion never passed `Verify Design deployment` is not
        # trusted, even when its SHA equals the release SHA.
        self.write_design_production_receipt(self.sha_release, verify="failure")
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("should_deploy=true\n", self.output.read_text())

    def test_production_does_not_skip_on_mismatched_receipt_promote_run_id(self):
        # A receipt downloaded from run 40 whose body claims a different promote_run_id
        # must be rejected instead of skipping deployment.
        self.write_design_production_receipt(self.sha_release, run_id="40", attempt="1")
        receipt_path = self.fixtures / "artifact-40-xiangqi-forge-design-release" / "release.json"
        receipt = json.loads(receipt_path.read_text())
        receipt["promote_run_id"] = "99"
        receipt_path.write_text(json.dumps(receipt))
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("should_deploy=true\n", self.output.read_text())

    def test_check_design_changed_failure_fails_loudly_instead_of_skipping(self):
        # Regression: inside an `if` condition Bash suspends `set -e`, so a failing
        # `design-scope --check-range` used to look like "charter unchanged" and the
        # production deploy was silently skipped.
        self.write_design_production_receipt(self.sha_prod)
        self.write_json("design-changed.json", {f"{self.sha_prod}..{self.sha_release}": "fail"})
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertNotEqual(result.returncode, 0)
        self.assertNotIn("should_deploy=false", self.output.read_text() if self.output.exists() else "")

    def test_check_design_changed_bogus_output_fails_loudly(self):
        self.write_design_production_receipt(self.sha_prod)
        self.write_json("design-changed.json", {f"{self.sha_prod}..{self.sha_release}": "bogus"})
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertNotEqual(result.returncode, 0)
        self.assertNotIn("should_deploy=false", self.output.read_text() if self.output.exists() else "")

    def test_candidate_range_failure_fails_instead_of_promoting_stale_artifact(self):
        # Same guard on the ancestor-candidate path: an unreadable range must abort
        # instead of treating the candidate as covering the release.
        self.write_json("10-1-jobs.json", [{"jobs": []}])
        self.write_json("design-changed.json", {f"{self.sha_ancestor}..{self.sha_release}": "fail"})
        self.write_json("deployments-design-alpha.json", [{"id": 9, "sha": self.sha_ancestor}])
        self.write_json(
            "deployment-9-statuses.json",
            [{"state": "inactive"}, {"state": "success"}],
        )
        self.write_json("ancestors.json", {f"{self.sha_ancestor}..{self.sha_release}": True})
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertNotEqual(result.returncode, 0)
        self.assertNotIn("should_deploy=false", self.output.read_text() if self.output.exists() else "")

    def test_production_fails_loudly_when_artifact_expired(self):
        shutil.rmtree(self.fixtures / "artifact-10-xiangqi-forge-design-dist")
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertNotEqual(result.returncode, 0)

    def test_production_falls_back_to_verified_tag_when_receipt_artifact_expired(self):
        # After 90 days the receipt artifact expires; the annotated tag keeps
        # app-only production promotions skipping unchanged charters cleanly.
        self.write_json("design-release-artifacts.json", {"artifacts": []})
        self.write_design_production_tag(self.sha_prod)
        self.write_json("design-changed.json", {f"{self.sha_prod}..{self.sha_release}": False})
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.output.read_text(), "should_deploy=false\n")

    def test_production_trusts_verified_tag_when_promote_run_pruned_after_400_days(self):
        self.write_json("design-release-artifacts.json", {"artifacts": []})
        self.write_design_production_tag(self.sha_prod, pruned=True)
        self.write_json("design-changed.json", {f"{self.sha_prod}..{self.sha_release}": False})
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.output.read_text(), "should_deploy=false\n")

    def test_production_rejects_tag_with_unverified_promote_run(self):
        self.write_json("design-release-artifacts.json", {"artifacts": []})
        self.write_design_production_tag(self.sha_release, verify="failure")
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("should_deploy=true\n", self.output.read_text())

    def test_production_skips_failed_newest_receipt_and_uses_earlier_verified_receipt(self):
        # Paginated artifacts list where the newest receipt (run 41) belongs to a failed
        # promote run; resolution must fall back to the earlier verified receipt (run 40).
        self.write_json(
            "design-release-artifacts.json",
            [
                {
                    "artifacts": [
                        {
                            "name": "xiangqi-forge-design-release",
                            "expired": False,
                            "created_at": "2026-12-22T00:00:00Z",
                            "workflow_run": {"id": 41},
                        }
                    ]
                },
                {
                    "artifacts": [
                        {
                            "name": "xiangqi-forge-design-release",
                            "expired": False,
                            "created_at": "2026-12-21T00:00:00Z",
                            "workflow_run": {"id": 40},
                        }
                    ]
                },
            ],
        )
        self.write_json(
            "41-1.json",
            {
                "path": ".github/workflows/promote.yml",
                "event": "workflow_dispatch",
                "head_branch": "main",
                "status": "completed",
                "conclusion": "failure",
                "head_sha": "9" * 40,
            },
        )
        self.write_json("41-1-jobs.json", [{"jobs": []}])
        art_41 = self.fixtures / "artifact-41-xiangqi-forge-design-release"
        art_41.mkdir()
        (art_41 / "release.json").write_text(
            json.dumps(
                {
                    "schema": 1,
                    "target": "design",
                    "promote_run_id": "41",
                    "promote_attempt": "1",
                    "design_run_id": "10",
                    "design_attempt": "1",
                    "sha": "8" * 40,
                    "digest": self.digest_10,
                }
            )
        )
        self.write_json(
            "40-1.json",
            {
                "path": ".github/workflows/promote.yml",
                "event": "workflow_dispatch",
                "head_branch": "main",
                "status": "completed",
                "conclusion": "success",
                "head_sha": "9" * 40,
            },
        )
        self.write_json(
            "40-1-jobs.json",
            [{"jobs": [{"name": "Verify Design deployment", "conclusion": "success"}]}],
        )
        art_40 = self.fixtures / "artifact-40-xiangqi-forge-design-release"
        art_40.mkdir()
        (art_40 / "release.json").write_text(
            json.dumps(
                {
                    "schema": 1,
                    "target": "design",
                    "promote_run_id": "40",
                    "promote_attempt": "1",
                    "design_run_id": "10",
                    "design_attempt": "1",
                    "sha": self.sha_prod,
                    "digest": self.digest_10,
                }
            )
        )
        self.write_json("design-changed.json", {f"{self.sha_prod}..{self.sha_release}": False})
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.output.read_text(), "should_deploy=false\n")

    def test_design_target_rejects_superseded_attempt_when_newer_attempt_exists(self):
        # Because `xiangqi-forge-design-dist` is overwritten per run, promoting attempt 1
        # after attempt 2 started/failed could ship an unverified artifact.
        self.write_json("10.json", {"run_attempt": 2})
        result = self.resolve_design({"TARGET": "design", "SOURCE_RUN_ID": "10", "SOURCE_ATTEMPT": "1"})
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("newer attempt (2)", result.stderr)

    def test_production_rejects_superseded_alpha_attempt_when_newer_attempt_failed(self):
        # Same `overwrite: true` guard in `TARGET=production`: a newer failed attempt on
        # `ALPHA_RUN_ID` must never let production deploy the overwritten artifact.
        self.write_json("10.json", {"run_attempt": 2})
        self.write_json(
            "10-2.json",
            {
                "path": ".github/workflows/ci.yml",
                "event": "push",
                "head_branch": "main",
                "status": "completed",
                "conclusion": "failure",
                "head_sha": self.sha_release,
            },
        )
        self.write_json("10-2-jobs.json", [{"jobs": []}])
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("newer unverified attempt (2)", result.stderr)

    def test_production_ignores_prefix_matched_tag_array_without_stderr_noise(self):
        # GitHub returns a prefix-match array (HTTP 200) when only similar tags exist;
        # the resolver must fall through cleanly without jq errors on stderr.
        self.write_json("design-release-artifacts.json", {"artifacts": []})
        self.write_json(
            "git-ref-design-tag.json",
            [
                {
                    "ref": "refs/tags/design-production-verified-old",
                    "object": {"type": "tag", "sha": "a" * 40},
                }
            ],
        )
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("should_deploy=true\n", self.output.read_text())
        self.assertEqual(result.stderr, "")

    def test_production_rejects_tag_with_mismatched_commit_sha(self):
        self.write_json("design-release-artifacts.json", {"artifacts": []})
        self.write_design_production_tag(self.sha_release, message_sha="b" * 40)
        result = self.resolve_design(
            {"TARGET": "production", "RELEASE_SHA": self.sha_release, "ALPHA_RUN_ID": "10", "ALPHA_ATTEMPT": "1"}
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("should_deploy=true\n", self.output.read_text())


if __name__ == "__main__":
    unittest.main()
