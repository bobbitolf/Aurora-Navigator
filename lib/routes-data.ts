import Colors from "@/constants/colors";

export interface RouteSegment {
  name: string;
  fromMile: number;
  toMile: number;
  description: string;
  highlight: string;
}

export interface GasStation {
  name: string;
  location: string;
  mile: number;
  lat: number;
  lng: number;
  hasDiesel: boolean;
  hasPropane: boolean;
}

export interface PointOfInterest {
  name: string;
  type: "scenic" | "wildlife" | "glacier" | "camping" | "town" | "fishing";
  lat: number;
  lng: number;
  description: string;
  mile: number;
}

export interface ElevationPoint {
  mile: number;
  elevation: number;
}

export interface AlaskaRoute {
  id: string;
  name: string;
  code: string;
  from: string;
  to: string;
  distance: number;
  driveTime: string;
  description: string;
  scenicByway: boolean;
  rvDifficulty: 1 | 2 | 3 | 4 | 5;
  rvDifficultyLabel: string;
  gasStopFrequency: string;
  bestMonths: string;
  color: string;
  icon: string;
  segments: RouteSegment[];
  gasStations: GasStation[];
  pois: PointOfInterest[];
  elevation: ElevationPoint[];
  coordinates: { lat: number; lng: number }[];
}

