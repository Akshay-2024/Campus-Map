"use client";
import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { locations } from "../data/locations";
import { Location } from "../types/location";
import type { RoutePoint } from "../types/route";
import SearchBar from "../components/SearchBar";
import LocationCard from "../components/LocationCard";
import CategoryFilter from "../components/CategoryFilter";
import MapLoader from "../components/MapLoader";
import s from "./page.module.css";

const CampusMap = dynamic(() => import("../components/CampusMap"), {
  ssr: false,
  loading: () => <MapLoader label="Loading campus map..." />,
});

export default function Home() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [directionsOpen, setDirectionsOpen] = useState(false);
  const [origin, setOrigin] = useState<RoutePoint | null>(null);
  const [destination, setDestination] = useState<RoutePoint | null>(null);
  const [mobileTab, setMobileTab] = useState<"map" | "list">("map");
  const [sheetState, setSheetState] = useState<"peek" | "open">("peek");
  const [sheetDragY, setSheetDragY] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  const touchStartYRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const filtered = locations.filter((loc) => {
    const matchName = loc.name.toLowerCase().includes(search.toLowerCase());
    const matchCat  = selectedCategory === "All" || loc.category === selectedCategory;
    return matchName && matchCat;
  });

  const handleSelectLocation = (loc: Location) => {
    setSelectedLocation((prev) => (prev?.id === loc.id ? null : loc));
    setMobileTab("map");
    setSheetState("peek");
    setSheetDragY(0);
  };

  const handleDesktopSelectLocation = (loc: Location) => {
    setSelectedLocation((prev) => (prev?.id === loc.id ? null : loc));
  };

  const handleSheetTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0].clientY;
    didSwipeRef.current = false;
  };

  const handleSheetTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const deltaY = e.touches[0].clientY - touchStartYRef.current;
    if (Math.abs(deltaY) > 8) {
      didSwipeRef.current = true;
    }
    if (sheetState === "peek" && deltaY < 0) {
      setSheetDragY(Math.max(-220, deltaY));
    } else if (sheetState === "open" && deltaY > 0) {
      setSheetDragY(Math.min(220, deltaY));
    }
  };

  const handleSheetTouchEnd = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const deltaY = endY - touchStartYRef.current;
    touchStartYRef.current = null;
    setSheetDragY(0);

    if (sheetState === "peek" && deltaY < -30) {
      setSheetState("open");
    } else if (sheetState === "open" && deltaY > 30) {
      setSheetState("peek");
    }
  };

  const handleSheetHandleClick = () => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    setSheetState((prev) => (prev === "peek" ? "open" : "peek"));
  };

  const toRoutePoint = (loc: Location): RoutePoint => ({
    label: loc.name,
    lat: loc.lat,
    lng: loc.lng,
    locationId: loc.id,
  });

  const handleDirectionsTo = (loc: Location) => {
    setDestination(toRoutePoint(loc));
    setDirectionsOpen(true);
    setMobileTab("map");
    setSheetState("peek");
  };

  const handleDirectionsFrom = (loc: Location) => {
    setOrigin(toRoutePoint(loc));
    setDirectionsOpen(true);
    setMobileTab("map");
    setSheetState("peek");
  };

  const handleSwapRoute = () => {
    setOrigin(destination);
    setDestination(origin);
  };

  const handleClearRoute = () => {
    setOrigin(null);
    setDestination(null);
  };

  // Sidebar/list content — shared between mobile and desktop
  const listContent = (onSelect: (loc: Location) => void) => (
    <>
      {filtered.length > 0 ? (
        filtered.map((loc) => (
          <div
            key={loc.id}
            onClick={() => onSelect(loc)}
            className={`${s.item} ${selectedLocation?.id === loc.id ? s.itemSelected : ""}`}
          >
            <LocationCard location={loc} />
          </div>
        ))
      ) : (
        <div className={s.empty}>
          <div className={s.emptyIcon}>🔍</div>
          <div className={s.emptyTitle}>No locations found</div>
          <div className={s.emptyBody}>Try a different name or category.</div>
        </div>
      )}
    </>
  );

  return (
    <div className={s.root}>

      {/* ── Header ── */}
      <header className={s.header}>
  <div className={s.brand}>
    <div className={s.brandIcon}>🗺️</div>
    <div>
      <div className={s.brandTitle}>Kariavattom Campus Navigator</div>
      <div className={s.brandSub}>University of Kerala</div>
    </div>
  </div>
  <div className={s.headerRight}>
    <div className={s.credit}>
      <div className={s.creditLabel}>built by</div>
      <a href="" target="_blank" rel="noopener noreferrer" className={s.creditLink}>
        a kid 
      </a> 
    </div>
    <span className={s.badge}>
      <span className={s.badgeDot} />
      Live Map
    </span>
  </div>
</header>

      {/* ══════════════════════════════════
          DESKTOP (≥768px)
      ══════════════════════════════════ */}
      {!isMobile && (
        <div className={s.desktopBody}>
          <aside className={s.sidebar}>
            <div className={s.searchWrap}>
              <div className={s.sectionLabel}>Find a location</div>
              <SearchBar search={search} setSearch={setSearch} />
            </div>
            <div className={s.filterWrap}>
              <div className={s.sectionLabel}>Category</div>
              <CategoryFilter selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory} />
            </div>
            <div className={s.resultsBar}>
              <span className={s.resultsLabel}>Locations</span>
              <span className={s.resultsChip}>{filtered.length}</span>
            </div>
            <div className={s.list}>
              {listContent(handleDesktopSelectLocation)}
            </div>
          </aside>

          <main className={s.mapPanel}>
            <div className={s.mapInner}>
              <CampusMap
                locations={filtered}
                allLocations={locations}
                selectedLocation={selectedLocation}
                isMobile={false}
                directionsOpen={directionsOpen}
                origin={origin}
                destination={destination}
                onSelectLocation={setSelectedLocation}
                onToggleDirections={() => setDirectionsOpen((prev) => !prev)}
                onCloseDirections={() => setDirectionsOpen(false)}
                onSetOrigin={setOrigin}
                onSetDestination={setDestination}
                onSwapRoute={handleSwapRoute}
                onClearRoute={handleClearRoute}
                onDirectionsTo={handleDirectionsTo}
                onDirectionsFrom={handleDirectionsFrom}
              />
            </div>
            {selectedLocation && !directionsOpen && (
              <div className={s.infoPanel}>
                <button className={s.infoPanelClose} onClick={() => setSelectedLocation(null)}>✕</button>
                <div className={s.infoPanelEyebrow}>Selected location</div>
                <div className={s.infoPanelName}>{selectedLocation.name}</div>
                {selectedLocation.category && <div className={s.infoPanelCat}>{selectedLocation.category}</div>}
                {selectedLocation.description && <p className={s.infoPanelDesc}>{selectedLocation.description}</p>}
                <div className={s.infoPanelActions}>
                  <button
                    type="button"
                    className={s.infoPanelBtn}
                    onClick={() => handleDirectionsTo(selectedLocation)}
                  >
                    Directions to here
                  </button>
                  <button
                    type="button"
                    className={s.infoPanelBtnSecondary}
                    onClick={() => handleDirectionsFrom(selectedLocation)}
                  >
                    Start here
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
      )}

      {/* ══════════════════════════════════
          MOBILE (<768px)
          ONE map instance, bottom sheet + tab bar
      ══════════════════════════════════ */}
      {isMobile && (
        <div className={s.mobileBody}>

          {/* Full-screen map — always mounted, always visible underneath */}
          <div className={s.mobileMap}>
            <CampusMap
              locations={filtered}
              allLocations={locations}
              selectedLocation={mobileTab === "map" ? selectedLocation : null}
              isMobile={true}
              directionsOpen={directionsOpen}
              origin={origin}
              destination={destination}
              onSelectLocation={setSelectedLocation}
              onToggleDirections={() => setDirectionsOpen((prev) => !prev)}
              onCloseDirections={() => setDirectionsOpen(false)}
              onSetOrigin={setOrigin}
              onSetDestination={setDestination}
              onSwapRoute={handleSwapRoute}
              onClearRoute={handleClearRoute}
              onDirectionsTo={handleDirectionsTo}
              onDirectionsFrom={handleDirectionsFrom}
            />

            {/* Selected chip over map */}
            {selectedLocation && mobileTab === "map" && !directionsOpen && (
              <div className={s.mobileInfoChip}>
                <div className={s.mobileInfoChipName}>{selectedLocation.name}</div>
                {selectedLocation.category && (
                  <div className={s.mobileInfoChipCat}>{selectedLocation.category}</div>
                )}
                <div className={s.mobileInfoChipActions}>
                  <button
                    type="button"
                    className={s.infoPanelBtn}
                    onClick={() => handleDirectionsTo(selectedLocation)}
                  >
                    Directions
                  </button>
                  <button
                    type="button"
                    className={s.infoPanelBtnSecondary}
                    onClick={() => handleDirectionsFrom(selectedLocation)}
                  >
                    From here
                  </button>
                </div>
                <button className={s.mobileInfoChipClose} onClick={() => setSelectedLocation(null)}>✕</button>
              </div>
            )}
          </div>

          {/* Bottom sheet — map tab only, hidden during active Directions */}
          {mobileTab === "map" && !directionsOpen && (
            <div
              className={`${s.bottomSheet} ${sheetState === "open" ? s.bottomSheetOpen : ""}`}
              style={
                sheetDragY !== 0
                  ? {
                      transition: "none",
                      height:
                        sheetState === "peek"
                          ? `${70 - sheetDragY}px`
                          : `calc(65dvh - 112px - ${sheetDragY}px)`,
                    }
                  : undefined
              }
              onTouchStart={sheetState === "peek" ? handleSheetTouchStart : undefined}
              onTouchMove={sheetState === "peek" ? handleSheetTouchMove : undefined}
              onTouchEnd={sheetState === "peek" ? handleSheetTouchEnd : undefined}
            >
              <div
                className={s.sheetHandle}
                onTouchStart={sheetState === "open" ? handleSheetTouchStart : undefined}
                onTouchMove={sheetState === "open" ? handleSheetTouchMove : undefined}
                onTouchEnd={sheetState === "open" ? handleSheetTouchEnd : undefined}
                onClick={handleSheetHandleClick}
              >
                <div className={s.sheetHandleBar} />
                <span className={s.sheetHandleLabel}>
                  {sheetState === "peek"
                    ? `🔍 ${filtered.length} locations • tap or swipe up`
                    : "Locations • tap or swipe down"}
                </span>
              </div>
              <div className={s.sheetContent}>
                <div className={s.sheetSearch}>
                  <SearchBar search={search} setSearch={setSearch} />
                </div>
                <div className={s.sheetFilter}>
                  <CategoryFilter selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory} />
                </div>
                <div className={s.sheetList}>
                  {listContent(handleSelectLocation)}
                </div>
              </div>
            </div>
          )}

          {/* List tab full view */}
          {mobileTab === "list" && (
            <div className={s.mobileListView}>
              <div className={s.mobileListSearch}>
                <SearchBar search={search} setSearch={setSearch} />
              </div>
              <div className={s.mobileListFilter}>
                <CategoryFilter selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory} />
              </div>
              <div className={s.resultsBar}>
                <span className={s.resultsLabel}>Locations</span>
                <span className={s.resultsChip}>{filtered.length}</span>
              </div>
              <div className={s.mobileListItems}>
                {listContent(handleSelectLocation)}
              </div>
            </div>
          )}

          {/* Tab bar */}
          <nav className={s.tabBar}>
            <button
              className={`${s.tabBtn} ${mobileTab === "map" ? s.tabBtnActive : ""}`}
              onClick={() => setMobileTab("map")}
            >
              <span className={s.tabIcon}>🗺️</span>
              <span className={s.tabLabel}>Map</span>
            </button>
            <button
              className={`${s.tabBtn} ${mobileTab === "list" ? s.tabBtnActive : ""}`}
              onClick={() => setMobileTab("list")}
            >
              <span className={s.tabIcon}>📋</span>
              <span className={s.tabLabel}>List</span>
            </button>
          </nav>

        </div>
      )}

    </div>
  );
}