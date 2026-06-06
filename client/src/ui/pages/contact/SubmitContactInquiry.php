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
    require_once __DIR__ . "/../../database/inquiry_helpers.php";
    inquiryJsonRespond(405, false, "Method not allowed.");
}

require_once __DIR__ . "/../../database/inquiry_helpers.php";
require_once __DIR__ . "/../../database/inquiry_mail.php";

$input = json_decode((string) file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}

$buyerName = trim((string) ($input["name"] ?? $input["buyerName"] ?? ""));
$buyerEmail = trim((string) ($input["email"] ?? $input["buyerEmail"] ?? ""));
$buyerPhone = preg_replace('/[\s\-().]/', '', trim((string) ($input["phone"] ?? $input["buyerPhone"] ?? "")));
$buyerMessage = trim((string) ($input["message"] ?? $input["buyerMessage"] ?? ""));

if ($buyerName === "" || mb_strlen($buyerName) < 2) {
    inquiryJsonRespond(400, false, "Your name is required.");
}
if ($buyerEmail === "" || !filter_var($buyerEmail, FILTER_VALIDATE_EMAIL)) {
    inquiryJsonRespond(400, false, "A valid email is required.");
}
if ($buyerPhone === "" || !preg_match('/^(?:\+63|0)9\d{9}$/', $buyerPhone)) {
    inquiryJsonRespond(400, false, "A valid contact number is required (e.g. +639171234567).");
}
if ($buyerMessage === "" || mb_strlen($buyerMessage) < 10) {
    inquiryJsonRespond(400, false, "Please enter a message (at least 10 characters).");
}

if (!inquiryTableExists($conn, "mail_inquiries")) {
    inquiryJsonRespond(500, false, "Inquiry storage is not set up. Run migrate_inquiry_system.sql.");
}

$listingKind = "Contact";
$propertyLabel = "Contact Us Page";
$propertyType = "General";
$propertyId = 0;

$hasPhone = inquiryColumnExists($conn, "mail_inquiries", "BuyerPhone");
$hasUnread = inquiryColumnExists($conn, "mail_inquiries", "UnreadByAdmin");

if ($hasPhone && $hasUnread) {
    $ins = $conn->prepare(
        "INSERT INTO mail_inquiries (BuyerName, BuyerEmail, BuyerPhone, BuyerMessage, PropertyId, PropertyType, ListingKind, PropertyLabel, Status, UnreadByAdmin)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'New', 1)"
    );
    if (!$ins) {
        inquiryJsonRespond(500, false, "Failed to save inquiry.", ["error" => $conn->error]);
    }
    $ins->bind_param("ssssisss", $buyerName, $buyerEmail, $buyerPhone, $buyerMessage, $propertyId, $propertyType, $listingKind, $propertyLabel);
} elseif ($hasPhone) {
    $ins = $conn->prepare(
        "INSERT INTO mail_inquiries (BuyerName, BuyerEmail, BuyerPhone, BuyerMessage, PropertyId, PropertyType, ListingKind, PropertyLabel, Status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'New')"
    );
    if (!$ins) {
        inquiryJsonRespond(500, false, "Failed to save inquiry.", ["error" => $conn->error]);
    }
    $ins->bind_param("ssssisss", $buyerName, $buyerEmail, $buyerPhone, $buyerMessage, $propertyId, $propertyType, $listingKind, $propertyLabel);
} else {
    $ins = $conn->prepare(
        "INSERT INTO mail_inquiries (BuyerName, BuyerEmail, BuyerMessage, PropertyId, PropertyType, ListingKind, PropertyLabel, Status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'New')"
    );
    if (!$ins) {
        inquiryJsonRespond(500, false, "Failed to save inquiry.", ["error" => $conn->error]);
    }
    $ins->bind_param("sssisss", $buyerName, $buyerEmail, $buyerMessage, $propertyId, $propertyType, $listingKind, $propertyLabel);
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
    $subject = "New Contact Us inquiry #{$inquiryId}";
    $body = "New message from the Contact Us page\n\n"
        . "From: {$buyerName}\n"
        . "Email: {$buyerEmail}\n"
        . "Phone: {$buyerPhone}\n\n"
        . "Message:\n{$buyerMessage}\n\n"
        . "View and reply in Admin → Mail Inquiries.\n";
    $mailResult = sendInquiryEmail($admin["email"], $subject, $body, $buyerEmail, $buyerName);
    $mailSent = $mailResult["sent"];
    $mailTransport = $mailResult["transport"];
}

inquiryJsonRespond(200, true, $mailSent
    ? "Thank you! Your message was sent. We will get back to you soon."
    : "Thank you! Your message was received. We will get back to you soon.", [
    "inquiryId" => $inquiryId,
    "mailSent" => $mailSent,
    "mailTransport" => $mailTransport,
]);
