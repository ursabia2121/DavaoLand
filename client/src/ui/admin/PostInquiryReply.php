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
    require_once __DIR__ . "/../database/inquiry_helpers.php";
    inquiryJsonRespond(405, false, "Method not allowed.");
}

require_once __DIR__ . "/../database/inquiry_helpers.php";
require_once __DIR__ . "/../database/inquiry_mail.php";

$adminSession = requireAdminSession();

$input = json_decode((string) file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}

$inquiryId = (int) ($input["inquiryId"] ?? $input["id"] ?? 0);
$replyBody = trim((string) ($input["message"] ?? $input["reply"] ?? ""));

if ($inquiryId <= 0) {
    inquiryJsonRespond(400, false, "Valid inquiry id is required.");
}
if ($replyBody === "") {
    inquiryJsonRespond(400, false, "Reply message is required.");
}

$stmt = $conn->prepare("SELECT * FROM mail_inquiries WHERE id = ? AND ListingKind IN ('Sale', 'Contact') LIMIT 1");
if (!$stmt) {
    inquiryJsonRespond(500, false, "Database error.");
}
$stmt->bind_param("i", $inquiryId);
$stmt->execute();
$res = $stmt->get_result();
$inquiry = $res ? $res->fetch_assoc() : null;
$stmt->close();

if (!$inquiry) {
    inquiryJsonRespond(404, false, "Inquiry not found.");
}

$adminName = trim((string) (($adminSession["name"] ?? "") . " " . ($adminSession["lastname"] ?? "")));
if ($adminName === "") {
    $adminName = "Admin";
}
$adminEmail = trim((string) ($adminSession["email"] ?? ""));
$buyerEmail = trim((string) ($inquiry["BuyerEmail"] ?? ""));
$buyerName = trim((string) ($inquiry["BuyerName"] ?? "Buyer"));

if (inquiryTableExists($conn, "inquiry_messages")) {
    $ins = $conn->prepare(
        "INSERT INTO inquiry_messages (InquiryId, SenderRole, SenderName, SenderEmail, MessageBody, IsRead)
         VALUES (?, 'admin', ?, ?, ?, 0)"
    );
    if (!$ins) {
        inquiryJsonRespond(500, false, "Failed to save reply.");
    }
    $ins->bind_param("isss", $inquiryId, $adminName, $adminEmail, $replyBody);
    if (!$ins->execute()) {
        $err = $ins->error;
        $ins->close();
        inquiryJsonRespond(500, false, "Failed to save reply.", ["error" => $err]);
    }
    $messageId = (int) $ins->insert_id;
    $ins->close();
} else {
    $messageId = 0;
}

$statusSql = inquiryColumnExists($conn, "mail_inquiries", "UpdatedAt")
    ? "UPDATE mail_inquiries SET Status = 'Replied', UpdatedAt = CURRENT_TIMESTAMP WHERE id = ?"
    : "UPDATE mail_inquiries SET Status = 'Replied' WHERE id = ?";
$upd2 = $conn->prepare($statusSql);
if ($upd2) {
    $upd2->bind_param("i", $inquiryId);
    $upd2->execute();
    $upd2->close();
}

$propertyLabel = trim((string) ($inquiry["PropertyLabel"] ?? ""));
$subject = "Re: Your property inquiry #{$inquiryId}" . ($propertyLabel !== "" ? " — {$propertyLabel}" : "");
$body = "Hello {$buyerName},\n\n"
    . "Thank you for your inquiry. Here is our reply:\n\n"
    . $replyBody
    . "\n\n— {$adminName}\nRestate Team\n";

$mailSent = false;
if ($buyerEmail !== "") {
    $mailResult = sendInquiryEmail($buyerEmail, $subject, $body, $adminEmail, $adminName);
    $mailSent = $mailResult["sent"];
}

inquiryJsonRespond(200, true, $mailSent ? "Reply sent to buyer." : "Reply saved.", [
    "messageId" => $messageId,
    "mailSent" => $mailSent,
]);
