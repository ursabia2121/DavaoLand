<?php
session_start();

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Credentials: true");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed. Use POST."]);
    exit;
}

require_once __DIR__ . "/visitor_helpers.php";

$input = json_decode(file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = [];
}

$pagePath = trim((string) ($input["pagePath"] ?? $_POST["pagePath"] ?? "/"));
if ($pagePath === "") {
    $pagePath = "/";
}

$logged = logVisitorPageView($conn, $pagePath);
$today = visitorStatsForToday($conn);

echo json_encode([
    "success" => $logged,
    "message" => $logged ? "Visit recorded." : "Could not record visit.",
    "today" => $today,
]);
