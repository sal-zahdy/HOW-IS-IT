"use client";

import { useEffect, useRef, useState } from "react";
import { Viewer, type ViewerConfig } from "@photo-sphere-viewer/core";
import { MarkersPlugin, type MarkerConfig } from "@photo-sphere-viewer/markers-plugin";
import { VirtualTourPlugin, type VirtualTourNode } from "@photo-sphere-viewer/virtual-tour-plugin";
import "@photo-sphere-viewer/core/index.css";
import "@photo-sphere-viewer/markers-plugin/index.css";
import "@photo-sphere-viewer/virtual-tour-plugin/index.css";
import { TOUR, TOUR_START, sceneForPlace, type TourScene } from "@/lib/tour";
import { categoryInfo, scoreColor, type Place } from "@/lib/types";

const deg = (d: number) => `${d}deg`;

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function spotMarkers(scene: TourScene, places: Place[]): MarkerConfig[] {
  return scene.spots.map((spot, i) => {
    const place = places.find((p) => p.name === spot.placeName);
    const icon = place ? categoryInfo(place.category).icon : "📍";
    const score = place?.stats?.avg_overall;
    const count = place?.stats?.rating_count ?? 0;
    const rating = score != null ? `★ ${score} · ${count}` : "No ratings yet";
    return {
      id: `spot-${i}`,
      position: { yaw: deg(spot.yaw), pitch: deg(spot.pitch) },
      html: `<button class="tour-spot" style="--dot:${scoreColor(place?.stats ?? null)}">
        <span class="tour-spot-icon">${icon}</span>
        <span><span class="tour-spot-name">${escapeHtml(spot.placeName)}</span>
        <span class="tour-spot-rating">${rating} · tap to review</span></span>
      </button>`,
      anchor: "center center",
      data: { placeName: spot.placeName },
    };
  });
}

export default function Tour({
  places,
  startPlaceName,
  onOpenPlace,
  onClose,
}: {
  places: Place[];
  /** Open the walk-through where this place can be seen, facing it. */
  startPlaceName?: string | null;
  onOpenPlace: (placeName: string) => void;
  onClose: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Viewer | null>(null);
  const placesRef = useRef(places);
  const openRef = useRef(onOpenPlace);
  const [sceneId, setSceneId] = useState<string>(TOUR_START);
  const [debug, setDebug] = useState<string | null>(null);

  placesRef.current = places;
  openRef.current = onOpenPlace;

  useEffect(() => {
    if (!container.current) return;
    const start = startPlaceName ? sceneForPlace(startPlaceName) : null;
    const startScene = start?.scene ?? TOUR.find((s) => s.id === TOUR_START)!;
    const showDebug = new URLSearchParams(window.location.search).has("debug");

    const nodes: VirtualTourNode[] = TOUR.map((scene) => ({
      id: scene.id,
      panorama: scene.panorama,
      name: scene.name,
      links: scene.links.map((l) => ({
        nodeId: l.to,
        position: { yaw: deg(l.yaw), pitch: deg(l.pitch ?? -12) },
      })),
    }));

    const config: ViewerConfig = {
      container: container.current,
      defaultYaw: start ? deg(start.spot.yaw) : 0,
      defaultPitch: start ? deg(start.spot.pitch) : 0,
      defaultZoomLvl: 0,
      touchmoveTwoFingers: false,
      mousewheelCtrlKey: false,
      navbar: ["zoom", "fullscreen"],
      plugins: [
        MarkersPlugin,
        [
          VirtualTourPlugin,
          {
            positionMode: "manual",
            renderMode: "3d",
            nodes,
            startNodeId: startScene.id,
            preload: true,
            transitionOptions: { showLoader: true, speed: "20rpm", effect: "fade", rotation: true },
          },
        ],
      ],
    };
    const viewer = new Viewer(config);
    viewerRef.current = viewer;
    const markers = viewer.getPlugin<MarkersPlugin>(MarkersPlugin);
    const tour = viewer.getPlugin<VirtualTourPlugin>(VirtualTourPlugin);

    tour.addEventListener("node-changed", ({ node }) => {
      setSceneId(node.id);
      const scene = TOUR.find((s) => s.id === node.id);
      if (scene) markers.setMarkers(spotMarkers(scene, placesRef.current));
    });
    markers.addEventListener("select-marker", ({ marker }) => {
      const name = marker.config.data?.placeName;
      if (name) openRef.current(name);
    });
    if (showDebug) {
      viewer.addEventListener("click", ({ data }) => {
        const y = ((data.yaw * 180) / Math.PI + 540) % 360 - 180;
        setDebug(`yaw ${y.toFixed(1)}, pitch ${((data.pitch * 180) / Math.PI).toFixed(1)}`);
      });
    }

    return () => {
      viewer.destroy();
      viewerRef.current = null;
    };
    // The viewer is created once; later place changes only refresh the markers below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refresh ratings on the markers after someone leaves a review.
  useEffect(() => {
    const viewer = viewerRef.current;
    const scene = TOUR.find((s) => s.id === sceneId);
    if (!viewer || !scene) return;
    viewer.getPlugin<MarkersPlugin>(MarkersPlugin).setMarkers(spotMarkers(scene, places));
  }, [places, sceneId]);

  const scene = TOUR.find((s) => s.id === sceneId);

  return (
    <div className="fixed inset-0 z-[1500] bg-black">
      <div ref={container} className="h-full w-full" />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-2 p-3">
        <div className="pointer-events-auto flex items-center justify-between gap-2 rounded-xl bg-white/95 px-3 py-2 shadow">
          <div className="min-w-0">
            <p className="truncate text-xs uppercase tracking-wide text-gray-500">
              {scene?.building} · floor {scene?.floor}
            </p>
            <h2 className="truncate text-base font-semibold">{scene?.name}</h2>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 rounded-lg bg-teal-700 px-3 py-1.5 text-sm font-medium text-white"
          >
            Back to map
          </button>
        </div>
        {scene?.sample && (
          <p className="pointer-events-auto self-start rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-medium text-amber-900 shadow">
            Sample pictures. Real 360° photos of the faculty are coming.
          </p>
        )}
        <p className="self-start rounded-lg bg-black/60 px-3 py-1.5 text-xs text-white">
          Drag to look around. Tap the arrows on the floor to walk, and tap a spot to see or leave reviews.
        </p>
        {debug && (
          <p className="pointer-events-auto self-start rounded bg-black/80 px-2 py-1 font-mono text-xs text-green-300">
            {debug}
          </p>
        )}
      </div>
    </div>
  );
}
