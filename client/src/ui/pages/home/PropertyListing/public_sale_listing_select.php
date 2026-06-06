<?php

require_once __DIR__ . "/sale_listing_status_helpers.php";

/**
 * @param array<string, bool> $have
 * @return list<string>
 */
function publicSaleListingSelectParts(array $have): array
{
    $parts = ["id", "OwnersFName", "OwnersLName", "City", "FullAddress", "LotPrice"];
    $optional = [
        "OwnersEmail",
        "PropertyType",
        "FeaturedImage",
        "Province",
        "ZipCode",
        "Purok",
        "Baranggay",
        "LotSize",
        "LotSizeUnit",
        "Bedroom",
        "CR",
        "Rooms",
        "FeaturedListing",
        "GpsLocation",
        "Sold",
        "Status",
    ];
    foreach ($optional as $col) {
        if (!empty($have[$col])) {
            $parts[] = $col;
        }
    }
    return $parts;
}

/**
 * @param array<string, bool> $have
 * @return array{0: string, 1: bool}
 */
function publicSaleListingFromClause(array $have, string $mode, ?mysqli $conn = null): array
{
    require_once __DIR__ . "/listing_quota_helpers.php";
    $hasSold = !empty($have["Sold"]);
    $hasStatus = !empty($have["Status"]);
    $where = "TypeClient = 'Sale'";
    if ($mode === "active") {
        $where .= activeSaleListingsSqlSuffix($hasSold);
        $where .= approvedSaleListingsSqlSuffix($hasStatus);
    } elseif ($mode === "sold") {
        $where .= soldListingsSqlSuffix($hasSold);
        $where .= approvedSaleListingsSqlSuffix($hasStatus);
    }
    return [$where, $hasSold];
}
