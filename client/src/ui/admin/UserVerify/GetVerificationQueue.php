<?php
session_start();
ob_start();
ini_set("display_errors", "0");

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../../database/config.php";
require_once __DIR__ . "/../../database/identity_verification_helpers.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    identityJsonRespond(405, false, "Method not allowed.");
}

requireIdentityAdminSession();

if (!identitySchemaReady($conn)) {
    identityJsonRespond(200, true, "Identity verification schema not ready.", [
        "users" => [],
        "schemaReady" => false,
    ]);
}

$docVerifiedCols = identityColumnExists($conn, "IDVerified")
    ? "IDVerified, SelfieVerified,"
    : "";

$sql = "SELECT id, OwnersFName, OwnersLName, OwnersEmail, OwnersContact,
               EmailVerified, PhoneVerified, ValidID, SelfieWithID,
               {$docVerifiedCols}
               AdminVerified, VerificationRejected, VerificationRejectReason,
               VerificationScore, VerificationSubmittedAt
        FROM `user`
        WHERE ValidID IS NOT NULL AND ValidID != ''
          AND SelfieWithID IS NOT NULL AND SelfieWithID != ''
        ORDER BY VerificationSubmittedAt DESC, id DESC
        LIMIT 500";

$res = $conn->query($sql);
if (!$res) {
    identityJsonRespond(500, false, "Failed to load verification queue.", ["error" => $conn->error]);
}

$rows = [];
while ($row = $res->fetch_assoc()) {
    $uid = (int) ($row["id"] ?? 0);
    $row["fullName"] = trim(((string) ($row["OwnersFName"] ?? "")) . " " . ((string) ($row["OwnersLName"] ?? "")));
    $row["verificationScore"] = (int) ($row["VerificationScore"] ?? computeIdentityVerificationScore($row));
    $row["validIdUrl"] = "/admin/UserVerify/GetVerificationDocument.php?type=valid_id&userId=" . $uid;
    $row["selfieUrl"] = "/admin/UserVerify/GetVerificationDocument.php?type=selfie&userId=" . $uid;

    if ((int) ($row["AdminVerified"] ?? 0) === 1) {
        $row["verificationStatus"] = "approved";
    } elseif ((int) ($row["VerificationRejected"] ?? 0) === 1) {
        $row["verificationStatus"] = "rejected";
    } else {
        $row["verificationStatus"] = "pending";
    }

    $rows[] = $row;
}

identityJsonRespond(200, true, "Verification queue loaded.", [
    "users" => $rows,
    "schemaReady" => true,
    "count" => count($rows),
]);
