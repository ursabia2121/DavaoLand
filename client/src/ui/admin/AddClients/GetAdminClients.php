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

$view = trim((string) ($_GET["view"] ?? "sale"));
if (!in_array($view, ["sale", "rent", "sold", "users"], true)) {
    respond(400, false, "Invalid view. Use sale, rent, sold, or users.", [
        "receivedView" => $view
    ]);
}

if ($view === "users") {
    $soldExpr = "UPPER(TRIM(COALESCE(Sold, ''))) IN ('YES', '1')";
    $sql = "SELECT
        u.id,
        u.OwnersFName,
        u.OwnersLName,
        u.OwnersEmail,
        u.OwnersContact,
        COALESCE(s.total_sale, 0) AS totalSaleProperties,
        COALESCE(r.total_rent, 0) AS totalRentProperties,
        COALESCE(s.sold_listings, 0) AS soldListings,
        COALESCE(s.active_sale, 0) AS activeSaleListings,
        COALESCE(r.total_rent, 0) AS rentalListings
      FROM `user` u
      LEFT JOIN (
        SELECT
          LOWER(TRIM(OwnersEmail)) AS email_key,
          COUNT(*) AS total_sale,
          SUM(CASE WHEN {$soldExpr} THEN 1 ELSE 0 END) AS sold_listings,
          SUM(CASE WHEN NOT ({$soldExpr}) THEN 1 ELSE 0 END) AS active_sale
        FROM saleclients
        WHERE TypeClient = 'Sale'
        GROUP BY LOWER(TRIM(OwnersEmail))
      ) s ON LOWER(TRIM(u.OwnersEmail)) = s.email_key
      LEFT JOIN (
        SELECT
          LOWER(TRIM(OwnersEmail)) AS email_key,
          COUNT(*) AS total_rent
        FROM rentclients
        WHERE TypeClient = 'Rent'
        GROUP BY LOWER(TRIM(OwnersEmail))
      ) r ON LOWER(TRIM(u.OwnersEmail)) = r.email_key
      ORDER BY u.id DESC";

    $res = $conn->query($sql);
    if (!$res) {
        respond(500, false, "Failed to fetch users.", ["error" => $conn->error]);
    }
    $clients = [];
    while ($row = $res->fetch_assoc()) {
        $saleCount = (int) ($row["totalSaleProperties"] ?? 0);
        $rentCount = (int) ($row["totalRentProperties"] ?? 0);
        $activeSale = (int) ($row["activeSaleListings"] ?? 0);
        $clients[] = [
            "id" => (int) ($row["id"] ?? 0),
            "OwnersFName" => (string) ($row["OwnersFName"] ?? ""),
            "OwnersLName" => (string) ($row["OwnersLName"] ?? ""),
            "OwnersEmail" => (string) ($row["OwnersEmail"] ?? ""),
            "OwnersContact" => (string) ($row["OwnersContact"] ?? ""),
            "TypeClient" => "User",
            "Bedroom" => null,
            "CR" => null,
            "LotSize" => null,
            "City" => "",
            "FeaturedImage" => null,
            "FeaturedListing" => "",
            "LastActivity" => "",
            "LotSizeUnit" => "",
            "Sold" => null,
            "UserAccountId" => null,
            "rowSource" => "user",
            "propertyStats" => [
                "totalProperties" => $saleCount + $rentCount,
                "totalSaleProperties" => $saleCount,
                "totalRentProperties" => $rentCount,
                "activeListings" => $activeSale + $rentCount,
                "soldListings" => (int) ($row["soldListings"] ?? 0),
                "rentalListings" => (int) ($row["rentalListings"] ?? 0),
            ],
        ];
    }
    respond(200, true, "Users fetched.", [
        "view" => "users",
        "clients" => $clients
    ]);
}

$targetTable = $view === "rent" ? "rentclients" : "saleclients";
$expectedType = $view === "rent" ? "Rent" : "Sale";

$tableFields = [];
$colRes = $conn->query("SHOW COLUMNS FROM `{$targetTable}`");
if (!$colRes) {
    respond(500, false, "Failed to read table schema.", ["error" => $conn->error]);
}
while ($r = $colRes->fetch_assoc()) {
    if (!empty($r["Field"])) {
        $tableFields[$r["Field"]] = true;
    }
}
$colRes->close();

if (empty($tableFields["TypeClient"])) {
    respond(500, false, "Schema mismatch: TypeClient missing.", ["table" => $targetTable]);
}

$hasFeaturedListing = !empty($tableFields["FeaturedListing"]);
$featuredSelect = $hasFeaturedListing ? "FeaturedListing" : "0 AS FeaturedListing";
$hasSold = $targetTable === "saleclients" && !empty($tableFields["Sold"]);
$soldSelect = $hasSold ? "Sold" : "NULL AS Sold";
$hasUserAccountId = !empty($tableFields["UserAccountId"]);
$userAccountSelect = $hasUserAccountId ? "UserAccountId" : "NULL AS UserAccountId";

$sql = "SELECT
    id,
    OwnersFName,
    OwnersLName,
    OwnersContact,
    OwnersEmail,
    TypeClient,
    Bedroom,
    CR,
    LotSize,
    City,
    FeaturedImage,
    {$featuredSelect},
    {$soldSelect},
    {$userAccountSelect},
    Gallery1,
    Gallery2,
    Gallery3,
    Gallery4,
    Gallery5,
    Gallery6,
    LastActivity,
    LotSizeUnit
  FROM `{$targetTable}`";

if ($view === "sold") {
    if (!$hasSold) {
        respond(200, true, "Sold column is not installed. Run migrate_add_sold_column.sql.", [
            "view" => "sold",
            "clients" => [],
            "soldColumnMissing" => true
        ]);
    }
    $sql .= " WHERE TypeClient = ? AND (UPPER(TRIM(COALESCE(Sold, ''))) IN ('YES', '1'))";
} else {
    $sql .= " WHERE TypeClient = ?";
}

$sql .= " ORDER BY id DESC";

$stmt = $conn->prepare($sql);
if (!$stmt) {
    respond(500, false, "Failed to prepare query.", ["error" => $conn->error]);
}

$stmt->bind_param("s", $expectedType);

if (!$stmt->execute()) {
    $err = $stmt->error;
    $stmt->close();
    respond(500, false, "Failed to fetch clients.", ["error" => $err]);
}

$result = $stmt->get_result();
$clients = [];
while ($row = $result->fetch_assoc()) {
    $row["rowSource"] = $view === "rent" ? "rent" : "sale";
    $clients[] = $row;
}
$stmt->close();

respond(200, true, "Clients fetched.", [
    "view" => $view,
    "clients" => $clients,
    "hasSoldColumn" => $hasSold
]);
