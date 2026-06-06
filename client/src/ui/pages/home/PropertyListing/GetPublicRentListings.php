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

$colRes = $conn->query("SHOW COLUMNS FROM `rentclients`");
$have = [];
if ($colRes) {
    while ($r = $colRes->fetch_assoc()) {
        if (isset($r["Field"])) {
            $have[$r["Field"]] = true;
        }
    }
}

require_once __DIR__ . "/public_rent_listing_select.php";

$parts = publicRentListingSelectParts($have);

$sql = "SELECT " . implode(", ", $parts) . " FROM `rentclients` WHERE TypeClient = 'Rent' ORDER BY id DESC LIMIT 500";
$result = $conn->query($sql);
if (!$result) {
    respond(500, false, "Failed to fetch rental listings.", [
        "error" => $conn->error,
    ]);
}

$listings = [];
while ($row = $result->fetch_assoc()) {
    $listings[] = $row;
}

respond(200, true, "Rental listings fetched.", [
    "listings" => $listings,
    "count" => count($listings),
]);
