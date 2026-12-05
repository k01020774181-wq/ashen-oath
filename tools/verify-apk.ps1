param([string]$Apk = 'outputs/Ashen-Oath-1.0.0.apk')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$webRoot = Join-Path (Split-Path $PSScriptRoot -Parent) 'web'
$archive = [System.IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $Apk))
try {
    if (@($archive.Entries | Where-Object { $_.FullName.Contains('\') }).Count) { throw 'APK has invalid Windows path separators' }
    foreach ($required in 'classes.dex','AndroidManifest.xml','resources.arsc') {
        if (-not $archive.GetEntry($required)) { throw "APK is missing $required" }
    }
    $verified = 0
    foreach ($file in Get-ChildItem -LiteralPath $webRoot -File -Recurse) {
        $relative = $file.FullName.Substring($webRoot.Length+1).Replace('\','/')
        $entry = $archive.GetEntry('assets/'+$relative)
        if (-not $entry) { throw "Missing packaged asset: $relative" }
        $stream = $entry.Open()
        $sha = [System.Security.Cryptography.SHA256]::Create()
        try { $inside = [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','') }
        finally { $stream.Dispose(); $sha.Dispose() }
        if ($inside -ne (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash) { throw "Stale packaged asset: $relative" }
        $verified++
    }
    Write-Output "APK contents verified: $verified assets match the source files."
} finally { $archive.Dispose() }
