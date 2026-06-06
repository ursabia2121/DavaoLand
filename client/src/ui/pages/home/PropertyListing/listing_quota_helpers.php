<?php

/**
 * Active sale listing quota: rows with Sold = Yes (or 1) do not count toward the limit.
 */

function saleListingHasSoldColumn(mysqli $conn): bool
{
    $col = $conn->query("SHOW COLUMNS FROM `saleclients` LIKE 'Sold'");
    if (!$col) {
        return false;
    }
    $has = $col->num_rows > 0;
    $col->close();
    return $has;
}

function activeSaleListingsSqlSuffix(bool $hasSoldColumn): string
{
    if (!$hasSoldColumn) {
        return "";
    }
    return " AND NOT (UPPER(TRIM(COALESCE(Sold, ''))) IN ('YES', '1'))";
}

function soldListingsSqlSuffix(bool $hasSoldColumn): string
{
    if (!$hasSoldColumn) {
        return " AND 1=0";
    }
    return " AND UPPER(TRIM(COALESCE(Sold, ''))) IN ('YES', '1')";
}

function countActiveSaleListings(mysqli $conn, string $ownersEmail, ?bool $hasSoldColumn = null): int
{
    if ($hasSoldColumn === null) {
        $hasSoldColumn = saleListingHasSoldColumn($conn);
    }
    $sql = "SELECT COUNT(*) AS c FROM `saleclients` WHERE OwnersEmail = ? AND TypeClient = 'Sale'"
        . activeSaleListingsSqlSuffix($hasSoldColumn);
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        return 0;
    }
    $stmt->bind_param("s", $ownersEmail);
    if (!$stmt->execute()) {
        $stmt->close();
        return 0;
    }
    $cr = $stmt->get_result()->fetch_assoc();
    $stmt->close();
    return (int) ($cr["c"] ?? 0);
}
