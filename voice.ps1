# Generate per-line narration from story.json using Windows PowerShell 5.1.
# Run from any directory. Supply -FFmpeg path\to\ffmpeg.exe if needed.
[CmdletBinding()]
param(
    [string]$FFmpeg = $env:FFMPEG_EXE,
    [string]$VoiceName = 'Microsoft Huihui Desktop',
    [ValidateRange(-10,10)][int]$Rate = 1,
    [string]$Story = (Join-Path $PSScriptRoot 'story.json'),
    [string]$Output = (Join-Path $PSScriptRoot 'voice')
)
$ErrorActionPreference = 'Stop'
if (!$FFmpeg) {
    $local = Join-Path $PSScriptRoot '..\codec\ffmpeg.exe'
    if (Test-Path -LiteralPath $local -PathType Leaf) { $FFmpeg = $local }
    else { $FFmpeg = 'ffmpeg.exe' }
}
$encoder = (Get-Command $FFmpeg -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
$storyPath = (Resolve-Path -LiteralPath $Story).Path
$lines = @(([IO.File]::ReadAllText($storyPath, [Text.Encoding]::UTF8) | ConvertFrom-Json).lines)
if (!$lines.Count) { throw 'No lines in story.json.' }
$target = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Output)
$null = [IO.Directory]::CreateDirectory($target)
$ids = @{}
foreach ($line in $lines) {
    $id = [string]$line.id
    if ($id -notmatch '^[a-z0-9_-]+$' -or $id -match '^(con|prn|aux|nul|com[0-9]|lpt[0-9])$' -or $ids.ContainsKey($id)) {
        throw "Invalid or duplicate clip ID '$id'."
    }
    if ([string]::IsNullOrWhiteSpace($line.text)) { throw "Missing dialogue for '$id'." }
    $ids[$id] = $true
}

function Read-Digits([string]$s) {
    return (($s.ToCharArray() | ForEach-Object { '零一二三四五六七八九'[[int]$_ - 48] }) -join '')
}
function Read-Number([string]$s) {
    $parts = $s.Split('.')
    $integer = $parts[0]
    if ($integer.Length -gt 4 -or $integer.StartsWith('0')) { $result = Read-Digits $integer }
    else {
        $result = ''
        $zero = $false
        for ($i = 0; $i -lt $integer.Length; $i++) {
            $d = [int]$integer[$i] - 48
            $place = $integer.Length - $i - 1
            if ($d -eq 0) { $zero = $true; continue }
            if ($zero) { $result += '零'; $zero = $false }
            if (!($i -eq 0 -and $d -eq 1 -and $place -eq 1)) {
                $result += '零一二三四五六七八九'[$d]
            }
            $result += @('', '十', '百', '千')[$place]
        }
    }
    if ($parts.Length -eq 2) { $result += '点' + (Read-Digits $parts[1]) }
    return $result
}
function Spoken-Text([string]$s) {
    $s = $s -replace '(?i)([0-9.]+)\s*km\s*/\s*h', '每小时$1公里'
    $s = $s -replace '(?i)([0-9.]+)\s*m\s*/\s*s', '每秒$1米'
    $s = $s -replace '([0-9.]+)\s*[%％]', '百分之$1'
    $s = $s -replace '(?i)([0-9.]+)\s*km\b', '$1公里'
    $s = $s -replace '(?i)([0-9.]+)\s*m\b', '$1米'
    $s = $s -replace '(?i)3D', '三维'
    $s = $s -replace '(?<![0-9.])2\s*辆', '两辆'
    $s = $s.Replace('〇', '零')
    $s = [regex]::Replace($s,'[0-9]+(?:\.[0-9]+)?',{ param($m) Read-Number $m.Value })
    return ($s -replace '(?<![一二三四五六七八九十百千])二百','两百').Trim()
}

Add-Type -AssemblyName System.Speech
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050,
    [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,
    [System.Speech.AudioFormat.AudioChannel]::Mono)
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$tmp = Join-Path $target ('.generate-' + [Guid]::NewGuid().ToString('N'))
$null = [IO.Directory]::CreateDirectory($tmp)
$pcmPath = Join-Path $tmp 'line.pcm'
$mp3Path = Join-Path $tmp 'line.mp3'
$total = 0
try {
    $synth.SelectVoice($VoiceName)
    $synth.Rate = $Rate
    foreach ($line in $lines) {
        # An optional spoken override can disambiguate a name or polyphonic character.
        $text = if ($line.spoken) { [string]$line.spoken } else { Spoken-Text $line.text }
        $clip = Join-Path $target ($line.id.ToString() + '.mp3')
        $buf = New-Object IO.MemoryStream
        try {
            $synth.SetOutputToAudioStream($buf, $fmt)
            $synth.Speak($text)
            $synth.SetOutputToNull()
            $pcm = $buf.ToArray()
        } finally { $buf.Dispose() }
        # Remove variable synthesizer tail silence. Preserve a short lead and 220 ms tail.
        $end = $pcm.Length
        while ($end -ge 2 -and [Math]::Abs([int][BitConverter]::ToInt16($pcm,$end-2)) -lt 24) { $end -= 2 }
        if ($end -lt 220) { throw "No audible speech generated for $($line.id)." }
        $raw = [byte[]]::new(1764 + $end + 9702)
        [Array]::Copy($pcm, 0, $raw, 1764, $end)
        [IO.File]::WriteAllBytes($pcmPath,$raw)
        & $encoder -nostdin -hide_banner -loglevel error -y -f s16le -ar 22050 -ac 1 -i $pcmPath -map_metadata -1 -c:a libmp3lame -b:a 64k $mp3Path
        if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $mp3Path)) { throw "Encoding failed for $($line.id)." }
        [IO.File]::Copy($mp3Path,$clip,$true)
        $duration = $raw.Length / 44100
        $total += $duration
        Write-Output ('{0}   {1:N2} s   {2}' -f $line.id,$duration,$text)
    }
    Write-Output ('Wrote {0} clips, {1:N2} seconds, to {2}' -f $lines.Count,$total,$target)
} finally {
    $synth.Dispose()
    foreach ($f in @($pcmPath,$mp3Path)) { if ([IO.File]::Exists($f)) { [IO.File]::Delete($f) } }
    [IO.Directory]::Delete($tmp,$false)
}
