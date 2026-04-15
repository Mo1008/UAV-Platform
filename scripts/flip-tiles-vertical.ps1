param(
    [string]$TileRootRel = "public/geo/raster/imagery/low-risk-mask",
    [string]$WorkspaceRoot = "",
    [switch]$Backup,
    [switch]$WhatIf,
    [int]$PreviewCount = 20
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Resolve-WorkspaceRoot {
    param([string]$ProvidedRoot)

    if ($ProvidedRoot -and $ProvidedRoot.Trim().Length -gt 0) {
        return (Resolve-Path $ProvidedRoot).Path
    }

    $scriptDir = Split-Path -Parent $PSCommandPath
    return (Resolve-Path (Join-Path $scriptDir "..")).Path
}

function Get-RequiredCommand {
    param([string]$Name)

    $cmd = Get-Command $Name -ErrorAction SilentlyContinue
    if (-not $cmd) {
        throw "Required command not found: $Name. Please install ImageMagick and ensure 'magick' is in PATH."
    }
}

function ConvertTo-WindowsPath {
    param([string]$Path)

    return $Path -replace "/", "\\"
}

$root = Resolve-WorkspaceRoot -ProvidedRoot $WorkspaceRoot
$tileRootPath = Join-Path $root (ConvertTo-WindowsPath $TileRootRel)

if (-not (Test-Path $tileRootPath)) {
    $imageryRoot = Join-Path $root "public\\geo\\raster\\imagery"
    $existing = @()
    if (Test-Path $imageryRoot) {
        $existing = Get-ChildItem -Directory $imageryRoot | ForEach-Object { $_.Name }
    }

    throw (
        "Tile root does not exist: {0}`n" +
        "Given TileRootRel: {1}`n" +
        "Existing imagery folders: {2}`n" +
        "Tip: pass -TileRootRel public/geo/raster/imagery/<folder-name>"
    ) -f $tileRootPath, $TileRootRel, (($existing -join ", ") -replace "^$", "(none)")
}

$files = Get-ChildItem -Path $tileRootPath -Recurse -File -Filter "*.png"
$total = $files.Count

if ($total -eq 0) {
    Write-Host "No png tiles found under: $tileRootPath"
    exit 0
}

if ($WhatIf) {
    Write-Host "[WhatIf] Vertical flip (about X-axis)"
    Write-Host "Root:  $tileRootPath"
    Write-Host "Total: $total"

    $preview = $files | Select-Object -First ([Math]::Max(0, $PreviewCount))
    foreach ($f in $preview) {
        Write-Host ("[WhatIf] Would flip: {0}" -f $f.FullName)
    }

    if ($total -gt $preview.Count) {
        Write-Host ("[WhatIf] ... and {0} more files" -f ($total - $preview.Count))
    }

    exit 0
}

Get-RequiredCommand -Name "magick"

$success = 0
$failed = 0
$skipped = 0
$index = 0

foreach ($f in $files) {
    $index++
    $src = $f.FullName
    $tmp = "$src.flip.tmp.png"
    $bak = "$src.bak"

    try {
        if (Test-Path $tmp) {
            Remove-Item -Path $tmp -Force -ErrorAction SilentlyContinue
        }

        if ($Backup -and -not (Test-Path $bak)) {
            Copy-Item -Path $src -Destination $bak -Force
        }

        & magick $src -flip $tmp
        if ($LASTEXITCODE -ne 0 -or -not (Test-Path $tmp)) {
            throw "ImageMagick -flip failed"
        }

        # Use copy-replace instead of Move-Item to avoid "file already exists" errors.
        Copy-Item -Path $tmp -Destination $src -Force
        Remove-Item -Path $tmp -Force -ErrorAction SilentlyContinue
        $success++
    }
    catch {
        $failed++
        Write-Warning ("Failed: {0} ({1})" -f $src, $_.Exception.Message)
        if (Test-Path $tmp) {
            Remove-Item -Path $tmp -Force -ErrorAction SilentlyContinue
        }
    }

    if (($index % 500) -eq 0 -or $index -eq $total) {
        Write-Host ("Progress: {0}/{1} success={2} failed={3} skipped={4}" -f $index, $total, $success, $failed, $skipped)
    }
}

Write-Host "Done."
Write-Host ("Root:    {0}" -f $tileRootPath)
Write-Host ("Total:   {0}" -f $total)
Write-Host ("Success: {0}" -f $success)
Write-Host ("Failed:  {0}" -f $failed)
Write-Host ("Skipped: {0}" -f $skipped)

if ($failed -gt 0) {
    exit 1
}
