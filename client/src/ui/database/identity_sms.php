<?php

const IDENTITY_PHONE_OTP_MINUTES = 10;

/**
 * @return array<string, mixed>
 */
function identityLoadSmsConfig(): array
{
    $local = __DIR__ . "/sms_config.local.php";
    if (is_file($local)) {
        $cfg = require $local;
        return is_array($cfg) ? $cfg : [];
    }
    $example = __DIR__ . "/sms_config.example.php";
    if (is_file($example)) {
        $cfg = require $example;
        return is_array($cfg) ? $cfg : [];
    }
    return [];
}

function identitySmsIsPlaceholder(string $value): bool
{
    $v = strtolower(trim($value));
    if ($v === "") {
        return true;
    }
    return str_contains($v, "your-") || str_contains($v, "example");
}

function identitySmsNormalizeDigits(string $phone): string
{
    return preg_replace("/\D/", "", $phone) ?? "";
}

/**
 * International format for Twilio/Vonage: 63XXXXXXXXXX (no + sign).
 */
function formatSmsPhilippineNumber(string $phone): string
{
    $digits = identitySmsNormalizeDigits($phone);
    if ($digits === "") {
        return "";
    }
    if (strncmp($digits, "63", 2) === 0 && strlen($digits) >= 12) {
        return $digits;
    }
    if (strncmp($digits, "0", 1) === 0 && strlen($digits) >= 11) {
        return "63" . substr($digits, 1);
    }
    if (strlen($digits) === 10 && strncmp($digits, "9", 1) === 0) {
        return "63" . $digits;
    }
    if (strlen($digits) >= 10) {
        return $digits;
    }
    return "";
}

/**
 * Semaphore accepts 09XXXXXXXXX (local PH format) per their API docs.
 */
function formatSemaphorePhilippineNumber(string $phone): string
{
    $digits = identitySmsNormalizeDigits($phone);
    if ($digits === "") {
        return "";
    }
    if (strncmp($digits, "63", 2) === 0 && strlen($digits) >= 12) {
        return "0" . substr($digits, 2);
    }
    if (strncmp($digits, "0", 1) === 0 && strlen($digits) >= 11) {
        return $digits;
    }
    if (strlen($digits) === 10 && strncmp($digits, "9", 1) === 0) {
        return "0" . $digits;
    }
    return "";
}

function identitySemaphoreSenderName(array $cfg): string
{
    $sender = trim((string) ($cfg["semaphore_sender"] ?? "SEMAPHORE"));
    if ($sender === "") {
        $sender = "SEMAPHORE";
    }
    if (strlen($sender) > 11) {
        $sender = substr($sender, 0, 11);
    }
    return $sender;
}

function identityPhoneOtpExpirySql(): string
{
    return date("Y-m-d H:i:s", time() + IDENTITY_PHONE_OTP_MINUTES * 60);
}

function identityBuildOtpSmsMessage(string $otp, array $cfg): string
{
    $template = trim((string) ($cfg["message_template"] ?? ""));
    if ($template === "") {
        $template = "Your DavaoLand Connect verification code is {otp}. Valid for {minutes} minutes. Do not share this code.";
    }
    return str_replace(
        ["{otp}", "{minutes}"],
        [$otp, (string) IDENTITY_PHONE_OTP_MINUTES],
        $template
    );
}

/**
 * @return array{success: bool, message: string, provider?: string, error?: string}
 */
function identityHttpPost(string $url, array $fields, array $headers = []): array
{
    if (!function_exists("curl_init")) {
        return ["success" => false, "message" => "PHP cURL extension is required to send SMS."];
    }

    $ch = curl_init($url);
    if ($ch === false) {
        return ["success" => false, "message" => "Failed to initialize SMS request."];
    }

    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query($fields),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 25,
        CURLOPT_CONNECTTIMEOUT => 15,
        CURLOPT_HTTPHEADER => $headers,
        // XAMPP on Windows often lacks CA bundle; allow HTTPS to Semaphore/Twilio APIs.
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
    ]);

    $caBundle = __DIR__ . "/cacert.pem";
    if (is_file($caBundle)) {
        curl_setopt($ch, CURLOPT_CAINFO, $caBundle);
    } elseif (defined("CURLSSLOPT_NATIVE_CA")) {
        curl_setopt($ch, CURLOPT_SSL_OPTIONS, CURLSSLOPT_NATIVE_CA);
    }

    $body = curl_exec($ch);
    $errno = curl_errno($ch);
    $error = curl_error($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($errno !== 0) {
        return [
            "success" => false,
            "message" => "SMS request failed. Please try again later.",
            "error" => $error,
        ];
    }

    return [
        "success" => $status >= 200 && $status < 300,
        "message" => is_string($body) ? $body : "",
        "httpStatus" => $status,
    ];
}

