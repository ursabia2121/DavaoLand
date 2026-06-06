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
    echo json_encode([
        "success" => false,
        "message" => "Method not allowed. Use POST.",
    ]);
    exit;
}

require_once __DIR__ . "/../../../database/config.php";
require_once __DIR__ . "/listing_quota_helpers.php";

function respond(int $statusCode, bool $success, string $message, array $extra = []): void
{
    http_response_code($statusCode);
    $bufferedOutput = trim((string) ob_get_clean());
    if ($bufferedOutput !== "") {
        $extra["debugOutput"] = $bufferedOutput;
    }
    echo json_encode(array_merge([
        "success" => $success,
        "message" => $message,
    ], $extra));
    exit;
}

if (!isset($_SESSION["user"]["email"]) || trim((string) $_SESSION["user"]["email"]) === "") {
    respond(401, false, "Please log in to update a listing.");
}

$sessionEmail = trim((string) $_SESSION["user"]["email"]);

$input = json_decode((string) file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}

$id = (int) ($input["id"] ?? 0);
if ($id <= 0) {
    respond(400, false, "Invalid listing id.");
}

$col = $conn->query("SHOW COLUMNS FROM `saleclients` LIKE 'Sold'");
if (!$col || $col->num_rows === 0) {
    if ($col) {
        $col->close();
    }
    respond(400, false, "Sold column is missing. Run migrate_add_sold_column.sql or restate_database_setup.sql.");
}
$col->close();

$lookup = $conn->prepare(
    "SELECT id, TypeClient, Sold FROM `saleclients` WHERE id = ? AND OwnersEmail = ? AND TypeClient = 'Sale' LIMIT 1"
);
if (!$lookup) {
    respond(500, false, "Failed to prepare lookup.", ["error" => $conn->error]);
}
$lookup->bind_param("is", $id, $sessionEmail);
if (!$lookup->execute()) {
    $err = $lookup->error;
    $lookup->close();
    respond(500, false, "Failed to load listing.", ["error" => $err]);
}
$res = $lookup->get_result();
$row = $res ? $res->fetch_assoc() : null;
$lookup->close();

if (!$row) {
    respond(404, false, "Sale listing not found or you do not have access.");
}

$soldRaw = strtoupper(trim((string) ($row["Sold"] ?? "")));
$maxSaleListings = 2;
if ($soldRaw === "YES" || $soldRaw === "1") {
    respond(200, true, "Listing is already marked as sold.", [
        "Sold" => "Yes",
        "saleCount" => countActiveSaleListings($conn, $sessionEmail),
        "maxSaleListings" => $maxSaleListings,
    ]);
}

$soldValue = "Yes";
$upd = $conn->prepare("UPDATE `saleclients` SET Sold = ? WHERE id = ? AND OwnersEmail = ? AND TypeClient = 'Sale' LIMIT 1");
if (!$upd) {
    respond(500, false, "Failed to prepare update.", ["error" => $conn->error]);
}
$upd->bind_param("sis", $soldValue, $id, $sessionEmail);
if (!$upd->execute()) {
    $err = $upd->error;
    $upd->close();
    respond(500, false, "Failed to mark property as sold.", ["error" => $err]);
}
$affected = $upd->affected_rows;
$upd->close();

if ($affected < 1) {
    respond(500, false, "Could not update listing. Please try again.");
}

respond(200, true, "Property marked as sold.", [
    "id" => $id,
    "Sold" => $soldValue,
    "saleCount" => countActiveSaleListings($conn, $sessionEmail),
    "maxSaleListings" => $maxSaleListings,
]);
