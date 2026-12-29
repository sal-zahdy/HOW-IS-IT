// The walk-through inside the faculty: 360° photos ("scenes") joined by arrows.
//
// To add a real photo:
//   1. Take a 360° photo (equirectangular, 2:1, e.g. 6080x3040) standing in the middle of the spot.
//   2. Save it as public/tour/<scene-id>.jpg and point `panorama` at it. Remove `sample: true`.
//   3. Open the scene, look at the door / arrow / spot, and read the yaw and pitch from the
//      "Where am I looking?" readout (add ?debug=1 to the URL). Paste them below.
//
// Yaw is left/right in degrees: 0 is the middle of the photo, positive turns right.
// Pitch is up/down in degrees: 0 is the horizon, negative looks down.
//
// `spots` point at places in the database by their exact name, so a click opens that
// place's reviews. If a name has no match, the spot still shows but says it isn't rated yet.

export type TourLink = {
  /** Scene to walk to. */
  to: string;
  yaw: number;
  pitch?: number;
};

export type TourSpot = {
  /** Exact `places.name` in the database. */
  placeName: string;
  yaw: number;
  pitch: number;
};

export type TourScene = {
  id: string;
  name: string;
  building: string;
  floor: number;
  panorama: string;
  /** Marks generated placeholder pictures, so the app can say they are not real photos. */
  sample?: boolean;
  links: TourLink[];
  spots: TourSpot[];
};

export const TOUR_START = "entrance";

export const TOUR: TourScene[] = [
  {
    id: "entrance",
    name: "Entrance",
    building: "Architecture building",
    floor: 0,
    panorama: "/tour/sample/entrance.jpg",
    sample: true,
    links: [{ to: "corridor-1", yaw: 0, pitch: -12 }],
    spots: [],
  },
  {
    id: "corridor-1",
    name: "Ground floor corridor",
    building: "Architecture building",
    floor: 0,
    panorama: "/tour/sample/corridor-1.jpg",
    sample: true,
    links: [
      { to: "corridor-2", yaw: 0, pitch: -12 },
      { to: "entrance", yaw: 180, pitch: -12 },
    ],
    spots: [
      { placeName: "Main ground floor bathroom", yaw: -24.6, pitch: -6.6 },
      { placeName: "Hall 1", yaw: 11.9, pitch: -3.3 },
    ],
  },
  {
    id: "corridor-2",
    name: "End of the corridor",
    building: "Architecture building",
    floor: 0,
    panorama: "/tour/sample/corridor-2.jpg",
    sample: true,
    links: [
      { to: "cafeteria", yaw: -29.7, pitch: -12 },
      { to: "corridor-1", yaw: 180, pitch: -12 },
    ],
    spots: [{ placeName: "Labs study corner", yaw: 28.1, pitch: -2.9 }],
  },
  {
    id: "cafeteria",
    name: "Cafeteria",
    building: "Architecture building",
    floor: 0,
    panorama: "/tour/sample/cafeteria.jpg",
    sample: true,
    links: [{ to: "corridor-2", yaw: 180, pitch: -12 }],
    spots: [{ placeName: "Main cafeteria", yaw: 0, pitch: -7.6 }],
  },
];

/** The scene where a place can be seen, and the direction to face it. */
export function sceneForPlace(placeName: string): { scene: TourScene; spot: TourSpot } | null {
  for (const scene of TOUR) {
    const spot = scene.spots.find((s) => s.placeName === placeName);
    if (spot) return { scene, spot };
  }
  return null;
}
