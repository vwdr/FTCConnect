"use client";

import { useEffect, useRef, useState } from "react";

const DEFAULT_CENTER = [39.8283, -98.5795];

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");

const isUrl = (value) => /^https?:\/\//i.test(value);
const looksLikeDomain = (value) =>
  /\.[a-z]{2,}/i.test(value) && !/\s/.test(value) && !/^@/.test(value);
const normalizeUrl = (value) => {
  const candidate = isUrl(value)
    ? value
    : looksLikeDomain(value)
      ? "https://" + value
      : null;
  if (!candidate) return null;

  try {
    const url = new URL(candidate);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
};
const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const isPhoneLike = (value) => /[0-9]/.test(value) && /^[+()0-9\s.-]+$/.test(value);
const detectContactLabel = (value) => {
  const lower = value.toLowerCase();
  if (lower.includes("discord")) return "Discord";
  if (lower.includes("slack")) return "Slack";
  if (lower.includes("twitter") || lower.includes("x.com")) return "Twitter/X";
  if (lower.includes("instagram") || lower.includes("insta")) return "Instagram";
  if (lower.includes("facebook") || lower.includes("fb.com")) return "Facebook";
  if (lower.includes("github")) return "GitHub";
  if (lower.includes("linkedin")) return "LinkedIn";
  if (lower.includes("telegram") || lower.includes("t.me")) return "Telegram";
  if (lower.includes("whatsapp")) return "WhatsApp";
  if (lower.includes("snapchat")) return "Snapchat";
  return null;
};

export default function TeamMap({ teams = [], userLocation, userRadiusMiles = 15 }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(new globalThis.Map());
  const userMarkerRef = useRef(null);
  const iconRef = useRef(null);
  const accentRef = useRef("#e10600");
  const leafletRef = useRef(null);
  const hasFitRef = useRef(false);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) {
      return undefined;
    }

    let handleResize = null;
    let cancelled = false;

    const initMap = async () => {
      const leafletModule = await import("leaflet");
      if (cancelled || !mapContainerRef.current) {
        return;
      }

      const L = leafletModule.default ?? leafletModule;
      leafletRef.current = L;

      const map = L.map(mapContainerRef.current, { zoomControl: false }).setView(
        DEFAULT_CENTER,
        4
      );
      L.control.zoom({ position: "bottomright" }).addTo(map);
      // Esri's dark gray canvas needs no API key (CARTO's dark_all now does).
      const esri = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas";
      L.tileLayer(`${esri}/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`, {
        maxZoom: 16,
        attribution: "Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors",
      }).addTo(map);
      L.tileLayer(`${esri}/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}`, {
        maxZoom: 16,
      }).addTo(map);

      const accent =
        getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() ||
        "#e10600";
      accentRef.current = accent;

      iconRef.current = L.divIcon({
        className: "team-marker",
        html: "<span class=\"team-marker-pin\"></span>",
        iconSize: [30, 30],
        iconAnchor: [15, 30],
        popupAnchor: [0, -26],
      });

      mapRef.current = map;
      setMapReady(true);

      handleResize = () => {
        map.invalidateSize({ animate: false });
      };

      window.addEventListener("resize", handleResize);
      window.setTimeout(handleResize, 0);
    };

    initMap();

    return () => {
      cancelled = true;
      if (handleResize) {
        window.removeEventListener("resize", handleResize);
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const icon = iconRef.current;
    const L = leafletRef.current;
    if (!map || !icon || !L) {
      return;
    }

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    teams.forEach((team) => {
      if (!Number.isFinite(team.lat) || !Number.isFinite(team.lng)) {
        return;
      }

      if (team.kind === "region") {
        const marker = L.circleMarker([team.lat, team.lng], {
          radius: Math.min(20, 8 + Math.log2(Math.max(1, team.count)) * 2),
          color: accentRef.current,
          fillColor: accentRef.current,
          fillOpacity: 0.55,
          weight: 2,
        }).addTo(map);
        const label = escapeHtml(team.label || team.country || "Region");
        const precision = escapeHtml(team.precision || "regional");
        const count = Number(team.count) || 0;
        const href = typeof team.href === "string" && team.href.startsWith("/")
          ? escapeHtml(team.href)
          : "/teams";
        marker.bindPopup(
          `<div style="font-family: 'Space Grotesk', sans-serif; min-width: 190px;">
            <strong style="display:block; margin-bottom:5px;">${label}</strong>
            <span style="display:block; margin-bottom:6px;">${count.toLocaleString()} team records</span>
            <small style="display:block; color:#b2b6bf; margin-bottom:8px;">Approximate ${precision} center; not an exact team address.</small>
            <a href="${href}" style="color:${accentRef.current}; font-weight:600;">Browse teams in this region</a>
          </div>`
        );
        markersRef.current.set(team.id, marker);
        return;
      }

      const marker = L.marker([team.lat, team.lng], { icon }).addTo(map);
      const name = escapeHtml(team.name || "FTC team");
      const number = escapeHtml(team.teamNumber || "");
      const location = escapeHtml(team.location || "");
      const href = typeof team.href === "string" && team.href.startsWith("/")
        ? escapeHtml(team.href)
        : "/teams";
      const website = normalizeUrl(String(team.website || ""));
      const websiteMarkup = website
        ? `<a href="${escapeHtml(website)}" target="_blank" rel="noopener noreferrer" style="color:${accentRef.current}; font-weight:600;">Team website ↗</a>`
        : "";
      marker.bindPopup(
        `<div style="font-family: 'Space Grotesk', sans-serif; min-width: 190px;">
          <strong style="display:block; margin-bottom:4px;">${name}${number ? " #" + number : ""}</strong>
          <span style="display:block; color:#b2b6bf; margin-bottom:7px;">${location}</span>
          <a href="${href}" style="color:${accentRef.current}; font-weight:600;">View team profile</a>
          ${websiteMarkup}
        </div>`
      );
      markersRef.current.set(team.id, marker);
    });

    // Zoom to the teams the first time they load, unless the user has located themselves.
    if (!hasFitRef.current && !userLocation && markersRef.current.size) {
      const bounds = L.latLngBounds(
        Array.from(markersRef.current.values(), (marker) => marker.getLatLng())
      );
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 11 });
      hasFitRef.current = true;
    }
  }, [teams, mapReady, userLocation]);

  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !userLocation || !L) {
      return;
    }

    if (!userMarkerRef.current) {
      const accent =
        getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() ||
        "#e10600";
      userMarkerRef.current = L.circleMarker(userLocation, {
        radius: 7,
        color: accent,
        fillColor: accent,
        fillOpacity: 0.9,
      }).addTo(map);
    } else {
      userMarkerRef.current.setLatLng(userLocation);
    }

    const metersPerPixelAtEquator = 156543.03392;
    const metersPerPixel = metersPerPixelAtEquator * Math.cos((userLocation[0] * Math.PI) / 180);
    const targetPixels = Math.max(map.getSize().x, map.getSize().y) * 0.55;
    const radiusMeters = userRadiusMiles * 1609.34;
    const zoomForRadius = Math.log2((metersPerPixel * targetPixels) / radiusMeters);
    const targetZoom = Math.min(15, Math.max(11, Math.round(zoomForRadius)));
    map.whenReady(() => {
      map.setView(userLocation, targetZoom);
    });
  }, [userLocation]);

  return <div className="map-canvas" ref={mapContainerRef} />;
}
