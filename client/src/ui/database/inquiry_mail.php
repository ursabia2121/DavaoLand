<?php

/**
 * Send inquiry notification emails. Configure client/src/ui/database/smtp_config.php for SMTP.
 *
 * @return array{sent: bool, transport: string, error?: string}
 */
function sendInquiryEmail(string $toEmail, string $subject, string $body, string $replyToEmail = "", string $replyToName = ""): array
{
    $toEmail = trim($toEmail);
    if ($toEmail === "" || !filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
        return ["sent" => false, "transport" => "none", "error" => "Invalid recipient."];
    }

    $configPath = __DIR__ . "/smtp_config.php";
    $smtp = is_file($configPath) ? require $configPath : ["enabled" => false];
    if (!empty($smtp["enabled"])) {
        $smtpResult = sendInquiryEmailSmtp($smtp, $toEmail, $subject, $body, $replyToEmail, $replyToName);
        if ($smtpResult["sent"]) {
            return $smtpResult;
        }
    }

    $fromEmail = trim((string) ($smtp["from_email"] ?? "noreply@restate.local"));
    $fromName = trim((string) ($smtp["from_name"] ?? "Restate"));
    $headers = "From: {$fromName} <{$fromEmail}>\r\n"
        . "MIME-Version: 1.0\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n";
    if ($replyToEmail !== "") {
        $rtName = $replyToName !== "" ? $replyToName : $replyToEmail;
        $headers .= "Reply-To: {$rtName} <{$replyToEmail}>\r\n";
    }
    $sent = @mail($toEmail, $subject, $body, $headers);
    return ["sent" => (bool) $sent, "transport" => "mail"];
}

/**
 * @param array<string, mixed> $smtp
 * @return array{sent: bool, transport: string, error?: string}
 */
function sendInquiryEmailSmtp(array $smtp, string $toEmail, string $subject, string $body, string $replyToEmail, string $replyToName): array
{
    $host = trim((string) ($smtp["host"] ?? ""));
    $port = (int) ($smtp["port"] ?? 587);
    $user = trim((string) ($smtp["username"] ?? ""));
    $pass = (string) ($smtp["password"] ?? "");
    $fromEmail = trim((string) ($smtp["from_email"] ?? $user));
    $fromName = trim((string) ($smtp["from_name"] ?? "Restate"));
    $encryption = strtolower(trim((string) ($smtp["encryption"] ?? "tls")));

    if ($host === "" || $user === "" || $fromEmail === "") {
        return ["sent" => false, "transport" => "smtp", "error" => "SMTP is not configured."];
    }

    $remote = ($encryption === "ssl" ? "ssl://" : "") . $host . ":" . $port;
    $errno = 0;
    $errstr = "";
    $fp = @stream_socket_client($remote, $errno, $errstr, 20, STREAM_CLIENT_CONNECT);
    if (!$fp) {
        return ["sent" => false, "transport" => "smtp", "error" => "SMTP connect failed: {$errstr}"];
    }

    stream_set_timeout($fp, 20);
    $read = static function () use ($fp): string {
        $data = "";
        while ($line = fgets($fp, 515)) {
            $data .= $line;
            if (isset($line[3]) && $line[3] === " ") {
                break;
            }
        }
        return $data;
    };
    $write = static function (string $cmd) use ($fp): void {
        fwrite($fp, $cmd . "\r\n");
    };

    $read();
    $write("EHLO localhost");
    $read();

    if ($encryption === "tls") {
        $write("STARTTLS");
        $resp = $read();
        if (strpos($resp, "220") === false) {
            fclose($fp);
            return ["sent" => false, "transport" => "smtp", "error" => "STARTTLS failed."];
        }
        if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
            fclose($fp);
            return ["sent" => false, "transport" => "smtp", "error" => "TLS negotiation failed."];
        }
        $write("EHLO localhost");
        $read();
    }

    $write("AUTH LOGIN");
    $read();
    $write(base64_encode($user));
    $read();
    $write(base64_encode($pass));
    $authResp = $read();
    if (strpos($authResp, "235") === false) {
        fclose($fp);
        return ["sent" => false, "transport" => "smtp", "error" => "SMTP authentication failed."];
    }

    $write("MAIL FROM:<{$fromEmail}>");
    $read();
    $write("RCPT TO:<{$toEmail}>");
    $read();
    $write("DATA");

    $headers = "From: {$fromName} <{$fromEmail}>\r\n"
        . "To: <{$toEmail}>\r\n"
        . "Subject: {$subject}\r\n"
        . "MIME-Version: 1.0\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n";
    if ($replyToEmail !== "") {
        $rtName = $replyToName !== "" ? $replyToName : $replyToEmail;
        $headers .= "Reply-To: {$rtName} <{$replyToEmail}>\r\n";
    }
    $payload = $headers . "\r\n" . str_replace("\n.", "\n..", $body);
    fwrite($fp, $payload . "\r\n.\r\n");
    $dataResp = $read();
    $write("QUIT");
    fclose($fp);

    $sent = strpos($dataResp, "250") !== false;
    return ["sent" => $sent, "transport" => "smtp", "error" => $sent ? null : "SMTP DATA failed."];
}
