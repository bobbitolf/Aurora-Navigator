import Colors from "@/constants/colors";
import type { TravelStyle } from "@/lib/types";

export type AmenityKey = "hookups" | "electric" | "water" | "dump" | "wifi" | "cell" | "pets" | "showers" | "toilets" | "store" | "laundry" | "firewood" | "playground" | "fishing" | "hiking" | "bearbox";

export interface Amenity {
  key: AmenityKey;
  label: string;
  icon: string;
}

export const AMENITY_LIST: Amenity[] = [
  { key: "hookups", label: "Full Hookups", icon: "flash-outline" },
  { key: "electric", label: "Electric", icon: "battery-charging-outline" },
  { key: "water", label: "Water", icon: "water-outline" },
  { key: "dump", label: "Dump Station", icon: "trash-outline" },
  { key: "wifi", label: "WiFi", icon: "wifi-outline" },
  { key: "cell", label: "Cell Service", icon: "phone-portrait-outline" },
  { key: "pets", label: "Pet Friendly", icon: "paw-outline" },
  { key: "showers", label: "Showers", icon: "rainy-outline" },
  { key: "toilets", label: "Restrooms", icon: "home-outline" },
  { key: "store", label: "Camp Store", icon: "storefront-outline" },
  { key: "laundry", label: "Laundry", icon: "shirt-outline" },
  { key: "firewood", label: "Firewood", icon: "bonfire-outline" },
  { key: "playground", label: "Playground", icon: "happy-outline" },
  { key: "fishing", label: "Fishing", icon: "fish-outline" },
  { key: "hiking", label: "Hiking Trails", icon: "walk-outline" },
  { key: "bearbox", label: "Bear Boxes", icon: "shield-outline" },
];

export type ParkType = "national_park" | "state_park" | "national_wildlife" | "state_rec" | "private";

export type AvailabilityStatus = "available" | "limited" | "full" | "seasonal";

export interface CampgroundReview {
  author: string;
  rating: number;
  text: string;
  date: string;
}

export interface Campground {
  id: string;
  name: string;
  parkId: string;
  location: string;
  description: string;
  lat: number;
  lng: number;
  nearestHighway: string;
  mileMarker: number;
  parkType: ParkType;
  sites: number;
  rvMaxLength: number;
  pricePerNight: number;
  seasonOpen: string;
  seasonClose: string;
  amenities: AmenityKey[];
  availability: AvailabilityStatus;
  availableSites: number;
  rating: number;
  reviewCount: number;
  reviews: CampgroundReview[];
  reservable: boolean;
  reservationUrl: string;
  elevation: number;
  scenicRating: number;
  bestFor: TravelStyle[];
  highlights: string[];
}

export interface Park {
  id: string;
  name: string;
  type: ParkType;
  description: string;
  location: string;
  nearestHighway: string;
  accentColor: string;
  icon: string;
  campgrounds: string[];
}

const PARK_TYPE_LABELS: Record<ParkType, string> = {
  national_park: "National Park",
  state_park: "State Park",
  national_wildlife: "Nat'l Wildlife Refuge",
  state_rec: "State Rec Site",
  private: "Private",
};

export function getParkTypeLabel(type: ParkType): string {
  return PARK_TYPE_LABELS[type];
}

