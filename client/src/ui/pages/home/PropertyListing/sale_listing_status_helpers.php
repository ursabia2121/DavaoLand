<?php

/**
 * Sale listing approval status (saleclients.Status).
 * Values: Pending | Approved | Disapproved
 */

const SALE_LISTING_STATUS_PENDING = "Pending";
const SALE_LISTING_STATUS_APPROVED = "Approved";
const SALE_LISTING_STATUS_DISAPPROVED = "Disapproved";

function saleListingHasStatusColumn(mysqli $conn): bool
{
    $col = $conn->query("SHOW COLUMNS FROM `saleclients` LIKE 'Status'");
    if (!$col) {
        return false;
    }
    $has = $col->num_rows > 0;
    $col->close();
    return $has;
}

function saleListingHasStatusRemarksColumn(mysqli $conn): bool
{
    $col = $conn->query("SHOW COLUMNS FROM `saleclients` LIKE 'StatusRemarks'");
    if (!$col) {
        return false;
    }
    $has = $col->num_rows > 0;
    $col->close();
    return $has;
}

function normalizeSaleListingStatus(?string $status): string
{
    $s = trim((string) $status);
    if ($s === "") {
        return SALE_LISTING_STATUS_APPROVED;
    }
    foreach ([SALE_LISTING_STATUS_PENDING, SALE_LISTING_STATUS_APPROVED, SALE_LISTING_STATUS_DISAPPROVED] as $allowed) {
        if (strcasecmp($s, $allowed) === 0) {
            return $allowed;
        }
    }
    return SALE_LISTING_STATUS_APPROVED;
}

function isSaleListingPubliclyVisible(?string $status): bool
{
    return normalizeSaleListingStatus($status) === SALE_LISTING_STATUS_APPROVED;
}

function approvedSaleListingsSqlSuffix(bool $hasStatusColumn): string
{
    if (!$hasStatusColumn) {
        return "";
    }
    return " AND (TRIM(COALESCE(Status, '')) = '' OR TRIM(COALESCE(Status, '')) = 'Approved')";
}

function pendingSaleListingsSqlSuffix(bool $hasStatusColumn): string
{
    if (!$hasStatusColumn) {
        return " AND 1=0";
    }
    return " AND TRIM(COALESCE(Status, '')) = 'Pending'";
}

function publicActiveSaleListingsWhereSuffix(mysqli $conn, bool $hasSoldColumn): string
{
    require_once __DIR__ . "/listing_quota_helpers.php";
    $hasStatus = saleListingHasStatusColumn($conn);
    return activeSaleListingsSqlSuffix($hasSoldColumn) . approvedSaleListingsSqlSuffix($hasStatus);
}
