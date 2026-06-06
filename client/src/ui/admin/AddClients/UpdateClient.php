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

    // Store only the filename in DB; frontend resolves it based on TypeClient.
    return $fileName;
}

$type = trim((string) ($_GET["type"] ?? ""));
if (!in_array($type, ["Sale", "Rent"], true)) {
    validationError("TypeClient", "Invalid type. Expected 'Sale' or 'Rent'.");
}

$targetTable = $type === "Sale" ? "saleclients" : "rentclients";

function deleteImageFileIfExists(string $storedValue, string $uploadDirectoryAbsolute, string $docRoot): void
{
    $value = trim($storedValue);
    if ($value === "") return;

    $valueNormalized = str_replace("\\", "/", $value);
    if (str_contains($valueNormalized, "/")) {
        $relative = ltrim($valueNormalized, "/");
        $absolute = rtrim($docRoot, "/\\") . DIRECTORY_SEPARATOR . $relative;
    } else {
        $absolute = rtrim($uploadDirectoryAbsolute, "/\\") . DIRECTORY_SEPARATOR . $valueNormalized;
    }

    if (file_exists($absolute)) {
        @unlink($absolute);
    }
}

$clientId = (int) ($_POST["id"] ?? 0);
if ($clientId <= 0) {
    validationError("id", "Valid listing id is required.");
}

$ownersFName = trim((string) ($_POST["OwnersFName"] ?? ""));
$ownersLName = trim((string) ($_POST["OwnersLName"] ?? ""));
$ownersContact = trim((string) ($_POST["OwnersContact"] ?? ""));
$ownersEmailNew = trim((string) ($_POST["OwnersEmailNew"] ?? ($_POST["OwnersEmail"] ?? "")));
$bedroom = trim((string) ($_POST["Bedroom"] ?? ""));
$cr = trim((string) ($_POST["CR"] ?? ""));
$lotSize = trim((string) ($_POST["LotSize"] ?? ""));
$city = trim((string) ($_POST["City"] ?? ""));
$featuredListingRaw = trim((string) ($_POST["FeaturedListing"] ?? "0"));
$lotSizeUnit = trim((string) ($_POST["LotSizeUnit"] ?? ""));

if ($ownersFName === "") validationError("OwnersFName", "OwnersFName is required.");
if ($ownersLName === "") validationError("OwnersLName", "OwnersLName is required.");
if ($ownersEmailNew === "") validationError("OwnersEmail", "OwnersEmailNew is required.");
if ($city === "") validationError("City", "City is required.");

