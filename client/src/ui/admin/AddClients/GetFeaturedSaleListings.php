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
        "message" => "Method not allowed. Use GET."
    ]);
    exit;
}

require_once __DIR__ . "/../../database/config.php";
require_once __DIR__ . "/../../pages/home/PropertyListing/listing_quota_helpers.php";
require_once __DIR__ . "/../../pages/home/PropertyListing/sale_listing_status_helpers.php";

function respond(int $statusCode, bool $success, string $message, array $extra = []): void
{
    http_response_code($statusCode);
    $bufferedOutput = trim((string) ob_get_clean());
    if ($bufferedOutput !== "") {
        $extra["debugOutput"] = $bufferedOutput;
    }
    echo json_encode(array_merge([
        "success" => $success,
        "message" => $message
    ], $extra));
    exit;
}

set_error_handler(function ($severity, $message, $file, $line): bool {
    respond(500, false, "PHP runtime error.", [
        "error" => $message,
        "file" => basename((string) $file),
        "line" => $line
    ]);
});

set_exception_handler(function (Throwable $exception): void {
    respond(500, false, "Unhandled server exception.", [
        "error" => $exception->getMessage()
    ]);
});

$fieldsPresent = [];
$colRes = $conn->query("SHOW COLUMNS FROM `saleclients`");
if ($colRes) {
    while ($colRow = $colRes->fetch_assoc()) {
        if (isset($colRow["Field"])) {
            $fieldsPresent[$colRow["Field"]] = true;
        }
    }
}

$columns = [
    "id",
    "OwnersEmail",
    "OwnersFName",
    "OwnersLName",
    "City",
    "FullAddress",
    "LotSize",
    "LotSizeUnit",
    "LotPrice",
    "Bedroom",
    "CR",
    "FeaturedImage",
    "FeaturedListing"
];

foreach (["PropertyType", "Province", "ZipCode", "Rooms"] as $optional) {
    if (!empty($fieldsPresent[$optional])) {
        $columns[] = $optional;
    }
}

$selectList = implode(",\n    ", $columns);

// Only featured sale listings (FeaturedListing 1..8), ordered.
$sql = "SELECT
    {$selectList}
  FROM `saleclients`
  WHERE TypeClient = 'Sale'
    AND FeaturedListing BETWEEN 1 AND 8"
    . activeSaleListingsSqlSuffix(!empty($fieldsPresent["Sold"]))
    . approvedSaleListingsSqlSuffix(!empty($fieldsPresent["Status"])) . "
  ORDER BY FeaturedListing ASC
  LIMIT 8";

$result = $conn->query($sql);
if (!$result) {
    respond(500, false, "Failed to fetch featured sale listings.", [
        "error" => $conn->error
    ]);
}

$listings = [];
while ($row = $result->fetch_assoc()) {
    $listings[] = $row;
}
$result->close();

respond(200, true, "Featured sale listings fetched successfully.", [
    "listings" => $listings
]);
