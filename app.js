/* ==========================================================================
   Urban Shade and Refreshment Network in Rosh HaAyin
   Client-side Web-GIS Application (Leaflet + shpjs + PapaParse)
   No backend server required — opens directly via index.html
   ========================================================================== */

(() => {
  "use strict";

  /* ========================================================================
     1. Configuration & Constants
     ======================================================================== */
  const ROSH_HAAYIN_CENTER = [32.0956, 34.9566];
  const ROSH_HAAYIN_ZOOM = 14;
  const PREFERRED_CHOROPLETH_FIELD = "אזורי צל וברזיות";

  // Semantic colors matching thesis requirements (shade = green, water = blue)
  const COLORS = {
    shade: "#1b8a4b",
    water: "#0b63ce",
    combined: "#0f766e",
    fallbackPalette: [
      "#0f766e",
      "#7c3aed",
      "#d97706",
      "#be123c",
      "#4f46e5",
      "#0284c7",
      "#15803d",
      "#9333ea",
    ],
    noData: "#94a3b8",
  };

  // Sequential ColorBrewer-inspired ramps for numeric choropleth layers
  const NUMERIC_RAMPS = {
    shade: ["#dcfce7", "#86efac", "#22c55e", "#15803d", "#14532d"],
    water: ["#dbeafe", "#93c5fd", "#3b82f6", "#1d4ed8", "#1e3a8a"],
    combined: ["#e6f4ea", "#a8dab5", "#5bb9a8", "#2d8bba", "#0b4f8c"],
  };

  // Distinct categorical palette for text-based choropleth values
  const CATEGORICAL_PALETTE = [
    "#1b8a4b",
    "#0b63ce",
    "#0f766e",
    "#d97706",
    "#7c3aed",
    "#dc2626",
    "#0284c7",
    "#65a30d",
    "#be185d",
    "#475569",
  ];

  // Walking speed assumption for estimating walk time (meters per minute, ~4.8 km/h)
  const WALKING_SPEED_M_PER_MIN = 80;

  // Keywords used to auto-detect shade vs drinking station layers/attributes
  const SHADE_KEYWORDS = [
    "shade", "shaded", "tree", "canopy", "pergola", "shelter", "park", "grove",
    "צל", "הצללה", "מוצל", "עץ", "עצים", "פרגולה", "סככה", "חורשה", "גינה",
  ];
  const WATER_KEYWORDS = [
    "water", "drink", "drinking", "fountain", "tap", "refresh", "hydration", "cool",
    "ברז", "ברזיה", "ברזיות", "מים", "שתייה", "שתיה", "קולר", "ריענון", "התרעננות",
  ];

  // Flexible CSV coordinate column aliases (lowercase)
  const LAT_ALIASES = [
    "lat", "latitude", "y", "y_coord", "ycoord", "coord_y", "lat_wgs84",
    "north", "northing", "wgs84_lat", "קו_רוחב", "קו רוחב", "רוחב", "נ.צ_רוחב",
  ];
  const LON_ALIASES = [
    "lon", "lng", "long", "longitude", "x", "x_coord", "xcoord", "coord_x",
    "lon_wgs84", "lng_wgs84", "east", "easting", "wgs84_lon", "קו_אורך", "קו אורך", "אורך", "נ.צ_אורך",
  ];

  /* ========================================================================
     2. Internationalization Dictionary (English LTR & Hebrew RTL)
     ======================================================================== */
  const I18N = {
    en: {
      appTitle: "Urban Shade and Refreshment Network in Rosh HaAyin",
      appSubtitle: "Equitable access to water and shade · Proportionate universalism",
      recenterBtn: "Rosh HaAyin",
      recenterTitle: "Center map on Rosh HaAyin",
      togglePanelAria: "Toggle side panel",
      langSwitchTo: "עברית",
      nearbyTitle: "Find Near Me",
      locateBtn: "My Location",
      pickLocationBtn: "Pick on Map",
      clearLocationTitle: "Clear location",
      locationHint: "Use GPS or click on the map to find the closest shade spot and drinking fountain.",
      pickModeBanner: "Click anywhere on the map to set your location",
      cancelBtn: "Cancel",
      uploadTitle: "Upload GIS Layers",
      dropTitle: "Drag & drop GIS files here",
      dropOr: "or",
      dropBrowse: "browse files",
      formatHelpSummary: "Format tips & CSV columns",
      formatHelpBody:
        "CSV files must include WGS84 coordinate columns such as lat/lon, latitude/longitude, x/y, or קו_רוחב/קו_אורך. Zipped Shapefiles should include .shp, .dbf, .shx (and ideally .prj).",
      layersTitle: "Layers",
      loadSampleBtn: "Sample Data",
      sampleNotice:
        "Illustrative sample layers are shown for preview. Remove them or upload your own GIS data.",
      emptyLayers: "No layers loaded yet. Upload a GeoJSON, Shapefile (.zip), or CSV above.",
      audienceLabel: "Designed for equitable access:",
      audLowSes: "Low-SES areas",
      audWorkers: "Outdoor workers",
      audOlder: "Older adults",
      audDisabilities: "People with disabilities",
      basemapStreet: "Street",
      basemapLight: "Light",
      basemapSatellite: "Satellite",
      legendTitle: "Legend",
      legendEmpty: "Turn on a layer to view the legend.",
      legendUserLocation: "Your location",
      dragOverlayText: "Drop GeoJSON, Shapefile (.zip), or CSV to add to map",
      demoBadge: "Sample",
      colorLabel: "Color",
      opacityLabel: "Opacity",
      styleLabel: "Style",
      styleSingle: "Single color",
      styleChoroplethPrefix: "Choropleth",
      choroplethFieldLabel: "Field",
      zoomLayerTitle: "Zoom to layer",
      removeLayerTitle: "Remove layer",
      featuresWord: "features",
      featureWord: "feature",
      geomPoint: "Points",
      geomLine: "Lines",
      geomPolygon: "Polygons",
      geomMixed: "Mixed",
      nearestShadeLabel: "Nearest Shade Spot",
      nearestWaterLabel: "Nearest Drinking Station",
      noShadeVisible: "No visible shade layer points found.",
      noWaterVisible: "No visible drinking station points found.",
      distanceAway: "from you",
      walkMin: "min walk",
      walkLessMin: "< 1 min walk",
      metersUnit: "m",
      kmUnit: "km",
      noAttributes: "No attribute data available for this feature.",
      noDataLabel: "No data",
      loadingFile: "Processing file:",
      loadedSuccess: "Loaded \"{name}\" ({count} features).",
      loadedSkipped: "Loaded \"{name}\" ({count} features; {skipped} invalid rows skipped).",
      errUnsupportedType: "Unsupported file type \"{name}\". Please upload .geojson, .json, .zip, or .csv.",
      errEmptyFile: "The file \"{name}\" is empty.",
      errInvalidJson: "Could not parse \"{name}\" as valid JSON/GeoJSON. Check that the file is not corrupted.",
      errInvalidGeoJson: "\"{name}\" is valid JSON, but not a valid GeoJSON object (expected FeatureCollection, Feature, or Geometry).",
      errNoFeatures: "\"{name}\" contains no valid map features.",
      errShpLibMissing: "Shapefile reader library (shpjs) failed to load. Check your internet connection.",
      errInvalidZip: "Could not read \"{name}\" as a valid zipped Shapefile. Make sure the .zip includes .shp, .shx, and .dbf files.",
      errCsvLibMissing: "CSV parser library (PapaParse) failed to load. Check your internet connection.",
      errCsvParse: "Could not parse CSV file \"{name}\": {detail}",
      errCsvNoCoords: "CSV \"{name}\" is missing coordinate columns. Expected columns like lat/lon, latitude/longitude, x/y, or קו_רוחב/קו_אורך.",
      errCsvProjected:
        "CSV \"{name}\" coordinates appear to be projected (e.g., Israel TM Grid / ITM) rather than WGS84 latitude/longitude. Please export as EPSG:4326 (lat/lon).",
      errCsvNoValidRows: "CSV \"{name}\" has coordinate columns, but no rows contained valid WGS84 numeric coordinates.",
      errGeoNotSupported: "Geolocation is not supported by your browser. Use \"Pick on Map\" instead.",
      errGeoDenied: "Location permission was denied. You can click \"Pick on Map\" to choose your location manually.",
      errGeoUnavailable: "Could not determine your location. Please try \"Pick on Map\".",
      geoSuccess: "Location found. Showing nearest shade and water options.",
      sampleLoadedMsg: "Illustrative Rosh HaAyin sample layers restored.",
      sampleAlreadyLoaded: "Sample layers are already on the map.",
      unnamedFeature: "Feature",
    },
    he: {
      appTitle: "רשת הצל והריענון העירונית בראש העין",
      appSubtitle: "נגישות שוויונית למים ולצל · עקרון האוניברסליות הפרופורציונלית",
      recenterBtn: "ראש העין",
      recenterTitle: "מרכוז המפה לראש העין",
      togglePanelAria: "הצג או הסתר חלונית צד",
      langSwitchTo: "English",
      nearbyTitle: "חיפוש בקרבתי",
      locateBtn: "המיקום שלי",
      pickLocationBtn: "בחירה במפה",
      clearLocationTitle: "נקה מיקום",
      locationHint: "השתמשו ב-GPS או לחצו על המפה כדי למצוא את נקודת הצל והברזייה הקרובות ביותר.",
      pickModeBanner: "לחצו בכל נקודה במפה כדי להגדיר את מיקומכם",
      cancelBtn: "ביטול",
      uploadTitle: "העלאת שכבות GIS",
      dropTitle: "גררו ושחררו קבצי GIS כאן",
      dropOr: "או",
      dropBrowse: "בחרו קבצים",
      formatHelpSummary: "טיפים לפורמטים ועמודות CSV",
      formatHelpBody:
        "קובץ CSV חייב לכלול עמודות קואורדינטות WGS84 כגון lat/lon, latitude/longitude, x/y או קו_רוחב/קו_אורך. קובץ Shapefile דחוס (.zip) צריך לכלול את הקבצים .shp, .dbf, .shx (ורצוי גם .prj).",
      layersTitle: "שכבות",
      loadSampleBtn: "נתוני דוגמה",
      sampleNotice:
        "מוצגות שכבות דוגמה להמחשה בלבד. ניתן להסירן או להעלות שכבות GIS משלכם.",
      emptyLayers: "עדיין לא הועלו שכבות. העלו קובץ GeoJSON, Shapefile (.zip) או CSV למעלה.",
      audienceLabel: "מותאם לנגישות שוויונית עבור:",
      audLowSes: "אזורים מוחלשים",
      audWorkers: "עובדי חוץ",
      audOlder: "אזרחים ותיקים",
      audDisabilities: "אנשים עם מוגבלות",
      basemapStreet: "רחובות",
      basemapLight: "בהירה",
      basemapSatellite: "לוויין",
      legendTitle: "מקרא",
      legendEmpty: "הפעילו שכבה כדי להציג את המקרא.",
      legendUserLocation: "המיקום שלך",
      dragOverlayText: "שחררו קובץ GeoJSON, Shapefile (.zip) או CSV להוספה למפה",
      demoBadge: "דוגמה",
      colorLabel: "צבע",
      opacityLabel: "שקיפות",
      styleLabel: "סגנון",
      styleSingle: "צבע אחיד",
      styleChoroplethPrefix: "מפה כורופלתית",
      choroplethFieldLabel: "שדה",
      zoomLayerTitle: "התמקדות בשכבה",
      removeLayerTitle: "הסרת שכבה",
      featuresWord: "ישויות",
      featureWord: "ישות",
      geomPoint: "נקודות",
      geomLine: "קווים",
      geomPolygon: "פוליגונים",
      geomMixed: "מעורב",
      nearestShadeLabel: "נקודת הצל הקרובה",
      nearestWaterLabel: "תחנת השתייה הקרובה",
      noShadeVisible: "לא נמצאו נקודות צל בשכבות המוצגות.",
      noWaterVisible: "לא נמצאו ברזיות בשכבות המוצגות.",
      distanceAway: "ממך",
      walkMin: "דק׳ הליכה",
      walkLessMin: "פחות מדקה הליכה",
      metersUnit: "מ׳",
      kmUnit: "ק״מ",
      noAttributes: "אין נתוני תכונות עבור ישות זו.",
      noDataLabel: "ללא נתון",
      loadingFile: "מעבד קובץ:",
      loadedSuccess: "השכבה \"{name}\" נטענה ({count} ישויות).",
      loadedSkipped: "השכבה \"{name}\" נטענה ({count} ישויות; {skipped} שורות לא תקינות דולגו).",
      errUnsupportedType: "פורמט קובץ לא נתמך \"{name}\". יש להעלות קובץ .geojson, .json, .zip או .csv.",
      errEmptyFile: "הקובץ \"{name}\" ריק.",
      errInvalidJson: "לא ניתן לקרוא את \"{name}\" כ-JSON/GeoJSON תקין. ודאו שהקובץ אינו פגום.",
      errInvalidGeoJson: "הקובץ \"{name}\" הוא JSON תקין אך אינו מבנה GeoJSON נתמך.",
      errNoFeatures: "הקובץ \"{name}\" אינו מכיל ישויות תקינות להצגה במפה.",
      errShpLibMissing: "ספריית קריאת ה-Shapefile (shpjs) לא נטענה. בדקו את החיבור לאינטרנט.",
      errInvalidZip: "לא ניתן לקרוא את \"{name}\" כארכיון Shapefile תקין. ודאו שהקובץ מכיל .shp, .shx ו-.dbf.",
      errCsvLibMissing: "ספריית קריאת ה-CSV (PapaParse) לא נטענה. בדקו את החיבור לאינטרנט.",
      errCsvParse: "שגיאה בקריאת קובץ ה-CSV \"{name}\": {detail}",
      errCsvNoCoords: "בקובץ ה-CSV \"{name}\" חסרות עמודות קואורדינטות (כגון lat/lon, x/y או קו_רוחב/קו_אורך).",
      errCsvProjected:
        "נראה שהקואורדינטות בקובץ \"{name}\" הן ברשת ישראל (ITM) ולא ב-WGS84 (קו רוחב/אורך). יש לייצא מחדש כ-EPSG:4326.",
      errCsvNoValidRows: "בקובץ \"{name}\" נמצאו עמודות קואורדינטות, אך אף שורה לא הכילה ערכים מספריים תקינים ב-WGS84.",
      errGeoNotSupported: "הדפדפן אינו תומך באיתור מיקום. השתמשו בכפתור \"בחירה במפה\".",
      errGeoDenied: "הגישה למיקום נדחתה. ניתן ללחוץ על \"בחירה במפה\" כדי לבחור מיקום ידנית.",
      errGeoUnavailable: "לא ניתן לאתר את מיקומכם כרגע. נסו \"בחירה במפה\".",
      geoSuccess: "המיקום אותר. מוצגות אפשרויות הצל והשתייה הקרובות ביותר.",
      sampleLoadedMsg: "שכבות הדוגמה של ראש העין נטענו מחדש.",
      sampleAlreadyLoaded: "שכבות הדוגמה כבר מוצגות במפה.",
      unnamedFeature: "ישות",
    },
  };

  /* ========================================================================
     3. Application State
     ======================================================================== */
  const state = {
    lang: "en",
    map: null,
    basemaps: {},
    activeBasemap: "street",
    layers: [], // Array of managed layer records
    layerSeq: 0,
    fallbackColorIdx: 0,
    userLocation: null, // { lat, lng, accuracy }
    userLayerGroup: null,
    pickLocationMode: false,
    dragCounter: 0,
  };

  /* ========================================================================
     4. Helper & Formatting Utilities
     ======================================================================== */
  function t(key, vars = {}) {
    const dict = I18N[state.lang] || I18N.en;
    let text = dict[key] ?? I18N.en[key] ?? key;
    Object.entries(vars).forEach(([k, v]) => {
      text = text.replaceAll(`{${k}}`, String(v));
    });
    return text;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getFileBaseName(filename) {
    return String(filename || "Layer").replace(/\.[^/.]+$/, "");
  }

  function containsAnyKeyword(text, keywords) {
    const lower = String(text || "").toLowerCase();
    return keywords.some((kw) => lower.includes(kw));
  }

  /**
   * Detect whether a layer or feature represents shade, drinking water,
   * combined hub, or generic GIS data so colors and icons follow thesis semantics.
   */
  function detectCategory(text) {
    const hasShade = containsAnyKeyword(text, SHADE_KEYWORDS);
    const hasWater = containsAnyKeyword(text, WATER_KEYWORDS);
    if (hasShade && hasWater) return "combined";
    if (hasWater) return "water";
    if (hasShade) return "shade";
    return "generic";
  }

  function detectLayerSemanticType(name, features) {
    const nameCat = detectCategory(name);
    if (nameCat !== "generic") return nameCat;

    let shadeVotes = 0;
    let waterVotes = 0;
    const sample = features.slice(0, 40);
    for (const f of sample) {
      const vals = Object.values(f.properties || {}).join(" ");
      const cat = detectCategory(vals);
      if (cat === "shade") shadeVotes += 1;
      else if (cat === "water") waterVotes += 1;
      else if (cat === "combined") {
        shadeVotes += 1;
        waterVotes += 1;
      }
    }
    if (shadeVotes > 0 && waterVotes > 0) return "combined";
    if (waterVotes > 0) return "water";
    if (shadeVotes > 0) return "shade";
    return "generic";
  }

  function getDefaultColorForType(semanticType) {
    if (semanticType === "shade") return COLORS.shade;
    if (semanticType === "water") return COLORS.water;
    if (semanticType === "combined") return COLORS.combined;
    const c = COLORS.fallbackPalette[state.fallbackColorIdx % COLORS.fallbackPalette.length];
    state.fallbackColorIdx += 1;
    return c;
  }

  function getGeometrySummaryType(features) {
    let hasPoint = false;
    let hasLine = false;
    let hasPoly = false;
    for (const f of features) {
      const gType = f.geometry?.type || "";
      if (gType.includes("Point")) hasPoint = true;
      else if (gType.includes("Line")) hasLine = true;
      else if (gType.includes("Polygon")) hasPoly = true;
    }
    const kinds = [hasPoint, hasLine, hasPoly].filter(Boolean).length;
    if (kinds > 1) return "mixed";
    if (hasPoly) return "polygon";
    if (hasLine) return "line";
    return "point";
  }

  function getAttributeFields(features) {
    const fields = new Set();
    for (const f of features) {
      const props = f.properties;
      if (props && typeof props === "object") {
        Object.keys(props).forEach((k) => {
          if (k && k !== "__demoId") fields.add(k);
        });
      }
    }
    return Array.from(fields);
  }

  function getFeatureDisplayName(properties) {
    if (!properties || typeof properties !== "object") return t("unnamedFeature");
    const preferredKeys = [
      "name", "Name", "NAME", "title", "Title", "label",
      "שם", "שם_אתר", "שם_מתחם", "תיאור", "אזור", "neighborhood", "zone",
    ];
    for (const key of preferredKeys) {
      const val = properties[key];
      if (val !== null && val !== undefined && String(val).trim() !== "") {
        return String(val);
      }
    }
    return t("unnamedFeature");
  }

  /**
   * Haversine great-circle distance in meters between two lat/lng points.
   */
  function haversineMeters(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function formatDistance(meters) {
    if (meters < 1000) {
      return `${Math.round(meters)} ${t("metersUnit")}`;
    }
    return `${(meters / 1000).toFixed(2)} ${t("kmUnit")}`;
  }

  function formatWalkTime(meters) {
    const mins = Math.round(meters / WALKING_SPEED_M_PER_MIN);
    if (mins < 1) return t("walkLessMin");
    return `${mins} ${t("walkMin")}`;
  }

  function formatNumber(n) {
    if (Math.abs(n) >= 100) return Math.round(n).toLocaleString();
    if (Number.isInteger(n)) return String(n);
    return n.toFixed(1).replace(/\.0$/, "");
  }

  /**
   * Convert hex color + opacity (0..1) into rgba() string.
   */
  function hexToRgba(hex, opacity) {
    const cleaned = String(hex || "#0b63ce").replace("#", "");
    const full = cleaned.length === 3
      ? cleaned.split("").map((ch) => ch + ch).join("")
      : cleaned.padEnd(6, "0").slice(0, 6);
    const num = parseInt(full, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  }

  /**
   * Inline SVG icons for shade spots (leaf) and drinking fountains (droplet).
   */
  function getSemanticSvg(semanticType, size = 15) {
    if (semanticType === "shade") {
      return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true">
        <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z"/>
      </svg>`;
    }
    if (semanticType === "water") {
      return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true">
        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>
      </svg>`;
    }
    return "";
  }

  /* ========================================================================
     5. Toast Notifications (Errors / Warnings / Info / Success)
     ======================================================================== */
  function showToast(message, type = "info", durationMs = 5500) {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.setAttribute("role", type === "error" ? "alert" : "status");

    const msgEl = document.createElement("div");
    msgEl.className = "toast-msg";
    msgEl.textContent = message;

    const closeBtn = document.createElement("button");
    closeBtn.className = "toast-close";
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Close notification");
    closeBtn.innerHTML = "&times;";
    closeBtn.addEventListener("click", () => toast.remove());

    toast.appendChild(msgEl);
    toast.appendChild(closeBtn);
    container.appendChild(toast);

    if (durationMs > 0) {
      setTimeout(() => {
        if (toast.isConnected) toast.remove();
      }, durationMs);
    }
  }

  /* ========================================================================
     6. Map Initialization & Basemaps
     ======================================================================== */
  function initMap() {
    state.map = L.map("map", {
      center: ROSH_HAAYIN_CENTER,
      zoom: ROSH_HAAYIN_ZOOM,
      zoomControl: true,
    });

    // Position zoom control neatly away from the basemap switcher
    state.map.zoomControl.setPosition("topleft");

    // Define free, open-access, no-API-key basemaps
    state.basemaps = {
      street: L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
      }),
      light: L.tileLayer(
        "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
        {
          maxZoom: 20,
          subdomains: "abcd",
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>',
        }
      ),
      satellite: L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{x}/{y}",
        {
          maxZoom: 19,
          attribution:
            "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
        }
      ),
    };

    // Default basemap: OpenStreetMap street map
    state.basemaps.street.addTo(state.map);

    // Layer group for user geolocation marker + accuracy circle
    state.userLayerGroup = L.layerGroup().addTo(state.map);

    // Click handler for "Pick on Map" user location mode
    state.map.on("click", (e) => {
      if (!state.pickLocationMode) return;
      setUserLocation(e.latlng.lat, e.latlng.lng, null);
      setPickLocationMode(false);
    });
  }

  function switchBasemap(key) {
    if (!state.basemaps[key] || state.activeBasemap === key) return;
    state.map.removeLayer(state.basemaps[state.activeBasemap]);
    state.basemaps[key].addTo(state.map);
    state.activeBasemap = key;

    document.querySelectorAll(".basemap-btn").forEach((btn) => {
      const isActive = btn.dataset.basemap === key;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  /* ========================================================================
     7. Choropleth Classification Engine (Supports field: אזורי צל וברזיות)
     ======================================================================== */
  function buildChoroplethScheme(layerRec, field) {
    const rawValues = layerRec.geojson.features.map((f) => f.properties?.[field]);
    const validNonNull = rawValues.filter(
      (v) => v !== null && v !== undefined && String(v).trim() !== ""
    );

    if (validNonNull.length === 0) {
      return null;
    }

    // Determine whether the field is predominantly numeric or categorical
    const numericValues = validNonNull
      .map((v) => Number(String(v).replace(/,/g, "")))
      .filter((n) => Number.isFinite(n));

    const isNumeric = numericValues.length >= validNonNull.length * 0.7 && numericValues.length > 0;
    const hasMissing = rawValues.length > validNonNull.length;

    if (isNumeric) {
      const sorted = numericValues.slice().sort((a, b) => a - b);
      const uniqueVals = Array.from(new Set(sorted));
      const ramp = NUMERIC_RAMPS[layerRec.semanticType] || NUMERIC_RAMPS.combined;
      const numClasses = Math.min(5, uniqueVals.length);

      // Build quantile-based breaks
      const breaks = [];
      for (let i = 0; i <= numClasses; i++) {
        const idx = Math.floor((i * (sorted.length - 1)) / numClasses);
        breaks.push(sorted[idx]);
      }

      // Ensure unique ascending break labels for clean legend display
      const classes = [];
      if (uniqueVals.length === 1) {
        classes.push({
          min: uniqueVals[0],
          max: uniqueVals[0],
          color: ramp[Math.floor(ramp.length / 2)],
          label: formatNumber(uniqueVals[0]),
        });
      } else {
        const min = sorted[0];
        const max = sorted[sorted.length - 1];
        const step = (max - min) / numClasses;
        for (let i = 0; i < numClasses; i++) {
          const cMin = i === 0 ? min : min + step * i;
          const cMax = i === numClasses - 1 ? max : min + step * (i + 1);
          const rampIdx =
            numClasses === 1
              ? 2
              : Math.round((i / (numClasses - 1)) * (ramp.length - 1));
          classes.push({
            min: cMin,
            max: cMax,
            color: ramp[rampIdx],
            label: `${formatNumber(cMin)} – ${formatNumber(cMax)}`,
          });
        }
      }

      return {
        type: "numeric",
        field,
        classes,
        hasMissing,
        getColor(val) {
          if (val === null || val === undefined || String(val).trim() === "") {
            return COLORS.noData;
          }
          const num = Number(String(val).replace(/,/g, ""));
          if (!Number.isFinite(num)) return COLORS.noData;
          for (let i = 0; i < classes.length; i++) {
            const cls = classes[i];
            if (i === classes.length - 1) {
              if (num >= cls.min) return cls.color;
            } else if (num >= cls.min && num < cls.max) {
              return cls.color;
            }
          }
          return classes[0].color;
        },
      };
    }

    // Categorical classification (smartly honors green for shade, blue for water!)
    const counts = new Map();
    for (const v of validNonNull) {
      const key = String(v).trim();
      counts.set(key, (counts.get(key) || 0) + 1);
    }

    const entries = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    const colorMap = new Map();
    let paletteIdx = 0;
    const usedSemanticShade = { count: 0 };
    const usedSemanticWater = { count: 0 };
    const shadeShades = ["#1b8a4b", "#22c55e", "#14532d", "#4ade80"];
    const waterShades = ["#0b63ce", "#3b82f6", "#1e3a8a", "#38bdf8"];

    const classes = entries.map(([label, count]) => {
      const cat = detectCategory(label);
      let color;
      if (cat === "shade") {
        color = shadeShades[usedSemanticShade.count % shadeShades.length];
        usedSemanticShade.count += 1;
      } else if (cat === "water") {
        color = waterShades[usedSemanticWater.count % waterShades.length];
        usedSemanticWater.count += 1;
      } else if (cat === "combined") {
        color = COLORS.combined;
      } else {
        color = CATEGORICAL_PALETTE[paletteIdx % CATEGORICAL_PALETTE.length];
        paletteIdx += 1;
      }
      colorMap.set(label, color);
      return { label, color, count };
    });

    return {
      type: "categorical",
      field,
      classes,
      hasMissing: hasMissing || counts.size > entries.length,
      getColor(val) {
        if (val === null || val === undefined || String(val).trim() === "") {
          return COLORS.noData;
        }
        return colorMap.get(String(val).trim()) || COLORS.noData;
      },
    };
  }

  /* ========================================================================
     8. Leaflet Layer Rendering, Styling & Popups
     ======================================================================== */
  function getFeatureColor(layerRec, feature) {
    if (layerRec.styleMode === "choropleth" && layerRec.choroplethScheme) {
      const val = feature?.properties?.[layerRec.choroplethScheme.field];
      return layerRec.choroplethScheme.getColor(val);
    }
    return layerRec.color;
  }

  function createPointMarker(layerRec, feature, latlng) {
    const color = getFeatureColor(layerRec, feature);
    const opacity = layerRec.opacity;

    // Determine icon per feature or layer (supports combined layers with mixed points!)
    let iconType = layerRec.semanticType;
    if (iconType === "combined" || iconType === "generic") {
      const propsText = Object.values(feature.properties || {}).join(" ");
      const featCat = detectCategory(propsText);
      if (featCat === "shade" || featCat === "water") {
        iconType = featCat;
      }
    }

    if (iconType === "shade" || iconType === "water") {
      const svg = getSemanticSvg(iconType, 14);
      const html = `<div class="marker-pin" style="background:${escapeHtml(color)};opacity:${opacity};">${svg}</div>`;
      return L.marker(latlng, {
        icon: L.divIcon({
          className: "custom-gis-marker",
          html,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          popupAnchor: [0, -14],
        }),
      });
    }

    return L.circleMarker(latlng, {
      radius: 7,
      fillColor: color,
      fillOpacity: Math.min(1, opacity * 0.9),
      color: "#ffffff",
      weight: 2,
      opacity,
    });
  }

  function buildPopupHtml(layerRec, feature, latlng) {
    const props = feature.properties || {};
    const title = getFeatureDisplayName(props);
    const headerColor = getFeatureColor(layerRec, feature);

    let distanceHtml = "";
    if (state.userLocation && latlng) {
      const dist = haversineMeters(
        state.userLocation.lat,
        state.userLocation.lng,
        latlng.lat,
        latlng.lng
      );
      distanceHtml = `
        <div class="popup-distance-bar">
          <span>&#9679;</span>
          <span>${escapeHtml(formatDistance(dist))} ${escapeHtml(t("distanceAway"))} · ${escapeHtml(formatWalkTime(dist))}</span>
        </div>
      `;
    }

    const entries = Object.entries(props).filter(
      ([k]) => k && k !== "__demoId"
    );

    let bodyHtml;
    if (entries.length === 0) {
      bodyHtml = `<div class="popup-empty">${escapeHtml(t("noAttributes"))}</div>`;
    } else {
      const rows = entries
        .map(([k, v]) => {
          const valStr =
            v === null || v === undefined || String(v).trim() === ""
              ? "—"
              : String(v);
          return `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(valStr)}</td></tr>`;
        })
        .join("");
      bodyHtml = `<div class="popup-table-wrap"><table class="popup-table">${rows}</table></div>`;
    }

    return `
      <div class="popup-card">
        <div class="popup-header" style="background:${escapeHtml(headerColor)};">
          <span class="popup-layer-name">${escapeHtml(layerRec.name)}</span>
          <span class="popup-title">${escapeHtml(title)}</span>
        </div>
        ${distanceHtml}
        ${bodyHtml}
      </div>
    `;
  }

  function buildLeafletGeoJsonLayer(layerRec) {
    return L.geoJSON(layerRec.geojson, {
      style: (feature) => {
        const gType = feature?.geometry?.type || "";
        const color = getFeatureColor(layerRec, feature);
        const isLine = gType.includes("Line");
        return {
          color: isLine ? color : "#1e293b",
          weight: isLine ? 4 : 1.5,
          opacity: isLine ? layerRec.opacity : Math.min(1, layerRec.opacity + 0.15),
          fillColor: color,
          fillOpacity: isLine ? 0 : layerRec.opacity * 0.68,
        };
      },
      pointToLayer: (feature, latlng) => createPointMarker(layerRec, feature, latlng),
      onEachFeature: (feature, layer) => {
        layer.on("click", (e) => {
          if (state.pickLocationMode) {
            L.DomEvent.stopPropagation(e);
            setUserLocation(e.latlng.lat, e.latlng.lng, null);
            setPickLocationMode(false);
            setTimeout(() => state.map.closePopup(), 0);
          }
        });

        layer.bindPopup(() => {
          const center = layer.getLatLng
            ? layer.getLatLng()
            : layer.getBounds
            ? layer.getBounds().getCenter()
            : null;
          return buildPopupHtml(layerRec, feature, center);
        });

        // Subtle hover feedback for polygons and lines
        const gType = feature?.geometry?.type || "";
        if (gType.includes("Polygon") || gType.includes("Line")) {
          layer.on("mouseover", () => {
            layer.setStyle({ weight: gType.includes("Line") ? 6 : 3 });
          });
          layer.on("mouseout", () => {
            if (layerRec.leafletLayer) {
              layerRec.leafletLayer.resetStyle(layer);
            }
          });
        }
      },
    });
  }

  /**
   * Rebuilds a layer's Leaflet representation when color, opacity, or choropleth changes.
   */
  function refreshLeafletLayer(layerRec) {
    if (layerRec.leafletLayer && state.map.hasLayer(layerRec.leafletLayer)) {
      state.map.removeLayer(layerRec.leafletLayer);
    }

    if (layerRec.styleMode === "choropleth" && layerRec.choroplethField) {
      layerRec.choroplethScheme = buildChoroplethScheme(layerRec, layerRec.choroplethField);
    } else {
      layerRec.choroplethScheme = null;
    }

    layerRec.leafletLayer = buildLeafletGeoJsonLayer(layerRec);
    if (layerRec.visible) {
      layerRec.leafletLayer.addTo(state.map);
      // Keep polygons underneath lines and points so shade/water markers stay clickable
      if (layerRec.geomType === "polygon" && typeof layerRec.leafletLayer.bringToBack === "function") {
        layerRec.leafletLayer.bringToBack();
      } else if (layerRec.geomType === "point" && typeof layerRec.leafletLayer.bringToFront === "function") {
        layerRec.leafletLayer.bringToFront();
      }
    }
  }

  function fitMapToLayer(layerRec) {
    if (!layerRec.leafletLayer) return;
    try {
      const bounds = layerRec.leafletLayer.getBounds();
      if (bounds && bounds.isValid()) {
        state.map.fitBounds(bounds, {
          padding: [42, 42],
          maxZoom: 17,
        });
      }
    } catch (err) {
      console.warn("Could not fit bounds for layer:", err);
    }
  }

  /**
   * Adds a validated GeoJSON FeatureCollection to the app state, map, UI, and legend.
   */
  function addGeoJsonLayer(name, geojson, options = {}) {
    const {
      isDemo = false,
      autoFit = true,
      explicitColor = null,
      explicitType = null,
      explicitOpacity = null,
      defaultChoroplethField = null,
    } = options;

    const features = (geojson.features || []).filter(
      (f) => f && f.geometry && Array.isArray(f.geometry.coordinates)
    );
    if (features.length === 0) {
      throw new Error(t("errNoFeatures", { name }));
    }

    const cleanGeoJson = { type: "FeatureCollection", features };
    const geomType = getGeometrySummaryType(features);
    const fields = getAttributeFields(features);
    const semanticType = explicitType || detectLayerSemanticType(name, features);
    const color = explicitColor || getDefaultColorForType(semanticType);
    const opacity = explicitOpacity ?? (geomType === "polygon" ? 0.65 : 0.95);

    // Pre-select the thesis field "אזורי צל וברזיות" if present
    const hasPreferredField = fields.includes(PREFERRED_CHOROPLETH_FIELD);
    const choroplethField = defaultChoroplethField
      ? fields.includes(defaultChoroplethField)
        ? defaultChoroplethField
        : null
      : hasPreferredField && geomType === "polygon"
      ? PREFERRED_CHOROPLETH_FIELD
      : null;

    const layerRec = {
      id: `layer_${++state.layerSeq}`,
      name,
      geojson: cleanGeoJson,
      featureCount: features.length,
      geomType,
      semanticType,
      fields,
      visible: true,
      color,
      opacity,
      isDemo,
      styleMode: choroplethField ? "choropleth" : "single",
      choroplethField: choroplethField || (hasPreferredField ? PREFERRED_CHOROPLETH_FIELD : fields[0] || ""),
      choroplethScheme: null,
      leafletLayer: null,
    };

    refreshLeafletLayer(layerRec);
    state.layers.unshift(layerRec);

    renderLayerList();
    renderLegend();
    updateNearestResults();

    if (autoFit) {
      fitMapToLayer(layerRec);
    }

    return layerRec;
  }

  /* ========================================================================
     9. GIS File Parsing & Validation (GeoJSON, Zipped Shapefile, CSV)
     ======================================================================== */
  function normalizeToFeatureCollection(obj) {
    if (!obj || typeof obj !== "object") return null;
    if (obj.type === "FeatureCollection" && Array.isArray(obj.features)) {
      return obj;
    }
    if (obj.type === "Feature" && obj.geometry) {
      return { type: "FeatureCollection", features: [obj] };
    }
    const validGeomTypes = [
      "Point", "MultiPoint", "LineString", "MultiLineString",
      "Polygon", "MultiPolygon", "GeometryCollection",
    ];
    if (validGeomTypes.includes(obj.type) && (obj.coordinates || obj.geometries)) {
      return {
        type: "FeatureCollection",
        features: [{ type: "Feature", properties: {}, geometry: obj }],
      };
    }
    return null;
  }

  function findCoordColumn(headers, aliases) {
    const normalized = headers.map((h) => ({
      raw: h,
      clean: String(h || "").trim().toLowerCase(),
    }));

    // Exact match first
    for (const alias of aliases) {
      const exact = normalized.find((h) => h.clean === alias);
      if (exact) return exact.raw;
    }

    // Substring match for descriptive names (e.g., "point_lat", "lon_deg")
    for (const alias of aliases) {
      if (alias.length <= 2) continue;
      const partial = normalized.find((h) => h.clean.includes(alias));
      if (partial) return partial.raw;
    }
    return null;
  }

  async function parseGeoJsonFile(file) {
    const text = await file.text();
    if (!text.trim()) {
      throw new Error(t("errEmptyFile", { name: file.name }));
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(t("errInvalidJson", { name: file.name }));
    }

    const fc = normalizeToFeatureCollection(parsed);
    if (!fc) {
      throw new Error(t("errInvalidGeoJson", { name: file.name }));
    }
    if (!fc.features.length) {
      throw new Error(t("errNoFeatures", { name: file.name }));
    }

    addGeoJsonLayer(getFileBaseName(file.name), fc, { autoFit: true });
    showToast(
      t("loadedSuccess", { name: file.name, count: fc.features.length }),
      "success"
    );
  }

  async function parseShapefileZip(file) {
    if (typeof window.shp !== "function") {
      throw new Error(t("errShpLibMissing"));
    }

    const buffer = await file.arrayBuffer();
    if (!buffer || buffer.byteLength === 0) {
      throw new Error(t("errEmptyFile", { name: file.name }));
    }

    let result;
    try {
      result = await window.shp(buffer);
    } catch (err) {
      console.error("Shapefile parsing error:", err);
      throw new Error(t("errInvalidZip", { name: file.name }));
    }

    const collections = Array.isArray(result) ? result : [result];
    let addedAny = false;
    let lastBounds = null;

    for (const item of collections) {
      const fc = normalizeToFeatureCollection(item);
      if (!fc || !fc.features.length) continue;

      const subName = item.fileName
        ? String(item.fileName).replace(/^.*[/\\]/, "")
        : getFileBaseName(file.name);

      const rec = addGeoJsonLayer(subName, fc, { autoFit: false });
      addedAny = true;

      if (rec.leafletLayer?.getBounds?.().isValid()) {
        lastBounds = lastBounds
          ? lastBounds.extend(rec.leafletLayer.getBounds())
          : rec.leafletLayer.getBounds();
      }

      showToast(
        t("loadedSuccess", { name: subName, count: rec.featureCount }),
        "success"
      );
    }

    if (!addedAny) {
      throw new Error(t("errNoFeatures", { name: file.name }));
    }

    if (lastBounds && lastBounds.isValid()) {
      state.map.fitBounds(lastBounds, { padding: [42, 42], maxZoom: 17 });
    }
  }

  async function parseCsvFile(file) {
    if (typeof window.Papa === "undefined") {
      throw new Error(t("errCsvLibMissing"));
    }

    const text = await file.text();
    if (!text.trim()) {
      throw new Error(t("errEmptyFile", { name: file.name }));
    }

    const parsed = await new Promise((resolve, reject) => {
      window.Papa.parse(text, {
        header: true,
        skipEmptyLines: "greedy",
        dynamicTyping: false,
        complete: (res) => resolve(res),
        error: (err) => reject(err),
      });
    }).catch((err) => {
      throw new Error(t("errCsvParse", { name: file.name, detail: err.message || err }));
    });

    const headers = parsed.meta?.fields || [];
    const latCol = findCoordColumn(headers, LAT_ALIASES);
    const lonCol = findCoordColumn(headers, LON_ALIASES);

    if (!latCol || !lonCol || latCol === lonCol) {
      throw new Error(t("errCsvNoCoords", { name: file.name }));
    }

    const features = [];
    let skipped = 0;
    let looksProjected = false;

    for (const row of parsed.data || []) {
      const rawLat = row[latCol];
      const rawLon = row[lonCol];
      const lat = parseFloat(String(rawLat ?? "").trim().replace(",", "."));
      const lon = parseFloat(String(rawLon ?? "").trim().replace(",", "."));

      if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
        skipped += 1;
        continue;
      }

      if (Math.abs(lat) > 90 || Math.abs(lon) > 180) {
        if (Math.abs(lat) > 1000 || Math.abs(lon) > 1000) {
          looksProjected = true;
        }
        skipped += 1;
        continue;
      }

      features.push({
        type: "Feature",
        properties: { ...row },
        geometry: {
          type: "Point",
          coordinates: [lon, lat],
        },
      });
    }

    if (features.length === 0) {
      if (looksProjected) {
        throw new Error(t("errCsvProjected", { name: file.name }));
      }
      throw new Error(t("errCsvNoValidRows", { name: file.name }));
    }

    const layerRec = addGeoJsonLayer(
      getFileBaseName(file.name),
      { type: "FeatureCollection", features },
      { autoFit: true }
    );

    if (skipped > 0) {
      showToast(
        t("loadedSkipped", {
          name: file.name,
          count: layerRec.featureCount,
          skipped,
        }),
        "warning",
        6500
      );
    } else {
      showToast(
        t("loadedSuccess", { name: file.name, count: layerRec.featureCount }),
        "success"
      );
    }
  }

  async function handleFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const statusEl = document.getElementById("uploadStatus");
    const statusText = document.getElementById("uploadStatusText");

    for (const file of files) {
      const ext = file.name.split(".").pop().toLowerCase();
      statusEl.hidden = false;
      statusText.textContent = `${t("loadingFile")} ${file.name}`;

      try {
        if (ext === "geojson" || ext === "json") {
          await parseGeoJsonFile(file);
        } else if (ext === "zip") {
          await parseShapefileZip(file);
        } else if (ext === "csv") {
          await parseCsvFile(file);
        } else {
          throw new Error(t("errUnsupportedType", { name: file.name }));
        }
      } catch (err) {
        console.error("File upload error:", err);
        showToast(err.message || String(err), "error", 7500);
      }
    }

    statusEl.hidden = true;
    document.getElementById("fileInput").value = "";
  }

  /* ========================================================================
     10. User Location & Nearest Shade / Fountain Analysis
     ======================================================================== */
  function setUserLocation(lat, lng, accuracy = null) {
    state.userLocation = { lat, lng, accuracy };
    state.userLayerGroup.clearLayers();

    if (accuracy && accuracy > 15) {
      L.circle([lat, lng], {
        radius: accuracy,
        color: "#e11d48",
        fillColor: "#e11d48",
        fillOpacity: 0.12,
        weight: 1.5,
      }).addTo(state.userLayerGroup);
    }

    const userMarker = L.marker([lat, lng], {
      icon: L.divIcon({
        className: "custom-gis-marker",
        html: `<div class="user-location-marker"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      }),
      zIndexOffset: 1000,
    }).addTo(state.userLayerGroup);

    userMarker.bindPopup(
      `<div class="popup-card"><div class="popup-header" style="background:#e11d48;"><span class="popup-title">${escapeHtml(t("legendUserLocation"))}</span></div><div class="popup-empty">${lat.toFixed(5)}, ${lng.toFixed(5)}</div></div>`
    );

    document.getElementById("clearLocationBtn").hidden = false;
    state.map.flyTo([lat, lng], Math.max(state.map.getZoom(), 15), {
      duration: 0.7,
    });

    updateNearestResults();
    renderLegend();
  }

  function clearUserLocation() {
    state.userLocation = null;
    state.userLayerGroup.clearLayers();
    document.getElementById("clearLocationBtn").hidden = true;
    document.getElementById("nearestResults").hidden = true;
    renderLegend();
  }

  function setPickLocationMode(enabled) {
    state.pickLocationMode = enabled;
    const btn = document.getElementById("pickLocationBtn");
    const banner = document.getElementById("pickModeBanner");
    const mapEl = document.getElementById("map");
    btn.setAttribute("aria-pressed", String(enabled));
    banner.hidden = !enabled;
    mapEl.classList.toggle("pick-cursor", enabled);
  }

  function findNearestFeature(category) {
    if (!state.userLocation) return null;
    let best = null;

    for (const layerRec of state.layers) {
      if (!layerRec.visible) continue;
      if (!layerRec.leafletLayer) continue;

      layerRec.leafletLayer.eachLayer((subLayer) => {
        const feature = subLayer.feature;
        if (!feature) return;

        // Classify individual feature or fallback to layer semantic type
        const propText = Object.values(feature.properties || {}).join(" ");
        const featCat = detectCategory(propText);
        const matches =
          featCat === category ||
          featCat === "combined" ||
          (featCat === "generic" &&
            (layerRec.semanticType === category ||
              layerRec.semanticType === "combined"));

        if (!matches) return;

        let latlng = null;
        if (typeof subLayer.getLatLng === "function") {
          latlng = subLayer.getLatLng();
        } else if (typeof subLayer.getBounds === "function") {
          latlng = subLayer.getBounds().getCenter();
        }
        if (!latlng) return;

        const dist = haversineMeters(
          state.userLocation.lat,
          state.userLocation.lng,
          latlng.lat,
          latlng.lng
        );

        if (!best || dist < best.distance) {
          best = {
            distance: dist,
            latlng,
            name: getFeatureDisplayName(feature.properties),
            layerRec,
            subLayer,
          };
        }
      });
    }

    return best;
  }

  function updateNearestResults() {
    const container = document.getElementById("nearestResults");
    if (!state.userLocation) {
      container.hidden = true;
      return;
    }

    container.hidden = false;
    container.innerHTML = "";

    const nearestShade = findNearestFeature("shade");
    const nearestWater = findNearestFeature("water");

    const appendCard = (category, item, labelKey, emptyKey) => {
      if (!item) {
        const empty = document.createElement("div");
        empty.className = "nearest-empty";
        empty.textContent = t(emptyKey);
        container.appendChild(empty);
        return;
      }

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `nearest-card ${category}`;
      btn.innerHTML = `
        <span class="nearest-icon ${category}">${getSemanticSvg(category, 16)}</span>
        <span class="nearest-info">
          <div class="nearest-label">${escapeHtml(t(labelKey))}</div>
          <div class="nearest-name">${escapeHtml(item.name)}</div>
          <div class="nearest-meta">${escapeHtml(formatDistance(item.distance))} · ${escapeHtml(formatWalkTime(item.distance))}</div>
        </span>
      `;
      btn.addEventListener("click", () => {
        state.map.flyTo(item.latlng, Math.max(state.map.getZoom(), 16), {
          duration: 0.65,
        });
        setTimeout(() => {
          if (item.subLayer?.openPopup) item.subLayer.openPopup();
        }, 350);
      });
      container.appendChild(btn);
    };

    appendCard("shade", nearestShade, "nearestShadeLabel", "noShadeVisible");
    appendCard("water", nearestWater, "nearestWaterLabel", "noWaterVisible");
  }

  function locateUser() {
    if (!navigator.geolocation) {
      showToast(t("errGeoNotSupported"), "warning");
      return;
    }

    setPickLocationMode(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation(
          pos.coords.latitude,
          pos.coords.longitude,
          pos.coords.accuracy
        );
        showToast(t("geoSuccess"), "success", 3800);
      },
      (err) => {
        console.warn("Geolocation error:", err);
        if (err.code === err.PERMISSION_DENIED) {
          showToast(t("errGeoDenied"), "warning", 6500);
        } else {
          showToast(t("errGeoUnavailable"), "warning", 5500);
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  /* ========================================================================
     11. Layer Management Panel & Dynamic Legend Rendering
     ======================================================================== */
  function getGeomLabel(geomType) {
    if (geomType === "polygon") return t("geomPolygon");
    if (geomType === "line") return t("geomLine");
    if (geomType === "mixed") return t("geomMixed");
    return t("geomPoint");
  }

  function renderLayerList() {
    const listEl = document.getElementById("layerList");
    const badgeEl = document.getElementById("layerCountBadge");
    const emptyEl = document.getElementById("emptyLayersMsg");
    const sampleNoticeEl = document.getElementById("sampleNotice");

    badgeEl.textContent = String(state.layers.length);
    listEl.innerHTML = "";

    const hasDemo = state.layers.some((l) => l.isDemo);
    sampleNoticeEl.hidden = !hasDemo;
    emptyEl.hidden = state.layers.length > 0;

    for (const layerRec of state.layers) {
      const card = document.createElement("div");
      card.className = `layer-card${layerRec.visible ? "" : " layer-hidden"}`;
      card.setAttribute("role", "listitem");

      const featWord =
        layerRec.featureCount === 1 ? t("featureWord") : t("featuresWord");

      const demoHtml = layerRec.isDemo
        ? `<span class="demo-pill">${escapeHtml(t("demoBadge"))}</span>`
        : "";

      const swatchBg =
        layerRec.styleMode === "choropleth"
          ? "linear-gradient(135deg, #e6f4ea 0%, #5bb9a8 50%, #0b4f8c 100%)"
          : layerRec.color;

      const fieldOptionsHtml = layerRec.fields
        .map((field) => {
          const selected =
            layerRec.styleMode === "choropleth" && layerRec.choroplethField === field
              ? "selected"
              : "";
          return `<option value="${escapeHtml(field)}" ${selected}>${escapeHtml(t("styleChoroplethPrefix"))}: ${escapeHtml(field)}</option>`;
        })
        .join("");

      const styleSelectorHtml =
        layerRec.fields.length > 0
          ? `
          <div class="choropleth-row">
            <label class="control-label" for="style_${layerRec.id}">${escapeHtml(t("styleLabel"))}</label>
            <select id="style_${layerRec.id}" class="choropleth-select">
              <option value="__single__" ${layerRec.styleMode === "single" ? "selected" : ""}>${escapeHtml(t("styleSingle"))}</option>
              ${fieldOptionsHtml}
            </select>
          </div>`
          : "";

      card.innerHTML = `
        <div class="layer-card-top">
          <input
            type="checkbox"
            class="layer-visibility-cb"
            id="vis_${layerRec.id}"
            ${layerRec.visible ? "checked" : ""}
            aria-label="${escapeHtml(layerRec.name)}"
          />
          <span
            class="layer-swatch-dot ${layerRec.geomType === "point" ? "point" : ""}"
            style="background:${swatchBg};"
          ></span>
          <div class="layer-meta">
            <div class="layer-name-row">
              <label class="layer-name" for="vis_${layerRec.id}">${escapeHtml(layerRec.name)}</label>
              ${demoHtml}
            </div>
            <div class="layer-sub">${escapeHtml(getGeomLabel(layerRec.geomType))} · ${layerRec.featureCount} ${escapeHtml(featWord)}</div>
          </div>
          <div class="layer-actions">
            <button type="button" class="layer-action-btn zoom-btn" title="${escapeHtml(t("zoomLayerTitle"))}" aria-label="${escapeHtml(t("zoomLayerTitle"))}">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                <line x1="11" y1="8" x2="11" y2="14" />
                <line x1="8" y1="11" x2="14" y2="11" />
              </svg>
            </button>
            <button type="button" class="layer-action-btn delete delete-btn" title="${escapeHtml(t("removeLayerTitle"))}" aria-label="${escapeHtml(t("removeLayerTitle"))}">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6M14 11v6" />
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
              </svg>
            </button>
          </div>
        </div>
        <div class="layer-controls">
          <div class="control-row">
            <div class="control-group">
              <label class="control-label" for="color_${layerRec.id}">${escapeHtml(t("colorLabel"))}</label>
              <input
                id="color_${layerRec.id}"
                class="color-input"
                type="color"
                value="${escapeHtml(layerRec.color)}"
              />
            </div>
            <div class="control-group grow">
              <label class="control-label" for="op_${layerRec.id}">${escapeHtml(t("opacityLabel"))}</label>
              <input
                id="op_${layerRec.id}"
                class="opacity-slider"
                type="range"
                min="0"
                max="100"
                value="${Math.round(layerRec.opacity * 100)}"
              />
              <span class="opacity-val">${Math.round(layerRec.opacity * 100)}%</span>
            </div>
          </div>
          ${styleSelectorHtml}
        </div>
      `;

      // Bind layer events
      card.querySelector(".layer-visibility-cb").addEventListener("change", (e) => {
        layerRec.visible = e.target.checked;
        if (layerRec.visible) {
          layerRec.leafletLayer.addTo(state.map);
          if (layerRec.geomType === "polygon" && typeof layerRec.leafletLayer.bringToBack === "function") {
            layerRec.leafletLayer.bringToBack();
          } else if (layerRec.geomType === "point" && typeof layerRec.leafletLayer.bringToFront === "function") {
            layerRec.leafletLayer.bringToFront();
          }
        } else {
          state.map.removeLayer(layerRec.leafletLayer);
        }
        card.classList.toggle("layer-hidden", !layerRec.visible);
        renderLegend();
        updateNearestResults();
      });

      card.querySelector(".zoom-btn").addEventListener("click", () => {
        if (!layerRec.visible) {
          layerRec.visible = true;
          layerRec.leafletLayer.addTo(state.map);
          if (layerRec.geomType === "polygon" && typeof layerRec.leafletLayer.bringToBack === "function") {
            layerRec.leafletLayer.bringToBack();
          } else if (layerRec.geomType === "point" && typeof layerRec.leafletLayer.bringToFront === "function") {
            layerRec.leafletLayer.bringToFront();
          }
          renderLayerList();
          renderLegend();
          updateNearestResults();
        }
        fitMapToLayer(layerRec);
      });

      card.querySelector(".delete-btn").addEventListener("click", () => {
        if (layerRec.leafletLayer && state.map.hasLayer(layerRec.leafletLayer)) {
          state.map.removeLayer(layerRec.leafletLayer);
        }
        state.layers = state.layers.filter((l) => l.id !== layerRec.id);
        renderLayerList();
        renderLegend();
        updateNearestResults();
      });

      card.querySelector(`#color_${layerRec.id}`).addEventListener("input", (e) => {
        layerRec.color = e.target.value;
        layerRec.styleMode = "single";
        const styleSel = card.querySelector(`#style_${layerRec.id}`);
        if (styleSel) styleSel.value = "__single__";
        card.querySelector(".layer-swatch-dot").style.background = layerRec.color;
        refreshLeafletLayer(layerRec);
        renderLegend();
      });

      card.querySelector(`#op_${layerRec.id}`).addEventListener("input", (e) => {
        const pct = Number(e.target.value);
        layerRec.opacity = pct / 100;
        card.querySelector(".opacity-val").textContent = `${pct}%`;
        refreshLeafletLayer(layerRec);
        renderLegend();
      });

      const styleSelect = card.querySelector(`#style_${layerRec.id}`);
      if (styleSelect) {
        styleSelect.addEventListener("change", (e) => {
          const val = e.target.value;
          if (val === "__single__") {
            layerRec.styleMode = "single";
          } else {
            layerRec.styleMode = "choropleth";
            layerRec.choroplethField = val;
          }
          refreshLeafletLayer(layerRec);
          card.querySelector(".layer-swatch-dot").style.background =
            layerRec.styleMode === "choropleth"
              ? "linear-gradient(135deg, #e6f4ea 0%, #5bb9a8 50%, #0b4f8c 100%)"
              : layerRec.color;
          renderLegend();
        });
      }

      listEl.appendChild(card);
    }
  }

  function renderLegend() {
    const content = document.getElementById("legendContent");
    content.innerHTML = "";

    const visibleLayers = state.layers.filter((l) => l.visible);

    if (state.userLocation) {
      const userRow = document.createElement("div");
      userRow.className = "legend-row";
      userRow.innerHTML = `
        <span class="legend-swatch-user"></span>
        <span class="legend-row-label">${escapeHtml(t("legendUserLocation"))}</span>
      `;
      content.appendChild(userRow);
    }

    if (visibleLayers.length === 0 && !state.userLocation) {
      const empty = document.createElement("div");
      empty.className = "legend-empty";
      empty.textContent = t("legendEmpty");
      content.appendChild(empty);
      return;
    }

    for (const layerRec of visibleLayers) {
      const group = document.createElement("div");
      group.className = "legend-item-group";

      // Choropleth legend entries
      if (layerRec.styleMode === "choropleth" && layerRec.choroplethScheme) {
        const scheme = layerRec.choroplethScheme;
        group.innerHTML = `
          <div class="legend-layer-title">${escapeHtml(layerRec.name)}</div>
          <div class="legend-field-subtitle">${escapeHtml(t("choroplethFieldLabel"))}: ${escapeHtml(scheme.field)}</div>
        `;

        for (const cls of scheme.classes) {
          const row = document.createElement("div");
          row.className = "legend-row";
          const swatchClass =
            layerRec.geomType === "point"
              ? "legend-swatch-circle"
              : layerRec.geomType === "line"
              ? "legend-swatch-line"
              : "legend-swatch-box";
          const labelDir = scheme.type === "numeric" ? ' dir="ltr"' : "";
          row.innerHTML = `
            <span class="${swatchClass}" style="background:${escapeHtml(cls.color)};opacity:${Math.max(0.25, layerRec.opacity)};"></span>
            <span class="legend-row-label"${labelDir}>${escapeHtml(cls.label)}</span>
          `;
          group.appendChild(row);
        }

        if (scheme.hasMissing) {
          const row = document.createElement("div");
          row.className = "legend-row";
          row.innerHTML = `
            <span class="legend-swatch-box" style="background:${COLORS.noData};opacity:${Math.max(0.25, layerRec.opacity)};"></span>
            <span class="legend-row-label">${escapeHtml(t("noDataLabel"))}</span>
          `;
          group.appendChild(row);
        }
      } else {
        // Single-color legend entry
        let swatchHtml;
        if (
          layerRec.geomType === "point" &&
          (layerRec.semanticType === "shade" || layerRec.semanticType === "water")
        ) {
          swatchHtml = `<span class="legend-swatch-svg" style="background:${escapeHtml(layerRec.color)};opacity:${Math.max(0.25, layerRec.opacity)};">${getSemanticSvg(layerRec.semanticType, 11)}</span>`;
        } else if (layerRec.geomType === "point") {
          swatchHtml = `<span class="legend-swatch-circle" style="background:${escapeHtml(layerRec.color)};opacity:${Math.max(0.25, layerRec.opacity)};"></span>`;
        } else if (layerRec.geomType === "line") {
          swatchHtml = `<span class="legend-swatch-line" style="background:${escapeHtml(layerRec.color)};opacity:${Math.max(0.25, layerRec.opacity)};"></span>`;
        } else {
          swatchHtml = `<span class="legend-swatch-box" style="background:${hexToRgba(layerRec.color, Math.max(0.25, layerRec.opacity * 0.72))};border-color:${escapeHtml(layerRec.color)};"></span>`;
        }

        group.innerHTML = `
          <div class="legend-row">
            ${swatchHtml}
            <span class="legend-row-label" title="${escapeHtml(layerRec.name)}">${escapeHtml(layerRec.name)}</span>
            <span class="legend-row-count">(${layerRec.featureCount})</span>
          </div>
        `;
      }

      content.appendChild(group);
    }
  }

  /* ========================================================================
     12. Illustrative Sample Layers for Rosh HaAyin (Clearly Badged DEMO)
         Allows immediate preview of shade (green), drinking stations (blue),
         and choropleth styling on field "אזורי צל וברזיות".
     ======================================================================== */
  function loadSampleData(showNotice = false) {
    const alreadyHasDemo = state.layers.some((l) => l.isDemo);
    if (alreadyHasDemo) {
      if (showNotice) showToast(t("sampleAlreadyLoaded"), "info", 3000);
      return;
    }

    // 1. Sample Zones Polygon Layer — showcases Choropleth by "אזורי צל וברזיות"
    const sampleZones = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {
            אזור: "מערב / שכונות ותיקות (דוגמה)",
            "אזורי צל וברזיות": 2,
            "מדד צורך חברתי": "גבוה",
            הערה: "אזור להמחשה בלבד – ניתן להחליף בקובץ GIS",
          },
          geometry: {
            type: "Polygon",
            coordinates: [[[34.938, 32.092], [34.950, 32.092], [34.950, 32.101], [34.938, 32.101], [34.938, 32.092]]],
          },
        },
        {
          type: "Feature",
          properties: {
            אזור: "מרכז העיר (דוגמה)",
            "אזורי צל וברזיות": 6,
            "מדד צורך חברתי": "בינוני",
            הערה: "אזור להמחשה בלבד – ניתן להחליף בקובץ GIS",
          },
          geometry: {
            type: "Polygon",
            coordinates: [[[34.950, 32.092], [34.962, 32.092], [34.962, 32.101], [34.950, 32.101], [34.950, 32.092]]],
          },
        },
        {
          type: "Feature",
          properties: {
            אזור: "דרום העיר (דוגמה)",
            "אזורי צל וברזיות": 4,
            "מדד צורך חברתי": "גבוה",
            הערה: "אזור להמחשה בלבד – ניתן להחליף בקובץ GIS",
          },
          geometry: {
            type: "Polygon",
            coordinates: [[[34.944, 32.085], [34.958, 32.085], [34.958, 32.092], [34.944, 32.092], [34.944, 32.085]]],
          },
        },
        {
          type: "Feature",
          properties: {
            אזור: "צפון-מזרח / פסגות (דוגמה)",
            "אזורי צל וברזיות": 9,
            "מדד צורך חברתי": "נמוך-בינוני",
            הערה: "אזור להמחשה בלבד – ניתן להחליף בקובץ GIS",
          },
          geometry: {
            type: "Polygon",
            coordinates: [[[34.958, 32.093], [34.972, 32.093], [34.972, 32.103], [34.958, 32.103], [34.958, 32.093]]],
          },
        },
        {
          type: "Feature",
          properties: {
            אזור: "צפון-מערב (דוגמה)",
            "אזורי צל וברזיות": 5,
            "מדד צורך חברתי": "בינוני",
            הערה: "אזור להמחשה בלבד – ניתן להחליף בקובץ GIS",
          },
          geometry: {
            type: "Polygon",
            coordinates: [[[34.941, 32.101], [34.958, 32.101], [34.958, 32.107], [34.941, 32.107], [34.941, 32.101]]],
          },
        },
      ],
    };

    // 2. Sample Shade Spots (Green)
    const sampleShade = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {
            שם: "פינת צל – פארק מרכזי (דוגמה)",
            סוג: "צל / עצי נוי",
            נגישות: "כן",
            "אזורי צל וברזיות": "אזור צל",
          },
          geometry: { type: "Point", coordinates: [34.9554, 32.0958] },
        },
        {
          type: "Feature",
          properties: {
            שם: "פרגולה קהילתית – מערב (דוגמה)",
            סוג: "פרגולה מוצלת",
            נגישות: "כן",
            "אזורי צל וברזיות": "אזור צל",
          },
          geometry: { type: "Point", coordinates: [34.9452, 32.0965] },
        },
        {
          type: "Feature",
          properties: {
            שם: "שדרת עצים – דרום (דוגמה)",
            סוג: "צל טבעי",
            נגישות: "חלקית",
            "אזורי צל וברזיות": "אזור צל",
          },
          geometry: { type: "Point", coordinates: [34.9518, 32.0888] },
        },
        {
          type: "Feature",
          properties: {
            שם: "סככת מנוחה – צפון-מזרח (דוגמה)",
            סוג: "סככה מוצלת",
            נגישות: "כן",
            "אזורי צל וברזיות": "אזור צל",
          },
          geometry: { type: "Point", coordinates: [34.9651, 32.0984] },
        },
        {
          type: "Feature",
          properties: {
            שם: "גינה מוצלת – צפון (דוגמה)",
            סוג: "צל / גינה",
            נגישות: "כן",
            "אזורי צל וברזיות": "אזור צל",
          },
          geometry: { type: "Point", coordinates: [34.9494, 32.1035] },
        },
      ],
    };

    // 3. Sample Drinking Stations / Refreshment Fountains (Blue)
    const sampleWater = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {
            שם: "ברזייה נגישה – כיכר מרכזית (דוגמה)",
            סוג: "ברזיית שתייה",
            "מים קרים": "כן",
            נגישות: "כן",
            "אזורי צל וברזיות": "ברזייה",
          },
          geometry: { type: "Point", coordinates: [34.9569, 32.0947] },
        },
        {
          type: "Feature",
          properties: {
            שם: "ברזייה – שכונה מערבית (דוגמה)",
            סוג: "ברזיית שתייה",
            "מים קרים": "לא",
            נגישות: "כן",
            "אזורי צל וברזיות": "ברזייה",
          },
          geometry: { type: "Point", coordinates: [34.9438, 32.0942] },
        },
        {
          type: "Feature",
          properties: {
            שם: "תחנת ריענון – דרום (דוגמה)",
            סוג: "ברזיית שתייה",
            "מים קרים": "כן",
            נגישות: "כן",
            "אזורי צל וברזיות": "ברזייה",
          },
          geometry: { type: "Point", coordinates: [34.9532, 32.0897] },
        },
        {
          type: "Feature",
          properties: {
            שם: "ברזייה – פארק צפון-מזרח (דוגמה)",
            סוג: "ברזיית שתייה",
            "מים קרים": "כן",
            נגישות: "כן",
            "אזורי צל וברזיות": "ברזייה",
          },
          geometry: { type: "Point", coordinates: [34.9636, 32.0968] },
        },
      ],
    };

    // Add bottom-to-top so points always render cleanly above polygons
    addGeoJsonLayer("אזורי צל וברזיות (דוגמה)", sampleZones, {
      isDemo: true,
      autoFit: false,
      explicitType: "combined",
      explicitColor: COLORS.combined,
      explicitOpacity: 0.55,
      defaultChoroplethField: PREFERRED_CHOROPLETH_FIELD,
    });
    addGeoJsonLayer("Drinking Stations (ברזיות)", sampleWater, {
      isDemo: true,
      autoFit: false,
      explicitType: "water",
      explicitColor: COLORS.water,
      explicitOpacity: 0.96,
    });
    addGeoJsonLayer("Shade Spots (צל)", sampleShade, {
      isDemo: true,
      autoFit: false,
      explicitType: "shade",
      explicitColor: COLORS.shade,
      explicitOpacity: 0.96,
    });

    if (showNotice) {
      showToast(t("sampleLoadedMsg"), "info", 3200);
    }
  }

  /* ========================================================================
     13. Language Switching (English LTR <-> Hebrew RTL)
     ======================================================================== */
  function applyLanguage(lang) {
    state.lang = lang === "he" ? "he" : "en";
    const isRtl = state.lang === "he";

    document.documentElement.lang = state.lang;
    document.documentElement.dir = isRtl ? "rtl" : "ltr";
    document.title = t("appTitle");

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.dataset.i18n;
      el.textContent = t(key);
    });

    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      el.title = t(el.dataset.i18nTitle);
    });

    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      el.setAttribute("aria-label", t(el.dataset.i18nAria));
    });

    document.getElementById("langToggleLabel").textContent = t("langSwitchTo");

    renderLayerList();
    renderLegend();
    updateNearestResults();

    // Keep zoom controls opposite the floating basemap switcher in both LTR and RTL
    if (state.map?.zoomControl) {
      state.map.zoomControl.setPosition(isRtl ? "topright" : "topleft");
    }

    // Let Leaflet recalculate viewport dimensions smoothly after RTL mirroring
    setTimeout(() => state.map.invalidateSize(), 220);
  }

  /* ========================================================================
     14. Event Wiring
     ======================================================================== */
  function bindEvents() {
    // Language toggle
    document.getElementById("langToggleBtn").addEventListener("click", () => {
      applyLanguage(state.lang === "en" ? "he" : "en");
    });

    // Recenter map on Rosh HaAyin
    document.getElementById("recenterBtn").addEventListener("click", () => {
      state.map.flyTo(ROSH_HAAYIN_CENTER, ROSH_HAAYIN_ZOOM, { duration: 0.7 });
    });

    // Sidebar collapse / drawer toggle
    const controlPanel = document.getElementById("controlPanel");
    const sidebarToggleBtn = document.getElementById("sidebarToggleBtn");
    sidebarToggleBtn.addEventListener("click", () => {
      const collapsed = controlPanel.classList.toggle("collapsed");
      sidebarToggleBtn.setAttribute("aria-expanded", String(!collapsed));
      setTimeout(() => state.map.invalidateSize(), 240);
    });

    // Legend collapse toggle
    const mapLegend = document.getElementById("mapLegend");
    const legendToggleBtn = document.getElementById("legendToggleBtn");
    legendToggleBtn.addEventListener("click", () => {
      const collapsed = mapLegend.classList.toggle("collapsed");
      legendToggleBtn.setAttribute("aria-expanded", String(!collapsed));
    });

    // Basemap switcher buttons
    document.querySelectorAll(".basemap-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchBasemap(btn.dataset.basemap));
    });

    // Location buttons
    document.getElementById("locateBtn").addEventListener("click", locateUser);
    document.getElementById("pickLocationBtn").addEventListener("click", () => {
      setPickLocationMode(!state.pickLocationMode);
    });
    document.getElementById("cancelPickBtn").addEventListener("click", () => {
      setPickLocationMode(false);
    });
    document.getElementById("clearLocationBtn").addEventListener("click", clearUserLocation);

    // Load sample data button
    document.getElementById("loadSampleBtn").addEventListener("click", () => {
      loadSampleData(true);
    });

    // File input & dropzone
    const dropZone = document.getElementById("dropZone");
    const fileInput = document.getElementById("fileInput");

    dropZone.addEventListener("click", () => fileInput.click());
    dropZone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fileInput.click();
      }
    });

    fileInput.addEventListener("change", (e) => handleFiles(e.target.files));

    // Sidebar dropzone drag handlers
    ["dragenter", "dragover"].forEach((evtName) => {
      dropZone.addEventListener(evtName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.add("drag-over");
      });
    });
    ["dragleave", "drop"].forEach((evtName) => {
      dropZone.addEventListener(evtName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.remove("drag-over");
      });
    });
    dropZone.addEventListener("drop", (e) => {
      handleFiles(e.dataTransfer?.files);
    });

    // Full-map / window drag & drop overlay
    const dragOverlay = document.getElementById("mapDragOverlay");
    window.addEventListener("dragenter", (e) => {
      if (e.dataTransfer?.types?.includes("Files")) {
        state.dragCounter += 1;
        dragOverlay.hidden = false;
      }
    });
    window.addEventListener("dragover", (e) => {
      if (e.dataTransfer?.types?.includes("Files")) {
        e.preventDefault();
      }
    });
    window.addEventListener("dragleave", () => {
      state.dragCounter = Math.max(0, state.dragCounter - 1);
      if (state.dragCounter === 0) {
        dragOverlay.hidden = true;
      }
    });
    window.addEventListener("drop", (e) => {
      if (e.dataTransfer?.files?.length) {
        e.preventDefault();
        state.dragCounter = 0;
        dragOverlay.hidden = true;
        handleFiles(e.dataTransfer.files);
      }
    });

    // Collapse sidebar cleanly by default on very narrow phones
    if (window.innerWidth <= 600) {
      controlPanel.classList.add("collapsed");
      sidebarToggleBtn.setAttribute("aria-expanded", "false");
    }
  }

  /* ========================================================================
     15. Bootstrap
     ======================================================================== */
  document.addEventListener("DOMContentLoaded", () => {
    initMap();
    bindEvents();
    applyLanguage("en");
    loadSampleData(false);
  });
})();
