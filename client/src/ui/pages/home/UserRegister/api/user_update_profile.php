<?php
session_start();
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

require_once __DIR__ . "/../../../../database/config.php";
require_once __DIR__ . "/../../../../database/identity_verification_helpers.php";

function respond(int $statusCode, bool $success, string $message, array $extra = []): void
{
    http_response_code($statusCode);
    echo json_encode(array_merge([
        "success" => $success,
        "message" => $message
    ], $extra));
    exit;
}

function parseCooldown(string $createdOn, string $lastActivity): array
{
    $createdTs = strtotime($createdOn);
    $lastTs = strtotime($lastActivity);
    $nowTs = time();
    $cooldownSeconds = 30 * 24 * 60 * 60;

    if ($createdTs === false || $lastTs === false) {
        return [
            "canEdit" => true,
            "remainingDays" => 0,
            "nextAllowedAt" => null
        ];
    }

    $hasUpdatedName = ($lastTs - $createdTs) > 5;
    if (!$hasUpdatedName) {
        return [
            "canEdit" => true,
            "remainingDays" => 0,
            "nextAllowedAt" => null
        ];
    }

    $nextAllowedTs = $lastTs + $cooldownSeconds;
    if ($nowTs >= $nextAllowedTs) {
        return [
            "canEdit" => true,
            "remainingDays" => 0,
            "nextAllowedAt" => date("c", $nextAllowedTs)
        ];
    }

    $remainingDays = (int) ceil(($nextAllowedTs - $nowTs) / (24 * 60 * 60));
    return [
        "canEdit" => false,
        "remainingDays" => $remainingDays,
        "nextAllowedAt" => date("c", $nextAllowedTs)
    ];
}

function parseSessionCooldown(int $userId): array
{
    $key = "user_name_updated_at_" . $userId;
    $raw = isset($_SESSION[$key]) ? (string) $_SESSION[$key] : "";
    if ($raw === "") {
        return [
            "canEdit" => true,
            "remainingDays" => 0,
            "nextAllowedAt" => null
        ];
    }

    $lastTs = strtotime($raw);
    if ($lastTs === false) {
        return [
            "canEdit" => true,
            "remainingDays" => 0,
            "nextAllowedAt" => null
        ];
    }

    $cooldownSeconds = 30 * 24 * 60 * 60;
    $nextAllowedTs = $lastTs + $cooldownSeconds;
    $nowTs = time();
    if ($nowTs >= $nextAllowedTs) {
        return [
            "canEdit" => true,
            "remainingDays" => 0,
            "nextAllowedAt" => date("c", $nextAllowedTs)
        ];
    }

    return [
        "canEdit" => false,
        "remainingDays" => (int) ceil(($nextAllowedTs - $nowTs) / (24 * 60 * 60)),
        "nextAllowedAt" => date("c", $nextAllowedTs)
    ];
}

$input = json_decode(file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}

$id = (int) ($input["id"] ?? 0);
$email = trim((string) ($input["email"] ?? ""));
$sourceTable = trim((string) ($input["sourceTable"] ?? ""));
$firstname = trim((string) ($input["firstname"] ?? ""));
$lastname = trim((string) ($input["lastname"] ?? ""));
$contact = trim((string) ($input["contact"] ?? ""));

if ($id <= 0 || $email === "" || $sourceTable === "") {
    respond(400, false, "Missing required user identifiers.");
}
if ($firstname === "" || $lastname === "") {
    respond(400, false, "First name and last name are required.");
}
if ($contact === "") {
    respond(400, false, "Contact is required.");
}
if (!ctype_digit($contact)) {
    respond(400, false, "Contact must contain numbers only.");
}
$contactLen = strlen($contact);
if ($contactLen < 7 || $contactLen > 32) {
    respond(400, false, "Contact must be between 7 and 32 digits.");
}
if (!in_array($sourceTable, ["saleclients", "rentclients", "user"], true)) {
    respond(400, false, "Invalid user table.");
}

$readSql = $sourceTable === "user"
    ? "SELECT * FROM `user` WHERE id = ? AND OwnersEmail = ? LIMIT 1"
    : "SELECT id, OwnersFName, OwnersLName, OwnersContact, OwnersEmail, TypeClient, CreatedOn, LastActivity FROM {$sourceTable} WHERE id = ? AND OwnersEmail = ? LIMIT 1";
$readStmt = $conn->prepare($readSql);
if (!$readStmt) {
    respond(500, false, "Failed to prepare profile query.");
}

$readStmt->bind_param("is", $id, $email);
if (!$readStmt->execute()) {
    $readStmt->close();
    respond(500, false, "Failed to validate current profile.");
}

$currentResult = $readStmt->get_result();
$currentUser = $currentResult ? $currentResult->fetch_assoc() : null;
$readStmt->close();

if (!$currentUser) {
    respond(404, false, "User account not found.");
}

