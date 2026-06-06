import { useEffect, useMemo, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  formatBrCrPropertyType,
  formatSaleMoney,
  imageUrlFromStoredListing,
  joinCityProvinceZip,
  listingDetailsKeyFromRow,
  nonEmptySaleField,
  parseLatLngString,
  type ListingCardRow
} from "../../lib/saleListingShared";
import { fixLeafletDefaultIcons } from "../../pages/home/PropertyListing/leafletIcons";

/** Initial view: Davao del Sur region */
const DEFAULT_CENTER: L.LatLngTuple = [6.7663, 125.3572];
const DEFAULT_ZOOM = 9;

const redPinIcon = L.divIcon({
  className: "property-browse-map-pin",
  html: `<div style="width:26px;height:36px;pointer-events:none;"><svg viewBox="0 0 24 36" width="26" height="36" aria-hidden="true" style="display:block;filter:drop-shadow(0 2px 6px rgba(0,0,0,0.35));"><path d="M12 0C5.4 0 0 5.2 0 11.6 0 18 12 36 12 36s12-18 12-24.4C24 5.2 18.6 0 12 0z" fill="#dc2626"/><circle cx="12" cy="11" r="4.2" fill="#fff"/></svg></div>`,
  iconSize: [26, 36],
  iconAnchor: [13, 36],
  popupAnchor: [0, -32]
});

export type PropertyBrowseMapProps = {
  listings: ListingCardRow[];
  listingClientType: "Sale" | "Rent";
  onViewDetails: (key: string) => void;
  /** Total listings in current result set (for badge copy). */
  totalCount: number;
  isLoading?: boolean;
  /** Badge noun: "homes" or "rentals" */
  resultNoun?: string;
};

function buildPlotted(listings: ListingCardRow[]): { listing: ListingCardRow; latlng: L.LatLngTuple }[] {
  const out: { listing: ListingCardRow; latlng: L.LatLngTuple }[] = [];
  for (const listing of listings) {
    const raw = String(listing.GpsLocation ?? "").trim();
    const ll = parseLatLngString(raw);
    if (!ll) continue;
    out.push({ listing, latlng: [ll[0], ll[1]] });
  }
  return out;
}

function fitMapView(map: L.Map, plotted: { latlng: L.LatLngTuple }[]) {
  if (plotted.length === 0) {
    map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
    return;
  }
  if (plotted.length === 1) {
    map.setView(plotted[0].latlng, 14);
    return;
  }
  const bounds = L.latLngBounds(plotted.map((p) => p.latlng));
  map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
}

function popupContent(
  listing: ListingCardRow,
  listingClientType: "Sale" | "Rent",
  onViewDetails: (key: string) => void
): HTMLElement {
  const key = listingDetailsKeyFromRow(listing);
  const wrap = document.createElement("div");
  wrap.className = "min-w-[200px] max-w-[272px] text-left";

  const imgSrc = imageUrlFromStoredListing(listing.FeaturedImage, listingClientType);
  if (imgSrc) {
    const img = document.createElement("img");
    img.src = imgSrc;
    img.alt = "";
    img.className = "mb-2 h-24 w-full rounded-lg object-cover bg-slate-100";
    img.loading = "lazy";
    wrap.appendChild(img);
  }

  const typeRow = document.createElement("p");
  typeRow.className = "text-[11px] font-semibold uppercase tracking-wide text-slate-500";
  typeRow.textContent = nonEmptySaleField(listing.PropertyType ?? "") || "Property";
  wrap.appendChild(typeRow);

  const price = document.createElement("p");
  price.className = "mt-0.5 text-base font-extrabold tabular-nums text-slate-900";
  price.textContent = formatSaleMoney(listing.LotPrice);
  wrap.appendChild(price);

  const city = document.createElement("p");
  city.className = "mt-1 text-xs text-slate-600";
  city.textContent = joinCityProvinceZip(listing.City ?? "", listing.Province ?? "", listing.ZipCode ?? "");
  wrap.appendChild(city);

  const brCr = document.createElement("p");
  brCr.className = "mt-1 text-xs font-semibold text-slate-800";
  brCr.textContent = formatBrCrPropertyType(listing.Bedroom, listing.CR, "");
  wrap.appendChild(brCr);

  const addr = document.createElement("p");
  addr.className = "mt-1 text-xs leading-snug text-slate-600";
  addr.textContent = nonEmptySaleField(listing.FullAddress ?? "") || "—";
  wrap.appendChild(addr);

  if (key) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className =
      listingClientType === "Rent"
        ? "mt-3 w-full rounded-lg bg-brand-800 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-900"
        : "mt-3 w-full rounded-lg bg-brand-900 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-800";
    btn.textContent = "View details";
    btn.addEventListener("click", (ev) => {
      L.DomEvent.stopPropagation(ev);
      onViewDetails(key);
    });
    wrap.appendChild(btn);
  }

  return wrap;
}

