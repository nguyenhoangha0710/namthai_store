"""Run with python docs/labs/22-workspace-lab.py. Requires Node and npm with workspaces."""
import json
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def main():
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not npm:
        raise SystemExit("npm is required on PATH")

    # All files and the npm cache are scoped to a new throwaway directory.
    with TemporaryDirectory(prefix="nt-workspace-") as temp:
        root = Path(temp)
        env = dict(os.environ, npm_config_cache=str(root / ".npm-cache"),
                   npm_config_offline="true", npm_config_audit="false",
                   npm_config_fund="false", npm_config_update_notifier="false")

        def run(*args):
            print("$ npm", *args, flush=True)
            result = subprocess.run([npm, *args], cwd=root, env=env, check=True,
                                    stdout=subprocess.PIPE, text=True, encoding="utf-8")
            print(result.stdout.strip())
            return result.stdout

        write_json(root / "package.json",
                   {"name": "nt-lab", "private": True, "workspaces": ["apps/*"]})
        cases = {
            "api": ("API_STOCK", "const available = (onHand, reserved) => onHand - reserved",
                    "assert.equal(available(5, 2), 3)"),
            "web": ("WEB_TOTAL", "const total = (qty, price) => qty * price",
                    "assert.equal(total(2, 500000), 1000000)"),
        }
        for name, (marker, function, check) in cases.items():
            app = root / "apps" / name
            write_json(app / "package.json", {
                "name": "@nt/" + name, "private": True, "version": "1.0.0",
                "scripts": {"test": "node --test --test-reporter=tap sample.test.mjs"},
            })
            (app / "sample.test.mjs").write_text(
                "import test from 'node:test'\nimport assert from 'node:assert/strict'\n"
                f"{function}\ntest('{marker}', () => {{ {check} }})\n", encoding="utf-8")

        run("install", "--offline", "--ignore-scripts")
        lock = root / "package-lock.json"
        before = lock.read_bytes()
        packages = json.loads(before)["packages"]
        for name in cases:
            if f"apps/{name}" not in packages:
                raise RuntimeError(f"Missing workspace {name} in lockfile")

        api = run("run", "test", "--workspace=@nt/api")
        if "API_STOCK" not in api or "WEB_TOTAL" in api:
            raise RuntimeError("Unexpected result for API-only run")

        run("ci", "--offline", "--ignore-scripts")
        if before != lock.read_bytes():
            raise RuntimeError("Lockfile changed during npm ci")
        both = run("run", "test", "--workspaces")
        if not all(marker in both for marker, _, _ in cases.values()):
            raise RuntimeError("Expected both workspace tests")
    print("PASS: API alone, both workspaces, unchanged lockfile, lab cleaned up")


if __name__ == "__main__":
    main()
