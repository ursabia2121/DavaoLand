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
        "message" => "Method not allowed. Use POST.",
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

function validationError(string $field, string $message): void
{
    respond(400, false, $message, [
        "error" => $message,
        "field" => $field,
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
        "image/gif" => "gif",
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

    return $fileName;
}

function deleteImageFileIfExists(string $storedValue, string $uploadDirectoryAbsolute, string $docRoot): void
{
    $value = trim($storedValue);
    if ($value === "") {
        return;
    }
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

if (!isset($_SESSION["user"]["email"]) || trim((string) $_SESSION["user"]["email"]) === "") {
    respond(401, false, "Please log in to update a listing.");
}

$sessionEmail = trim((string) $_SESSION["user"]["email"]);
$authUserSql = "SELECT OwnersFName, OwnersLName, OwnersContact, OwnersEmail FROM `user` WHERE OwnersEmail = ? LIMIT 1";
$authUserStmt = $conn->prepare($authUserSql);
if (!$authUserStmt) {
    respond(500, false, "Failed to prepare authenticated user lookup.");
}
$authUserStmt->bind_param("s", $sessionEmail);
if (!$authUserStmt->execute()) {
    $authUserStmt->close();
    respond(500, false, "Failed to load authenticated user data.");
}
$authUserRes = $authUserStmt->get_result();
$authUser = $authUserRes ? $authUserRes->fetch_assoc() : null;
$authUserStmt->close();
if (!$authUser) {
    respond(401, false, "Authenticated user record not found.");
}
$sessionEmail = trim((string) ($authUser["OwnersEmail"] ?? $sessionEmail));

$listingId = intval($_POST["listingId"] ?? 0);
$type = trim((string) ($_POST["TypeClient"] ?? ""));
if ($listingId <= 0) {
    validationError("listingId", "listingId is required.");
}
if (!in_array($type, ["Sale", "Rent"], true)) {
    validationError("TypeClient", "Invalid type. Expected 'Sale' or 'Rent'.");
}

$targetTable = $type === "Sale" ? "saleclients" : "rentclients";

$colRes = $conn->query("SHOW COLUMNS FROM `{$targetTable}`");
if (!$colRes) {
    respond(500, false, "Failed to read schema.", ["error" => $conn->error]);
}
$availableColumns = [];
while ($r = $colRes->fetch_assoc()) {
    if (isset($r["Field"])) {
        $availableColumns[$r["Field"]] = true;
    }
}
$colRes->close();

$verifySql = "SELECT * FROM `{$targetTable}` WHERE id = ? AND OwnersEmail = ? AND TypeClient = ? LIMIT 1";
$verifyStmt = $conn->prepare($verifySql);
if (!$verifyStmt) {
    respond(500, false, "Failed to prepare verify.", ["error" => $conn->error]);
}
$verifyStmt->bind_param("iss", $listingId, $sessionEmail, $type);
if (!$verifyStmt->execute()) {
    $verifyStmt->close();
    respond(500, false, "Failed to verify listing.");
}
$existingResult = $verifyStmt->get_result();
$existingRow = $existingResult ? $existingResult->fetch_assoc() : null;
$verifyStmt->close();

if (!$existingRow) {
    respond(404, false, "Listing not found or you do not have access.");
}

$typeImagesFolder = $type === "Sale" ? "SaleClientImages" : "RentClientImages";
$uploadDirectoryAbsolute = __DIR__ . "/../../../admin/AddClients/ClientImages/{$typeImagesFolder}/";
$docRoot = dirname(__DIR__, 6);

if (!is_dir($uploadDirectoryAbsolute) && !mkdir($uploadDirectoryAbsolute, 0775, true)) {
    respond(500, false, "Unable to create upload directory.");
}

$ownersFName = trim((string) ($authUser["OwnersFName"] ?? ""));
$ownersLName = trim((string) ($authUser["OwnersLName"] ?? ""));
$ownersContact = trim((string) ($authUser["OwnersContact"] ?? ""));
$bedroom = trim((string) ($_POST["Bedroom"] ?? ""));
$cr = trim((string) ($_POST["CR"] ?? ""));
$lotSize = trim((string) ($_POST["LotSize"] ?? ""));
$lotSizeUnit = trim((string) ($_POST["LotSizeUnit"] ?? ""));
$propertyType = trim((string) ($_POST["PropertyType"] ?? ""));
$purok = trim((string) ($_POST["Purok"] ?? ""));
$baranggay = trim((string) ($_POST["Baranggay"] ?? ""));
$city = trim((string) ($_POST["City"] ?? ""));
$province = trim((string) ($_POST["Province"] ?? ""));
$zipCode = trim((string) ($_POST["ZipCode"] ?? ""));
$fullAddress = trim((string) ($_POST["FullAddress"] ?? ""));
$lotPrice = trim((string) ($_POST["LotPrice"] ?? ""));
$lotPapers = trim((string) ($_POST["LotPapers"] ?? ""));
$gpsLocation = trim((string) ($_POST["GpsLocation"] ?? ""));
$features1 = trim((string) ($_POST["Features1"] ?? ""));
$features2 = trim((string) ($_POST["Features2"] ?? ""));
$features3 = trim((string) ($_POST["Features3"] ?? ""));
$features4 = trim((string) ($_POST["Features4"] ?? ""));
$features5 = trim((string) ($_POST["Features5"] ?? ""));
$features6 = trim((string) ($_POST["Features6"] ?? ""));
$features7 = trim((string) ($_POST["Features7"] ?? ""));
$features8 = trim((string) ($_POST["Features8"] ?? ""));
$whatsSpecial = trim((string) ($_POST["WhatsSpecial"] ?? ""));

if ($lotPrice === "") {
    validationError("LotPrice", "Lot price is required.");
}
if (!in_array($lotPapers, ["Complete Papers", "Incomplete Papers", "No Available Documents"], true)) {
    validationError("LotPapers", "Please pick the status of your property papers.");
}

$availableUnits = "1";
$maxPerson = "1";
$purpose = "";
if ($type === "Rent") {
    $availableUnits = trim((string) ($_POST["AvailableUnits"] ?? "1"));
    $maxPerson = trim((string) ($_POST["MaxPerson"] ?? "1"));
    $purpose = trim((string) ($_POST["Purpose"] ?? ""));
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

if ($ownersFName === "") {
    validationError("OwnersFName", "OwnersFName is required.");
}
if ($ownersLName === "") {
    validationError("OwnersLName", "OwnersLName is required.");
}
if ($purok === "") {
    validationError("Purok", "Purok is required.");
}
if ($baranggay === "") {
    validationError("Baranggay", "Baranggay is required.");
}
if ($city === "") {
    validationError("City", "City is required.");
}
if ($zipCode === "") {
    validationError("ZipCode", "Zip code is required.");
}
if ($province === "") {
    validationError("Province", "Province is required.");
}
if ($gpsLocation === "" || !preg_match('/^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/', $gpsLocation)) {
    validationError("GpsLocation", "Pin the property location on the map.");
}

$ownersEmail = $sessionEmail;

if ($gpsLocation !== "") {
    $gpsParts = preg_split('/\s*,\s*/', $gpsLocation, 2);
    if (count($gpsParts) === 2) {
        $gpsLocation = trim($gpsParts[0]) . "," . trim($gpsParts[1]);
    }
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

$gallery1 = $gallery1 !== "" ? $gallery1 : null;
$gallery2 = $gallery2 !== "" ? $gallery2 : null;
$gallery3 = $gallery3 !== "" ? $gallery3 : null;
$gallery4 = $gallery4 !== "" ? $gallery4 : null;
$gallery5 = $gallery5 !== "" ? $gallery5 : null;
$gallery6 = $gallery6 !== "" ? $gallery6 : null;

if ($featuredImage === "") {
    validationError("FeaturedImage", "Featured image is missing. Upload a new featured image.");
}

$columnValues = [
    "OwnersFName" => $ownersFName,
    "OwnersLName" => $ownersLName,
    "OwnersContact" => $ownersContact,
    "OwnersEmail" => $ownersEmail,
    "TypeClient" => $type,
    "Bedroom" => $bedroom,
    "CR" => $cr,
    "LotSize" => $lotSize,
    "LotSizeUnit" => $lotSizeUnit,
    "PropertyType" => $propertyType,
    "Purok" => $purok,
    "Baranggay" => $baranggay,
    "City" => $city,
    "Province" => $province,
    "ZipCode" => $zipCode,
    "FullAddress" => $fullAddress,
    "LotPrice" => $lotPrice,
    "LotPapers" => $lotPapers,
    "GpsLocation" => $gpsLocation,
    "Features1" => $features1,
    "Features2" => $features2,
    "Features3" => $features3,
    "Features4" => $features4,
    "Features5" => $features5,
    "Features6" => $features6,
    "Features7" => $features7,
    "Features8" => $features8,
    "FeaturedImage" => $featuredImage,
    "Gallery1" => $gallery1,
    "Gallery2" => $gallery2,
    "Gallery3" => $gallery3,
    "Gallery4" => $gallery4,
    "Gallery5" => $gallery5,
    "Gallery6" => $gallery6,
];

if ($type === "Rent") {
    $columnValues["AvailableUnits"] = $availableUnits;
    $columnValues["MaxPerson"] = $maxPerson;
    $columnValues["Purpose"] = $purpose;
}

$uid = (int) ($_SESSION["user"]["id"] ?? 0);
if ($uid > 0) {
    $columnValues["UserAccountId"] = (string) $uid;
}

if (!empty($availableColumns["WhatsSpecial"])) {
    $columnValues["WhatsSpecial"] = $whatsSpecial;
} elseif (!empty($availableColumns["Whats Special"])) {
    $columnValues["Whats Special"] = $whatsSpecial;
}

$setParts = [];
$bindValues = [];
$bindTypes = "";

foreach ($columnValues as $columnName => $value) {
    if (!isset($availableColumns[$columnName])) {
        continue;
    }
    $setParts[] = "`{$columnName}` = ?";
    $bindValues[] = $value;
    $bindTypes .= "s";
}

if (count($setParts) === 0) {
    respond(500, false, "No columns to update.");
}

$sql = "UPDATE `{$targetTable}` SET " . implode(", ", $setParts) . " WHERE id = ? AND OwnersEmail = ? AND TypeClient = ?";
$bindValues[] = $listingId;
$bindValues[] = $sessionEmail;
$bindValues[] = $type;
$bindTypes .= "iss";

$stmt = $conn->prepare($sql);
if (!$stmt) {
    respond(500, false, "Failed to prepare update.", ["error" => $conn->error]);
}

$stmt->bind_param($bindTypes, ...$bindValues);

if (!$stmt->execute()) {
    $err = $stmt->error;
    $stmt->close();
    respond(500, false, "Failed to update listing.", ["error" => $err]);
}
$stmt->close();

respond(200, true, "Listing updated successfully.");