if ($ownersEmailNew !== "" && !filter_var($ownersEmailNew, FILTER_VALIDATE_EMAIL)) {
    validationError("OwnersEmailNew", "Please enter a valid owner email.");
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

$typeImagesFolder = $type === "Sale" ? "SaleClientImages" : "RentClientImages";
$uploadDirectoryAbsolute = __DIR__ . "/ClientImages/{$typeImagesFolder}/";
$docRoot = dirname(__DIR__, 5);

if (!is_dir($uploadDirectoryAbsolute) && !mkdir($uploadDirectoryAbsolute, 0775, true)) {
    respond(500, false, "Unable to create ClientImages directory for {$typeImagesFolder}.");
}

// Load existing images so we keep them when admin doesn't upload a replacement.
$existingImageSql = "SELECT
    FeaturedImage,
    Gallery1, Gallery2, Gallery3, Gallery4, Gallery5, Gallery6,
    TypeClient
  FROM `{$targetTable}`
  WHERE id = ?
  LIMIT 1";
$existingStmt = $conn->prepare($existingImageSql);
if (!$existingStmt) {
    respond(500, false, "Failed to prepare existing image lookup.", [
        "error" => $conn->error
    ]);
}
$existingStmt->bind_param("i", $clientId);
if (!$existingStmt->execute()) {
    $dbError = $existingStmt->error;
    $existingStmt->close();
    respond(500, false, "Failed to fetch existing client.", [
        "error" => $dbError
    ]);
}
$existingResult = $existingStmt->get_result();
$existingRow = $existingResult ? $existingResult->fetch_assoc() : null;
$existingStmt->close();

if (!$existingRow) {
    respond(404, false, "Listing not found for the provided id.", [
        "id" => $clientId,
        "table" => $targetTable
    ]);
}

$dbTypeClient = trim((string) ($existingRow["TypeClient"] ?? ""));
if ($dbTypeClient !== $type) {
    respond(400, false, "Listing type does not match the selected admin tab.", [
        "id" => $clientId,
        "expectedType" => $type,
        "rowType" => $dbTypeClient
    ]);
}

$existingFeaturedImage = trim((string) ($existingRow["FeaturedImage"] ?? ""));
$existingGallery1 = trim((string) ($existingRow["Gallery1"] ?? ""));
$existingGallery2 = trim((string) ($existingRow["Gallery2"] ?? ""));
$existingGallery3 = trim((string) ($existingRow["Gallery3"] ?? ""));
$existingGallery4 = trim((string) ($existingRow["Gallery4"] ?? ""));
$existingGallery5 = trim((string) ($existingRow["Gallery5"] ?? ""));
$existingGallery6 = trim((string) ($existingRow["Gallery6"] ?? ""));

$newFeaturedImage = uploadImage("FeaturedImage", $uploadDirectoryAbsolute);
$featuredImage = $newFeaturedImage !== "" ? $newFeaturedImage : $existingFeaturedImage;
if ($newFeaturedImage !== "") {
    deleteImageFileIfExists($existingFeaturedImage, $uploadDirectoryAbsolute, $docRoot);
}

$newGallery1 = uploadImage("Gallery1", $uploadDirectoryAbsolute);
$gallery1 = $newGallery1 !== "" ? $newGallery1 : $existingGallery1;
if ($newGallery1 !== "") {
    deleteImageFileIfExists($existingGallery1, $uploadDirectoryAbsolute, $docRoot);
}

$newGallery2 = uploadImage("Gallery2", $uploadDirectoryAbsolute);
$gallery2 = $newGallery2 !== "" ? $newGallery2 : $existingGallery2;
if ($newGallery2 !== "") {
    deleteImageFileIfExists($existingGallery2, $uploadDirectoryAbsolute, $docRoot);
}

$newGallery3 = uploadImage("Gallery3", $uploadDirectoryAbsolute);
$gallery3 = $newGallery3 !== "" ? $newGallery3 : $existingGallery3;
if ($newGallery3 !== "") {
    deleteImageFileIfExists($existingGallery3, $uploadDirectoryAbsolute, $docRoot);
}

$newGallery4 = uploadImage("Gallery4", $uploadDirectoryAbsolute);
$gallery4 = $newGallery4 !== "" ? $newGallery4 : $existingGallery4;
if ($newGallery4 !== "") {
    deleteImageFileIfExists($existingGallery4, $uploadDirectoryAbsolute, $docRoot);
}

$newGallery5 = uploadImage("Gallery5", $uploadDirectoryAbsolute);
$gallery5 = $newGallery5 !== "" ? $newGallery5 : $existingGallery5;
if ($newGallery5 !== "") {
    deleteImageFileIfExists($existingGallery5, $uploadDirectoryAbsolute, $docRoot);
}

$newGallery6 = uploadImage("Gallery6", $uploadDirectoryAbsolute);
$gallery6 = $newGallery6 !== "" ? $newGallery6 : $existingGallery6;
if ($newGallery6 !== "") {
    deleteImageFileIfExists($existingGallery6, $uploadDirectoryAbsolute, $docRoot);
}

// Convert empty strings to NULL for clean DB storage.
$gallery1 = $gallery1 !== "" ? $gallery1 : null;
$gallery2 = $gallery2 !== "" ? $gallery2 : null;
$gallery3 = $gallery3 !== "" ? $gallery3 : null;
$gallery4 = $gallery4 !== "" ? $gallery4 : null;
$gallery5 = $gallery5 !== "" ? $gallery5 : null;
$gallery6 = $gallery6 !== "" ? $gallery6 : null;

if ($featuredImage === "") {
    validationError("FeaturedImage", "Featured image is missing. Upload a new Featured Image.");
}

$sql = "UPDATE `{$targetTable}` SET
    OwnersFName = ?,
    OwnersLName = ?,
    OwnersContact = ?,
    OwnersEmail = ?,
    TypeClient = ?,
    Bedroom = ?,
    CR = ?,
    LotSize = ?,
    City = ?,
    FeaturedImage = ?,
    FeaturedListing = ?,
    Gallery1 = ?,
    Gallery2 = ?,
    Gallery3 = ?,
    Gallery4 = ?,
    Gallery5 = ?,
    Gallery6 = ?,
    LotSizeUnit = ?
WHERE id = ?";

$stmt = $conn->prepare($sql);
if (!$stmt) {
    respond(500, false, "Failed to prepare update statement.", [
        "error" => $conn->error
    ]);
}

// 18 string SET columns + integer listing id in WHERE.
$typeClientValue = $type;
$types = str_repeat("s", 18) . "i";
$stmt->bind_param(
    $types,
    $ownersFName,
    $ownersLName,
    $ownersContact,
    $ownersEmailNew,
    $typeClientValue,
    $bedroom,
    $cr,
    $lotSize,
    $city,
    $featuredImage,
    $featuredListingRaw,
    $gallery1,
    $gallery2,
    $gallery3,
    $gallery4,
    $gallery5,
    $gallery6,
    $lotSizeUnit,
    $clientId
);

if (!$stmt->execute()) {
    $dbError = $stmt->error;
    $stmt->close();
    respond(500, false, "Failed to update client.", [
        "error" => $dbError
    ]);
}

$stmt->close();

if ($type === "Sale") {
    $colSoldCheck = $conn->query("SHOW COLUMNS FROM `saleclients` LIKE 'Sold'");
    $hasSoldCol = $colSoldCheck && $colSoldCheck->num_rows > 0;
    if ($colSoldCheck) {
        $colSoldCheck->close();
    }
    if ($hasSoldCol && array_key_exists("Sold", $_POST)) {
        $soldRaw = trim((string) ($_POST["Sold"] ?? ""));
        $soldDb = null;
        if ($soldRaw === "" || strcasecmp($soldRaw, "no value") === 0) {
            $soldDb = null;
        } else {
            $u = strtoupper($soldRaw);
            if ($u === "YES" || $soldRaw === "1") {
                $soldDb = "Yes";
            } elseif ($u === "NO" || $soldRaw === "0") {
                $soldDb = "No";
            } else {
                validationError("Sold", "Sold must be Yes, No, or empty.");
            }
        }
        if ($soldDb === null) {
            $su = $conn->prepare("UPDATE `saleclients` SET Sold = NULL WHERE id = ?");
            if (!$su) {
                respond(500, false, "Failed to prepare Sold update.", ["error" => $conn->error]);
            }
            $su->bind_param("i", $clientId);
        } else {
            $su = $conn->prepare("UPDATE `saleclients` SET Sold = ? WHERE id = ?");
            if (!$su) {
                respond(500, false, "Failed to prepare Sold update.", ["error" => $conn->error]);
            }
            $su->bind_param("si", $soldDb, $clientId);
        }
        if (!$su->execute()) {
            $dbError = $su->error;
            $su->close();
            respond(500, false, "Failed to update Sold flag.", ["error" => $dbError]);
        }
        $su->close();
    }
}

respond(200, true, "Client updated successfully.");

