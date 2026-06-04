$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Add-Type -AssemblyName System.Drawing

function New-TechBuyIcon {
    param([int]$Size)
    $bmp = New-Object System.Drawing.Bitmap $Size, $Size
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

    $rect = New-Object System.Drawing.Rectangle 0, 0, $Size, $Size
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $radius = [Math]::Max(2, [int]($Size * 0.25))
    $path.AddArc(0, 0, $radius * 2, $radius * 2, 180, 90)
    $path.AddArc($Size - $radius * 2, 0, $radius * 2, $radius * 2, 270, 90)
    $path.AddArc($Size - $radius * 2, $Size - $radius * 2, $radius * 2, $radius * 2, 0, 90)
    $path.AddArc(0, $Size - $radius * 2, $radius * 2, $radius * 2, 90, 90)
    $path.CloseFigure()

    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $rect,
        [System.Drawing.Color]::FromArgb(255, 59, 130, 246),
        [System.Drawing.Color]::FromArgb(255, 6, 182, 212),
        45
    )
    $g.FillPath($brush, $path)

    $fontSize = [Math]::Max(6, [int]($Size * 0.38))
    $font = New-Object System.Drawing.Font 'Segoe UI', $fontSize, [System.Drawing.FontStyle]::Bold
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
    $g.DrawString('TB', $font, [System.Drawing.Brushes]::White, $rect, $sf)

    $g.Dispose()
  return $bmp
}

function Save-Png {
    param($Bmp, $Path)
    $dir = Split-Path $Path -Parent
    if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    $Bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
}

function Save-Ico {
    param($Bmp, $Path)
    $icon = [System.Drawing.Icon]::FromHandle($Bmp.GetHicon())
    $fs = [System.IO.File]::Create($Path)
    $icon.Save($fs)
    $fs.Close()
    $icon.Dispose()
}

@(
    @{ Size = 16; Path = Join-Path $root 'favicon-16x16.png' }
    @{ Size = 32; Path = Join-Path $root 'favicon-32x32.png' }
    @{ Size = 180; Path = Join-Path $root 'apple-touch-icon.png' }
    @{ Size = 192; Path = Join-Path $root 'icons\icon-192.png' }
    @{ Size = 512; Path = Join-Path $root 'icons\icon-512.png' }
) | ForEach-Object {
    $bmp = New-TechBuyIcon -Size $_.Size
    Save-Png -Bmp $bmp -Path $_.Path
    Write-Host "OK $($_.Path)"
    if ($_.Size -eq 32) {
        $bmp32 = $bmp
    }
    $bmp.Dispose()
}

$bmp32 = New-TechBuyIcon -Size 32
Save-Ico -Bmp $bmp32 -Path (Join-Path $root 'favicon.ico')
$bmp32.Dispose()
Write-Host 'OK favicon.ico'
