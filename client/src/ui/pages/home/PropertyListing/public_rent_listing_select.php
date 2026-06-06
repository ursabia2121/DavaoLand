<?php

require_once __DIR__ . "/public_sale_listing_select.php";

/**
 * @param array<string, bool> $have
 * @return list<string>
 */
function publicRentListingSelectParts(array $have): array
{
    return publicSaleListingSelectParts($have);
}
