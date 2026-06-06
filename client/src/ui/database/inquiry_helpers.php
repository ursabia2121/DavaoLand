<?php

require_once __DIR__ . "/config.php";

function inquiryJsonRespond(int $code, bool $success, string $message, array $extra = []): void
{
    http_response_code($code);
    if (ob_get_level() > 0) {
        $buf = trim((string) ob_get_clean());
        if ($buf !== "") {
            $extra["debugOutput"] = $buf;
        }
    }
    header("Content-Type: application/json; charset=UTF-8");
    echo json_encode(array_merge(["success" => $success, "message" => $message], $extra));
    exit;
}

function inquiryTableExists(mysqli $conn, string $table): bool
{
    $t = $conn->real_escape_string($table);
    $res = $conn->query("SHOW TABLES LIKE '{$t}'");
    if (!$res) {
        return false;
    }
    $ok = $res->num_rows > 0;
    $res->close();
    return $ok;
}

function inquiryColumnExists(mysqli $conn, string $table, string $column): bool
{
    $res = $conn->query("SHOW COLUMNS FROM `{$table}` LIKE '" . $conn->real_escape_string($column) . "'");
    if (!$res) {
        return false;
    }
    $ok = $res->num_rows > 0;
    $res->close();
    return $ok;
}

function requireAdminSession(): array
{
    if (!isset($_SESSION["admin"]) || !is_array($_SESSION["admin"])) {
        inquiryJsonRespond(401, false, "Admin login required.");
    }
    $email = trim((string) ($_SESSION["admin"]["email"] ?? ""));
    if ($email === "") {
        inquiryJsonRespond(401, false, "Admin login required.");
    }
    return $_SESSION["admin"];
}

function requireUserSession(): array
{
    if (!isset($_SESSION["user"]) || !is_array($_SESSION["user"])) {
        inquiryJsonRespond(401, false, "Please log in to send an inquiry.");
    }
    $email = trim((string) ($_SESSION["user"]["email"] ?? ""));
    if ($email === "") {
        inquiryJsonRespond(401, false, "Please log in to send an inquiry.");
    }
    return $_SESSION["user"];
}

/**
 * @return array{name: string, email: string, phone: string}
 */
function loadPrimaryAdminContact(mysqli $conn): array
{
    $out = ["name" => "Admin", "email" => "", "phone" => ""];
    $hasPhone = false;
    $col = $conn->query("SHOW COLUMNS FROM `admin` LIKE 'Phone'");
    if ($col && $col->num_rows > 0) {
        $hasPhone = true;
    }
    if ($col) {
        $col->close();
    }
    $sql = $hasPhone
        ? "SELECT Firstname, Lastname, Email, Phone FROM `admin` ORDER BY id ASC LIMIT 1"
        : "SELECT Firstname, Lastname, Email FROM `admin` ORDER BY id ASC LIMIT 1";
    $res = $conn->query($sql);
    if ($res && ($row = $res->fetch_assoc())) {
        $fn = trim((string) ($row["Firstname"] ?? ""));
        $ln = trim((string) ($row["Lastname"] ?? ""));
        $out["name"] = trim("{$fn} {$ln}") ?: "Admin";
        $out["email"] = trim((string) ($row["Email"] ?? ""));
        if ($hasPhone && isset($row["Phone"]) && trim((string) $row["Phone"]) !== "") {
            $out["phone"] = trim((string) $row["Phone"]);
        }
    }
    return $out;
}

/**
 * @return array{id: int, firstname: string, lastname: string, email: string, contact: string}|null
 */
function loadUserProfileBySession(mysqli $conn, array $sessionUser): ?array
{
    $id = (int) ($sessionUser["id"] ?? 0);
    $email = trim((string) ($sessionUser["email"] ?? ""));
    if ($id <= 0 && $email === "") {
        return null;
    }
    if ($id > 0) {
        $stmt = $conn->prepare("SELECT id, OwnersFName, OwnersLName, OwnersEmail, OwnersContact FROM `user` WHERE id = ? LIMIT 1");
        if ($stmt) {
            $stmt->bind_param("i", $id);
            if ($stmt->execute()) {
                $row = $stmt->get_result()->fetch_assoc();
                $stmt->close();
                if ($row) {
                    return formatUserProfileRow($row);
                }
            } else {
                $stmt->close();
            }
        }
    }
    $stmt = $conn->prepare("SELECT id, OwnersFName, OwnersLName, OwnersEmail, OwnersContact FROM `user` WHERE OwnersEmail = ? LIMIT 1");
    if (!$stmt) {
        return null;
    }
    $stmt->bind_param("s", $email);
    if (!$stmt->execute()) {
        $stmt->close();
        return null;
    }
    $row = $stmt->get_result()->fetch_assoc();
    $stmt->close();
    return $row ? formatUserProfileRow($row) : null;
}

/**
 * @param array<string, mixed> $row
 * @return array{id: int, firstname: string, lastname: string, email: string, contact: string}
 */
function formatUserProfileRow(array $row): array
{
    return [
        "id" => (int) ($row["id"] ?? 0),
        "firstname" => trim((string) ($row["OwnersFName"] ?? "")),
        "lastname" => trim((string) ($row["OwnersLName"] ?? "")),
        "email" => trim((string) ($row["OwnersEmail"] ?? "")),
        "contact" => trim((string) ($row["OwnersContact"] ?? "")),
    ];
}
