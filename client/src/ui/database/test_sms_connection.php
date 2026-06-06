<?php
/**
 * One-time SMS diagnostic. Open in browser:
 * http://localhost/restate/client/src/ui/database/test_sms_connection.php
 * Delete this file after testing.
 */
header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/identity_sms.php";

$cfg = identityLoadSmsConfig();
$testPhone = "09913210439";
$otp = "123456";
$message = identityBuildOtpSmsMessage($otp, $cfg);

$result = [
    "curlEnabled" => function_exists("curl_init"),
    "opensslEnabled" => extension_loaded("openssl"),
    "configFile" => is_file(__DIR__ . "/sms_config.local.php") ? "sms_config.local.php" : "sms_config.example.php",
    "provider" => $cfg["provider"] ?? null,
    "enabled" => !empty($cfg["enabled"]),
    "sender" => identitySemaphoreSenderName($cfg),
    "testNumberIntl" => formatSmsPhilippineNumber($testPhone),
    "testNumberSemaphore" => formatSemaphorePhilippineNumber($testPhone),
    "devBypass" => !empty($cfg["dev_bypass_sms_on_localhost"]),
];

if (!empty($cfg["enabled"])) {
    $result["sendTest"] = identitySendContactOtpSms($testPhone, $otp);
}

echo json_encode($result, JSON_PRETTY_PRINT);
