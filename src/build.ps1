[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$Html,
    [Parameter(Mandatory=$true)][string]$Output
)
$ErrorActionPreference = 'Stop'
$htmlFile = (Resolve-Path -LiteralPath $Html).Path
$outputFile = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Output)
if ([IO.Path]::GetExtension($outputFile) -ine '.exe') { throw 'Output must be an .exe file.' }
$null = New-Item -ItemType Directory -Force -Path ([IO.Path]::GetDirectoryName($outputFile))
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path $compiler)) { throw 'Use x64 Windows with .NET Framework 4.8.' }
$version = '1.0.3912.50'
$hash = '8DD696301D8E5AD8389F26B636329BBF35754B793974E82168B1F6DDA234EB07'
$cache = Join-Path $PSScriptRoot '.build'
$null = New-Item -ItemType Directory -Force -Path $cache
$package = Join-Path $cache "microsoft.web.webview2.$version.nupkg"
if (!(Test-Path -LiteralPath $package)) {
    $url = "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg"
    Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $package
}
if ((Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash -ne $hash) {
    throw 'Microsoft.Web.WebView2 package checksum mismatch.'
}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::OpenRead($package)
try {
    foreach ($name in @('lib/net462/Microsoft.Web.WebView2.Core.dll','runtimes/win-x64/native/WebView2Loader.dll','LICENSE.txt','NOTICE.txt')) {
        $entry = $zip.GetEntry($name)
        if (!$entry) { throw "SDK file missing: $name" }
        [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, (Join-Path $cache $entry.Name), $true)
    }
} finally { $zip.Dispose() }
foreach ($name in @('LICENSE.txt','NOTICE.txt')) {
    $original = (Get-FileHash (Join-Path $cache $name)).Hash
    $sourceFile = Join-Path $PSScriptRoot "WebView2-$name"
    if ((Get-FileHash $sourceFile).Hash -ne $original) {
        $a = [IO.File]::ReadAllText($sourceFile).Replace("`r`n","`n")
        $b = [IO.File]::ReadAllText((Join-Path $cache $name)).Replace("`r`n","`n")
        if ($a -cne $b) { throw "SDK notice does not match: $name" }
    }
}
# Use relative embedded resource paths. The legacy compiler treats a comma as a resource delimiter.
Copy-Item -LiteralPath $htmlFile -Destination (Join-Path $cache 'lesson.html')
Push-Location $PSScriptRoot
try {
    & $compiler /nologo /codepage:65001 /target:winexe /platform:x64 /optimize+ /warn:4 `
        /win32icon:app.ico /win32manifest:app.manifest /r:System.Windows.Forms.dll /r:System.Drawing.dll `
        /r:.build\Microsoft.Web.WebView2.Core.dll `
        /resource:.build\Microsoft.Web.WebView2.Core.dll,sdk.core `
        /resource:.build\WebView2Loader.dll,sdk.loader `
        /resource:.build\LICENSE.txt,sdk.license /resource:.build\NOTICE.txt,sdk.notice `
        /resource:.build\lesson.html,lesson "/out:$outputFile" Bootstrap.cs Viewer.cs
    if ($LASTEXITCODE) { throw "C# compilation failed ($LASTEXITCODE)." }
} finally { Pop-Location }
Get-FileHash -LiteralPath $outputFile -Algorithm SHA256