export const PARKS: Park[] = [
  {
    id: "denali-np",
    name: "Denali National Park",
    type: "national_park",
    description: "Six million acres of wild Alaska centered on North America's tallest peak. Home to grizzlies, wolves, caribou, and Dall sheep.",
    location: "Interior Alaska",
    nearestHighway: "Parks Highway (AK-3)",
    accentColor: Colors.auroraGreen,
    icon: "snow-outline",
    campgrounds: ["riley-creek", "savage-river", "teklanika"],
  },
  {
    id: "kenai-fjords",
    name: "Kenai Fjords National Park",
    type: "national_park",
    description: "Where glaciers meet the sea. Watch calving tidewater glaciers, spot orcas, humpback whales, and puffins on boat tours from Seward.",
    location: "Kenai Peninsula",
    nearestHighway: "Seward Highway (AK-1/9)",
    accentColor: Colors.auroraBlue,
    icon: "water-outline",
    campgrounds: ["exit-glacier"],
  },
  {
    id: "chugach-sp",
    name: "Chugach State Park",
    type: "state_park",
    description: "Half a million acres of wilderness just minutes from Anchorage. Alpine meadows, glaciers, and over 200 miles of trails.",
    location: "Near Anchorage",
    nearestHighway: "Glenn Highway / Seward Highway",
    accentColor: Colors.auroraPurple,
    icon: "leaf-outline",
    campgrounds: ["eklutna-lake", "bird-creek"],
  },
  {
    id: "matanuska",
    name: "Matanuska Glacier Area",
    type: "state_rec",
    description: "Alaska's most accessible glacier — a 27-mile-long river of ice in the Chugach Mountains with guided tours and ice climbing.",
    location: "Glenn Highway",
    nearestHighway: "Glenn Highway (AK-1)",
    accentColor: Colors.auroraBlue,
    icon: "snow-outline",
    campgrounds: ["matanuska-glacier-sp", "long-lake-sp"],
  },
  {
    id: "wrangell",
    name: "Wrangell-St. Elias",
    type: "national_park",
    description: "America's largest national park — bigger than Yellowstone, Yosemite, and Switzerland combined. Volcanic peaks, massive glaciers, and deep wilderness.",
    location: "Copper River Basin",
    nearestHighway: "Richardson Highway (AK-4)",
    accentColor: Colors.auroraPink,
    icon: "trail-sign-outline",
    campgrounds: ["copper-center"],
  },
  {
    id: "kenai-nwr",
    name: "Kenai National Wildlife Refuge",
    type: "national_wildlife",
    description: "Nearly 2 million acres of moose habitat, salmon streams, and boreal forest on the Kenai Peninsula.",
    location: "Kenai Peninsula",
    nearestHighway: "Sterling Highway (AK-1)",
    accentColor: Colors.gold,
    icon: "paw-outline",
    campgrounds: ["russian-river", "hidden-lake", "skilak-lake"],
  },
];

