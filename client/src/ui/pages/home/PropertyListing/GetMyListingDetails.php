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
    echo json_encode([
        "success" => false,
        "message" => "Method not allowed. Use GET.",
    ]);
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
    echo json_encode(array_merge([
        "success" => $success,
        "message" => $message,
    ], $extra));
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
    respond(500, false, "Unhandled server exception.", [
        "error" => $exception->getMessage(),
    ]);
});

if (!isset($_SESSION["user"]["email"]) || trim((string) $_SESSION["user"]["email"]) === "") {
    respond(401, false, "Please log in to continue.");
}

$sessionEmail = trim((string) $_SESSION["user"]["email"]);

$id = intval($_GET["id"] ?? 0);
$type = trim((string) ($_GET["type"] ?? ""));
if ($id <= 0) {
    respond(400, false, "Invalid listing id.");
}
if (!in_array($type, ["Sale", "Rent"], true)) {
    respond(400, false, "Invalid listing type.");
}

$targetTable = $type === "Sale" ? "saleclients" : "rentclients";

$colRes = $conn->query("SHOW COLUMNS FROM `{$targetTable}`");
if (!$colRes) {
    respond(500, false, "Failed to read table schema.", ["error" => $conn->error]);
}
$cols = [];
while ($r = $colRes->fetch_assoc()) {
    if (isset($r["Field"])) {
        $cols[] = $r["Field"];
    }
}
$colRes->close();

$sql = "SELECT `" . implode("`,`", $cols) . "` FROM `{$targetTable}` WHERE id = ? AND OwnersEmail = ? AND TypeClient = ? LIMIT 1";
$stmt = $conn->prepare($sql);
if (!$stmt) {
    respond(500, false, "Failed to prepare query.", ["error" => $conn->error]);
}
$stmt->bind_param("iss", $id, $sessionEmail, $type);
if (!$stmt->execute()) {
    $err = $stmt->error;
    $stmt->close();
    respond(500, false, "Failed to load listing.", ["error" => $err]);
}
$result = $stmt->get_result();
$row = $result ? $result->fetch_assoc() : null;
$stmt->close();

if (!$row) {
    respond(404, false, "Listing not found or you do not have access.");
}

$row["_sourceTable"] = $targetTable;
respond(200, true, "Listing loaded.", [
    "listing" => $row,
]);
