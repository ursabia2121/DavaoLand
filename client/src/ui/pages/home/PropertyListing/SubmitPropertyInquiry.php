<?php
session_start();
ob_start();
ini_set("display_errors", "0");

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed. Use POST."]);
    exit;
}

require_once __DIR__ . "/../../../database/config.php";

function respond(int $statusCode, bool $success, string $message, array $extra = []): void
{
    http_response_code($statusCode);
    $bufferedOutput = trim((string) ob_get_clean());
    if ($bufferedOutput !== "") {
        $extra["debugOutput"] = $bufferedOutput;
    }
    echo json_encode(array_merge(["success" => $success, "message" => $message], $extra));
    exit;
}

$input = json_decode((string) file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}

$buyerName = trim((string) ($input["buyerName"] ?? $input["name"] ?? ""));
$buyerEmail = trim((string) ($input["buyerEmail"] ?? $input["email"] ?? ""));
$buyerMessage = trim((string) ($input["buyerMessage"] ?? $input["message"] ?? ""));
$propertyId = (int) ($input["propertyId"] ?? $input["listingId"] ?? 0);
$propertyType = trim((string) ($input["propertyType"] ?? ""));
$listingKind = trim((string) ($input["listingKind"] ?? $input["type"] ?? "Sale"));
$propertyLabel = trim((string) ($input["propertyLabel"] ?? ""));

if ($buyerName === "") {
    respond(400, false, "Your name is required.");
}
if ($buyerEmail === "" || !filter_var($buyerEmail, FILTER_VALIDATE_EMAIL)) {
    respond(400, false, "A valid email is required.");
}
if ($buyerMessage === "") {
    respond(400, false, "Please enter a message.");
}
if (!in_array($listingKind, ["Sale", "Rent"], true)) {
    $listingKind = "Sale";
}

$tableCheck = $conn->query("SHOW TABLES LIKE 'mail_inquiries'");
if (!$tableCheck || $tableCheck->num_rows === 0) {
    if ($tableCheck) {
        $tableCheck->close();
    }
    respond(500, false, "Inquiry storage is not set up. Run migrate_mail_inquiries.sql.");
}
$tableCheck->close();

$adminEmail = "";
$adminName = "Admin";
$adminRes = $conn->query("SELECT Firstname, Lastname, Email FROM `admin` ORDER BY id ASC LIMIT 1");
if ($adminRes) {
    $adminRow = $adminRes->fetch_assoc();
    if ($adminRow) {
        $adminEmail = trim((string) ($adminRow["Email"] ?? ""));
        $fn = trim((string) ($adminRow["Firstname"] ?? ""));
        $ln = trim((string) ($adminRow["Lastname"] ?? ""));
        $adminName = trim("{$fn} {$ln}") ?: "Admin";
    }
}

$propertyIdForDb = $propertyId > 0 ? $propertyId : 0;
$ins = $conn->prepare(
    "INSERT INTO mail_inquiries (BuyerName, BuyerEmail, BuyerMessage, PropertyId, PropertyType, ListingKind, PropertyLabel, Status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'New')"
);
if (!$ins) {
    respond(500, false, "Failed to save inquiry.", ["error" => $conn->error]);
}
$ins->bind_param(
    "sssisss",
    $buyerName,
    $buyerEmail,
    $buyerMessage,
    $propertyIdForDb,
    $propertyType,
    $listingKind,
    $propertyLabel
);
if (!$ins->execute()) {
    $err = $ins->error;
    $ins->close();
    respond(500, false, "Failed to save inquiry.", ["error" => $err]);
}
$inquiryId = (int) $ins->insert_id;
$ins->close();

$mailSent = false;
if ($adminEmail !== "") {
    $subject = "Property inquiry #{$inquiryId} — {$listingKind}";
    $body = "New property inquiry\n\n"
        . "From: {$buyerName} <{$buyerEmail}>\n"
        . "Listing: {$listingKind}"
        . ($propertyId > 0 ? " (ID {$propertyId})" : "")
        . ($propertyLabel !== "" ? " — {$propertyLabel}" : "")
        . ($propertyType !== "" ? "\nProperty type: {$propertyType}" : "")
        . "\n\nMessage:\n{$buyerMessage}\n";
    $headers = "From: noreply@restate.local\r\n"
        . "Reply-To: {$buyerName} <{$buyerEmail}>\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n";
    $mailSent = @mail($adminEmail, $subject, $body, $headers);
}

respond(200, true, $mailSent
    ? "Inquiry sent. Our team will contact you soon."
    : "Inquiry saved. Our team will contact you soon.", [
    "inquiryId" => $inquiryId,
    "mailSent" => $mailSent,
    "adminEmail" => $adminEmail,
]);
