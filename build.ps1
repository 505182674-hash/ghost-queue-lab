[CmdletBinding()]
param([switch]$Test)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $null = New-Item -ItemType Directory -Force -Path dist
    if ($Test) {
        node verify.cjs
        if ($LASTEXITCODE) { throw 'Application checks failed' }
    }
    node pack.cjs dist/lesson.html
    if ($LASTEXITCODE) { throw 'HTML packaging failed' }
    & ./src/build.ps1 -Html ./dist/lesson.html -Output ./dist/GhostQueue.exe
    $exe = Get-Item ./dist/GhostQueue.exe
    if ($exe.VersionInfo.FileVersion -ne '4.2.0.0') { throw 'Unexpected version' }
    if ((Get-AuthenticodeSignature $exe.FullName).Status -ne 'NotSigned') { throw 'Expected a new unsigned build' }
    $enc = [Text.Encoding]::GetEncoding(28591)
    if (!$enc.GetString([IO.File]::ReadAllBytes($exe.FullName)).Contains($enc.GetString([IO.File]::ReadAllBytes((Resolve-Path ./dist/lesson.html).Path)))) { throw 'Embedded lesson differs' }
    $hash = (Get-FileHash $exe.FullName -Algorithm SHA256).Hash
    "$hash  GhostQueue.exe" | Set-Content -Encoding ascii ./dist/SHA256SUMS.txt
} finally { Pop-Location }