export const ALASKA_ROUTES: AlaskaRoute[] = [
  {
    id: "parks",
    name: "Parks Highway",
    code: "AK-3",
    from: "Anchorage",
    to: "Fairbanks",
    distance: 360,
    driveTime: "6 hr",
    description: "Alaska's most popular route, passing through the heart of the state with unmatched views of Denali — North America's tallest peak at 20,310 ft.",
    scenicByway: false,
    rvDifficulty: 2,
    rvDifficultyLabel: "Easy",
    gasStopFrequency: "Every 30-50 mi",
    bestMonths: "Jun – Sep",
    color: Colors.auroraGreen,
    icon: "snow-outline",
    segments: [
      { name: "Anchorage to Wasilla", fromMile: 0, toMile: 42, description: "Urban to suburban transition through Mat-Su Valley", highlight: "Knik River overlook" },
      { name: "Wasilla to Talkeetna Junction", fromMile: 42, toMile: 99, description: "Farm country and mountain views", highlight: "Talkeetna spur road" },
      { name: "Talkeetna Jct to Cantwell", fromMile: 99, toMile: 210, description: "Cross Broad Pass at 2,400 ft — lowest highway pass in the Alaska Range", highlight: "Broad Pass summit" },
      { name: "Cantwell to Denali Park", fromMile: 210, toMile: 237, description: "Approach to Denali National Park with stunning mountain views", highlight: "Denali viewpoints" },
      { name: "Denali to Nenana", fromMile: 237, toMile: 305, description: "Through spruce forests along the Nenana River canyon", highlight: "Nenana River rafting" },
      { name: "Nenana to Fairbanks", fromMile: 305, toMile: 360, description: "Final stretch through Interior Alaska to the Golden Heart City", highlight: "Tanana River bridge" },
    ],
    gasStations: [
      { name: "Wasilla Tesoro", location: "Wasilla", mile: 42, lat: 61.5814, lng: -149.4408, hasDiesel: true, hasPropane: true },
      { name: "Willow Gas", location: "Willow", mile: 71, lat: 61.7469, lng: -150.0389, hasDiesel: true, hasPropane: false },
      { name: "Trapper Creek Fuel", location: "Trapper Creek", mile: 115, lat: 62.3153, lng: -150.2297, hasDiesel: true, hasPropane: true },
      { name: "Cantwell Lodge", location: "Cantwell", mile: 210, lat: 63.3955, lng: -148.9508, hasDiesel: true, hasPropane: false },
      { name: "Denali Park Gas", location: "Denali Park", mile: 237, lat: 63.7331, lng: -148.9142, hasDiesel: true, hasPropane: true },
      { name: "Healy Fuel", location: "Healy", mile: 249, lat: 63.8697, lng: -148.9683, hasDiesel: true, hasPropane: false },
      { name: "Nenana Coghill's", location: "Nenana", mile: 305, lat: 64.5636, lng: -149.0930, hasDiesel: true, hasPropane: true },
    ],
    pois: [
      { name: "Hatcher Pass", type: "scenic", lat: 61.7700, lng: -149.2700, description: "Alpine wonderland with mining ruins", mile: 49 },
      { name: "Talkeetna", type: "town", lat: 62.3209, lng: -150.1094, description: "Charming bush town, Denali flightseeing hub", mile: 99 },
      { name: "Denali State Park", type: "scenic", lat: 62.8200, lng: -150.0500, description: "Views of Denali & Alaska Range from the south", mile: 147 },
      { name: "Denali National Park", type: "wildlife", lat: 63.7331, lng: -148.9142, description: "6 million acres of wild Alaska, home to grizzlies and wolves", mile: 237 },
      { name: "Nenana Ice Classic", type: "town", lat: 64.5636, lng: -149.0930, description: "Famous ice breakup guessing contest", mile: 305 },
    ],
    elevation: [
      { mile: 0, elevation: 102 }, { mile: 42, elevation: 350 }, { mile: 71, elevation: 230 },
      { mile: 99, elevation: 350 }, { mile: 130, elevation: 1200 }, { mile: 160, elevation: 2400 },
      { mile: 210, elevation: 2100 }, { mile: 237, elevation: 1700 }, { mile: 270, elevation: 1200 },
      { mile: 305, elevation: 600 }, { mile: 360, elevation: 440 },
    ],
    coordinates: [
      { lat: 61.2181, lng: -149.9003 }, { lat: 61.5814, lng: -149.4408 },
      { lat: 61.7469, lng: -150.0389 }, { lat: 62.3153, lng: -150.2297 },
      { lat: 62.8200, lng: -150.0500 }, { lat: 63.3955, lng: -148.9508 },
      { lat: 63.7331, lng: -148.9142 }, { lat: 63.8697, lng: -148.9683 },
      { lat: 64.5636, lng: -149.0930 }, { lat: 64.8378, lng: -147.7164 },
    ],
  },
  {
    id: "seward",
    name: "Seward Highway",
    code: "AK-1/9",
    from: "Anchorage",
    to: "Seward",
    distance: 125,
    driveTime: "2.5 hr",
    description: "One of America's most scenic drives. A National Scenic Byway following Turnagain Arm, passing glaciers and fjords along the Kenai Peninsula.",
    scenicByway: true,
    rvDifficulty: 2,
    rvDifficultyLabel: "Easy",
    gasStopFrequency: "Every 20-40 mi",
    bestMonths: "May – Sep",
    color: Colors.auroraBlue,
    icon: "water-outline",
    segments: [
      { name: "Anchorage to Girdwood", fromMile: 0, toMile: 37, description: "Dramatic coastal drive along Turnagain Arm with tidal bores", highlight: "Beluga Point for whale watching" },
      { name: "Girdwood to Tern Lake", fromMile: 37, toMile: 90, description: "Through Chugach National Forest past glaciers", highlight: "Portage Glacier & Exit Glacier access" },
      { name: "Tern Lake to Seward", fromMile: 90, toMile: 125, description: "Descend to Resurrection Bay through moose country", highlight: "Kenai Fjords boat tours" },
    ],
    gasStations: [
      { name: "Indian Gas", location: "Indian", mile: 25, lat: 61.0536, lng: -149.5350, hasDiesel: true, hasPropane: false },
      { name: "Girdwood Station", location: "Girdwood", mile: 37, lat: 60.9428, lng: -149.1639, hasDiesel: true, hasPropane: true },
      { name: "Moose Pass Fuel", location: "Moose Pass", mile: 95, lat: 60.4875, lng: -149.3728, hasDiesel: true, hasPropane: false },
      { name: "Seward Chevron", location: "Seward", mile: 125, lat: 60.1042, lng: -149.4422, hasDiesel: true, hasPropane: true },
    ],
    pois: [
      { name: "Beluga Point", type: "wildlife", lat: 61.0100, lng: -149.7300, description: "Watch for beluga whales and Dall sheep", mile: 20 },
      { name: "Portage Glacier", type: "glacier", lat: 60.7830, lng: -148.8350, description: "Massive glacier with boat tours", mile: 48 },
      { name: "Exit Glacier", type: "glacier", lat: 60.1900, lng: -149.6400, description: "Walk up to the face of the glacier", mile: 110 },
      { name: "Kenai Fjords NP", type: "scenic", lat: 60.0400, lng: -149.8200, description: "Glaciers meeting the sea, orcas, puffins", mile: 125 },
    ],
    elevation: [
      { mile: 0, elevation: 102 }, { mile: 20, elevation: 30 }, { mile: 37, elevation: 80 },
      { mile: 60, elevation: 1000 }, { mile: 80, elevation: 600 }, { mile: 95, elevation: 500 },
      { mile: 110, elevation: 200 }, { mile: 125, elevation: 30 },
    ],
    coordinates: [
      { lat: 61.2181, lng: -149.9003 }, { lat: 61.0536, lng: -149.5350 },
      { lat: 60.9428, lng: -149.1639 }, { lat: 60.7830, lng: -148.8350 },
      { lat: 60.4875, lng: -149.3728 }, { lat: 60.1042, lng: -149.4422 },
    ],
  },
  {
    id: "sterling",
    name: "Sterling Highway",
    code: "AK-1",
    from: "Tern Lake",
    to: "Homer",
    distance: 142,
    driveTime: "3 hr",
    description: "The gateway to the Kenai Peninsula's finest fishing, ending at Homer Spit — a stunning 4.5-mile land bar reaching into Kachemak Bay.",
    scenicByway: false,
    rvDifficulty: 2,
    rvDifficultyLabel: "Easy",
    gasStopFrequency: "Every 20-40 mi",
    bestMonths: "Jun – Sep",
    color: Colors.auroraPurple,
    icon: "fish-outline",
    segments: [
      { name: "Tern Lake to Cooper Landing", fromMile: 0, toMile: 15, description: "Through spruce forests along Kenai Lake", highlight: "Russian River fishing" },
      { name: "Cooper Landing to Soldotna", fromMile: 15, toMile: 55, description: "World-class salmon fishing on the Kenai River", highlight: "Kenai River combat fishing" },
      { name: "Soldotna to Ninilchik", fromMile: 55, toMile: 100, description: "Coastal bluffs with Cook Inlet and volcano views", highlight: "Mt. Redoubt across the Inlet" },
      { name: "Ninilchik to Homer", fromMile: 100, toMile: 142, description: "Descent to Homer with panoramic bay views", highlight: "Homer Spit & halibut fishing" },
    ],
    gasStations: [
      { name: "Cooper Landing Fuel", location: "Cooper Landing", mile: 15, lat: 60.4900, lng: -149.8200, hasDiesel: true, hasPropane: false },
      { name: "Soldotna Tesoro", location: "Soldotna", mile: 55, lat: 60.4864, lng: -151.0583, hasDiesel: true, hasPropane: true },
      { name: "Clam Gulch Station", location: "Clam Gulch", mile: 80, lat: 60.2361, lng: -151.3972, hasDiesel: true, hasPropane: false },
      { name: "Homer Shell", location: "Homer", mile: 142, lat: 59.6425, lng: -151.5483, hasDiesel: true, hasPropane: true },
    ],
    pois: [
      { name: "Russian River", type: "fishing", lat: 60.4900, lng: -149.9800, description: "Alaska's most popular salmon fishing spot", mile: 10 },
      { name: "Kenai River", type: "fishing", lat: 60.4864, lng: -151.0583, description: "World-famous for king salmon runs", mile: 55 },
      { name: "Ninilchik Village", type: "town", lat: 60.0494, lng: -151.6714, description: "Historic Russian village with stunning church", mile: 100 },
      { name: "Homer Spit", type: "scenic", lat: 59.6017, lng: -151.4150, description: "4.5 mi bar with galleries, restaurants, halibut charters", mile: 142 },
    ],
    elevation: [
      { mile: 0, elevation: 600 }, { mile: 15, elevation: 400 }, { mile: 35, elevation: 500 },
      { mile: 55, elevation: 200 }, { mile: 80, elevation: 300 }, { mile: 100, elevation: 400 },
      { mile: 120, elevation: 800 }, { mile: 142, elevation: 30 },
    ],
    coordinates: [
      { lat: 60.5500, lng: -149.5500 }, { lat: 60.4900, lng: -149.8200 },
      { lat: 60.4864, lng: -151.0583 }, { lat: 60.2361, lng: -151.3972 },
      { lat: 60.0494, lng: -151.6714 }, { lat: 59.6425, lng: -151.5483 },
    ],
  },
  {
    id: "glenn",
    name: "Glenn Highway",
    code: "AK-1",
    from: "Anchorage",
    to: "Glennallen",
    distance: 189,
    driveTime: "3.5 hr",
    description: "A National Scenic Byway through the Matanuska Valley and over Thompson Pass, featuring the massive Matanuska Glacier — the largest glacier accessible by car in the US.",
    scenicByway: true,
    rvDifficulty: 3,
    rvDifficultyLabel: "Moderate",
    gasStopFrequency: "Every 40-60 mi",
    bestMonths: "Jun – Sep",
    color: Colors.auroraBlue,
    icon: "snow-outline",
    segments: [
      { name: "Anchorage to Palmer", fromMile: 0, toMile: 42, description: "Through suburban Mat-Su to historic farming valley", highlight: "Palmer Colony history" },
      { name: "Palmer to Glacier View", fromMile: 42, toMile: 102, description: "Along the Matanuska River with glacier views", highlight: "Matanuska Glacier access" },
      { name: "Glacier View to Eureka", fromMile: 102, toMile: 150, description: "Mountain pass crossing at 3,322 ft", highlight: "Eureka Summit views" },
      { name: "Eureka to Glennallen", fromMile: 150, toMile: 189, description: "Descent into the Copper River Basin", highlight: "Wrangell-St. Elias views" },
    ],
    gasStations: [
      { name: "Palmer Fred Meyer", location: "Palmer", mile: 42, lat: 61.5997, lng: -149.1128, hasDiesel: true, hasPropane: true },
      { name: "Sutton Station", location: "Sutton", mile: 62, lat: 61.7106, lng: -148.8822, hasDiesel: true, hasPropane: false },
      { name: "Sheep Mountain Lodge", location: "Sheep Mountain", mile: 113, lat: 61.8100, lng: -147.5000, hasDiesel: false, hasPropane: false },
      { name: "Glennallen Hub", location: "Glennallen", mile: 189, lat: 62.1089, lng: -145.5464, hasDiesel: true, hasPropane: true },
    ],
    pois: [
      { name: "Palmer Colony", type: "town", lat: 61.5997, lng: -149.1128, description: "1930s New Deal farming community", mile: 42 },
      { name: "Matanuska Glacier", type: "glacier", lat: 61.7600, lng: -147.7600, description: "27-mile long valley glacier, guided tours available", mile: 102 },
      { name: "Eureka Summit", type: "scenic", lat: 61.9400, lng: -147.1500, description: "3,322 ft pass with stunning panoramic views", mile: 150 },
      { name: "Wrangell-St. Elias Viewpoint", type: "scenic", lat: 62.0800, lng: -145.8000, description: "Views of America's largest national park", mile: 180 },
    ],
    elevation: [
      { mile: 0, elevation: 102 }, { mile: 42, elevation: 230 }, { mile: 62, elevation: 600 },
      { mile: 90, elevation: 1500 }, { mile: 113, elevation: 2800 }, { mile: 135, elevation: 3322 },
      { mile: 160, elevation: 2000 }, { mile: 189, elevation: 1460 },
    ],
    coordinates: [
      { lat: 61.2181, lng: -149.9003 }, { lat: 61.5997, lng: -149.1128 },
      { lat: 61.7106, lng: -148.8822 }, { lat: 61.7600, lng: -147.7600 },
      { lat: 61.9400, lng: -147.1500 }, { lat: 62.1089, lng: -145.5464 },
    ],
  },
  {
    id: "richardson",
    name: "Richardson Highway",
    code: "AK-4",
    from: "Glennallen",
    to: "Valdez",
    distance: 115,
    driveTime: "2.5 hr",
    description: "Alaska's first road, crossing Thompson Pass at 2,678 ft. Features Worthington Glacier, Keystone Canyon waterfalls, and the dramatic descent into Valdez.",
    scenicByway: true,
    rvDifficulty: 4,
    rvDifficultyLabel: "Challenging",
    gasStopFrequency: "Every 50-70 mi",
    bestMonths: "Jun – Sep",
    color: Colors.auroraPink,
    icon: "trail-sign-outline",
    segments: [
      { name: "Glennallen to Tonsina", fromMile: 0, toMile: 45, description: "Through Copper River Valley with mountain views", highlight: "Copper River views" },
      { name: "Tonsina to Thompson Pass", fromMile: 45, toMile: 85, description: "Climb to Thompson Pass, one of Alaska's snowiest spots", highlight: "Thompson Pass at 2,678 ft" },
      { name: "Thompson Pass to Valdez", fromMile: 85, toMile: 115, description: "Dramatic descent through Keystone Canyon with waterfalls", highlight: "Bridal Veil & Horsetail Falls" },
    ],
    gasStations: [
      { name: "Glennallen Hub", location: "Glennallen", mile: 0, lat: 62.1089, lng: -145.5464, hasDiesel: true, hasPropane: true },
      { name: "Tonsina Lodge", location: "Tonsina", mile: 45, lat: 61.6500, lng: -145.1800, hasDiesel: true, hasPropane: false },
      { name: "Valdez Tesoro", location: "Valdez", mile: 115, lat: 61.1308, lng: -146.3483, hasDiesel: true, hasPropane: true },
    ],
    pois: [
      { name: "Copper River", type: "fishing", lat: 61.8500, lng: -145.4000, description: "Famous for world-class red salmon", mile: 25 },
      { name: "Worthington Glacier", type: "glacier", lat: 61.1700, lng: -145.7500, description: "Drive-up glacier with hiking trails", mile: 78 },
      { name: "Thompson Pass", type: "scenic", lat: 61.1350, lng: -145.7300, description: "2,678 ft, record 974.5 in snowfall 1952-53", mile: 85 },
      { name: "Keystone Canyon", type: "scenic", lat: 61.1200, lng: -146.1000, description: "Dramatic canyon with Bridal Veil Falls", mile: 100 },
    ],
    elevation: [
      { mile: 0, elevation: 1460 }, { mile: 25, elevation: 1200 }, { mile: 45, elevation: 1600 },
      { mile: 65, elevation: 2200 }, { mile: 85, elevation: 2678 }, { mile: 100, elevation: 800 },
      { mile: 115, elevation: 20 },
    ],
    coordinates: [
      { lat: 62.1089, lng: -145.5464 }, { lat: 61.8500, lng: -145.4000 },
      { lat: 61.6500, lng: -145.1800 }, { lat: 61.1700, lng: -145.7500 },
      { lat: 61.1350, lng: -145.7300 }, { lat: 61.1308, lng: -146.3483 },
    ],
  },
  {
    id: "kenai-spur",
    name: "Kenai Spur Highway",
    code: "",
    from: "Sterling",
    to: "Captain Cook SRA",
    distance: 35,
    driveTime: "40 min",
    description: "Short spur connecting to the city of Kenai and Captain Cook State Recreation Area. Perfect for salmon fishing and beach access on Cook Inlet.",
    scenicByway: false,
    rvDifficulty: 1,
    rvDifficultyLabel: "Very Easy",
    gasStopFrequency: "Every 10-15 mi",
    bestMonths: "Jun – Aug",
    color: Colors.gold,
    icon: "fish-outline",
    segments: [
      { name: "Sterling to Soldotna", fromMile: 0, toMile: 10, description: "Quick connection from Sterling Highway", highlight: "Kenai River access" },
      { name: "Soldotna to Kenai", fromMile: 10, toMile: 22, description: "Through Kenai's commercial district", highlight: "Old town Kenai & Russian church" },
      { name: "Kenai to Captain Cook SRA", fromMile: 22, toMile: 35, description: "Coastal drive to state rec area", highlight: "Beach camping on Cook Inlet" },
    ],
    gasStations: [
      { name: "Soldotna Safeway", location: "Soldotna", mile: 10, lat: 60.4864, lng: -151.0583, hasDiesel: true, hasPropane: true },
      { name: "Kenai Fred Meyer", location: "Kenai", mile: 22, lat: 60.5544, lng: -151.2583, hasDiesel: true, hasPropane: true },
    ],
    pois: [
      { name: "Kenai River Flats", type: "wildlife", lat: 60.5200, lng: -151.1000, description: "Moose habitat and bird watching", mile: 15 },
      { name: "Old Town Kenai", type: "town", lat: 60.5544, lng: -151.2583, description: "Russian Orthodox church, bluff overlook", mile: 22 },
      { name: "Captain Cook SRA", type: "camping", lat: 60.7200, lng: -151.3300, description: "Beach camping, clamming, stunning sunsets", mile: 35 },
    ],
    elevation: [
      { mile: 0, elevation: 200 }, { mile: 10, elevation: 120 }, { mile: 22, elevation: 80 },
      { mile: 35, elevation: 30 },
    ],
    coordinates: [
      { lat: 60.5100, lng: -150.7600 }, { lat: 60.4864, lng: -151.0583 },
      { lat: 60.5544, lng: -151.2583 }, { lat: 60.7200, lng: -151.3300 },
    ],
  },
];

export function getRouteById(id: string): AlaskaRoute | undefined {
  return ALASKA_ROUTES.find((r) => r.id === id);
}

export const POI_ICONS: Record<string, { icon: string; color: string }> = {
  scenic: { icon: "eye-outline", color: Colors.auroraGreen },
  wildlife: { icon: "paw-outline", color: Colors.auroraPurple },
  glacier: { icon: "snow-outline", color: Colors.auroraBlue },
  camping: { icon: "bonfire-outline", color: Colors.gold },
  town: { icon: "business-outline", color: Colors.auroraPink },
  fishing: { icon: "fish-outline", color: Colors.auroraBlue },
};
