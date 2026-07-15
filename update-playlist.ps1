$musicDir = Join-Path $PSScriptRoot "Music"
$audioExtensions = @(".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac")

if (-not (Test-Path -LiteralPath $musicDir)) {
  New-Item -ItemType Directory -Path $musicDir | Out-Null
}

$tracks = Get-ChildItem -LiteralPath $musicDir -File |
  Where-Object { $audioExtensions -contains $_.Extension.ToLowerInvariant() } |
  Sort-Object Name |
  ForEach-Object {
    [PSCustomObject]@{
      title = [System.IO.Path]::GetFileNameWithoutExtension($_.Name)
      file = $_.Name
    }
  }

$tracks |
  ConvertTo-Json -Depth 3 |
  Set-Content -LiteralPath (Join-Path $musicDir "playlist.json") -Encoding UTF8

Write-Host "Updated Music/playlist.json with $($tracks.Count) track(s)."
