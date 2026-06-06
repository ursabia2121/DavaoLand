<?php
session_start();
ob_start();
ini_set("display_errors", "0");

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../database/inquiry_helpers.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    inquiryJsonRespond(405, false, "Method not allowed.");
}

requireAdminSession();

$id = (int) ($_GET["id"] ?? 0);
if ($id <= 0) {
    inquiryJsonRespond(400, false, "Valid inquiry id is required.");
}

$stmt = $conn->prepare("SELECT * FROM mail_inquiries WHERE id = ? AND ListingKind IN ('Sale', 'Contact') LIMIT 1");
if (!$stmt) {
    inquiryJsonRespond(500, false, "Database error.");
}
$stmt->bind_param("i", $id);
$stmt->execute();
$res = $stmt->get_result();
$inquiry = $res ? $res->fetch_assoc() : null;
$stmt->close();

if (!$inquiry) {
    inquiryJsonRespond(404, false, "Inquiry not found.");
}

if (inquiryColumnExists($conn, "mail_inquiries", "UnreadByAdmin")) {
    $mark = $conn->prepare("UPDATE mail_inquiries SET UnreadByAdmin = 0 WHERE id = ?");
    if ($mark) {
        $mark->bind_param("i", $id);
        $mark->execute();
        $mark->close();
    }
}

$messages = [];
if (inquiryTableExists($conn, "inquiry_messages")) {
    $ms = $conn->prepare(
        "SELECT id, InquiryId, SenderRole, SenderName, SenderEmail, MessageBody, IsRead, CreatedAt
         FROM inquiry_messages WHERE InquiryId = ? ORDER BY CreatedAt ASC"
    );
    if ($ms) {
        $ms->bind_param("i", $id);
        if ($ms->execute()) {
            $mr = $ms->get_result();
            while ($m = $mr->fetch_assoc()) {
                $messages[] = $m;
            }
        }
        $ms->close();
    }
    $markRead = $conn->prepare("UPDATE inquiry_messages SET IsRead = 1 WHERE InquiryId = ? AND SenderRole = 'buyer'");
    if ($markRead) {
        $markRead->bind_param("i", $id);
        $markRead->execute();
        $markRead->close();
    }
} else {
    $messages[] = [
        "id" => 0,
        "InquiryId" => $id,
        "SenderRole" => "buyer",
        "SenderName" => $inquiry["BuyerName"] ?? "",
        "SenderEmail" => $inquiry["BuyerEmail"] ?? "",
        "MessageBody" => $inquiry["BuyerMessage"] ?? "",
        "IsRead" => 1,
        "CreatedAt" => $inquiry["CreatedAt"] ?? "",
    ];
}

inquiryJsonRespond(200, true, "Inquiry loaded.", [
    "inquiry" => $inquiry,
    "messages" => $messages,
]);
