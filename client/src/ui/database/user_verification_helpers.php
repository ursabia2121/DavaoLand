<?php

require_once __DIR__ . "/../vendor/PHPMailer-6.9.3/src/Exception.php";
require_once __DIR__ . "/../vendor/PHPMailer-6.9.3/src/PHPMailer.php";
require_once __DIR__ . "/../vendor/PHPMailer-6.9.3/src/SMTP.php";

use PHPMailer\PHPMailer\Exception as MailException;
use PHPMailer\PHPMailer\PHPMailer;

const USER_VERIFICATION_OTP_MINUTES = 15;
const USER_VERIFICATION_RESEND_COOLDOWN_SECONDS = 60;

function userVerificationLoadMailConfig(): array
{
    $local = __DIR__ . "/mail_config.local.php";
    if (is_file($local)) {
        $cfg = require $local;
        return is_array($cfg) ? $cfg : [];
    }
    $example = __DIR__ . "/mail_config.example.php";
    if (is_file($example)) {
        $cfg = require $example;
        return is_array($cfg) ? $cfg : [];
    }
    return [];
}

function userVerificationIsPlaceholderCredential(string $value): bool
{
    $v = strtolower(trim($value));
    if ($v === "") {
        return true;
    }
    return str_contains($v, "your-") || str_contains($v, "example.com") || $v === "your-email@gmail.com";
}

function userVerificationIsLocalhostRequest(): bool
{
    $host = strtolower(trim((string) ($_SERVER["HTTP_HOST"] ?? $_SERVER["SERVER_NAME"] ?? "")));
    if ($host === "") {
        return true;
    }
    $host = preg_replace("/:\d+$/", "", $host) ?? $host;
    return in_array($host, ["localhost", "127.0.0.1", "::1"], true);
}

function userVerificationApplySmtpSecure(PHPMailer $mail, string $secure): void
{
    $mode = strtolower(trim($secure));
    if ($mode === "ssl" || $mode === "smtps") {
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
        return;
    }
    if ($mode === "" || $mode === "none") {
        $mail->SMTPAutoTLS = false;
        $mail->SMTPSecure = false;
        return;
    }
    $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
}

/**
 * @return array{success: bool, message: string, devLogged?: bool}
 */
function userVerificationDevLogOtp(string $toEmail, string $otp): array
{
    $dir = __DIR__ . "/../storage";
    if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
        return ["success" => false, "message" => "Could not create storage directory for dev OTP log."];
    }
    $path = $dir . "/dev_verification_otp.log";
    $line = sprintf(
        "[%s] email=%s otp=%s\n",
        date("Y-m-d H:i:s"),
        $toEmail,
        $otp
    );
    if (@file_put_contents($path, $line, FILE_APPEND | LOCK_EX) === false) {
        return ["success" => false, "message" => "Could not write dev OTP log."];
    }
    return [
        "success" => true,
        "message" => "Dev mode: verification code logged locally (SMTP bypassed).",
        "devLogged" => true,
    ];
}

function userVerificationSmtpErrorHint(string $errorInfo): string
{
    $lower = strtolower($errorInfo);
    if (str_contains($lower, "authenticate") || str_contains($lower, "authentication")) {
        return " Gmail/Yahoo require an app-specific password when 2FA is on — not your normal login password. Create one at https://myaccount.google.com/apppasswords";
    }
    if (str_contains($lower, "ssl") || str_contains($lower, "certificate")) {
        return " Check PHP OpenSSL in XAMPP (php.ini: extension=openssl).";
    }
    return "";
}

function userRegistrationPendingTableExists(mysqli $conn): bool
{
    $res = $conn->query("SHOW TABLES LIKE 'user_registration_pending'");
    if (!$res) {
        return false;
    }
    $ok = $res->num_rows > 0;
    $res->close();
    return $ok;
}

function userHasEmailVerifiedColumn(mysqli $conn): bool
{
    $res = $conn->query("SHOW COLUMNS FROM `user` LIKE 'EmailVerified'");
    if (!$res) {
        return false;
    }
    $ok = $res->num_rows > 0;
    $res->close();
    return $ok;
}

