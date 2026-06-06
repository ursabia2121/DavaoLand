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

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    require_once __DIR__ . "/../../../database/inquiry_helpers.php";
    inquiryJsonRespond(405, false, "Method not allowed.");
}

require_once __DIR__ . "/../../../database/inquiry_helpers.php";

if (!isset($_SESSION["user"]) || !is_array($_SESSION["user"])) {
    inquiryJsonRespond(200, true, "Not logged in.", ["loggedIn" => false]);
}

$profile = loadUserProfileBySession($conn, $_SESSION["user"]);
if (!$profile) {
    inquiryJsonRespond(200, true, "Profile not found.", ["loggedIn" => false]);
}

inquiryJsonRespond(200, true, "Buyer session loaded.", [
    "loggedIn" => true,
    "profile" => $profile,
]);