export const CAMPGROUNDS: Campground[] = [
  {
    id: "riley-creek",
    name: "Riley Creek Campground",
    parkId: "denali-np",
    location: "Denali NP Entrance",
    description: "The largest and most accessible campground in Denali. Full services near the park entrance with shuttle access to deeper wilderness.",
    lat: 63.7331,
    lng: -148.9142,
    nearestHighway: "Parks Highway (AK-3)",
    mileMarker: 237,
    parkType: "national_park",
    sites: 147,
    rvMaxLength: 40,
    pricePerNight: 33,
    seasonOpen: "May 15",
    seasonClose: "Sep 15",
    amenities: ["hookups", "electric", "water", "dump", "toilets", "store", "laundry", "firewood", "pets", "bearbox", "hiking"],
    availability: "limited",
    availableSites: 12,
    rating: 4.5,
    reviewCount: 342,
    reviews: [
      { author: "Sarah M.", rating: 5, text: "Best campground in Denali! Clean facilities, great shuttle access. Saw a moose walking through camp.", date: "Aug 2025" },
      { author: "Mike R.", rating: 4, text: "Large sites fit our Class A easily. Store is convenient. Book early — fills up fast.", date: "Jul 2025" },
      { author: "Jenny L.", rating: 5, text: "Perfect base camp for exploring Denali. The evening ranger programs are excellent.", date: "Jun 2025" },
    ],
    reservable: true,
    reservationUrl: "https://www.recreation.gov",
    elevation: 1700,
    scenicRating: 5,
    bestFor: ["adventure", "family", "comfort"],
    highlights: ["Shuttle to Eielson Visitor Center", "Mercantile store", "Evening ranger programs"],
  },
  {
    id: "savage-river",
    name: "Savage River Campground",
    parkId: "denali-np",
    location: "Mile 13, Denali Park Road",
    description: "Perched along the Savage River with mountain views. Last campground accessible by private vehicle. Popular for day hikes.",
    lat: 63.7500,
    lng: -149.2700,
    nearestHighway: "Parks Highway (AK-3)",
    mileMarker: 237,
    parkType: "national_park",
    sites: 33,
    rvMaxLength: 30,
    pricePerNight: 28,
    seasonOpen: "May 20",
    seasonClose: "Sep 10",
    amenities: ["toilets", "water", "bearbox", "hiking", "pets"],
    availability: "limited",
    availableSites: 3,
    rating: 4.7,
    reviewCount: 187,
    reviews: [
      { author: "Dave K.", rating: 5, text: "Incredible mountain views from every site. The Savage River loop trail is a must-do.", date: "Aug 2025" },
      { author: "Lisa P.", rating: 4, text: "More intimate than Riley Creek. No hookups but the scenery makes up for it.", date: "Jul 2025" },
    ],
    reservable: true,
    reservationUrl: "https://www.recreation.gov",
    elevation: 2800,
    scenicRating: 5,
    bestFor: ["adventure"],
    highlights: ["Savage River Loop Trail", "Mountain panoramas", "Wildlife viewing"],
  },
  {
    id: "teklanika",
    name: "Teklanika River Campground",
    parkId: "denali-np",
    location: "Mile 29, Denali Park Road",
    description: "Deep in Denali's wilderness. Requires 3-night minimum stay. Best chance for grizzly and caribou sightings from the bus.",
    lat: 63.6700,
    lng: -149.7200,
    nearestHighway: "Parks Highway (AK-3)",
    mileMarker: 237,
    parkType: "national_park",
    sites: 53,
    rvMaxLength: 0,
    pricePerNight: 25,
    seasonOpen: "Jun 1",
    seasonClose: "Sep 5",
    amenities: ["toilets", "water", "bearbox", "hiking"],
    availability: "available",
    availableSites: 18,
    rating: 4.8,
    reviewCount: 124,
    reviews: [
      { author: "Tom H.", rating: 5, text: "The most remote campground experience we've ever had. Saw grizzlies from our site!", date: "Aug 2025" },
      { author: "Anna W.", rating: 5, text: "Worth the bus ride in. Absolute wilderness. No RVs — tent camping only.", date: "Jul 2025" },
    ],
    reservable: true,
    reservationUrl: "https://www.recreation.gov",
    elevation: 2600,
    scenicRating: 5,
    bestFor: ["adventure", "budget"],
    highlights: ["3-night minimum", "Deep wilderness", "Bus-in access only"],
  },
  {
    id: "exit-glacier",
    name: "Exit Glacier Campground",
    parkId: "kenai-fjords",
    location: "Exit Glacier Road, Seward",
    description: "Walk-in tent campground near the face of Exit Glacier. Small, rustic, and stunning — the glacier is your backyard.",
    lat: 60.1900,
    lng: -149.6400,
    nearestHighway: "Seward Highway (AK-1/9)",
    mileMarker: 110,
    parkType: "national_park",
    sites: 12,
    rvMaxLength: 0,
    pricePerNight: 20,
    seasonOpen: "May 25",
    seasonClose: "Sep 10",
    amenities: ["toilets", "water", "bearbox", "hiking"],
    availability: "available",
    availableSites: 5,
    rating: 4.6,
    reviewCount: 98,
    reviews: [
      { author: "Chris B.", rating: 5, text: "Fell asleep listening to the glacier creak. Harding Icefield Trail starts right here.", date: "Jul 2025" },
      { author: "Rachel S.", rating: 4, text: "First come first served — get there early! Tiny but magical.", date: "Aug 2025" },
    ],
    reservable: false,
    reservationUrl: "",
    elevation: 400,
    scenicRating: 5,
    bestFor: ["adventure", "budget"],
    highlights: ["Walk to Exit Glacier", "Harding Icefield Trail", "First-come first-served"],
  },
  {
    id: "eklutna-lake",
    name: "Eklutna Lake Campground",
    parkId: "chugach-sp",
    location: "Eklutna Lake Road",
    description: "Turquoise glacial lake surrounded by mountains just 30 minutes from Anchorage. Popular for kayaking and mountain biking.",
    lat: 61.4100,
    lng: -149.1300,
    nearestHighway: "Glenn Highway (AK-1)",
    mileMarker: 26,
    parkType: "state_park",
    sites: 50,
    rvMaxLength: 35,
    pricePerNight: 20,
    seasonOpen: "May 15",
    seasonClose: "Sep 30",
    amenities: ["toilets", "water", "firewood", "pets", "hiking", "fishing", "bearbox"],
    availability: "available",
    availableSites: 22,
    rating: 4.4,
    reviewCount: 215,
    reviews: [
      { author: "Kim J.", rating: 5, text: "The lake color is unreal — bright turquoise from glacier flour. Great biking trails!", date: "Jul 2025" },
      { author: "Pat D.", rating: 4, text: "Close to Anchorage but feels remote. Sites are well-spaced.", date: "Aug 2025" },
    ],
    reservable: true,
    reservationUrl: "https://dnr.alaska.gov/parks",
    elevation: 900,
    scenicRating: 4,
    bestFor: ["adventure", "family", "budget"],
    highlights: ["Turquoise glacial lake", "Mountain biking", "Kayak rentals nearby"],
  },
  {
    id: "bird-creek",
    name: "Bird Creek Campground",
    parkId: "chugach-sp",
    location: "Seward Highway Mile 101",
    description: "Oceanside camping along Turnagain Arm. Watch for beluga whales and bore tides from your campsite.",
    lat: 61.0200,
    lng: -149.4700,
    nearestHighway: "Seward Highway (AK-1/9)",
    mileMarker: 101,
    parkType: "state_park",
    sites: 28,
    rvMaxLength: 30,
    pricePerNight: 25,
    seasonOpen: "May 15",
    seasonClose: "Sep 15",
    amenities: ["toilets", "water", "firewood", "pets", "fishing", "hiking"],
    availability: "limited",
    availableSites: 6,
    rating: 4.3,
    reviewCount: 176,
    reviews: [
      { author: "Bob F.", rating: 5, text: "Watched a bore tide roll in from our picnic table. Incredible location!", date: "Jul 2025" },
      { author: "Sue M.", rating: 4, text: "Small sites but the ocean views are worth it. Salmon fishing in the creek.", date: "Aug 2025" },
    ],
    reservable: true,
    reservationUrl: "https://dnr.alaska.gov/parks",
    elevation: 50,
    scenicRating: 4,
    bestFor: ["family", "comfort"],
    highlights: ["Turnagain Arm views", "Salmon fishing", "Bore tide watching"],
  },
  {
    id: "matanuska-glacier-sp",
    name: "Matanuska Glacier State Rec Site",
    parkId: "matanuska",
    location: "Glenn Highway Mile 101",
    description: "Camp with glacier views along the Matanuska River. Gateway to guided glacier hikes and ice climbing tours.",
    lat: 61.7800,
    lng: -147.7400,
    nearestHighway: "Glenn Highway (AK-1)",
    mileMarker: 101,
    parkType: "state_rec",
    sites: 12,
    rvMaxLength: 35,
    pricePerNight: 20,
    seasonOpen: "May 15",
    seasonClose: "Sep 30",
    amenities: ["toilets", "water", "firewood", "pets", "hiking", "bearbox"],
    availability: "available",
    availableSites: 8,
    rating: 4.5,
    reviewCount: 89,
    reviews: [
      { author: "Jake T.", rating: 5, text: "Woke up to glacier views! The guided ice walk was the highlight of our trip.", date: "Jul 2025" },
      { author: "Maria G.", rating: 4, text: "Basic but beautiful. Bring your own everything — no store nearby.", date: "Aug 2025" },
    ],
    reservable: false,
    reservationUrl: "",
    elevation: 1200,
    scenicRating: 5,
    bestFor: ["adventure", "budget"],
    highlights: ["Glacier views", "Ice climbing tours", "Matanuska River"],
  },
  {
    id: "long-lake-sp",
    name: "Long Lake State Rec Site",
    parkId: "matanuska",
    location: "Glenn Highway Mile 85",
    description: "Quiet lakeside camping with mountain reflections. Great for canoeing and relaxing between glacier adventures.",
    lat: 61.7200,
    lng: -148.0500,
    nearestHighway: "Glenn Highway (AK-1)",
    mileMarker: 85,
    parkType: "state_rec",
    sites: 9,
    rvMaxLength: 25,
    pricePerNight: 15,
    seasonOpen: "May 20",
    seasonClose: "Sep 15",
    amenities: ["toilets", "water", "firewood", "pets", "fishing"],
    availability: "available",
    availableSites: 6,
    rating: 4.2,
    reviewCount: 45,
    reviews: [
      { author: "Neil W.", rating: 4, text: "Peaceful and quiet. Perfect spot to decompress after the Glenn Highway drive.", date: "Jul 2025" },
    ],
    reservable: false,
    reservationUrl: "",
    elevation: 2000,
    scenicRating: 4,
    bestFor: ["budget", "comfort"],
    highlights: ["Mountain reflections", "Canoeing", "Quiet solitude"],
  },
  {
    id: "copper-center",
    name: "Copper Center Campground",
    parkId: "wrangell",
    location: "Richardson Highway, Copper Center",
    description: "Gateway to Wrangell-St. Elias NP with views of the Wrangell Mountains. Full services in a historic community.",
    lat: 61.9600,
    lng: -145.3200,
    nearestHighway: "Richardson Highway (AK-4)",
    mileMarker: 105,
    parkType: "private",
    sites: 40,
    rvMaxLength: 45,
    pricePerNight: 40,
    seasonOpen: "May 15",
    seasonClose: "Sep 30",
    amenities: ["hookups", "electric", "water", "dump", "wifi", "cell", "showers", "toilets", "laundry", "store", "pets", "firewood"],
    availability: "available",
    availableSites: 15,
    rating: 4.3,
    reviewCount: 134,
    reviews: [
      { author: "Gary P.", rating: 4, text: "Full hookups and WiFi — rare in this part of Alaska. Wrangell views are stunning.", date: "Aug 2025" },
      { author: "Linda K.", rating: 5, text: "Clean facilities, friendly owners. Great base for McCarthy Road day trip.", date: "Jul 2025" },
    ],
    reservable: true,
    reservationUrl: "https://www.coppercentercampground.com",
    elevation: 1500,
    scenicRating: 4,
    bestFor: ["comfort", "family"],
    highlights: ["Full hookups", "Wrangell Mountain views", "McCarthy Road access"],
  },
  {
    id: "russian-river",
    name: "Russian River Campground",
    parkId: "kenai-nwr",
    location: "Sterling Highway Mile 52",
    description: "Alaska's most famous salmon fishing campground. Where the Russian and Kenai Rivers meet — combat fishing at its finest.",
    lat: 60.4900,
    lng: -149.9800,
    nearestHighway: "Sterling Highway (AK-1)",
    mileMarker: 52,
    parkType: "national_wildlife",
    sites: 83,
    rvMaxLength: 35,
    pricePerNight: 28,
    seasonOpen: "May 25",
    seasonClose: "Sep 15",
    amenities: ["toilets", "water", "dump", "firewood", "fishing", "hiking", "bearbox", "pets"],
    availability: "limited",
    availableSites: 4,
    rating: 4.6,
    reviewCount: 278,
    reviews: [
      { author: "Steve R.", rating: 5, text: "Caught my limit of sockeye in 2 hours! Bear safety is well-managed. Book months ahead.", date: "Jul 2025" },
      { author: "Amy C.", rating: 4, text: "Crowded during salmon runs but the fishing is unbeatable. Bear viewing is a bonus.", date: "Aug 2025" },
    ],
    reservable: true,
    reservationUrl: "https://www.recreation.gov",
    elevation: 500,
    scenicRating: 4,
    bestFor: ["adventure", "family"],
    highlights: ["World-class salmon fishing", "Bear viewing", "Russian River Falls trail"],
  },
  {
    id: "hidden-lake",
    name: "Hidden Lake Campground",
    parkId: "kenai-nwr",
    location: "Skilak Lake Road",
    description: "Tucked away on a beautiful lake in the Kenai wilderness. Less crowded than Russian River with excellent trout fishing.",
    lat: 60.4500,
    lng: -150.2200,
    nearestHighway: "Sterling Highway (AK-1)",
    mileMarker: 58,
    parkType: "national_wildlife",
    sites: 44,
    rvMaxLength: 30,
    pricePerNight: 15,
    seasonOpen: "May 25",
    seasonClose: "Sep 15",
    amenities: ["toilets", "water", "firewood", "fishing", "hiking", "bearbox", "pets"],
    availability: "available",
    availableSites: 20,
    rating: 4.4,
    reviewCount: 92,
    reviews: [
      { author: "Dan M.", rating: 5, text: "Hidden gem! Much quieter than Russian River. Great rainbow trout fishing.", date: "Jul 2025" },
    ],
    reservable: false,
    reservationUrl: "",
    elevation: 600,
    scenicRating: 4,
    bestFor: ["adventure", "budget"],
    highlights: ["Trout fishing", "Less crowded", "Skilak Lake views"],
  },
  {
    id: "skilak-lake",
    name: "Skilak Lake Campground",
    parkId: "kenai-nwr",
    location: "Skilak Lake Road",
    description: "Lakeside camping on the turquoise waters of Skilak Lake. Popular for boating and remote-feeling despite highway proximity.",
    lat: 60.4200,
    lng: -150.3000,
    nearestHighway: "Sterling Highway (AK-1)",
    mileMarker: 58,
    parkType: "national_wildlife",
    sites: 30,
    rvMaxLength: 25,
    pricePerNight: 15,
    seasonOpen: "Jun 1",
    seasonClose: "Sep 10",
    amenities: ["toilets", "water", "firewood", "fishing", "hiking", "bearbox"],
    availability: "available",
    availableSites: 14,
    rating: 4.3,
    reviewCount: 67,
    reviews: [
      { author: "Jen S.", rating: 4, text: "Beautiful turquoise water, well-maintained sites. Wind can be intense — secure your awning!", date: "Aug 2025" },
    ],
    reservable: false,
    reservationUrl: "",
    elevation: 600,
    scenicRating: 4,
    bestFor: ["adventure", "budget"],
    highlights: ["Turquoise lake", "Boating access", "Remote feel"],
  },
];