function generateUserVerificationOtp(): string
{
    return (string) random_int(100000, 999999);
}

function hashUserVerificationOtp(string $otp): string
{
    $hash = password_hash($otp, PASSWORD_DEFAULT);
    if ($hash === false) {
        throw new RuntimeException("Failed to hash verification code.");
    }
    return $hash;
}

function verifyUserVerificationOtp(string $otp, string $hash): bool
{
    if ($hash === "" || strlen($otp) < 4) {
        return false;
    }
    return password_verify($otp, $hash);
}

function userVerificationExpirySql(): string
{
    return date("Y-m-d H:i:s", time() + USER_VERIFICATION_OTP_MINUTES * 60);
}

/**
 * @return array{success: bool, message: string}
 */
function sendUserVerificationEmail(string $toEmail, string $firstname, string $otp): array
{
    $cfg = userVerificationLoadMailConfig();
    $smtpUser = trim((string) ($cfg["smtp_user"] ?? ""));
    $smtpPass = (string) ($cfg["smtp_pass"] ?? "");

    $devBypass = !empty($cfg["dev_bypass_smtp_on_localhost"]) && userVerificationIsLocalhostRequest();
    if ($devBypass) {
        $dev = userVerificationDevLogOtp($toEmail, $otp);
        if ($dev["success"]) {
            return [
                "success" => true,
                "message" => "Verification code saved for local testing (see storage/dev_verification_otp.log).",
                "devLogged" => true,
            ];
        }
    }

    if ($smtpUser === "" || $smtpPass === "" || userVerificationIsPlaceholderCredential($smtpUser) || userVerificationIsPlaceholderCredential($smtpPass)) {
        return [
            "success" => false,
            "message" => "Email is not configured. Copy database/mail_config.example.php to mail_config.local.php and set SMTP credentials (Gmail needs an App Password).",
        ];
    }

    $mail = new PHPMailer(true);
    try {
        $mail->isSMTP();
        $mail->Host = (string) ($cfg["smtp_host"] ?? "smtp.gmail.com");
        $mail->SMTPAuth = true;
        $mail->Username = $smtpUser;
        $mail->Password = $smtpPass;
        userVerificationApplySmtpSecure($mail, (string) ($cfg["smtp_secure"] ?? "tls"));
        $mail->Port = (int) ($cfg["smtp_port"] ?? 587);
        $mail->CharSet = "UTF-8";
        $mail->Timeout = 20;
        $mail->SMTPOptions = [
            "ssl" => [
                "verify_peer" => true,
                "verify_peer_name" => true,
                "allow_self_signed" => false,
            ],
        ];

        $fromEmail = trim((string) ($cfg["from_email"] ?? $smtpUser));
        $fromName = trim((string) ($cfg["from_name"] ?? "Restate"));
        $mail->setFrom($fromEmail, $fromName);
        $mail->addAddress($toEmail);

        $safeName = htmlspecialchars($firstname !== "" ? $firstname : "there", ENT_QUOTES, "UTF-8");
        $mail->isHTML(true);
        $mail->Subject = "Verify your Restate account";
        $mail->Body = "
            <div style=\"font-family:Arial,sans-serif;line-height:1.6;color:#0f172a;\">
              <h2 style=\"margin:0 0 12px;\">Welcome to Restate, {$safeName}!</h2>
              <p>Thank you for signing up. Please verify your email address to activate your account.</p>
              <p style=\"font-size:22px;font-weight:bold;letter-spacing:4px;margin:20px 0;\">{$otp}</p>
              <p>Enter this code in the verification popup on the registration page. The code expires in "
            . USER_VERIFICATION_OTP_MINUTES . " minutes.</p>
              <p style=\"color:#64748b;font-size:13px;\">If you did not create an account, you can ignore this email.</p>
            </div>";
        $mail->AltBody = "Welcome to Restate, {$firstname}!\n\nYour verification code is: {$otp}\n\n"
            . "Enter this code on the registration page. It expires in " . USER_VERIFICATION_OTP_MINUTES . " minutes.";

        $mail->send();
        return ["success" => true, "message" => "Verification email sent."];
    } catch (MailException $e) {
        $errorInfo = $mail->ErrorInfo !== "" ? $mail->ErrorInfo : $e->getMessage();
        $hint = userVerificationSmtpErrorHint($errorInfo);
        return [
            "success" => false,
            "message" => "Could not send verification email. Check SMTP settings in mail_config.local.php." . $hint,
            "error" => $errorInfo,
        ];
    }
}

