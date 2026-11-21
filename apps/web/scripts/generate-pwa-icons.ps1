Add-Type -AssemblyName System.Drawing

function Create-EdvouraIcon([int]$size, [string]$outPath) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

    $scale = [float]($size / 512.0)

    # Background clear (Dark theme)
    $g.Clear([System.Drawing.Color]::FromArgb(6, 14, 28))

    # Yellow Rounded Badge
    $badgeBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(245, 197, 24))
    $darkPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(6, 14, 28), [float](20.0 * $scale))
    
    $badgeRect = New-Object System.Drawing.RectangleF([float](24 * $scale), [float](24 * $scale), [float](464 * $scale), [float](464 * $scale))
    $radius = [float](80 * $scale)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc($badgeRect.X, $badgeRect.Y, $radius, $radius, 180, 90)
    $path.AddArc($badgeRect.Right - $radius, $badgeRect.Y, $radius, $radius, 270, 90)
    $path.AddArc($badgeRect.Right - $radius, $badgeRect.Bottom - $radius, $radius, $radius, 0, 90)
    $path.AddArc($badgeRect.X, $badgeRect.Bottom - $radius, $radius, $radius, 90, 90)
    $path.CloseFigure()

    $g.FillPath($badgeBrush, $path)
    $g.DrawPath($darkPen, $path)

    # Graduation Cap Diamond
    $darkBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(6, 14, 28))
    $capP1 = [System.Drawing.PointF]::new([float](256 * $scale), [float](90 * $scale))
    $capP2 = [System.Drawing.PointF]::new([float](400 * $scale), [float](165 * $scale))
    $capP3 = [System.Drawing.PointF]::new([float](256 * $scale), [float](230 * $scale))
    $capP4 = [System.Drawing.PointF]::new([float](112 * $scale), [float](165 * $scale))
    $capPoints = [System.Drawing.PointF[]]@($capP1, $capP2, $capP3, $capP4)
    $g.FillPolygon($darkBrush, $capPoints)

    # Cap Tassel Line & Circle
    $tasselPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 71, 87), [float](10.0 * $scale))
    $g.DrawLine($tasselPen, [float](375 * $scale), [float](175 * $scale), [float](410 * $scale), [float](235 * $scale))
    $tasselBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 71, 87))
    $g.FillEllipse($tasselBrush, [float](396 * $scale), [float](231 * $scale), [float](28 * $scale), [float](28 * $scale))

    # Iconic 3D Neo-Brutalist 'E'
    $ePoints = [System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new([float](160 * $scale), [float](250 * $scale)),
        [System.Drawing.PointF]::new([float](350 * $scale), [float](250 * $scale)),
        [System.Drawing.PointF]::new([float](350 * $scale), [float](295 * $scale)),
        [System.Drawing.PointF]::new([float](225 * $scale), [float](295 * $scale)),
        [System.Drawing.PointF]::new([float](225 * $scale), [float](325 * $scale)),
        [System.Drawing.PointF]::new([float](330 * $scale), [float](325 * $scale)),
        [System.Drawing.PointF]::new([float](330 * $scale), [float](365 * $scale)),
        [System.Drawing.PointF]::new([float](225 * $scale), [float](365 * $scale)),
        [System.Drawing.PointF]::new([float](225 * $scale), [float](395 * $scale)),
        [System.Drawing.PointF]::new([float](355 * $scale), [float](395 * $scale)),
        [System.Drawing.PointF]::new([float](355 * $scale), [float](440 * $scale)),
        [System.Drawing.PointF]::new([float](160 * $scale), [float](440 * $scale))
    )
    $g.FillPolygon($darkBrush, $ePoints)

    # Cyan Accent Sparkle Star
    $cyanBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(0, 210, 211))
    $cyanPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(6, 14, 28), [float](6.0 * $scale))
    $g.FillEllipse($cyanBrush, [float](377 * $scale), [float](287 * $scale), [float](36 * $scale), [float](36 * $scale))
    $g.DrawEllipse($cyanPen, [float](377 * $scale), [float](287 * $scale), [float](36 * $scale), [float](36 * $scale))

    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
    Write-Output "Successfully generated icon ($size x $size): $outPath"
}

$pubDir = "C:\Users\USER\.gemini\antigravity\scratch\edvoura_fresh\apps\web\public"
Create-EdvouraIcon 512 "$pubDir\icon-512.png"
Create-EdvouraIcon 192 "$pubDir\icon-192.png"
Create-EdvouraIcon 180 "$pubDir\apple-touch-icon.png"
