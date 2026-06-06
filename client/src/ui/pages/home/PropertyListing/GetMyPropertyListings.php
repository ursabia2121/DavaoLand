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
    respond(401, false, "Please log in to view your listings.");
}

$ownersEmail = trim((string) $_SESSION["user"]["email"]);

/**
 * @return array<string, bool>
 */
function tableColumns(mysqli $conn, string $table): array
{
    $have = [];
    $colRes = $conn->query("SHOW COLUMNS FROM `{$table}`");
    if ($colRes) {
        while ($r = $colRes->fetch_assoc()) {
            if (isset($r["Field"])) {
                $have[$r["Field"]] = true;
            }
        }
    }
    return $have;
}

/**
 * @param array<string, bool> $have
 * @return list<string>
 */
function selectPartsForDashboard(array $have): array
{
    $parts = [
        "id",
        "OwnersEmail",
        "TypeClient",
        "FeaturedImage",
        "LotPrice",
        "FullAddress",
        "City",
        "LotSize",
        "LotSizeUnit",
        "Bedroom",
        "CR",
        "LastActivity",
    ];
    $optional = ["PropertyType", "Province", "FeaturedListing", "Sold", "Status", "StatusRemarks", "Purok", "ZipCode", "GpsLocation", "AvailableUnits", "MaxPerson", "Purpose", "UserAccountId"];
    $out = [];
    foreach ($parts as $p) {
        if (!empty($have[$p])) {
            $out[] = $p;
        }
    }
    foreach ($optional as $p) {
        if (!empty($have[$p])) {
            $out[] = $p;
        }
    }
    return $out;
}

/**
 * @param array<string, mixed> $row
 * @return array<string, mixed>
 */
function decorateRow(array $row, string $sourceTable, string $expectedType): array
{
    $row["_sourceTable"] = $sourceTable;
    $row["_expectedType"] = $expectedType;
    return $row;
}

$saleHave = tableColumns($conn, "saleclients");
$rentHave = tableColumns($conn, "rentclients");

$saleParts = selectPartsForDashboard($saleHave);
$rentParts = selectPartsForDashboard($rentHave);

if (count($saleParts) === 0 || count($rentParts) === 0) {
    respond(500, false, "Database schema mismatch: listing tables are missing expected columns.");
}

$saleSql = "SELECT " . implode(", ", $saleParts) . " FROM `saleclients` WHERE OwnersEmail = ? AND TypeClient = 'Sale' ORDER BY LastActivity DESC";
$rentSql = "SELECT " . implode(", ", $rentParts) . " FROM `rentclients` WHERE OwnersEmail = ? AND TypeClient = 'Rent' ORDER BY LastActivity DESC";

$listings = [];

$stmtS = $conn->prepare($saleSql);
if (!$stmtS) {
    respond(500, false, "Failed to prepare sale query.", ["error" => $conn->error]);
}
$stmtS->bind_param("s", $ownersEmail);
if (!$stmtS->execute()) {
    $err = $stmtS->error;
    $stmtS->close();
    respond(500, false, "Failed to load sale listings.", ["error" => $err]);
}
$resS = $stmtS->get_result();
while ($row = $resS->fetch_assoc()) {
    $listings[] = decorateRow($row, "saleclients", "Sale");
}
$stmtS->close();

$stmtR = $conn->prepare($rentSql);
if (!$stmtR) {
    respond(500, false, "Failed to prepare rent query.", ["error" => $conn->error]);
}
$stmtR->bind_param("s", $ownersEmail);
if (!$stmtR->execute()) {
    $err = $stmtR->error;
    $stmtR->close();
    respond(500, false, "Failed to load rent listings.", ["error" => $err]);
}
$resR = $stmtR->get_result();
while ($row = $resR->fetch_assoc()) {
    $listings[] = decorateRow($row, "rentclients", "Rent");
}
$stmtR->close();

$saleCount = 0;
$rentCount = 0;
$maxSaleListings = 2;
$maxRentListings = 2;

$saleCount = countActiveSaleListings($conn, $ownersEmail, !empty($saleHave["Sold"]));
$cntR = $conn->prepare("SELECT COUNT(*) AS c FROM `rentclients` WHERE OwnersEmail = ? AND TypeClient = 'Rent'");
if ($cntR) {
    $cntR->bind_param("s", $ownersEmail);
    if ($cntR->execute()) {
        $cr = $cntR->get_result()->fetch_assoc();
        $rentCount = (int) ($cr["c"] ?? 0);
    }
    $cntR->close();
}

usort($listings, function ($a, $b) {
    $ta = strtotime((string) ($a["LastActivity"] ?? "0")) ?: 0;
    $tb = strtotime((string) ($b["LastActivity"] ?? "0")) ?: 0;
    return $tb <=> $ta;
});

respond(200, true, "Listings fetched.", [
    "listings" => $listings,
    "count" => count($listings),
    "saleCount" => $saleCount,
    "rentCount" => $rentCount,
    "maxSaleListings" => $maxSaleListings,
    "maxRentListings" => $maxRentListings,
]);