export function PropertyBrowseMap({
  listings,
  listingClientType,
  onViewDetails,
  totalCount,
  isLoading = false,
  resultNoun = "homes"
}: PropertyBrowseMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const onViewRef = useRef(onViewDetails);
  onViewRef.current = onViewDetails;
  const clientTypeRef = useRef(listingClientType);
  clientTypeRef.current = listingClientType;
  const plottedRef = useRef<{ listing: ListingCardRow; latlng: L.LatLngTuple }[]>([]);

  const plotted = useMemo(() => buildPlotted(listings), [listings]);
  plottedRef.current = plotted;

  const badgeText = isLoading
    ? "Loading map…"
    : `${plotted.length.toLocaleString()} of ${totalCount.toLocaleString()} ${resultNoun}`;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    fixLeafletDefaultIcons();

    const map = L.map(el, {
      scrollWheelZoom: true,
      zoomControl: false
    }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);

    L.control.zoom({ position: "bottomright" }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    markersLayerRef.current = markersLayer;
    mapRef.current = map;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      markersLayer.clearLayers();
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    for (const { listing, latlng } of plotted) {
      const marker = L.marker(latlng, { icon: redPinIcon, riseOnHover: true });
      const content = popupContent(listing, clientTypeRef.current, (k) => onViewRef.current(k));
      marker.bindPopup(content, {
        maxWidth: 300,
        className: "property-browse-popup rounded-xl",
        closeButton: true
      });
      marker.addTo(layer);
    }

    fitMapView(map, plotted);
    window.setTimeout(() => map.invalidateSize(), 80);
  }, [plotted, listingClientType]);

  return (
    <div className="relative h-[min(52vh,520px)] min-h-[280px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-soft sm:h-[520px]">
      <div
        ref={containerRef}
        className="absolute inset-0 z-0 [&_.leaflet-control-zoom]:overflow-hidden [&_.leaflet-control-zoom]:rounded-xl [&_.leaflet-control-zoom]:border [&_.leaflet-control-zoom]:border-slate-200 [&_.leaflet-control-zoom]:shadow-md [&_.leaflet-control-zoom_a]:flex [&_.leaflet-control-zoom_a]:h-10 [&_.leaflet-control-zoom_a]:w-10 [&_.leaflet-control-zoom_a]:items-center [&_.leaflet-control-zoom_a]:justify-center [&_.leaflet-control-zoom_a]:bg-white [&_.leaflet-control-zoom_a]:text-lg [&_.leaflet-control-zoom_a]:font-bold [&_.leaflet-control-zoom_a]:text-slate-700"
      />
      <div className="pointer-events-none absolute left-3 top-3 z-[500] max-w-[min(100%,280px)] rounded-xl bg-white/95 px-3 py-2 text-xs font-semibold text-slate-800 shadow-md ring-1 ring-slate-200/80">
        {badgeText}
      </div>
      <div className="pointer-events-auto absolute bottom-3 left-3 z-[500] flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            const map = mapRef.current;
            if (!map) return;
            fitMapView(map, plottedRef.current);
          }}
          className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-md ring-1 ring-black/5 transition hover:bg-slate-50"
        >
          Map
        </button>
        <button
          type="button"
          disabled
          title="Draw search area (coming soon)"
          className="cursor-not-allowed rounded-full border border-slate-200 bg-white/90 px-4 py-2 text-sm font-semibold text-slate-400 shadow-md ring-1 ring-black/5"
        >
          Draw
        </button>
      </div>
    </div>
  );
}
