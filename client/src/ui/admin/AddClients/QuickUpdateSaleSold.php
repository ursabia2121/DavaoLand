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

$col = $conn->query("SHOW COLUMNS FROM `saleclients` LIKE 'Sold'");
if (!$col || $col->num_rows === 0) {
    if ($col) {
        $col->close();
    }
    respond(400, false, "Sold column is missing. Run migrate_add_sold_column.sql.");
}
$col->close();

$id = (int) ($_POST["id"] ?? 0);
if ($id <= 0) {
    respond(400, false, "Valid listing id is required.");
}

$raw = trim((string) ($_POST["Sold"] ?? ""));
$valueNormalized = null;
if ($raw === "" || strcasecmp($raw, "no value") === 0 || strcasecmp($raw, "none") === 0) {
    $valueNormalized = null;
} else {
    $u = strtoupper($raw);
    if ($u === "YES" || $raw === "1") {
        $valueNormalized = "Yes";
    } elseif ($u === "NO" || $raw === "0") {
        $valueNormalized = "No";
    } else {
        respond(400, false, "Sold must be Yes, No, or empty (no value).");
    }
}

$check = $conn->prepare("SELECT id, TypeClient FROM `saleclients` WHERE id = ? LIMIT 1");
if (!$check) {
    respond(500, false, "Database error.", ["error" => $conn->error]);
}
$check->bind_param("i", $id);
$check->execute();
$res = $check->get_result();
$row = $res ? $res->fetch_assoc() : null;
$check->close();

if (!$row) {
    respond(404, false, "Listing not found.");
}

if (trim((string) ($row["TypeClient"] ?? "")) !== "Sale") {
    respond(400, false, "Only sale listings support the Sold field.");
}

if ($valueNormalized === null) {
    $upd = $conn->prepare("UPDATE `saleclients` SET Sold = NULL WHERE id = ?");
    if (!$upd) {
        respond(500, false, "Update failed.", ["error" => $conn->error]);
    }
    $upd->bind_param("i", $id);
} else {
    $upd = $conn->prepare("UPDATE `saleclients` SET Sold = ? WHERE id = ?");
    if (!$upd) {
        respond(500, false, "Update failed.", ["error" => $conn->error]);
    }
    $upd->bind_param("si", $valueNormalized, $id);
}

if (!$upd->execute()) {
    $err = $upd->error;
    $upd->close();
    respond(500, false, "Failed to update Sold.", ["error" => $err]);
}
$upd->close();

respond(200, true, "Sold status updated.");