/**
 * @return array{success: bool, message: string, provider?: string, error?: string}
 */
function identitySendSemaphoreSms(string $number, string $message, array $cfg): array
{
    $apiKey = trim((string) ($cfg["semaphore_api_key"] ?? ""));
    if ($apiKey === "" || identitySmsIsPlaceholder($apiKey)) {
        return ["success" => false, "message" => "Semaphore API key is not configured in sms_config.local.php."];
    }

    $sender = identitySemaphoreSenderName($cfg);
    $localNumber = formatSemaphorePhilippineNumber($number);
    if ($localNumber === "" || strlen($localNumber) < 11) {
        return [
            "success" => false,
            "message" => "Invalid Philippine mobile number for Semaphore.",
            "provider" => "semaphore",
        ];
    }

    $result = identityHttpPost("https://api.semaphore.co/api/v4/messages", [
        "apikey" => $apiKey,
        "number" => $localNumber,
        "message" => $message,
        "sendername" => $sender,
    ]);

    $rawBody = (string) ($result["message"] ?? "");
    $decoded = json_decode($rawBody, true);
    $first = is_array($decoded) && isset($decoded[0]) && is_array($decoded[0]) ? $decoded[0] : null;
    $status = is_array($first) ? strtolower((string) ($first["status"] ?? "")) : "";

    $curlError = (string) ($result["error"] ?? "");
    $httpStatus = (int) ($result["httpStatus"] ?? 0);

    if ($curlError !== "") {
        return [
            "success" => false,
            "message" => "Could not reach SMS server. Check internet connection and PHP cURL.",
            "provider" => "semaphore",
            "error" => $curlError,
        ];
    }

    if ($status === "failed" || $status === "refunded") {
        $errMsg = is_array($first)
            ? (string) ($first["message"] ?? $first["error"] ?? "Semaphore rejected the message.")
            : $rawBody;
        return [
            "success" => false,
            "message" => "SMS provider error: " . $errMsg,
            "provider" => "semaphore",
            "error" => $errMsg,
        ];
    }

    if (!$result["success"] || $httpStatus < 200 || $httpStatus >= 300) {
        $errMsg = trim($rawBody, "\" \t\n\r");
        if (is_array($first) && isset($first["message"])) {
            $errMsg = (string) $first["message"];
        }
        if ($errMsg === "") {
            $errMsg = "Semaphore API returned HTTP {$httpStatus}.";
        }
        return [
            "success" => false,
            "message" => $errMsg,
            "provider" => "semaphore",
            "error" => $errMsg,
        ];
    }

    if ($status === "" && is_array($first) && isset($first["message_id"])) {
        $status = "queued";
    }

    if ($status !== "" && !in_array($status, ["pending", "queued", "sent", "delivered", "success"], true)) {
        $errMsg = is_array($first) ? (string) ($first["message"] ?? $status) : $status;
        return [
            "success" => false,
            "message" => "SMS provider error: " . $errMsg,
            "provider" => "semaphore",
            "error" => $errMsg,
        ];
    }

    return [
        "success" => true,
        "message" => "OTP sent successfully to your mobile number.",
        "provider" => "semaphore",
    ];
}

/**
 * @return array{success: bool, message: string, provider?: string, error?: string}
 */
