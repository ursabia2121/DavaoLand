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

require_once __DIR__ . "/../../database/config.php";
require_once __DIR__ . "/../../database/inquiry_helpers.php";
require_once __DIR__ . "/../../pages/home/PropertyListing/sale_listing_status_helpers.php";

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

set_error_handler(function ($severity, $message, $file, $line): bool {
    respond(500, false, "PHP runtime error.", [
        "error" => $message,
        "file" => basename((string) $file),
        "line" => $line,
    ]);
});

set_exception_handler(function (Throwable $exception): void {
    respond(500, false, "Unhandled server exception.", ["error" => $exception->getMessage()]);
});

requireAdminSession();

if (!saleListingHasStatusColumn($conn)) {
    respond(500, false, "Status column is not installed. Run migrate_add_sale_status_column.sql.");
}

$raw = file_get_contents("php://input");
$payload = [];
if (is_string($raw) && trim($raw) !== "") {
    $decoded = json_decode($raw, true);
    if (is_array($decoded)) {
        $payload = $decoded;
    }
}
if (count($payload) === 0) {
    $payload = $_POST;
}

$id = (int) ($payload["id"] ?? 0);
$action = strtolower(trim((string) ($payload["action"] ?? "")));
$remarks = trim((string) ($payload["remarks"] ?? ""));

if ($id <= 0) {
    respond(400, false, "Valid listing id is required.");
}

if (!in_array($action, ["approve", "disapprove"], true)) {
    respond(400, false, "Action must be approve or disapprove.");
}

$newStatus = $action === "approve" ? SALE_LISTING_STATUS_APPROVED : SALE_LISTING_STATUS_DISAPPROVED;

$check = $conn->prepare("SELECT id, Status FROM `saleclients` WHERE id = ? AND TypeClient = 'Sale' LIMIT 1");
if (!$check) {
    respond(500, false, "Failed to prepare lookup.", ["error" => $conn->error]);
}
$check->bind_param("i", $id);
if (!$check->execute()) {
    $err = $check->error;
    $check->close();
    respond(500, false, "Failed to load listing.", ["error" => $err]);
}
$row = $check->get_result()->fetch_assoc();
$check->close();

if (!$row) {
    respond(404, false, "Sale listing not found.");
}

$current = normalizeSaleListingStatus($row["Status"] ?? null);
if ($current !== SALE_LISTING_STATUS_PENDING) {
    respond(400, false, "Only pending listings can be approved or disapproved.");
}

$hasRemarks = saleListingHasStatusRemarksColumn($conn);

if ($hasRemarks) {
    $sql = "UPDATE `saleclients` SET `Status` = ?, `StatusRemarks` = ?, `LastActivity` = CURRENT_TIMESTAMP WHERE id = ? AND TypeClient = 'Sale'";
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        respond(500, false, "Failed to prepare update.", ["error" => $conn->error]);
    }
    $remarksValue = $action === "disapprove" && $remarks !== "" ? $remarks : null;
    $stmt->bind_param("ssi", $newStatus, $remarksValue, $id);
} else {
    $sql = "UPDATE `saleclients` SET `Status` = ?, `LastActivity` = CURRENT_TIMESTAMP WHERE id = ? AND TypeClient = 'Sale'";
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        respond(500, false, "Failed to prepare update.", ["error" => $conn->error]);
    }
    $stmt->bind_param("si", $newStatus, $id);
}

if (!$stmt->execute()) {
    $err = $stmt->error;
    $stmt->close();
    respond(500, false, "Failed to update listing status.", ["error" => $err]);
}
$stmt->close();

$message = $action === "approve"
    ? "Listing approved. It is now visible on public sale pages."
    : "Listing disapproved and hidden from public pages.";

respond(200, true, $message, [
    "id" => $id,
    "status" => $newStatus,
]);
