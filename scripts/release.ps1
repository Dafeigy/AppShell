param(
    [Parameter(Mandatory = $true, Position = 0)]
    [string] $Version
)

$ErrorActionPreference = "Stop"

if ($Version -match '^v') {
    $Version = $Version.Substring(1)
}

if ($Version -notmatch '^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$') {
    throw "Version must use semantic version format x.y.z, for example 1.2.3."
}

$tag = "v$Version"
$status = git status --porcelain
if ($LASTEXITCODE -ne 0) { throw "Unable to read Git status." }
if ($status) { throw "Working tree must be clean before starting a release." }

$branch = git branch --show-current
if ($LASTEXITCODE -ne 0 -or -not $branch) {
    throw "Release must run from a named Git branch, not detached HEAD."
}

git remote get-url origin *> $null
if ($LASTEXITCODE -ne 0) { throw "Git remote 'origin' is required." }

git rev-parse --quiet --verify "refs/tags/$tag" *> $null
if ($LASTEXITCODE -eq 0) { throw "Tag '$tag' already exists locally." }

$package = Get-Content package.json -Raw | ConvertFrom-Json
if ($package.version -eq $Version) { throw "Version '$Version' is already current." }

npm version $Version --no-git-tag-version --ignore-scripts
if ($LASTEXITCODE -ne 0) { throw "npm could not update package.json and package-lock.json." }

$tauriConfigPath = "src-tauri/tauri.conf.json"
$tauriConfig = Get-Content $tauriConfigPath -Raw | ConvertFrom-Json
$tauriConfig.version = $Version
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText($tauriConfigPath, ($tauriConfig | ConvertTo-Json -Depth 100), $utf8NoBom)

$cargoManifestPath = "src-tauri/Cargo.toml"
$cargoManifest = Get-Content $cargoManifestPath -Raw
$cargoManifest = [regex]::Replace($cargoManifest, '(?m)^version\s*=\s*"[^"]+"', "version = `"$Version`"", 1)
[System.IO.File]::WriteAllText($cargoManifestPath, $cargoManifest, $utf8NoBom)

$cargoLockPath = "src-tauri/Cargo.lock"
$cargoLock = Get-Content $cargoLockPath -Raw
$appshellLockEntry = '(?s)(\[\[package\]\]\r?\nname = "appshell"\r?\nversion = ")[^"]+("'
if (-not [regex]::IsMatch($cargoLock, $appshellLockEntry)) {
    throw "Could not find the appshell package entry in Cargo.lock."
}
$cargoLock = [regex]::Replace($cargoLock, $appshellLockEntry, "`${1}$Version`${2}", 1)
[System.IO.File]::WriteAllText($cargoLockPath, $cargoLock, $utf8NoBom)

$files = @(
    "package.json",
    "package-lock.json",
    "src-tauri/tauri.conf.json",
    "src-tauri/Cargo.toml",
    "src-tauri/Cargo.lock"
)
git add -- $files
if ($LASTEXITCODE -ne 0) { throw "Git could not stage version files." }

git commit -m "chore: release $tag"
if ($LASTEXITCODE -ne 0) { throw "Git could not create the release commit." }

git tag -a $tag -m "Release $tag"
if ($LASTEXITCODE -ne 0) { throw "Git could not create tag '$tag'." }

git push origin $branch
if ($LASTEXITCODE -ne 0) { throw "Could not push branch '$branch'; tag '$tag' remains local." }

git push origin "refs/tags/$tag"
if ($LASTEXITCODE -ne 0) { throw "Could not push tag '$tag'; the local tag remains available to retry." }

Write-Host "Released $tag. The tag push starts the Windows and Linux GitHub Actions builds."
