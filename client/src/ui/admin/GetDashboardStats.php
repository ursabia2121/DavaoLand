<?php
session_start();
ob_start();
ini_set("display_errors", "0");

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Credentials: true");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed. Use GET."]);
    exit;
}

require_once __DIR__ . "/../database/config.php";
require_once __DIR__ . "/../database/inquiry_helpers.php";
require_once __DIR__ . "/../database/visitor_helpers.php";

requireAdminSession();

function dashRespond(int $code, bool $success, string $message, array $extra = []): void
{
    http_response_code($code);
    $buf = trim((string) ob_get_clean());
    if ($buf !== "") {
        $extra["debugOutput"] = $buf;
    }
    echo json_encode(array_merge(["success" => $success, "message" => $message], $extra));
    exit;
}

function dashScalar(mysqli $conn, string $sql, string $types = "", array $params = []): int
{
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        return 0;
    }
    if ($types !== "" && $params !== []) {
        $stmt->bind_param($types, ...$params);
    }
    if (!$stmt->execute()) {
        $stmt->close();
        return 0;
    }
    $res = $stmt->get_result();
    $row = $res ? $res->fetch_assoc() : null;
    if ($res) {
        $res->free();
    }
    $stmt->close();
    return (int) ($row["c"] ?? $row["total"] ?? 0);
}

function dashSum(mysqli $conn, string $sql): float
{
    $res = $conn->query($sql);
    if (!$res) {
        return 0.0;
    }
    $row = $res->fetch_assoc();
    $res->close();
    return (float) ($row["total"] ?? 0);
}

function dashFormatMoney(float $amount): string
{
    return "$" . number_format($amount, 0, ".", ",");
}

function dashIsSoldExpr(string $col = "Sold"): string
{
    return "UPPER(TRIM(COALESCE({$col}, ''))) IN ('YES', '1')";
}

$visitorToday = visitorStatsForToday($conn);

$saleLeadsToday = dashScalar(
    $conn,
    "SELECT COUNT(*) AS c FROM saleclients WHERE TypeClient = 'Sale' AND DATE(CreatedOn) = CURDATE()"
);
$saleTotalActive = dashScalar(
    $conn,
    "SELECT COUNT(*) AS c FROM saleclients WHERE TypeClient = 'Sale' AND NOT (" . dashIsSoldExpr() . ")"
);

$rentLeadsToday = dashScalar(
    $conn,
    "SELECT COUNT(*) AS c FROM rentclients WHERE TypeClient = 'Rent' AND DATE(CreatedOn) = CURDATE()"
);
$rentTotalActive = dashScalar(
    $conn,
    "SELECT COUNT(*) AS c FROM rentclients WHERE TypeClient = 'Rent'"
);

$inquiriesToday = 0;
if (inquiryTableExists($conn, "mail_inquiries")) {
    $inquiriesToday = dashScalar(
        $conn,
        "SELECT COUNT(*) AS c FROM mail_inquiries WHERE DATE(CreatedAt) = CURDATE()"
    );
}

$soldExpr = dashIsSoldExpr();
$totalSaleValue = dashSum($conn, "SELECT COALESCE(SUM(LotPrice), 0) AS total FROM saleclients WHERE TypeClient = 'Sale'");
$soldValue = dashSum(
    $conn,
    "SELECT COALESCE(SUM(LotPrice), 0) AS total FROM saleclients WHERE TypeClient = 'Sale' AND ({$soldExpr})"
);
$activeValue = dashSum(
    $conn,
    "SELECT COALESCE(SUM(LotPrice), 0) AS total FROM saleclients WHERE TypeClient = 'Sale' AND NOT ({$soldExpr})"
);
$totalSoldCount = dashScalar(
    $conn,
    "SELECT COUNT(*) AS c FROM saleclients WHERE TypeClient = 'Sale' AND ({$soldExpr})"
);
$estimatedRevenue = round($soldValue * 0.03, 2);

$soldToday = dashScalar(
    $conn,
    "SELECT COUNT(*) AS c FROM saleclients WHERE TypeClient = 'Sale' AND ({$soldExpr}) AND DATE(LastActivity) = CURDATE()"
);
$totalSaleListings = dashScalar(
    $conn,
    "SELECT COUNT(*) AS c FROM saleclients WHERE TypeClient = 'Sale'"
);

$financeRows = [];
$stmt = $conn->prepare(
    "SELECT id, CreatedOn, OwnersFName, OwnersLName, FullAddress, City, PropertyType, LotPrice, TypeClient, Sold
     FROM saleclients
     WHERE TypeClient = 'Sale'
     ORDER BY CreatedOn DESC
     LIMIT 12"
);
if ($stmt && $stmt->execute()) {
    $res = $stmt->get_result();
    while ($row = $res->fetch_assoc()) {
        $owner = trim((string) ($row["OwnersFName"] ?? "") . " " . (string) ($row["OwnersLName"] ?? ""));
        $loc = trim((string) ($row["FullAddress"] ?? ""));
        if ($loc === "") {
            $loc = trim((string) ($row["City"] ?? ""));
        }
        $isSold = preg_match('/^(YES|1)$/i', trim((string) ($row["Sold"] ?? ""))) === 1;
        $price = (float) ($row["LotPrice"] ?? 0);
        $financeRows[] = [
            "id" => (int) ($row["id"] ?? 0),
            "date" => substr((string) ($row["CreatedOn"] ?? ""), 0, 10),
            "owner" => $owner !== "" ? $owner : "—",
            "location" => $loc !== "" ? $loc : "—",
            "propertyType" => (string) ($row["PropertyType"] ?? "—"),
            "price" => $price > 0 ? dashFormatMoney($price) : "—",
            "leadCategory" => "Sell",
            "status" => $isSold ? "Sold" : "Active",
        ];
    }
    if ($res) {
        $res->free();
    }
    $stmt->close();
}

dashRespond(200, true, "Dashboard stats loaded.", [
    "stats" => [
        "visitorsToday" => [
            "unique" => $visitorToday["uniqueVisitors"],
            "pageViews" => $visitorToday["pageViews"],
        ],
        "salesLeadsToday" => $saleLeadsToday,
        "saleListingsTotal" => $saleTotalActive,
        "rentalLeadsToday" => $rentLeadsToday,
        "rentListingsTotal" => $rentTotalActive,
        "inquiriesToday" => $inquiriesToday,
    ],
    "finance" => [
        "rows" => $financeRows,
        "summary" => [
            "totalSalePropertyValue" => $totalSaleValue,
            "soldPropertyValue" => $soldValue,
            "activeListingsValue" => $activeValue,
            "estimatedRevenue" => $estimatedRevenue,
            "totalSoldProperties" => $totalSoldCount,
        ],
        "formatted" => [
            "totalSalePropertyValue" => dashFormatMoney($totalSaleValue),
            "soldPropertyValue" => dashFormatMoney($soldValue),
            "activeListingsValue" => dashFormatMoney($activeValue),
            "estimatedRevenue" => dashFormatMoney($estimatedRevenue),
            "totalSoldProperties" => (string) $totalSoldCount,
        ],
        "footer" => [
            "transactionsToday" => $soldToday,
            "totalListings" => $totalSaleListings,
        ],
    ],
]);
