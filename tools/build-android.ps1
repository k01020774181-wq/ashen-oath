param(
    [string]$SdkRoot = $env:ANDROID_HOME,
    [string]$JdkRoot = $env:JAVA_HOME,
    [string]$KeyStore = $env:ASHEN_KEYSTORE,
    [string]$KeyAlias = 'ashen-oath',
    [string]$Output = 'outputs/Ashen-Oath-1.0.0.apk'
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $projectRoot
if (-not $SdkRoot -or -not $JdkRoot) { throw 'Set ANDROID_HOME and JAVA_HOME, or pass -SdkRoot and -JdkRoot.' }
if (-not $KeyStore -or -not $env:ASHEN_STORE_PASSWORD) { throw 'Set ASHEN_KEYSTORE and ASHEN_STORE_PASSWORD for your own signing key.' }
$androidTools = Join-Path $SdkRoot 'build-tools/35.0.0'
$androidJar = Join-Path $SdkRoot 'platforms/android-35/android.jar'
$env:JAVA_HOME = $JdkRoot
$env:PATH = (Join-Path $JdkRoot 'bin') + ';' + $env:PATH
New-Item -ItemType Directory -Path 'build/android/classes','build/android/dex','build/android/res','outputs' -Force | Out-Null
function Invoke-Checked([string]$Tool, [string[]]$Arguments) {
    & $Tool @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Tool failed with exit $LASTEXITCODE" }
}
$sources = @(Get-ChildItem -LiteralPath 'android/src' -Filter '*.java' -Recurse | Select-Object -ExpandProperty FullName)
Invoke-Checked (Join-Path $JdkRoot 'bin/javac.exe') (@('-encoding','UTF-8','-source','8','-target','8','-bootclasspath',$androidJar,'-d','build/android/classes') + $sources)
Invoke-Checked (Join-Path $JdkRoot 'bin/jar.exe') @('cf','build/android/classes.jar','-C','build/android/classes','.')
Invoke-Checked (Join-Path $androidTools 'd8.bat') @('--lib',$androidJar,'--min-api','24','--output','build/android/dex','build/android/classes.jar')
Invoke-Checked (Join-Path $androidTools 'aapt2.exe') @('compile','--dir','android/res','-o','build/android/resources.zip')
Invoke-Checked (Join-Path $androidTools 'aapt2.exe') @('link','-o','build/android/base.apk','--manifest','android/AndroidManifest.xml','-I',$androidJar,'-A','web','--min-sdk-version','24','--target-sdk-version','35','build/android/resources.zip')
# Windows aapt2 emits backslashes inside nested asset names; Android needs slashes.
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::Open((Join-Path $projectRoot 'build/android/base.apk'), [System.IO.Compression.ZipArchiveMode]::Update)
try {
    foreach ($entry in @($archive.Entries | Where-Object { $_.FullName.Contains('\') })) {
        $replacement = $archive.CreateEntry($entry.FullName.Replace('\','/'))
        $source = $entry.Open()
        $target = $replacement.Open()
        try { $source.CopyTo($target) } finally { $source.Dispose(); $target.Dispose() }
        $entry.Delete()
    }
} finally { $archive.Dispose() }
Invoke-Checked (Join-Path $JdkRoot 'bin/jar.exe') @('uf','build/android/base.apk','-C','build/android/dex','classes.dex')
Invoke-Checked (Join-Path $androidTools 'zipalign.exe') @('-f','-p','4','build/android/base.apk','build/android/aligned.apk')
Invoke-Checked (Join-Path $androidTools 'apksigner.bat') @('sign','--ks',$KeyStore,'--ks-key-alias',$KeyAlias,'--ks-pass','env:ASHEN_STORE_PASSWORD','--key-pass','env:ASHEN_STORE_PASSWORD','--out',$Output,'build/android/aligned.apk')
Invoke-Checked (Join-Path $androidTools 'apksigner.bat') @('verify','--verbose',$Output)
& (Join-Path $PSScriptRoot 'verify-apk.ps1') -Apk $Output
Get-Item -LiteralPath $Output | Select-Object Name,Length
Get-FileHash -LiteralPath $Output -Algorithm SHA256