/**
 * @param array{firstname: string, lastname: string, contact: string, email: string, passwordHash: string} $data
 * @return array{success: bool, message: string, expiresAt?: string}
 */
function upsertPendingRegistration(mysqli $conn, array $data, string $otpHash, string $expiresAt): array
{
    if (!userRegistrationPendingTableExists($conn)) {
        return [
            "success" => false,
            "message" => "Registration verification is not set up. Run migrate_user_email_verification.sql.",
        ];
    }

    $sql = "INSERT INTO `user_registration_pending`
        (OwnersFName, OwnersLName, OwnersContact, OwnersEmail, OwnersPassword, VerificationCode, VerificationExpires)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          OwnersFName = VALUES(OwnersFName),
          OwnersLName = VALUES(OwnersLName),
          OwnersContact = VALUES(OwnersContact),
          OwnersPassword = VALUES(OwnersPassword),
          VerificationCode = VALUES(VerificationCode),
          VerificationExpires = VALUES(VerificationExpires),
          CreatedOn = CURRENT_TIMESTAMP";

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        return ["success" => false, "message" => "Failed to prepare pending registration."];
    }

    $stmt->bind_param(
        "sssssss",
        $data["firstname"],
        $data["lastname"],
        $data["contact"],
        $data["email"],
        $data["passwordHash"],
        $otpHash,
        $expiresAt
    );

    if (!$stmt->execute()) {
        $err = $stmt->error;
        $stmt->close();
        return ["success" => false, "message" => "Failed to save pending registration.", "error" => $err];
    }
    $stmt->close();

    return ["success" => true, "message" => "Pending registration saved.", "expiresAt" => $expiresAt];
}

/**
 * @return array{success: bool, message: string, row?: array<string, mixed>}
 */
function fetchPendingRegistration(mysqli $conn, string $email): array
{
    if (!userRegistrationPendingTableExists($conn)) {
        return ["success" => false, "message" => "Verification system is not configured."];
    }

    $sql = "SELECT OwnersFName, OwnersLName, OwnersContact, OwnersEmail, OwnersPassword, VerificationCode, VerificationExpires, CreatedOn
            FROM `user_registration_pending` WHERE OwnersEmail = ? LIMIT 1";
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        return ["success" => false, "message" => "Failed to prepare lookup."];
    }
    $stmt->bind_param("s", $email);
    if (!$stmt->execute()) {
        $err = $stmt->error;
        $stmt->close();
        return ["success" => false, "message" => "Failed to load pending registration.", "error" => $err];
    }
    $row = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$row) {
        return ["success" => false, "message" => "No pending registration found for this email. Please sign up again."];
    }

    return ["success" => true, "message" => "Found.", "row" => $row];
}

function deletePendingRegistration(mysqli $conn, string $email): void
{
    if (!userRegistrationPendingTableExists($conn)) {
        return;
    }
    $stmt = $conn->prepare("DELETE FROM `user_registration_pending` WHERE OwnersEmail = ?");
    if (!$stmt) {
        return;
    }
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $stmt->close();
}

function isVerificationExpired(?string $expiresAt): bool
{
    if ($expiresAt === null || trim($expiresAt) === "") {
        return true;
    }
    $ts = strtotime($expiresAt);
    if ($ts === false) {
        return true;
    }
    return $ts < time();
}

function canResendVerification(?string $createdOn): bool
{
    if ($createdOn === null || trim($createdOn) === "") {
        return true;
    }
    $ts = strtotime($createdOn);
    if ($ts === false) {
        return true;
    }
    return (time() - $ts) >= USER_VERIFICATION_RESEND_COOLDOWN_SECONDS;
}
