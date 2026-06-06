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

$key = trim((string) ($_GET["key"] ?? ""));
if ($key === "") {
    respond(400, false, "Missing listing key.", [
        "field" => "key"
    ]);
}

// Prefer numeric id if provided and > 0; fallback to OwnersEmail.
$id = 0;
$ownersEmail = "";
if (preg_match("/^\d+$/", $key)) {
    $id = intval($key);
}
if ($id <= 0) {
    // Match by OwnersEmail. Do not require FILTER_VALIDATE_EMAIL — many records store
    // placeholders or non-RFC emails; SQL still safely parameterizes the lookup.
    $ownersEmail = $key;
    $emailLen = strlen($ownersEmail);
    if ($emailLen < 1 || $emailLen > 255) {
        respond(400, false, "Invalid listing key.", [
            "field" => "key"
        ]);
    }
}

// Core columns (always present on saleclients in this project). Optional columns are
// appended only if they exist — avoids mysqli exceptions when DB predates migrations.
$selectParts = [
    "id",
    "OwnersFName, OwnersLName",
    "OwnersContact, OwnersEmail",
    "TypeClient",
    "Bedroom, CR",
    "LotSize, LotSizeUnit",
    "Baranggay, City",
    "FullAddress",
    "LotPrice",
    "LotPapers",
    "Features1, Features2, Features3, Features4, Features5, Features6, Features7, Features8",
    "FeaturedImage",
    "Gallery1, Gallery2, Gallery3, Gallery4, Gallery5, Gallery6",
    "FeaturedListing",
    "CreatedOn, LastActivity"
];

$colRes = $conn->query("SHOW COLUMNS FROM `saleclients`");
$fieldsPresent = [];
if ($colRes) {
    while ($colRow = $colRes->fetch_assoc()) {
        if (isset($colRow["Field"])) {
            $fieldsPresent[$colRow["Field"]] = true;
        }
    }
}
if (!empty($fieldsPresent["Province"])) {
    $selectParts[] = "Province";
}
if (!empty($fieldsPresent["PropertyType"])) {
    $selectParts[] = "PropertyType";
}
if (!empty($fieldsPresent["Rooms"])) {
    $selectParts[] = "Rooms";
}
if (!empty($fieldsPresent["Purok"])) {
    $selectParts[] = "Purok";
}
if (!empty($fieldsPresent["ZipCode"])) {
    $selectParts[] = "ZipCode";
}
if (!empty($fieldsPresent["GpsLocation"])) {
    $selectParts[] = "GpsLocation";
}
if (!empty($fieldsPresent["Status"])) {
    $selectParts[] = "Status";
}
if (!empty($fieldsPresent["StatusRemarks"])) {
    $selectParts[] = "StatusRemarks";
}
if (!empty($fieldsPresent["Sold"])) {
    $selectParts[] = "Sold";
}
if (!empty($fieldsPresent["Whats Special"])) {
    $selectParts[] = "`Whats Special` AS WhatsSpecial";
} elseif (!empty($fieldsPresent["WhatsSpecial"])) {
    $selectParts[] = "WhatsSpecial";
}

$select = "SELECT\n    " . implode(",\n    ", $selectParts) . "\n  FROM `saleclients`\n  WHERE TypeClient = 'Sale' AND ";

if ($id > 0) {
    $sql = $select . "id = ? LIMIT 1";
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        respond(500, false, "Failed to prepare query.", ["error" => $conn->error]);
    }
    $stmt->bind_param("i", $id);
} else {
    $sql = $select . "OwnersEmail = ? LIMIT 1";
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        respond(500, false, "Failed to prepare query.", ["error" => $conn->error]);
    }
    $stmt->bind_param("s", $ownersEmail);
}

if (!$stmt->execute()) {
    $dbError = $stmt->error;
    $stmt->close();
    respond(500, false, "Failed to fetch listing.", ["error" => $dbError]);
}

$result = $stmt->get_result();
$row = $result ? $result->fetch_assoc() : null;
$stmt->close();

if (!$row) {
    respond(404, false, "Listing not found.");
}

$listingStatus = normalizeSaleListingStatus($row["Status"] ?? null);
if (!isSaleListingPubliclyVisible($row["Status"] ?? null)) {
    $sessionEmail = trim((string) ($_SESSION["user"]["email"] ?? ""));
    $ownerEmail = trim((string) ($row["OwnersEmail"] ?? ""));
    $isOwner = $sessionEmail !== "" && strcasecmp($sessionEmail, $ownerEmail) === 0;
    $isAdmin = isset($_SESSION["admin"]) && is_array($_SESSION["admin"]);
    if (!$isOwner && !$isAdmin) {
        respond(404, false, "Listing not found.");
    }
}

$row["Status"] = $listingStatus;

respond(200, true, "Listing fetched successfully.", [
    "listing" => $row
]);

