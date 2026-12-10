[CmdletBinding()]
param([switch]$Test)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $framework = Join-Path $env:WINDIR 'Microsoft.NET'
    $csc = Join-Path $framework 'Framework64\v4.0.30319\csc.exe'
    if (!(Test-Path $csc)) { $csc = Join-Path $framework 'Framework\v4.0.30319\csc.exe' }
    $speech = Get-ChildItem (Join-Path $framework 'assembly\GAC_MSIL\System.Speech') -Filter System.Speech.dll -Recurse |
        Select-Object -First 1 -ExpandProperty FullName
    if (!$speech) { throw 'Install .NET Framework 4.8 with System.Speech.' }
    $null = New-Item -ItemType Directory -Force -Path dist
    $common = @('/nologo','/codepage:65001','/platform:anycpu','/optimize+',
        '/r:System.Drawing.dll','/r:System.Windows.Forms.dll',"/r:$speech",
        'src\Traffic.cs','src\MapArt.cs','src\Film.cs','src\Player.cs')
    & $csc '/target:winexe' '/win32icon:art\jam.ico' '/resource:src\cues.txt,cues' '/out:dist\GhostQueue.exe' @common src\LocalVoice.cs src\Window.cs
    if ($LASTEXITCODE) { throw 'Application compilation failed.' }
    $meta = (Get-Item dist\GhostQueue.exe).VersionInfo
    if ($meta.ProductVersion -ne '1.0.0.0' -or $meta.ProductName -ne ([string]::Concat([char]0x5E7D,[char]0x7075,[char]0x5835,[char]0x8F66))) {
        throw 'Unexpected application metadata.'
    }
    if ($Test) {
        & $csc '/target:exe' '/out:dist\Tests.exe' @common tests\Tests.cs
        if ($LASTEXITCODE) { throw 'Test compilation failed.' }
        & .\dist\Tests.exe
        if ($LASTEXITCODE) { throw 'Test failure.' }
    }
    $hash = (Get-FileHash dist\GhostQueue.exe -Algorithm SHA256).Hash.ToLowerInvariant()
    "$hash  GhostQueue.exe" | Set-Content dist\SHA256SUMS.txt -Encoding ascii
    Write-Output "Unsigned build  dist\GhostQueue.exe  $hash"
} finally {
    Pop-Location
}