export function getCampgroundsByPark(parkId: string): Campground[] {
  return CAMPGROUNDS.filter((c) => c.parkId === parkId);
}

export function getCampgroundById(id: string): Campground | undefined {
  return CAMPGROUNDS.find((c) => c.id === id);
}

export function getParkById(id: string): Park | undefined {
  return PARKS.find((p) => p.id === id);
}

export function calculateMatchScore(campground: Campground, travelStyle: TravelStyle | null): number {
  if (!travelStyle) return 0;

  let score = 0;
  const hasAmenity = (key: AmenityKey) => campground.amenities.includes(key);

  if (campground.bestFor.includes(travelStyle)) score += 30;

  switch (travelStyle) {
    case "comfort":
      if (hasAmenity("hookups")) score += 15;
      if (hasAmenity("electric")) score += 10;
      if (hasAmenity("wifi")) score += 10;
      if (hasAmenity("showers")) score += 10;
      if (hasAmenity("laundry")) score += 5;
      if (hasAmenity("cell")) score += 5;
      if (campground.rvMaxLength >= 35) score += 10;
      if (campground.pricePerNight > 25) score += 5;
      break;
    case "adventure":
      if (hasAmenity("hiking")) score += 15;
      if (hasAmenity("fishing")) score += 10;
      if (campground.scenicRating >= 4) score += 15;
      if (campground.elevation > 1500) score += 5;
      if (!hasAmenity("wifi")) score += 5;
      score += Math.min(campground.scenicRating * 3, 15);
      break;
    case "budget":
      if (campground.pricePerNight <= 20) score += 20;
      else if (campground.pricePerNight <= 28) score += 10;
      if (!campground.reservable) score += 5;
      if (hasAmenity("water")) score += 5;
      if (hasAmenity("toilets")) score += 5;
      score += Math.max(0, 15 - Math.floor(campground.pricePerNight / 3));
      break;
    case "family":
      if (hasAmenity("playground")) score += 15;
      if (hasAmenity("store")) score += 10;
      if (hasAmenity("showers")) score += 10;
      if (hasAmenity("pets")) score += 5;
      if (campground.rvMaxLength >= 30) score += 10;
      if (campground.sites >= 30) score += 5;
      if (hasAmenity("hiking")) score += 5;
      break;
  }

  return Math.min(score, 100);
}

export function getCampgroundsNearRoute(routeId: string): Campground[] {
  const routeHighways: Record<string, string[]> = {
    parks: ["Parks Highway (AK-3)"],
    seward: ["Seward Highway (AK-1/9)"],
    sterling: ["Sterling Highway (AK-1)"],
    glenn: ["Glenn Highway (AK-1)"],
    richardson: ["Richardson Highway (AK-4)"],
    "kenai-spur": ["Sterling Highway (AK-1)"],
  };
  const highways = routeHighways[routeId] || [];
  return CAMPGROUNDS.filter((c) => highways.includes(c.nearestHighway));
}
