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
    respond(200, true, "Status column not installed. Run migrate_add_sale_status_column.sql.", [
        "clients" => [],
        "count" => 0,
        "schemaReady" => false,
    ]);
}

$colRes = $conn->query("SHOW COLUMNS FROM `saleclients`");
$have = [];
if ($colRes) {
    while ($r = $colRes->fetch_assoc()) {
        if (isset($r["Field"])) {
            $have[$r["Field"]] = true;
        }
    }
}

$parts = [
    "id",
    "OwnersFName",
    "OwnersLName",
    "OwnersContact",
    "OwnersEmail",
    "PropertyType",
    "City",
    "Province",
    "Baranggay",
    "Purok",
    "FullAddress",
    "LotPrice",
    "FeaturedImage",
    "Status",
    "CreatedOn",
    "LastActivity",
];
$select = [];
foreach ($parts as $p) {
    if (!empty($have[$p])) {
        $select[] = $p;
    }
}

if (count($select) === 0) {
    respond(500, false, "saleclients table is missing expected columns.");
}

$sql = "SELECT " . implode(", ", $select)
    . " FROM `saleclients` WHERE TypeClient = 'Sale'"
    . pendingSaleListingsSqlSuffix(true)
    . " ORDER BY COALESCE(CreatedOn, LastActivity) DESC, id DESC";

$result = $conn->query($sql);
if (!$result) {
    respond(500, false, "Failed to load pending clients.", ["error" => $conn->error]);
}

$clients = [];
while ($row = $result->fetch_assoc()) {
    $row["Status"] = normalizeSaleListingStatus($row["Status"] ?? null);
    $clients[] = $row;
}
$result->close();

respond(200, true, "Pending sale clients fetched.", [
    "clients" => $clients,
    "count" => count($clients),
    "schemaReady" => true,
]);
