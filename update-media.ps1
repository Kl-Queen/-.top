$root = $PSScriptRoot
$folders = @{
  audio = @{
    dir = "Music"
    extensions = @(".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac")
  }
  video = @{
    dir = "Videos"
    extensions = @(".mp4", ".webm", ".mov", ".m4v")
  }
  image = @{
    dir = "Images"
    extensions = @(".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif")
  }
}

$manifest = [ordered]@{}

foreach ($type in @("audio", "video", "image")) {
  $folder = $folders[$type]
  $dir = Join-Path $root $folder.dir

  if (-not (Test-Path -LiteralPath $dir)) {
    New-Item -ItemType Directory -Path $dir | Out-Null
  }

  $manifest[$type] = @(
    Get-ChildItem -LiteralPath $dir -File |
      Where-Object { $folder.extensions -contains $_.Extension.ToLowerInvariant() } |
      Sort-Object Name |
      ForEach-Object {
        [PSCustomObject]@{
          title = [System.IO.Path]::GetFileNameWithoutExtension($_.Name)
          file = $_.Name
        }
      }
  )
}

$json = $manifest | ConvertTo-Json -Depth 4
$utf8 = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText((Join-Path $root "media.json"), $json, $utf8)

Write-Host "Updated media.json: audio=$($manifest.audio.Count), video=$($manifest.video.Count), image=$($manifest.image.Count)."
