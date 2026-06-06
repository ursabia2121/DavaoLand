<?php
session_start();
ob_start();
ini_set("display_errors", "0");

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    require_once __DIR__ . "/../../../database/inquiry_helpers.php";
    inquiryJsonRespond(405, false, "Method not allowed.");
}

require_once __DIR__ . "/../../../database/inquiry_helpers.php";
require_once __DIR__ . "/../../../database/inquiry_mail.php";

$sessionUser = requireUserSession();

$input = json_decode((string) file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}

$profile = loadUserProfileBySession($conn, $sessionUser);
if (!$profile) {
    inquiryJsonRespond(401, false, "Could not load your account profile.");
}

$firstName = trim((string) ($input["buyerFirstName"] ?? $profile["firstname"] ?? ""));
$lastName = trim((string) ($input["buyerLastName"] ?? $profile["lastname"] ?? ""));
$buyerEmail = trim((string) ($input["buyerEmail"] ?? $profile["email"] ?? ""));
$buyerPhone = trim((string) ($input["buyerPhone"] ?? $profile["contact"] ?? ""));
$buyerMessage = trim((string) ($input["buyerMessage"] ?? $input["message"] ?? ""));
$propertyId = (int) ($input["propertyId"] ?? $input["listingId"] ?? 0);
$propertyType = trim((string) ($input["propertyType"] ?? ""));
$propertyLabel = trim((string) ($input["propertyLabel"] ?? ""));

if ($firstName === "" || $lastName === "") {
    inquiryJsonRespond(400, false, "First and last name are required.");
}
if ($buyerEmail === "" || !filter_var($buyerEmail, FILTER_VALIDATE_EMAIL)) {
    inquiryJsonRespond(400, false, "A valid email is required.");
}
if ($buyerMessage === "") {
    inquiryJsonRespond(400, false, "Please enter a message.");
}

$listingKind = "Sale";
$buyerName = trim("{$firstName} {$lastName}");
$userId = (int) ($profile["id"] ?? 0);

if (!inquiryTableExists($conn, "mail_inquiries")) {
    inquiryJsonRespond(500, false, "Inquiry storage is not set up. Run migrate_inquiry_system.sql.");
}

$hasPhone = inquiryColumnExists($conn, "mail_inquiries", "BuyerPhone");
$hasFirst = inquiryColumnExists($conn, "mail_inquiries", "BuyerFirstName");
$hasUserId = inquiryColumnExists($conn, "mail_inquiries", "UserAccountId");

if ($hasPhone && $hasFirst && $hasUserId) {
    $ins = $conn->prepare(
        "INSERT INTO mail_inquiries (BuyerName, BuyerFirstName, BuyerLastName, BuyerEmail, BuyerPhone, BuyerMessage, UserAccountId, PropertyId, PropertyType, ListingKind, PropertyLabel, Status, UnreadByAdmin)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', 1)"
    );
    if (!$ins) {
        inquiryJsonRespond(500, false, "Failed to save inquiry.", ["error" => $conn->error]);
    }
    $ins->bind_param(
        "ssssssiisss",
        $buyerName,
        $firstName,
        $lastName,
        $buyerEmail,
        $buyerPhone,
        $buyerMessage,
        $userId,
        $propertyId,
        $propertyType,
        $listingKind,
        $propertyLabel
    );
} else {
    $ins = $conn->prepare(
        "INSERT INTO mail_inquiries (BuyerName, BuyerEmail, BuyerMessage, PropertyId, PropertyType, ListingKind, PropertyLabel, Status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'New')"
    );
    if (!$ins) {
        inquiryJsonRespond(500, false, "Failed to save inquiry.", ["error" => $conn->error]);
    }
    $propertyIdForDb = $propertyId > 0 ? $propertyId : 0;
    $ins->bind_param("sssisss", $buyerName, $buyerEmail, $buyerMessage, $propertyIdForDb, $propertyType, $listingKind, $propertyLabel);
}

if (!$ins->execute()) {
    $err = $ins->error;
    $ins->close();
    inquiryJsonRespond(500, false, "Failed to save inquiry.", ["error" => $err]);
}
$inquiryId = (int) $ins->insert_id;
$ins->close();

if (inquiryTableExists($conn, "inquiry_messages")) {
    $msg = $conn->prepare(
        "INSERT INTO inquiry_messages (InquiryId, SenderRole, SenderName, SenderEmail, MessageBody, IsRead)
         VALUES (?, 'buyer', ?, ?, ?, 0)"
    );
    if ($msg) {
        $msg->bind_param("isss", $inquiryId, $buyerName, $buyerEmail, $buyerMessage);
        $msg->execute();
        $msg->close();
    }
}

$admin = loadPrimaryAdminContact($conn);
$mailSent = false;
$mailTransport = "none";
if ($admin["email"] !== "") {
    $subject = "New sale inquiry #{$inquiryId}" . ($propertyLabel !== "" ? " — {$propertyLabel}" : "");
    $body = "New property inquiry (Sale)\n\n"
        . "From: {$buyerName}\n"
        . "Email: {$buyerEmail}\n"
        . ($buyerPhone !== "" ? "Phone: {$buyerPhone}\n" : "")
        . ($propertyId > 0 ? "Property ID: {$propertyId}\n" : "")
        . ($propertyType !== "" ? "Type: {$propertyType}\n" : "")
        . ($propertyLabel !== "" ? "Listing: {$propertyLabel}\n" : "")
        . "\nMessage:\n{$buyerMessage}\n\n"
        . "Reply from the Admin Mail Inquiries dashboard to continue the conversation.\n";
    $mailResult = sendInquiryEmail($admin["email"], $subject, $body, $buyerEmail, $buyerName);
    $mailSent = $mailResult["sent"];
    $mailTransport = $mailResult["transport"];
}

inquiryJsonRespond(200, true, $mailSent
    ? "Inquiry sent. Our team will contact you soon."
    : "Inquiry saved. Our team will contact you soon.", [
    "inquiryId" => $inquiryId,
    "mailSent" => $mailSent,
    "mailTransport" => $mailTransport,
]);
