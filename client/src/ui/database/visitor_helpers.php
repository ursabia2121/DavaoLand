<?php

require_once __DIR__ . "/config.php";

function visitorTableExists(mysqli $conn): bool
{
    $res = $conn->query("SHOW TABLES LIKE 'visitor_logs'");
    if (!$res) {
        return false;
    }
    $ok = $res->num_rows > 0;
    $res->close();
    return $ok;
}

function ensureVisitorLogsTable(mysqli $conn): bool
{
    if (visitorTableExists($conn)) {
        return true;
    }
    $sql = "CREATE TABLE IF NOT EXISTS visitor_logs (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      visitor_key VARCHAR(64) NOT NULL,
      ip_address VARCHAR(45) NULL,
      session_id VARCHAR(128) NULL,
      page_path VARCHAR(500) NOT NULL DEFAULT '/',
      user_agent VARCHAR(500) NULL,
      visited_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_visitor_logs_date (visited_at),
      KEY idx_visitor_logs_key_date (visitor_key, visited_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";
    return (bool) $conn->query($sql);
}

function visitorClientIp(): string
{
    $candidates = ["HTTP_CF_CONNECTING_IP", "HTTP_X_FORWARDED_FOR", "REMOTE_ADDR"];
    foreach ($candidates as $key) {
        $raw = trim((string) ($_SERVER[$key] ?? ""));
        if ($raw === "") {
            continue;
        }
        if ($key === "HTTP_X_FORWARDED_FOR") {
            $parts = explode(",", $raw);
            $raw = trim((string) ($parts[0] ?? ""));
        }
        if (filter_var($raw, FILTER_VALIDATE_IP)) {
            return substr($raw, 0, 45);
        }
    }
    return "";
}

/**
 * @return array{visitorKey: string, isNewVisitor: bool}
 */
function resolveVisitorKey(): array
{
    $cookieName = "restate_vid";
    $existing = trim((string) ($_COOKIE[$cookieName] ?? ""));
    if ($existing !== "" && preg_match('/^[a-f0-9]{32}$/i', $existing)) {
        return ["visitorKey" => strtolower($existing), "isNewVisitor" => false];
    }
    $key = bin2hex(random_bytes(16));
    $secure = !empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off";
    setcookie($cookieName, $key, [
        "expires" => time() + 60 * 60 * 24 * 365,
        "path" => "/",
        "httponly" => true,
        "samesite" => "Lax",
        "secure" => $secure,
    ]);
    return ["visitorKey" => $key, "isNewVisitor" => true];
}

function logVisitorPageView(mysqli $conn, string $pagePath): bool
{
    if (!ensureVisitorLogsTable($conn)) {
        return false;
    }
    $resolved = resolveVisitorKey();
    $visitorKey = $resolved["visitorKey"];
    $sessionId = session_id();
    if ($sessionId === "") {
        $sessionId = null;
    } else {
        $sessionId = substr($sessionId, 0, 128);
    }
    $ip = visitorClientIp();
    $path = substr(trim($pagePath), 0, 500);
    if ($path === "") {
        $path = "/";
    }
    $ua = substr(trim((string) ($_SERVER["HTTP_USER_AGENT"] ?? "")), 0, 500);
    $stmt = $conn->prepare(
        "INSERT INTO visitor_logs (visitor_key, ip_address, session_id, page_path, user_agent) VALUES (?, ?, ?, ?, ?)"
    );
    if (!$stmt) {
        return false;
    }
    $stmt->bind_param("sssss", $visitorKey, $ip, $sessionId, $path, $ua);
    $ok = $stmt->execute();
    $stmt->close();
    return $ok;
}

/**
 * @return array{uniqueVisitors: int, pageViews: int}
 */
function visitorStatsForToday(mysqli $conn): array
{
    if (!visitorTableExists($conn)) {
        return ["uniqueVisitors" => 0, "pageViews" => 0];
    }
    $unique = 0;
    $views = 0;
    $stmt = $conn->prepare(
        "SELECT
            COUNT(*) AS page_views,
            COUNT(DISTINCT visitor_key) AS unique_visitors
         FROM visitor_logs
         WHERE DATE(visited_at) = CURDATE()"
    );
    if ($stmt && $stmt->execute()) {
        $res = $stmt->get_result();
        $row = $res ? $res->fetch_assoc() : null;
        if ($row) {
            $views = (int) ($row["page_views"] ?? 0);
            $unique = (int) ($row["unique_visitors"] ?? 0);
        }
        if ($res) {
            $res->free();
        }
        $stmt->close();
    }
    return ["uniqueVisitors" => $unique, "pageViews" => $views];
}
