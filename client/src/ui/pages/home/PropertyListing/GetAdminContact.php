<?php
session_start();
ob_start();
ini_set("display_errors", "0");

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed. Use GET."]);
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

$havePhone = false;
$col = $conn->query("SHOW COLUMNS FROM `admin` LIKE 'Phone'");
if ($col && $col->num_rows > 0) {
    $havePhone = true;
}
if ($col) {
    $col->close();
}

$select = $havePhone
    ? "SELECT Firstname, Lastname, Email, Phone FROM `admin` ORDER BY id ASC LIMIT 1"
    : "SELECT Firstname, Lastname, Email FROM `admin` ORDER BY id ASC LIMIT 1";

$res = $conn->query($select);
$row = $res ? $res->fetch_assoc() : null;

if (!$row) {
    respond(404, false, "Admin contact is not configured.");
}

$phone = "";
if ($havePhone && isset($row["Phone"]) && $row["Phone"] !== null && trim((string) $row["Phone"]) !== "") {
    $phone = trim((string) $row["Phone"]);
}

$first = trim((string) ($row["Firstname"] ?? ""));
$last = trim((string) ($row["Lastname"] ?? ""));
$name = trim("{$first} {$last}");

respond(200, true, "Admin contact loaded.", [
    "name" => $name !== "" ? $name : "Admin",
    "email" => trim((string) ($row["Email"] ?? "")),
    "phone" => $phone,
]);