$currentFirst = trim((string) ($currentUser["OwnersFName"] ?? ""));
$currentLast = trim((string) ($currentUser["OwnersLName"] ?? ""));
$currentContact = trim((string) ($currentUser["OwnersContact"] ?? ""));
$nameChanged = $currentFirst !== $firstname || $currentLast !== $lastname;
$contactChanged = $currentContact !== $contact;

if ($sourceTable === "user") {
    $locks = buildUserFieldLocks($currentUser);
    if ($locks["firstNameLocked"] && $currentFirst !== $firstname) {
        respond(403, false, "This information has already been verified and can no longer be edited. Please contact the administrator if changes are required.", [
            "field" => "firstname",
            "fieldLocks" => $locks,
        ]);
    }
    if ($locks["lastNameLocked"] && $currentLast !== $lastname) {
        respond(403, false, "This information has already been verified and can no longer be edited. Please contact the administrator if changes are required.", [
            "field" => "lastname",
            "fieldLocks" => $locks,
        ]);
    }
    if ($locks["contactLocked"] && $currentContact !== $contact) {
        respond(403, false, "This information has already been verified and can no longer be edited. Please contact the administrator if changes are required.", [
            "field" => "contact",
            "fieldLocks" => $locks,
        ]);
    }
}

if (!$nameChanged && !$contactChanged) {
    $cooldown = $sourceTable === "user"
        ? parseSessionCooldown($id)
        : parseCooldown((string) ($currentUser["CreatedOn"] ?? ""), (string) ($currentUser["LastActivity"] ?? ""));
    respond(200, true, "No profile changes detected.", [
        "user" => [
            "id" => $currentUser["id"],
            "firstname" => $currentFirst,
            "lastname" => $currentLast,
            "contact" => $currentContact,
            "email" => $currentUser["OwnersEmail"],
            "typeClient" => $currentUser["TypeClient"] ?? null,
            "sourceTable" => $sourceTable,
            "canEditName" => $cooldown["canEdit"],
            "remainingDays" => $cooldown["remainingDays"],
            "nextAllowedAt" => $cooldown["nextAllowedAt"]
        ]
    ]);
}

if ($nameChanged) {
    $cooldown = $sourceTable === "user"
        ? parseSessionCooldown($id)
        : parseCooldown((string) ($currentUser["CreatedOn"] ?? ""), (string) ($currentUser["LastActivity"] ?? ""));
    if (!$cooldown["canEdit"]) {
        respond(429, false, "Name update is limited to once every 30 days.", [
            "remainingDays" => $cooldown["remainingDays"],
            "nextAllowedAt" => $cooldown["nextAllowedAt"]
        ]);
    }
}

$updateSql = $sourceTable === "user"
    ? "UPDATE `user` SET OwnersFName = ?, OwnersLName = ?, OwnersContact = ? WHERE id = ? AND OwnersEmail = ?"
    : "UPDATE {$sourceTable} SET OwnersFName = ?, OwnersLName = ?, OwnersContact = ? WHERE id = ? AND OwnersEmail = ?";
$updateStmt = $conn->prepare($updateSql);
if (!$updateStmt) {
    respond(500, false, "Failed to prepare update query.");
}

$updateStmt->bind_param("sssis", $firstname, $lastname, $contact, $id, $email);
if (!$updateStmt->execute()) {
    $updateError = $updateStmt->error;
    $updateStmt->close();
    respond(500, false, "Failed to update profile.", ["error" => $updateError]);
}
$updateStmt->close();

if ($sourceTable === "user" && $nameChanged) {
    $_SESSION["user_name_updated_at_" . $id] = date("c");
}

$refreshStmt = $conn->prepare($readSql);
if (!$refreshStmt) {
    respond(500, false, "Failed to prepare profile refresh query.");
}
$refreshStmt->bind_param("is", $id, $email);
if (!$refreshStmt->execute()) {
    $refreshStmt->close();
    respond(500, false, "Profile updated, but failed to refresh data.");
}
$refreshResult = $refreshStmt->get_result();
$updatedUser = $refreshResult ? $refreshResult->fetch_assoc() : null;
$refreshStmt->close();

if (!$updatedUser) {
    respond(500, false, "Profile updated, but no user record found.");
}

$updatedCooldown = $sourceTable === "user"
    ? parseSessionCooldown($id)
    : parseCooldown((string) ($updatedUser["CreatedOn"] ?? ""), (string) ($updatedUser["LastActivity"] ?? ""));

respond(200, true, "Profile updated successfully.", [
    "user" => [
        "id" => $updatedUser["id"],
        "firstname" => $updatedUser["OwnersFName"],
        "lastname" => $updatedUser["OwnersLName"],
        "contact" => $updatedUser["OwnersContact"] ?? "",
        "email" => $updatedUser["OwnersEmail"],
        "typeClient" => $updatedUser["TypeClient"] ?? null,
        "sourceTable" => $sourceTable,
        "canEditName" => $updatedCooldown["canEdit"],
        "remainingDays" => $updatedCooldown["remainingDays"],
        "nextAllowedAt" => $updatedCooldown["nextAllowedAt"]
    ]
]);
