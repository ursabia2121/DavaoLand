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

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    require_once __DIR__ . "/../database/inquiry_helpers.php";
    inquiryJsonRespond(405, false, "Method not allowed.");
}

require_once __DIR__ . "/../database/inquiry_helpers.php";

requireAdminSession();

if (!inquiryTableExists($conn, "mail_inquiries")) {
    inquiryJsonRespond(200, true, "No inquiries table yet.", ["inquiries" => [], "count" => 0]);
}

$hasPhone = inquiryColumnExists($conn, "mail_inquiries", "BuyerPhone");
$hasUnread = inquiryColumnExists($conn, "mail_inquiries", "UnreadByAdmin");
$hasUpdated = inquiryColumnExists($conn, "mail_inquiries", "UpdatedAt");
$hasFirst = inquiryColumnExists($conn, "mail_inquiries", "BuyerFirstName");

$cols = ["id", "BuyerName", "BuyerEmail", "BuyerMessage", "PropertyId", "PropertyType", "ListingKind", "PropertyLabel", "Status", "CreatedAt"];
if ($hasFirst) {
    $cols[] = "BuyerFirstName";
    $cols[] = "BuyerLastName";
}
if ($hasPhone) {
    $cols[] = "BuyerPhone";
}
if ($hasUnread) {
    $cols[] = "UnreadByAdmin";
}
if ($hasUpdated) {
    $cols[] = "UpdatedAt";
}

$sql = "SELECT " . implode(", ", $cols) . " FROM mail_inquiries WHERE ListingKind IN ('Sale', 'Contact') ORDER BY CreatedAt DESC LIMIT 500";
$res = $conn->query($sql);
if (!$res) {
    inquiryJsonRespond(500, false, "Failed to load inquiries.", ["error" => $conn->error]);
}

$rows = [];
while ($row = $res->fetch_assoc()) {
    $row["messageCount"] = 1;
    if (inquiryTableExists($conn, "inquiry_messages")) {
        $id = (int) ($row["id"] ?? 0);
        $cnt = $conn->prepare("SELECT COUNT(*) AS c FROM inquiry_messages WHERE InquiryId = ?");
        if ($cnt) {
            $cnt->bind_param("i", $id);
            if ($cnt->execute()) {
                $cr = $cnt->get_result()->fetch_assoc();
                $row["messageCount"] = (int) ($cr["c"] ?? 1);
            }
            $cnt->close();
        }
    }
    $rows[] = $row;
}

inquiryJsonRespond(200, true, "Inquiries loaded.", [
    "inquiries" => $rows,
    "count" => count($rows),
]);
