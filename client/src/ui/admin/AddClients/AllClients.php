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
    echo json_encode([
        "success" => false,
        "message" => "Method not allowed. Use POST."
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

function validationError(string $field, string $message): void
{
    respond(400, false, $message, [
        "error" => $message,
        "field" => $field
    ]);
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

function uploadImage(string $fieldName, string $uploadDirectoryAbsolute): string
{
    if (!isset($_FILES[$fieldName]) || $_FILES[$fieldName]["error"] === UPLOAD_ERR_NO_FILE) {
        return "";
    }

    $file = $_FILES[$fieldName];
    if ($file["error"] !== UPLOAD_ERR_OK) {
        respond(400, false, "Upload failed for {$fieldName}.");
    }

    if ($file["size"] > 5 * 1024 * 1024) {
        respond(400, false, "{$fieldName} must be 5MB or less.");
    }

    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mimeType = finfo_file($finfo, $file["tmp_name"]);
    finfo_close($finfo);

    $allowedMimeTypes = [
        "image/jpeg" => "jpg",
        "image/png" => "png",
        "image/webp" => "webp",
        "image/gif" => "gif"
    ];

    if (!isset($allowedMimeTypes[$mimeType])) {
        respond(400, false, "{$fieldName} has an invalid image type.");
    }

    $extension = $allowedMimeTypes[$mimeType];
    $safeName = preg_replace("/[^a-zA-Z0-9_-]/", "_", $fieldName);
    $fileName = $safeName . "_" . uniqid("", true) . "." . $extension;
    $destination = $uploadDirectoryAbsolute . $fileName;

    if (!move_uploaded_file($file["tmp_name"], $destination)) {
        respond(500, false, "Unable to store uploaded image for {$fieldName}.");
    }

    // Store only the filename in DB; frontend will resolve it based on TypeClient folder.
    return $fileName;
}

$userDashboard = isset($_POST["clientListingSource"]) && $_POST["clientListingSource"] === "user_dashboard";
if ($userDashboard) {
    if (!isset($_SESSION["user"]["email"]) || trim((string) $_SESSION["user"]["email"]) === "") {
        respond(401, false, "You must be logged in to create a listing.");
    }
    $sessionEmail = trim((string) $_SESSION["user"]["email"]);
    $userSql = "SELECT OwnersFName, OwnersLName, OwnersContact, OwnersEmail FROM `user` WHERE OwnersEmail = ? LIMIT 1";
    $userStmt = $conn->prepare($userSql);
    if (!$userStmt) {
        respond(500, false, "Failed to prepare user lookup.");
    }
    $userStmt->bind_param("s", $sessionEmail);
    if (!$userStmt->execute()) {
        $userStmt->close();
        respond(500, false, "Failed to fetch authenticated user.");
    }
    $userRes = $userStmt->get_result();
    $userRow = $userRes ? $userRes->fetch_assoc() : null;
    $userStmt->close();
    if (!$userRow) {
        respond(401, false, "Authenticated user record not found.");
    }
    $_POST["OwnersEmail"] = trim((string) ($userRow["OwnersEmail"] ?? $sessionEmail));
    $_POST["OwnersFName"] = trim((string) ($userRow["OwnersFName"] ?? ""));
    $_POST["OwnersLName"] = trim((string) ($userRow["OwnersLName"] ?? ""));
    $_POST["OwnersContact"] = trim((string) ($userRow["OwnersContact"] ?? ""));
}

$maxUserListingsPerKind = 2;

$requiredFields = [
    "OwnersFName" => "Owner first name is required.",
    "OwnersLName" => "Owner last name is required.",
    "OwnersContact" => "Owner contact is required.",
    "OwnersEmail" => "Owner email is required.",
    "TypeClient" => "Please choose a type of client.",
    "City" => "City is required.",
    "Baranggay" => "Baranggay is required.",
    "LotPrice" => "Lot price is required.",
    "LotPapers" => "Lot papers is required."
];
if (!$userDashboard) {
    $requiredFields["FullAddress"] = "Full address is required.";
} else {
    $requiredFields["Purok"] = "Purok is required.";
    $requiredFields["ZipCode"] = "Zip code is required.";
    $requiredFields["Province"] = "Province is required.";
}
foreach ($requiredFields as $requiredField => $requiredMessage) {
    if (!isset($_POST[$requiredField]) || trim((string) $_POST[$requiredField]) === "") {
        validationError($requiredField, $requiredMessage);
    }
}

if ($userDashboard) {
    $gpsRaw = trim((string) ($_POST["GpsLocation"] ?? ""));
    if ($gpsRaw === "" || !preg_match('/^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/', $gpsRaw)) {
        validationError("GpsLocation", "Pin the property location on the map.");
    }
}

$ownerEmail = trim((string) $_POST["OwnersEmail"]);
if (!filter_var($ownerEmail, FILTER_VALIDATE_EMAIL)) {
    validationError("OwnersEmail", "Please enter a valid owner email.");
}

$typeClient = trim((string) $_POST["TypeClient"]);
if (strcasecmp($typeClient, "Sell") === 0) {
    $typeClient = "Sale";
    $_POST["TypeClient"] = "Sale";
}
if (!in_array($typeClient, ["Rent", "Sale"], true)) {
    validationError("TypeClient", "Please choose a type of client.");
}

$allowedLotPaperStatuses = ["Complete Papers", "Incomplete Papers", "No Available Documents"];
$lotPapersStatus = trim((string) ($_POST["LotPapers"] ?? ""));
if (!in_array($lotPapersStatus, $allowedLotPaperStatuses, true)) {
    validationError("LotPapers", "Please pick the status of your property papers.");
}

$targetTable = $typeClient === "Sale" ? "saleclients" : "rentclients";

if ($userDashboard) {
    if ($typeClient === "Sale") {
        $existingCount = countActiveSaleListings($conn, $ownerEmail);
    } else {
        $countSql = "SELECT COUNT(*) AS c FROM `{$targetTable}` WHERE OwnersEmail = ? AND TypeClient = ?";
        $countStmt = $conn->prepare($countSql);
        if (!$countStmt) {
            respond(500, false, "Failed to prepare listing count query.", ["error" => $conn->error]);
        }
        $countStmt->bind_param("ss", $ownerEmail, $typeClient);
        if (!$countStmt->execute()) {
            $countStmt->close();
            respond(500, false, "Failed to count existing listings.");
        }
        $countRes = $countStmt->get_result();
        $countRow = $countRes ? $countRes->fetch_assoc() : null;
        $countStmt->close();
        $existingCount = (int) ($countRow["c"] ?? 0);
    }
    if ($existingCount >= $maxUserListingsPerKind) {
        respond(403, false, "You have reached the maximum number of property listings allowed.", [
            "field" => "TypeClient",
            "error" => "You have reached the maximum number of property listings allowed.",
        ]);
    }
}

$lotSizeValue = trim((string) ($_POST["LotSize"] ?? ""));
$lotSizeUnit = trim((string) ($_POST["LotSizeUnit"] ?? ""));

$typeImagesFolder = $typeClient === "Sale" ? "SaleClientImages" : "RentClientImages";
$uploadDirectoryAbsolute = __DIR__ . "/ClientImages/{$typeImagesFolder}/";

if (!is_dir($uploadDirectoryAbsolute) && !mkdir($uploadDirectoryAbsolute, 0775, true)) {
    respond(500, false, "Unable to create ClientImages directory for {$typeImagesFolder}.");
}

if (!isset($_FILES["FeaturedImage"]) || $_FILES["FeaturedImage"]["error"] === UPLOAD_ERR_NO_FILE) {
    validationError("FeaturedImage", "Featured image is required.");
}

$featuredImage = uploadImage("FeaturedImage", $uploadDirectoryAbsolute);
$gallery1 = uploadImage("Gallery1", $uploadDirectoryAbsolute);
$gallery2 = uploadImage("Gallery2", $uploadDirectoryAbsolute);
$gallery3 = uploadImage("Gallery3", $uploadDirectoryAbsolute);
$gallery4 = uploadImage("Gallery4", $uploadDirectoryAbsolute);
$gallery5 = uploadImage("Gallery5", $uploadDirectoryAbsolute);
$gallery6 = uploadImage("Gallery6", $uploadDirectoryAbsolute);

// Convert empty upload values to NULL for clean DB storage.
$featuredImage = $featuredImage !== "" ? $featuredImage : null;
$gallery1 = $gallery1 !== "" ? $gallery1 : null;
$gallery2 = $gallery2 !== "" ? $gallery2 : null;
$gallery3 = $gallery3 !== "" ? $gallery3 : null;
$gallery4 = $gallery4 !== "" ? $gallery4 : null;
$gallery5 = $gallery5 !== "" ? $gallery5 : null;
$gallery6 = $gallery6 !== "" ? $gallery6 : null;

$ownersFName = trim((string) $_POST["OwnersFName"]);
$ownersLName = trim((string) $_POST["OwnersLName"]);
$ownersContact = trim((string) ($_POST["OwnersContact"] ?? ""));
$bedroom = trim((string) ($_POST["Bedroom"] ?? ""));
$cr = trim((string) ($_POST["CR"] ?? ""));
$baranggay = trim((string) ($_POST["Baranggay"] ?? ""));
$city = trim((string) ($_POST["City"] ?? ""));
$purok = trim((string) ($_POST["Purok"] ?? ""));
$province = trim((string) ($_POST["Province"] ?? ""));
$zipCode = trim((string) ($_POST["ZipCode"] ?? ""));
$gpsLocation = trim((string) ($_POST["GpsLocation"] ?? ""));
$lotPapers = trim((string) ($_POST["LotPapers"] ?? ""));
$availableUnits = "1";
$maxPerson = "1";
$purpose = trim((string) ($_POST["Purpose"] ?? ""));
if ($typeClient === "Rent") {
    $availableUnits = trim((string) ($_POST["AvailableUnits"] ?? "1"));
    $maxPerson = trim((string) ($_POST["MaxPerson"] ?? "1"));
    if ($availableUnits === "" || !preg_match('/^\d+$/', $availableUnits) || (int) $availableUnits < 1) {
        validationError("AvailableUnits", "Available units must be a whole number of at least 1.");
    }
    if ($maxPerson === "" || !preg_match('/^\d+$/', $maxPerson) || (int) $maxPerson < 1) {
        validationError("MaxPerson", "Maximum persons must be a whole number of at least 1.");
    }
    if (strlen($purpose) > 255) {
        validationError("Purpose", "Purpose must be 255 characters or less.");
    }
}
$features1 = trim((string) ($_POST["Features1"] ?? ""));
$features2 = trim((string) ($_POST["Features2"] ?? ""));
$features3 = trim((string) ($_POST["Features3"] ?? ""));
$features4 = trim((string) ($_POST["Features4"] ?? ""));
$features5 = trim((string) ($_POST["Features5"] ?? ""));
$features6 = trim((string) ($_POST["Features6"] ?? ""));
$features7 = trim((string) ($_POST["Features7"] ?? ""));
$features8 = trim((string) ($_POST["Features8"] ?? ""));
$fullAddress = trim((string) ($_POST["FullAddress"] ?? ""));
$lotPrice = trim((string) ($_POST["LotPrice"] ?? ""));
$propertyType = trim((string) ($_POST["PropertyType"] ?? ""));
$featuredListingRaw = trim((string) ($_POST["FeaturedListing"] ?? "0"));
if ($userDashboard) {
    $featuredListingRaw = "0";
}

if ($featuredListingRaw === "") {
    $featuredListingRaw = "0";
}
if (!preg_match("/^\d+$/", $featuredListingRaw)) {
    validationError("FeaturedListing", "FeaturedListing must be a number between 0 and 15.");
}
$featuredListing = intval($featuredListingRaw);
if ($featuredListing < 0 || $featuredListing > 15) {
    validationError("FeaturedListing", "FeaturedListing must be between 0 and 15.");
}

if ($userDashboard && $gpsLocation !== "") {
    $gpsParts = preg_split('/\s*,\s*/', $gpsLocation, 2);
    if (count($gpsParts) === 2) {
        $gpsLocation = trim($gpsParts[0]) . "," . trim($gpsParts[1]);
    }
}

$columnValues = [
    "OwnersFName" => $ownersFName,
    "OwnersLName" => $ownersLName,
    "OwnersContact" => $ownersContact,
    "OwnersEmail" => $ownerEmail,
    "TypeClient" => $typeClient,
    "Bedroom" => $bedroom,
    "CR" => $cr,
    "LotSize" => $lotSizeValue,
    "LotSizeUnit" => $lotSizeUnit,
    "Purok" => $purok,
    "Baranggay" => $baranggay,
    "City" => $city,
    "Province" => $province,
    "ZipCode" => $zipCode,
    "GpsLocation" => $gpsLocation,
    "FeaturedImage" => $featuredImage,
    "FeaturedListing" => (string) $featuredListing,
    "Gallery1" => $gallery1,
    "Gallery2" => $gallery2,
    "Gallery3" => $gallery3,
    "Gallery4" => $gallery4,
    "Gallery5" => $gallery5,
    "Gallery6" => $gallery6,
    "LotPapers" => $lotPapers,
    "Features1" => $features1,
    "Features2" => $features2,
    "Features3" => $features3,
    "Features4" => $features4,
    "Features5" => $features5,
    "Features6" => $features6,
    "Features7" => $features7,
    "Features8" => $features8,
    "FullAddress" => $fullAddress,
    "LotPrice" => $lotPrice,
    "PropertyType" => $propertyType,
];

$userAccountIdValue = "";
if ($userDashboard) {
    $uid = (int) ($_SESSION["user"]["id"] ?? 0);
    if ($uid > 0) {
        $userAccountIdValue = (string) $uid;
        $columnValues["UserAccountId"] = $userAccountIdValue;
    }
}
if ($typeClient === "Rent") {
    $columnValues["AvailableUnits"] = $availableUnits;
    $columnValues["MaxPerson"] = $maxPerson;
    $columnValues["Purpose"] = $purpose;
}

$schemaResult = $conn->query("SHOW COLUMNS FROM {$targetTable}");
if (!$schemaResult) {
    respond(500, false, "Failed to read table schema.", [
        "error" => $conn->error
    ]);
}

$availableColumns = [];
while ($column = $schemaResult->fetch_assoc()) {
    $availableColumns[] = $column["Field"];
}
$schemaResult->close();

if (!in_array("TypeClient", $availableColumns, true)) {
    $hasLegacyTypoColumn = in_array("TypleClient", $availableColumns, true);
    respond(500, false, "Database schema mismatch: TypeClient column is missing in target table.", [
        "error" => "TypeClient column not found.",
        "table" => $targetTable,
        "hint" => $hasLegacyTypoColumn ? "Found legacy column TypleClient. Rename it to TypeClient." : "Add TypeClient column to the target table."
    ]);
}

if ($typeClient === "Sale" && in_array("Status", $availableColumns, true)) {
    $columnValues["Status"] = $userDashboard ? SALE_LISTING_STATUS_PENDING : SALE_LISTING_STATUS_APPROVED;
}

$insertColumns = [];
$insertValues = [];
foreach ($columnValues as $columnName => $columnValue) {
    if (in_array($columnName, $availableColumns, true)) {
        $insertColumns[] = $columnName;
        $insertValues[] = $columnValue;
    }
}

if (!in_array("TypeClient", $insertColumns, true)) {
    respond(500, false, "TypeClient was not included in the INSERT statement.", [
        "error" => "TypeClient missing from insert columns.",
        "table" => $targetTable
    ]);
}

if (count($insertColumns) === 0) {
    respond(500, false, "No matching insert columns found in target table.");
}

$placeholders = implode(", ", array_fill(0, count($insertColumns), "?"));
$sql = "INSERT INTO {$targetTable} (" . implode(", ", $insertColumns) . ") VALUES ({$placeholders})";

$stmt = $conn->prepare($sql);
if (!$stmt) {
    respond(500, false, "Failed to prepare insert statement.", [
        "error" => $conn->error
    ]);
}

$types = str_repeat("s", count($insertValues));
$stmt->bind_param($types, ...$insertValues);

if (!$stmt->execute()) {
    $dbError = $stmt->error;
    $stmt->close();
    respond(500, false, "Failed to save listing.", [
        "error" => $dbError
    ]);
}

$newId = $stmt->insert_id;
$stmt->close();

$pendingApproval = $userDashboard
    && $typeClient === "Sale"
    && isset($columnValues["Status"])
    && $columnValues["Status"] === SALE_LISTING_STATUS_PENDING;

$successMessage = $pendingApproval
    ? "Your property listing has been submitted successfully and is currently pending admin approval. Please wait for verification. The admin may contact you for confirmation before your property becomes publicly visible."
    : "Listing saved successfully.";

respond(200, true, $successMessage, [
    "id" => $newId,
    "table" => $targetTable,
    "pendingApproval" => $pendingApproval,
]);