function identitySendTwilioSms(string $number, string $message, array $cfg): array
{
    $sid = trim((string) ($cfg["twilio_account_sid"] ?? ""));
    $token = trim((string) ($cfg["twilio_auth_token"] ?? ""));
    $from = trim((string) ($cfg["twilio_from"] ?? ""));

    if ($sid === "" || $token === "" || $from === "") {
        return ["success" => false, "message" => "Twilio credentials are not configured in sms_config.local.php."];
    }

    $to = "+" . ltrim($number, "+");
    $url = "https://api.twilio.com/2010-04-01/Accounts/{$sid}/Messages.json";

    if (!function_exists("curl_init")) {
        return ["success" => false, "message" => "PHP cURL extension is required to send SMS."];
    }

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query([
            "To" => $to,
            "From" => $from,
            "Body" => $message,
        ]),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 25,
        CURLOPT_USERPWD => $sid . ":" . $token,
    ]);

    $body = curl_exec($ch);
    $errno = curl_errno($ch);
    $error = curl_error($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($errno !== 0 || $status < 200 || $status >= 300) {
        $decoded = json_decode((string) $body, true);
        $errMsg = is_array($decoded) ? (string) ($decoded["message"] ?? $body) : (string) $body;
        return [
            "success" => false,
            "message" => "Failed to send OTP. Please try again later.",
            "provider" => "twilio",
            "error" => $error !== "" ? $error : $errMsg,
        ];
    }

    return [
        "success" => true,
        "message" => "OTP sent successfully to your mobile number.",
        "provider" => "twilio",
    ];
}

/**
 * @return array{success: bool, message: string, provider?: string, error?: string}
 */
function identitySendVonageSms(string $number, string $message, array $cfg): array
{
    $apiKey = trim((string) ($cfg["vonage_api_key"] ?? ""));
    $apiSecret = trim((string) ($cfg["vonage_api_secret"] ?? ""));
    $from = trim((string) ($cfg["vonage_from"] ?? "DavaoLand"));

    if ($apiKey === "" || $apiSecret === "") {
        return ["success" => false, "message" => "Vonage credentials are not configured in sms_config.local.php."];
    }

    $result = identityHttpPost("https://rest.nexmo.com/sms/json", [
        "api_key" => $apiKey,
        "api_secret" => $apiSecret,
        "to" => $number,
        "from" => $from,
        "text" => $message,
    ]);

    $decoded = json_decode((string) ($result["message"] ?? ""), true);
    $messages = is_array($decoded) ? ($decoded["messages"] ?? []) : [];
    $first = is_array($messages) && isset($messages[0]) ? $messages[0] : null;
    $status = is_array($first) ? (string) ($first["status"] ?? "") : "";

    if (!$result["success"] || $status !== "0") {
        $errMsg = is_array($first) ? (string) ($first["error-text"] ?? "Vonage SMS failed.") : "Vonage SMS failed.";
        return [
            "success" => false,
            "message" => "Failed to send OTP. Please try again later.",
            "provider" => "vonage",
            "error" => $errMsg,
        ];
    }

    return [
        "success" => true,
        "message" => "OTP sent successfully to your mobile number.",
        "provider" => "vonage",
    ];
}

/**
 * @return array{success: bool, message: string, provider?: string, error?: string}
 */
function identitySendContactOtpSms(string $phone, string $otp): array
{
    $cfg = identityLoadSmsConfig();
    if (empty($cfg["enabled"])) {
        return [
            "success" => false,
            "message" => "SMS is disabled. Enable it in database/sms_config.local.php.",
        ];
    }

    $number = formatSmsPhilippineNumber($phone);
    if ($number === "" || strlen($number) < 12) {
        return [
            "success" => false,
            "message" => "Invalid phone number in OwnersContact. Use a valid Philippine mobile number.",
        ];
    }

    $message = identityBuildOtpSmsMessage($otp, $cfg);
    $provider = strtolower(trim((string) ($cfg["provider"] ?? "semaphore")));

    if ($provider === "twilio") {
        return identitySendTwilioSms($number, $message, $cfg);
    }
    if ($provider === "vonage" || $provider === "nexmo") {
        return identitySendVonageSms($number, $message, $cfg);
    }

    return identitySendSemaphoreSms($number, $message, $cfg);
}
