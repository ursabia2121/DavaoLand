import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { parseLatLngString } from "../../../lib/saleListingShared";
import { fixLeafletDefaultIcons } from "./leafletIcons";

/** Davao City area — map starts here until the user picks a pin */
const DEFAULT_CENTER: L.LatLngTuple = [7.0731, 125.6128];

export { parseLatLngString };

function formatLatLng(lat: number, lng: number): string {
  return `${lat.toFixed(6)},${lng.toFixed(6)}`;
}

type Props = {
  value: string;
  /** When omitted, map is read-only: pin follows `value`, search only pans the map (Featured listing modal). */
  onChange?: (latLngComma: string) => void;
  error?: string;
  /** Hide title, help text, search row, and search messages (e.g. featured listing Location tab). */
  hideSearchChrome?: boolean;
};

export function PropertyLocationMap({ value, onChange, error, hideSearchChrome = false }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const editable = typeof onChange === "function";

  const [search, setSearch] = useState("");
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");

  const placeOrMoveMarker = useCallback((latlng: L.LatLngTuple, zoom?: number) => {
    const map = mapRef.current;
    if (!map) return;

    fixLeafletDefaultIcons();

    if (!markerRef.current) {
      const marker = L.marker(latlng, { draggable: editable, riseOnHover: true }).addTo(map);
      marker.on("dragend", () => {
        const cb = onChangeRef.current;
        if (!cb) return;
        const p = marker.getLatLng();
        cb(formatLatLng(p.lat, p.lng));
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng(latlng);
      if (markerRef.current.dragging) {
        if (editable) markerRef.current.dragging.enable();
        else markerRef.current.dragging.disable();
      }
    }

    map.setView(latlng, zoom ?? Math.max(map.getZoom(), 16));
    const cb = onChangeRef.current;
    if (cb) {
      cb(formatLatLng(latlng[0], latlng[1]));
    }
  }, [editable]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    fixLeafletDefaultIcons();

    const start = parseLatLngString(value) ?? DEFAULT_CENTER;
    const map = L.map(el, { scrollWheelZoom: true }).setView(start, parseLatLngString(value) ? 17 : 13);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    map.on("click", (e) => {
      if (!onChangeRef.current) return;
      placeOrMoveMarker([e.latlng.lat, e.latlng.lng]);
    });

    const initial = parseLatLngString(value);
    if (initial) {
      placeOrMoveMarker(initial, 17);
    }

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Map is created once; `value` on first paint is used (form waits for load in edit mode).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeOrMoveMarker]);

  useEffect(() => {
    const parsed = parseLatLngString(value);
    const map = mapRef.current;
    if (!parsed || !map) return;

    if (!markerRef.current) {
      placeOrMoveMarker(parsed, 17);
      return;
    }

    const cur = markerRef.current.getLatLng();
    if (Math.abs(cur.lat - parsed[0]) < 1e-8 && Math.abs(cur.lng - parsed[1]) < 1e-8) return;
    markerRef.current.setLatLng(parsed);
    map.setView(parsed, Math.max(map.getZoom(), 16));
  }, [value, placeOrMoveMarker]);

  async function runSearch() {
    const q = search.trim();
    if (!q) return;
    setSearchBusy(true);
    setSearchMessage("");
    try {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=5`;
      const res = await fetch(url, {
        headers: {
          Accept: "application/json",
        },
      });
      if (!res.ok) throw new Error("Search failed.");
      const data = (await res.json()) as { lat?: string; lon?: string }[];
      const first = data[0];
      if (!first?.lat || !first?.lon) {
        setSearchMessage("No results. Try a different place name.");
        return;
      }
      const lat = Number(first.lat);
      const lng = Number(first.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        setSearchMessage("Invalid result from search.");
        return;
      }
      const latlng: L.LatLngTuple = [lat, lng];
      const map = mapRef.current;
      if (onChangeRef.current) {
        placeOrMoveMarker(latlng, 17);
        setSearchMessage("Location found — drag the pin to fine-tune.");
      } else if (map) {
        map.setView(latlng, 17);
        if (markerRef.current) {
          setSearchMessage("Map moved to search result. Pin shows your saved property coordinates.");
        } else {
          setSearchMessage("No saved coordinates for this listing — showing the search area on the map.");
        }
      }
    } catch {
      setSearchMessage("Could not search. Check your connection.");
    } finally {
      setSearchBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {!hideSearchChrome ? (
        <>
          <div>
            <h3 className="text-base font-bold text-slate-900">Property location on map *</h3>
            <p className="mt-1 text-xs text-slate-500">
              {editable ? (
                <>Search or click the map to drop a pin, then drag it to the exact spot. Coordinates save as latitude,longitude (database field GpsLocation).</>
              ) : (
                <>
                  Coordinates are the listing&apos;s saved <span className="font-mono text-slate-600">GpsLocation</span>. Search moves the map to preview
                  other areas; the pin stays on the saved coordinates.
                </>
              )}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void runSearch();
                }
              }}
              placeholder="Search place (e.g. Davao City, Matina)"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm shadow-sm outline-none transition placeholder:text-slate-400 focus:border-red-700/50 focus:ring-2 focus:ring-red-100"
              disabled={searchBusy}
            />
            <button
              type="button"
              onClick={() => {
                void runSearch();
              }}
              disabled={searchBusy}
              className="shrink-0 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-slate-800 disabled:opacity-60"
            >
              {searchBusy ? "Searching…" : "Search"}
            </button>
          </div>
          {searchMessage ? <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">{searchMessage}</p> : null}
        </>
      ) : null}

      <div
        ref={containerRef}
        className={[
          "relative z-0 h-[min(22rem,55vh)] w-full overflow-hidden rounded-2xl border shadow-inner transition",
          error ? "border-red-400 ring-1 ring-red-200" : "border-slate-200",
        ].join(" ")}
        aria-label={editable ? "Interactive map — click to place pin" : "Property location map"}
      />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
        <label className="text-xs font-medium text-slate-600" htmlFor="gps-readout">
          Coordinates <span className="text-slate-400">(GpsLocation)</span>
        </label>
        <input
          id="gps-readout"
          readOnly
          value={value}
          placeholder="Click map or search to set"
          className="min-w-[14rem] flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs text-slate-800 placeholder:text-slate-400"
        />
      </div>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      {!hideSearchChrome ? (
        <p className="text-[11px] text-slate-400">Map © OpenStreetMap. Search © Nominatim (usage policy applies).</p>
      ) : (
        <p className="text-[11px] text-slate-400">Map © OpenStreetMap.</p>
      )}
    </div>
  );
}

/** Small map preview (detail pages). */
export function StaticPropertyMap({ value }: { value: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const parsed = useMemo(() => parseLatLngString(value), [value]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !parsed) return;

    fixLeafletDefaultIcons();
    const map = L.map(el, {
      zoomControl: true,
      scrollWheelZoom: true,
      dragging: true,
      doubleClickZoom: true,
    }).setView(parsed, 16);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    L.marker(parsed, { draggable: false }).addTo(map);

    return () => {
      map.remove();
    };
  }, [parsed]);

  if (!parsed) return null;

  return (
    <div>
      <h2 className="text-sm font-semibold text-slate-900">Map location</h2>
      <p className="mt-1 font-mono text-xs text-slate-600">{value}</p>
      <div ref={containerRef} className="mt-3 h-52 w-full overflow-hidden rounded-xl border border-slate-200 shadow-inner" />
    </div>
  );
}
