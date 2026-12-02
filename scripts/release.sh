#!/bin/sh
set -eu

fail() {
    printf 'Error: %s\n' "$1" >&2
    exit 1
}

if [ "$#" -ne 1 ]; then
    fail "Usage: sh scripts/release.sh <version>, for example 1.2.3"
fi

version=$1
case "$version" in
    v*) version=${version#v} ;;
esac

case "$version" in
    ''|*[!0-9.]*|.*|*..*|*.)
        fail "Version must use semantic version format x.y.z, for example 1.2.3."
        ;;
esac

old_ifs=$IFS
IFS=.
set -- $version
IFS=$old_ifs
if [ "$#" -ne 3 ]; then
    fail "Version must contain exactly three numeric components: x.y.z."
fi
for component do
    case "$component" in
        0|[1-9]*) ;;
        *) fail "Version components must not contain leading zeroes." ;;
    esac
done

version="$1.$2.$3"
tag="v$version"

script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
repo_root=$(CDPATH= cd -- "$script_dir/.." && pwd)
cd "$repo_root"

if [ -n "$(git status --porcelain)" ]; then
    fail "Working tree must be clean before starting a release."
fi

branch=$(git branch --show-current)
if [ -z "$branch" ]; then
    fail "Release must run from a named Git branch, not detached HEAD."
fi

git remote get-url origin >/dev/null 2>&1 || fail "Git remote 'origin' is required."
if git rev-parse --quiet --verify "refs/tags/$tag" >/dev/null 2>&1; then
    fail "Tag '$tag' already exists locally."
fi

current_version=$(node -p "require('./package.json').version")
if [ "$current_version" = "$version" ]; then
    fail "Version '$version' is already current."
fi

npm version "$version" --no-git-tag-version --ignore-scripts

RELEASE_VERSION=$version node -e '
const fs = require("node:fs");
const version = process.env.RELEASE_VERSION;
const configPath = "src-tauri/tauri.conf.json";
const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
config.version = version;
fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);

const manifestPath = "src-tauri/Cargo.toml";
let manifest = fs.readFileSync(manifestPath, "utf8");
const updatedManifest = manifest.replace(/^version\s*=\s*"[^"]+"/m, `version = "${version}"`);
if (updatedManifest === manifest) throw new Error("Could not find the package version in Cargo.toml.");
fs.writeFileSync(manifestPath, updatedManifest);

const lockPath = "src-tauri/Cargo.lock";
let lock = fs.readFileSync(lockPath, "utf8");
const entry = /(\[\[package\]\]\r?\nname = "appshell"\r?\nversion = ")[^"]+("/;
const updatedLock = lock.replace(entry, `$1${version}$2`);
if (updatedLock === lock) throw new Error("Could not find the appshell package entry in Cargo.lock.");
fs.writeFileSync(lockPath, updatedLock);
'

git add -- package.json package-lock.json src-tauri/tauri.conf.json src-tauri/Cargo.toml src-tauri/Cargo.lock
git commit -m "chore: release $tag"
git tag -a "$tag" -m "Release $tag"

git push origin "$branch" || fail "Could not push branch '$branch'; the release commit and tag remain local."
git push origin "refs/tags/$tag" || fail "Could not push tag '$tag'; the local tag remains available to retry."

printf 'Released %s. The tag push starts the Windows and Linux GitHub Actions builds.\n' "$tag"
