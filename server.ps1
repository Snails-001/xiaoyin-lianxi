param(
    [int]$Port = 8080
)

$ErrorActionPreference = "Stop"
$root = [System.IO.Path]::GetFullPath((Split-Path -Parent $MyInvocation.MyCommand.Path)).TrimEnd('\')
$rootPrefix = $root + '\'
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)

function Send-Response {
    param(
        [System.Net.Sockets.NetworkStream]$Stream,
        [int]$StatusCode,
        [string]$StatusText,
        [string]$ContentType,
        [byte[]]$Body,
        [bool]$HeadOnly = $false
    )

    $headers = @(
        "HTTP/1.1 $StatusCode $StatusText",
        "Content-Type: $ContentType",
        "Content-Length: $($Body.Length)",
        "Cache-Control: no-cache",
        "X-Content-Type-Options: nosniff",
        "X-Frame-Options: SAMEORIGIN",
        "Referrer-Policy: strict-origin-when-cross-origin",
        "Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-mWqkpQHrTxPM5HheZoIYc590arLv11X5eO7kf0EVH1Q='; style-src 'self' 'unsafe-inline'; img-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'",
        "Connection: close",
        "",
        ""
    ) -join "`r`n"
    $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($headers)
    $Stream.Write($headerBytes, 0, $headerBytes.Length)
    if (-not $HeadOnly -and $Body.Length -gt 0) {
        $Stream.Write($Body, 0, $Body.Length)
    }
    $Stream.Flush()
}

function Send-TextError {
    param(
        [System.Net.Sockets.NetworkStream]$Stream,
        [int]$StatusCode,
        [string]$StatusText,
        [string]$Message,
        [bool]$HeadOnly = $false
    )

    $body = [System.Text.Encoding]::UTF8.GetBytes($Message)
    Send-Response -Stream $Stream -StatusCode $StatusCode -StatusText $StatusText -ContentType "text/plain; charset=utf-8" -Body $body -HeadOnly $HeadOnly
}

try {
    $listener.Start()
    Write-Host "Xiaoyin Practice is running: http://127.0.0.1:$Port"
    Write-Host "Press Ctrl+C to stop."
} catch {
    Write-Error "Unable to listen on http://127.0.0.1:$Port. The port may already be in use."
    exit 1
}

try {
    while ($true) {
        $client = $listener.AcceptTcpClient()
        $stream = $null

        try {
            $client.ReceiveTimeout = 5000
            $client.SendTimeout = 5000
            $stream = $client.GetStream()
            $reader = New-Object System.IO.StreamReader -ArgumentList $stream
            $requestLine = $reader.ReadLine()

            if ([string]::IsNullOrWhiteSpace($requestLine)) {
                continue
            }

            while ($true) {
                $headerLine = $reader.ReadLine()
                if ([string]::IsNullOrEmpty($headerLine)) {
                    break
                }
            }

            $parts = $requestLine.Split(' ')
            if ($parts.Length -lt 2) {
                Send-TextError -Stream $stream -StatusCode 400 -StatusText "Bad Request" -Message "Bad request"
                continue
            }

            $method = $parts[0].ToUpperInvariant()
            $headOnly = $method -eq "HEAD"
            if ($method -ne "GET" -and -not $headOnly) {
                Send-TextError -Stream $stream -StatusCode 405 -StatusText "Method Not Allowed" -Message "Method not allowed" -HeadOnly $headOnly
                continue
            }

            $rawTarget = $parts[1]
            $pathOnly = ($rawTarget -split '\?', 2)[0]
            try {
                $decoded = [System.Uri]::UnescapeDataString($pathOnly)
            } catch {
                Send-TextError -Stream $stream -StatusCode 400 -StatusText "Bad Request" -Message "Invalid URL" -HeadOnly $headOnly
                continue
            }

            if ($decoded -eq "/") {
                $relative = "index.html"
            } else {
                $relative = $decoded.TrimStart('/').Replace('/', '\')
            }

            if ([string]::IsNullOrWhiteSpace($relative) -or [System.IO.Path]::IsPathRooted($relative)) {
                Send-TextError -Stream $stream -StatusCode 403 -StatusText "Forbidden" -Message "Forbidden" -HeadOnly $headOnly
                continue
            }

            $allowedFiles = @('index.html')
            $allowedPrefixes = @('assets\', 'src\')
            $isAllowed = $allowedFiles -contains $relative
            foreach ($prefix in $allowedPrefixes) {
                if ($relative.StartsWith($prefix, [System.StringComparison]::OrdinalIgnoreCase)) { $isAllowed = $true }
            }
            if (-not $isAllowed) {
                Send-TextError -Stream $stream -StatusCode 403 -StatusText "Forbidden" -Message "Forbidden" -HeadOnly $headOnly
                continue
            }
            if ($relative.Split('\') | Where-Object { $_.StartsWith('.') -or $_ -eq '..' }) {
                Send-TextError -Stream $stream -StatusCode 403 -StatusText "Forbidden" -Message "Forbidden" -HeadOnly $headOnly
                continue
            }

            $candidate = [System.IO.Path]::GetFullPath((Join-Path $root $relative))
            if (-not $candidate.StartsWith($rootPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
                Send-TextError -Stream $stream -StatusCode 403 -StatusText "Forbidden" -Message "Forbidden" -HeadOnly $headOnly
                continue
            }

            if (-not [System.IO.File]::Exists($candidate)) {
                Send-TextError -Stream $stream -StatusCode 404 -StatusText "Not Found" -Message "Not found" -HeadOnly $headOnly
                continue
            }

            $extension = [System.IO.Path]::GetExtension($candidate).ToLowerInvariant()
            $contentType = "application/octet-stream"
            switch ($extension) {
                ".html" { $contentType = "text/html; charset=utf-8" }
                ".css"  { $contentType = "text/css; charset=utf-8" }
                ".js"   { $contentType = "text/javascript; charset=utf-8" }
                ".mjs"  { $contentType = "text/javascript; charset=utf-8" }
                ".json" { $contentType = "application/json; charset=utf-8" }
                ".svg"  { $contentType = "image/svg+xml" }
                ".png"  { $contentType = "image/png" }
                ".ico"  { $contentType = "image/x-icon" }
            }

            $body = [System.IO.File]::ReadAllBytes($candidate)
            Send-Response -Stream $stream -StatusCode 200 -StatusText "OK" -ContentType $contentType -Body $body -HeadOnly $headOnly
        } catch {
            if ($null -ne $stream) {
                try {
                    Send-TextError -Stream $stream -StatusCode 500 -StatusText "Internal Server Error" -Message "Internal server error"
                } catch {
                    # The client may have closed the connection before a response was sent.
                }
            }
        } finally {
            if ($null -ne $stream) {
                $stream.Dispose()
            }
            $client.Close()
        }
    }
} finally {
    $listener.Stop()
}
