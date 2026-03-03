import Colors from "@/constants/colors";

export interface ItineraryStop {
  id: string;
  title: string;
  location: string;
  type: "drive" | "camp" | "activity" | "sightseeing" | "town";
  routeId?: string;
  campgroundId?: string;
  eventId?: string;
  drivingMiles: number;
  drivingTime: string;
  cost: number;
  notes: string;
  icon: string;
}

export interface ItineraryDay {
  id: string;
  dayNumber: number;
  title: string;
  stops: ItineraryStop[];
  overnightCampgroundId?: string;
  overnightLocation: string;
  totalMiles: number;
  totalDriveTime: string;
  dayCost: number;
}

export interface Itinerary {
  id: string;
  name: string;
  duration: number;
  description: string;
  bestFor: string[];
  bestMonths: string;
  totalMiles: number;
  totalCost: number;
  fuelCost: number;
  campgroundCost: number;
  activityCost: number;
  highlights: string[];
  days: ItineraryDay[];
  color: string;
  icon: string;
}

export const FUEL_COST_PER_MILE = 0.45;
export const AVG_MPH_RV = 45;

export function estimateFuelCost(miles: number): number {
  return Math.round(miles * FUEL_COST_PER_MILE);
}

export function estimateDriveTime(miles: number): string {
  const hours = miles / AVG_MPH_RV;
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export const ITINERARIES: Itinerary[] = [
  {
    id: "classic-denali",
    name: "Classic Denali",
    duration: 5,
    description: "The quintessential Alaska road trip. Drive the Parks Highway from Anchorage to Denali and on to Fairbanks, then return through the best of interior Alaska.",
    bestFor: ["adventure", "family"],
    bestMonths: "June – August",
    totalMiles: 720,
    totalCost: 905,
    fuelCost: 324,
    campgroundCost: 461,
    activityCost: 120,
    highlights: ["Denali National Park", "Midnight Sun in Fairbanks", "Talkeetna village", "Wildlife viewing"],
    color: Colors.auroraGreen,
    icon: "snow-outline",
    days: [
      {
        id: "cd-1",
        dayNumber: 1,
        title: "Anchorage to Talkeetna",
        stops: [
          { id: "cd-1-1", title: "Depart Anchorage", location: "Alaska RV Rent HQ", type: "drive", routeId: "parks", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Pick up RV, orientation, hit the road!", icon: "car-outline" },
          { id: "cd-1-2", title: "Drive Parks Highway north", location: "Parks Hwy AK-3", type: "drive", routeId: "parks", drivingMiles: 113, drivingTime: "2h 30m", cost: 0, notes: "Scenic drive through Matanuska-Susitna Valley", icon: "map-outline" },
          { id: "cd-1-3", title: "Explore Talkeetna", location: "Talkeetna", type: "town", drivingMiles: 0, drivingTime: "", cost: 40, notes: "Quirky mountain town, breweries, Denali views on clear days", icon: "beer-outline" },
        ],
        overnightCampgroundId: "riley-creek",
        overnightLocation: "Talkeetna area RV park",
        totalMiles: 113,
        totalDriveTime: "2h 30m",
        dayCost: 75,
      },
      {
        id: "cd-2",
        dayNumber: 2,
        title: "Talkeetna to Denali",
        stops: [
          { id: "cd-2-1", title: "Morning in Talkeetna", location: "Talkeetna", type: "activity", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Farmers market (Sat) or Denali flightseeing", icon: "camera-outline" },
          { id: "cd-2-2", title: "Drive to Denali NP", location: "Parks Hwy", type: "drive", routeId: "parks", drivingMiles: 125, drivingTime: "2h 45m", cost: 0, notes: "Watch for moose along the highway", icon: "map-outline" },
          { id: "cd-2-3", title: "Denali Visitor Center", location: "Denali NP Entrance", type: "sightseeing", drivingMiles: 0, drivingTime: "", cost: 15, notes: "Park orientation, get shuttle tickets, sled dog demo", icon: "paw-outline" },
        ],
        overnightCampgroundId: "riley-creek",
        overnightLocation: "Riley Creek Campground",
        totalMiles: 125,
        totalDriveTime: "2h 45m",
        dayCost: 148,
      },
      {
        id: "cd-3",
        dayNumber: 3,
        title: "Denali National Park",
        stops: [
          { id: "cd-3-1", title: "Bus to Eielson Visitor Center", location: "Denali Park Road", type: "activity", drivingMiles: 0, drivingTime: "", cost: 60, notes: "8-hour round trip bus tour, wildlife viewing, Denali views", icon: "bus-outline" },
          { id: "cd-3-2", title: "Savage River Trail", location: "Mile 15, Denali", type: "sightseeing", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Easy 2-mile loop with mountain views", icon: "walk-outline" },
        ],
        overnightCampgroundId: "riley-creek",
        overnightLocation: "Riley Creek Campground",
        totalMiles: 0,
        totalDriveTime: "0",
        dayCost: 93,
      },
      {
        id: "cd-4",
        dayNumber: 4,
        title: "Denali to Fairbanks",
        stops: [
          { id: "cd-4-1", title: "Drive to Fairbanks", location: "Parks Hwy", type: "drive", routeId: "parks", drivingMiles: 125, drivingTime: "2h 45m", cost: 0, notes: "Continue north through Nenana, cross the Tanana River", icon: "map-outline" },
          { id: "cd-4-2", title: "Downtown Fairbanks", location: "Fairbanks", type: "town", drivingMiles: 0, drivingTime: "", cost: 25, notes: "Pioneer Park, ice cream at Hot Licks, antler arch", icon: "storefront-outline" },
          { id: "cd-4-3", title: "Midnight Sun experience", location: "Fairbanks", type: "activity", drivingMiles: 0, drivingTime: "", cost: 0, notes: "22+ hours of daylight in June/July — explore late!", icon: "sunny-outline" },
        ],
        overnightLocation: "Fairbanks RV park",
        totalMiles: 125,
        totalDriveTime: "2h 45m",
        dayCost: 65,
      },
      {
        id: "cd-5",
        dayNumber: 5,
        title: "Fairbanks to Anchorage (Return)",
        stops: [
          { id: "cd-5-1", title: "Return drive south", location: "Parks Hwy", type: "drive", routeId: "parks", drivingMiles: 360, drivingTime: "6h 30m", cost: 0, notes: "Long drive day — leave early, stop at Broad Pass for views", icon: "map-outline" },
          { id: "cd-5-2", title: "Broad Pass viewpoint", location: "Parks Hwy Mile 195", type: "sightseeing", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Highest point on Parks Hwy, mountain panoramas", icon: "camera-outline" },
          { id: "cd-5-3", title: "Return RV", location: "Anchorage", type: "drive", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Drop off at Alaska RV Rent", icon: "flag-outline" },
        ],
        overnightLocation: "Home",
        totalMiles: 360,
        totalDriveTime: "6h 30m",
        dayCost: 162,
      },
    ],
  },
  {
    id: "kenai-explorer",
    name: "Kenai Explorer",
    duration: 7,
    description: "The ultimate Kenai Peninsula road trip. Glaciers, whales, world-class fishing, and the end of the road in Homer — Alaska's most diverse peninsula.",
    bestFor: ["comfort", "family", "adventure"],
    bestMonths: "June – September",
    totalMiles: 540,
    totalCost: 1140,
    fuelCost: 243,
    campgroundCost: 657,
    activityCost: 240,
    highlights: ["Kenai Fjords boat tour", "Homer Spit", "Russian River fishing", "Exit Glacier hike"],
    color: Colors.auroraBlue,
    icon: "water-outline",
    days: [
      {
        id: "ke-1",
        dayNumber: 1,
        title: "Anchorage to Seward",
        stops: [
          { id: "ke-1-1", title: "Seward Highway scenic drive", location: "Seward Hwy AK-1/9", type: "drive", routeId: "seward", drivingMiles: 125, drivingTime: "2h 45m", cost: 0, notes: "One of America's most scenic highways — Turnagain Arm, mountains", icon: "map-outline" },
          { id: "ke-1-2", title: "Bird Point viewpoint", location: "Seward Hwy Mile 96", type: "sightseeing", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Watch for beluga whales and bore tides", icon: "camera-outline" },
        ],
        overnightLocation: "Seward waterfront RV park",
        totalMiles: 125,
        totalDriveTime: "2h 45m",
        dayCost: 75,
      },
      {
        id: "ke-2",
        dayNumber: 2,
        title: "Kenai Fjords & Seward",
        stops: [
          { id: "ke-2-1", title: "Kenai Fjords boat tour", location: "Seward Harbor", type: "activity", drivingMiles: 0, drivingTime: "", cost: 200, notes: "Full-day tour — whales, puffins, tidewater glaciers", icon: "boat-outline" },
          { id: "ke-2-2", title: "SeaLife Center", location: "Seward", type: "sightseeing", drivingMiles: 0, drivingTime: "", cost: 25, notes: "Marine wildlife rescue center", icon: "fish-outline" },
        ],
        overnightLocation: "Seward waterfront RV park",
        totalMiles: 0,
        totalDriveTime: "0",
        dayCost: 300,
      },
      {
        id: "ke-3",
        dayNumber: 3,
        title: "Exit Glacier & Sterling Highway",
        stops: [
          { id: "ke-3-1", title: "Exit Glacier hike", location: "Exit Glacier Rd", type: "activity", campgroundId: "exit-glacier", drivingMiles: 12, drivingTime: "20m", cost: 0, notes: "Toe of the glacier trail or Harding Icefield (strenuous)", icon: "walk-outline" },
          { id: "ke-3-2", title: "Drive Sterling Highway", location: "Sterling Hwy AK-1", type: "drive", routeId: "sterling", drivingMiles: 80, drivingTime: "1h 45m", cost: 0, notes: "Kenai River canyon, moose meadows", icon: "map-outline" },
        ],
        overnightCampgroundId: "russian-river",
        overnightLocation: "Russian River Campground",
        totalMiles: 92,
        totalDriveTime: "2h 5m",
        dayCost: 28,
      },
      {
        id: "ke-4",
        dayNumber: 4,
        title: "Russian River Fishing",
        stops: [
          { id: "ke-4-1", title: "Salmon fishing", location: "Russian River", type: "activity", drivingMiles: 0, drivingTime: "", cost: 15, notes: "Sockeye salmon (July) or silver salmon (August)", icon: "fish-outline" },
          { id: "ke-4-2", title: "Bear viewing", location: "Russian River Falls", type: "sightseeing", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Walk to falls — bears fishing for salmon", icon: "paw-outline" },
        ],
        overnightCampgroundId: "russian-river",
        overnightLocation: "Russian River Campground",
        totalMiles: 0,
        totalDriveTime: "0",
        dayCost: 43,
      },
      {
        id: "ke-5",
        dayNumber: 5,
        title: "Soldotna to Homer",
        stops: [
          { id: "ke-5-1", title: "Kenai River fishing", location: "Soldotna", type: "activity", drivingMiles: 20, drivingTime: "25m", cost: 0, notes: "World-record king salmon waters", icon: "fish-outline" },
          { id: "ke-5-2", title: "Drive to Homer", location: "Sterling Hwy", type: "drive", routeId: "sterling", drivingMiles: 75, drivingTime: "1h 40m", cost: 0, notes: "Mountain and bay views, baycrest viewpoint", icon: "map-outline" },
          { id: "ke-5-3", title: "Homer Spit exploration", location: "Homer", type: "town", drivingMiles: 0, drivingTime: "", cost: 0, notes: "4.5-mile natural land spit — shops, restaurants, charter boats", icon: "storefront-outline" },
        ],
        overnightLocation: "Homer Spit RV park",
        totalMiles: 95,
        totalDriveTime: "2h 5m",
        dayCost: 55,
      },
      {
        id: "ke-6",
        dayNumber: 6,
        title: "Homer Adventures",
        stops: [
          { id: "ke-6-1", title: "Halibut fishing charter", location: "Homer Harbor", type: "activity", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Half-day halibut charter from the Spit", icon: "fish-outline" },
          { id: "ke-6-2", title: "Kachemak Bay State Park", location: "Water taxi from Homer", type: "sightseeing", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Hike Grewingk Glacier trail", icon: "walk-outline" },
          { id: "ke-6-3", title: "Homer Farmers Market", location: "Homer Ocean Drive", type: "activity", eventId: "homer-market", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Saturday morning — fresh halibut direct from fishermen", icon: "storefront-outline" },
        ],
        overnightLocation: "Homer Spit RV park",
        totalMiles: 0,
        totalDriveTime: "0",
        dayCost: 55,
      },
      {
        id: "ke-7",
        dayNumber: 7,
        title: "Homer to Anchorage (Return)",
        stops: [
          { id: "ke-7-1", title: "Drive back to Anchorage", location: "Sterling/Seward Hwy", type: "drive", routeId: "sterling", drivingMiles: 230, drivingTime: "5h", cost: 0, notes: "Long drive — leave early, stop for photos along the way", icon: "map-outline" },
          { id: "ke-7-2", title: "Return RV", location: "Anchorage", type: "drive", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Drop off at Alaska RV Rent", icon: "flag-outline" },
        ],
        overnightLocation: "Home",
        totalMiles: 230,
        totalDriveTime: "5h",
        dayCost: 104,
      },
    ],
  },
  {
    id: "grand-loop",
    name: "The Grand Loop",
    duration: 14,
    description: "The ultimate Alaska road trip — a 1,400-mile circuit through the state's most spectacular scenery. Glaciers, volcanoes, wildlife, and the midnight sun.",
    bestFor: ["adventure"],
    bestMonths: "June – July",
    totalMiles: 1400,
    totalCost: 2650,
    fuelCost: 630,
    campgroundCost: 1420,
    activityCost: 600,
    highlights: ["Denali summit views", "Valdez glaciers", "Kenai Fjords", "Glenn Highway scenic byway", "Matanuska Glacier"],
    color: Colors.auroraPurple,
    icon: "compass-outline",
    days: [
      { id: "gl-1", dayNumber: 1, title: "Anchorage → Glenn Hwy → Matanuska Glacier", stops: [
        { id: "gl-1-1", title: "Drive Glenn Highway", location: "Glenn Hwy AK-1", type: "drive", routeId: "glenn", drivingMiles: 100, drivingTime: "2h 15m", cost: 0, notes: "Scenic byway through Chugach Mountains", icon: "map-outline" },
        { id: "gl-1-2", title: "Matanuska Glacier tour", location: "Glenn Hwy Mile 101", type: "activity", drivingMiles: 0, drivingTime: "", cost: 30, notes: "Guided glacier walk on 27-mile ice river", icon: "snow-outline" },
      ], overnightCampgroundId: "matanuska-glacier-sp", overnightLocation: "Matanuska Glacier State Rec Site", totalMiles: 100, totalDriveTime: "2h 15m", dayCost: 50 },
      { id: "gl-2", dayNumber: 2, title: "Glennallen → Richardson Hwy → Valdez", stops: [
        { id: "gl-2-1", title: "Drive to Valdez", location: "Richardson Hwy AK-4", type: "drive", routeId: "richardson", drivingMiles: 115, drivingTime: "2h 30m", cost: 0, notes: "Over Thompson Pass — stunning but challenging for RVs", icon: "map-outline" },
        { id: "gl-2-2", title: "Worthington Glacier", location: "Richardson Hwy", type: "sightseeing", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Walk-up glacier viewpoint right off the highway", icon: "snow-outline" },
      ], overnightLocation: "Valdez RV park", totalMiles: 115, totalDriveTime: "2h 30m", dayCost: 55 },
      { id: "gl-3", dayNumber: 3, title: "Valdez Glacier & Harbor", stops: [
        { id: "gl-3-1", title: "Valdez glacier cruise", location: "Valdez Harbor", type: "activity", drivingMiles: 0, drivingTime: "", cost: 120, notes: "Columbia Glacier or Prince William Sound cruise", icon: "boat-outline" },
      ], overnightLocation: "Valdez RV park", totalMiles: 0, totalDriveTime: "0", dayCost: 175 },
      { id: "gl-4", dayNumber: 4, title: "Valdez → Glennallen → Copper Center", stops: [
        { id: "gl-4-1", title: "Drive back over Thompson Pass", location: "Richardson Hwy", type: "drive", routeId: "richardson", drivingMiles: 115, drivingTime: "2h 30m", cost: 0, notes: "Equally stunning on the return", icon: "map-outline" },
        { id: "gl-4-2", title: "Wrangell-St. Elias views", location: "Copper Center", type: "sightseeing", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Views of America's largest national park", icon: "trail-sign-outline" },
      ], overnightCampgroundId: "copper-center", overnightLocation: "Copper Center Campground", totalMiles: 115, totalDriveTime: "2h 30m", dayCost: 40 },
      { id: "gl-5", dayNumber: 5, title: "Glenn Highway → Anchorage", stops: [
        { id: "gl-5-1", title: "Drive Glenn Hwy south", location: "Glenn Hwy AK-1", type: "drive", routeId: "glenn", drivingMiles: 189, drivingTime: "3h 30m", cost: 0, notes: "Lion Head and Sheep Mountain viewpoints", icon: "map-outline" },
      ], overnightCampgroundId: "eklutna-lake", overnightLocation: "Eklutna Lake Campground", totalMiles: 189, totalDriveTime: "3h 30m", dayCost: 20 },
      { id: "gl-6", dayNumber: 6, title: "Anchorage → Seward Highway → Seward", stops: [
        { id: "gl-6-1", title: "Drive Seward Highway", location: "Seward Hwy AK-1/9", type: "drive", routeId: "seward", drivingMiles: 125, drivingTime: "2h 45m", cost: 0, notes: "National Scenic Byway — Turnagain Arm views", icon: "map-outline" },
      ], overnightLocation: "Seward waterfront RV park", totalMiles: 125, totalDriveTime: "2h 45m", dayCost: 75 },
      { id: "gl-7", dayNumber: 7, title: "Kenai Fjords", stops: [
        { id: "gl-7-1", title: "Kenai Fjords boat tour", location: "Seward", type: "activity", drivingMiles: 0, drivingTime: "", cost: 200, notes: "Full-day: whales, glaciers, puffins", icon: "boat-outline" },
      ], overnightLocation: "Seward waterfront RV park", totalMiles: 0, totalDriveTime: "0", dayCost: 275 },
      { id: "gl-8", dayNumber: 8, title: "Seward → Sterling Hwy → Homer", stops: [
        { id: "gl-8-1", title: "Drive to Homer", location: "Sterling Hwy AK-1", type: "drive", routeId: "sterling", drivingMiles: 170, drivingTime: "3h 30m", cost: 0, notes: "Through Kenai NWR, mountain views", icon: "map-outline" },
      ], overnightLocation: "Homer Spit RV park", totalMiles: 170, totalDriveTime: "3h 30m", dayCost: 55 },
      { id: "gl-9", dayNumber: 9, title: "Homer Day", stops: [
        { id: "gl-9-1", title: "Homer Spit & halibut fishing", location: "Homer", type: "activity", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Explore the Spit, optional fishing charter", icon: "fish-outline" },
      ], overnightLocation: "Homer Spit RV park", totalMiles: 0, totalDriveTime: "0", dayCost: 55 },
      { id: "gl-10", dayNumber: 10, title: "Homer → Anchorage", stops: [
        { id: "gl-10-1", title: "Drive return to Anchorage", location: "Sterling/Seward Hwy", type: "drive", drivingMiles: 230, drivingTime: "5h", cost: 0, notes: "Long drive day", icon: "map-outline" },
      ], overnightLocation: "Anchorage RV park", totalMiles: 230, totalDriveTime: "5h", dayCost: 50 },
      { id: "gl-11", dayNumber: 11, title: "Anchorage → Parks Hwy → Denali", stops: [
        { id: "gl-11-1", title: "Drive Parks Highway", location: "Parks Hwy AK-3", type: "drive", routeId: "parks", drivingMiles: 237, drivingTime: "4h 15m", cost: 0, notes: "Through Talkeetna turnoff, Denali views", icon: "map-outline" },
      ], overnightCampgroundId: "riley-creek", overnightLocation: "Riley Creek Campground", totalMiles: 237, totalDriveTime: "4h 15m", dayCost: 33 },
      { id: "gl-12", dayNumber: 12, title: "Denali National Park", stops: [
        { id: "gl-12-1", title: "Bus tour deep into park", location: "Denali", type: "activity", drivingMiles: 0, drivingTime: "", cost: 60, notes: "Eielson Visitor Center bus, wildlife", icon: "bus-outline" },
      ], overnightCampgroundId: "riley-creek", overnightLocation: "Riley Creek Campground", totalMiles: 0, totalDriveTime: "0", dayCost: 93 },
      { id: "gl-13", dayNumber: 13, title: "Denali → Fairbanks", stops: [
        { id: "gl-13-1", title: "Drive to Fairbanks", location: "Parks Hwy", type: "drive", routeId: "parks", drivingMiles: 125, drivingTime: "2h 45m", cost: 0, notes: "Interior Alaska landscape", icon: "map-outline" },
        { id: "gl-13-2", title: "Explore Fairbanks", location: "Fairbanks", type: "town", drivingMiles: 0, drivingTime: "", cost: 30, notes: "Pioneer Park, Chena River walk, midnight sun", icon: "sunny-outline" },
      ], overnightLocation: "Fairbanks RV park", totalMiles: 125, totalDriveTime: "2h 45m", dayCost: 70 },
      { id: "gl-14", dayNumber: 14, title: "Fairbanks → Anchorage (Return)", stops: [
        { id: "gl-14-1", title: "Final drive south", location: "Parks Hwy", type: "drive", routeId: "parks", drivingMiles: 360, drivingTime: "6h 30m", cost: 0, notes: "Long but rewarding final drive", icon: "map-outline" },
        { id: "gl-14-2", title: "Return RV", location: "Anchorage", type: "drive", drivingMiles: 0, drivingTime: "", cost: 0, notes: "End of an epic journey!", icon: "flag-outline" },
      ], overnightLocation: "Home", totalMiles: 360, totalDriveTime: "6h 30m", dayCost: 162 },
    ],
  },
  {
    id: "quick-seward",
    name: "Quick Seward Escape",
    duration: 3,
    description: "A perfect long weekend getaway. Drive the stunning Seward Highway, explore Kenai Fjords, and see a glacier up close — all in 3 days.",
    bestFor: ["comfort", "budget", "family"],
    bestMonths: "May – September",
    totalMiles: 260,
    totalCost: 470,
    fuelCost: 117,
    campgroundCost: 128,
    activityCost: 225,
    highlights: ["Seward Highway scenic drive", "Kenai Fjords whales", "Exit Glacier"],
    color: Colors.auroraBlue,
    icon: "speedometer-outline",
    days: [
      {
        id: "qs-1",
        dayNumber: 1,
        title: "Anchorage to Seward",
        stops: [
          { id: "qs-1-1", title: "Drive Seward Highway", location: "Seward Hwy", type: "drive", routeId: "seward", drivingMiles: 125, drivingTime: "2h 45m", cost: 0, notes: "Stop at Turnagain Arm pullouts for views", icon: "map-outline" },
          { id: "qs-1-2", title: "Exit Glacier hike", location: "Kenai Fjords NP", type: "activity", campgroundId: "exit-glacier", drivingMiles: 12, drivingTime: "20m", cost: 0, notes: "Walk to the glacier toe — free and unforgettable", icon: "walk-outline" },
        ],
        overnightLocation: "Seward waterfront RV park",
        totalMiles: 137,
        totalDriveTime: "3h 5m",
        dayCost: 64,
      },
      {
        id: "qs-2",
        dayNumber: 2,
        title: "Kenai Fjords Day",
        stops: [
          { id: "qs-2-1", title: "Kenai Fjords boat tour", location: "Seward Harbor", type: "activity", drivingMiles: 0, drivingTime: "", cost: 200, notes: "Whales, puffins, calving glaciers", icon: "boat-outline" },
          { id: "qs-2-2", title: "Seward town walk", location: "Seward", type: "town", drivingMiles: 0, drivingTime: "", cost: 25, notes: "Small harbor town charm, fresh seafood dinner", icon: "restaurant-outline" },
        ],
        overnightLocation: "Seward waterfront RV park",
        totalMiles: 0,
        totalDriveTime: "0",
        dayCost: 289,
      },
      {
        id: "qs-3",
        dayNumber: 3,
        title: "Seward to Anchorage (Return)",
        stops: [
          { id: "qs-3-1", title: "Return drive", location: "Seward Hwy", type: "drive", routeId: "seward", drivingMiles: 125, drivingTime: "2h 45m", cost: 0, notes: "Different light = different views on the return", icon: "map-outline" },
          { id: "qs-3-2", title: "Return RV", location: "Anchorage", type: "drive", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Drop off at Alaska RV Rent", icon: "flag-outline" },
        ],
        overnightLocation: "Home",
        totalMiles: 125,
        totalDriveTime: "2h 45m",
        dayCost: 56,
      },
    ],
  },
  {
    id: "aurora-hunter",
    name: "Northern Lights Hunter",
    duration: 5,
    description: "Chase the aurora borealis! Late August through September, as nights return to interior Alaska. Based in Fairbanks with nightly aurora expeditions.",
    bestFor: ["adventure"],
    bestMonths: "Late Aug – September",
    totalMiles: 780,
    totalCost: 820,
    fuelCost: 351,
    campgroundCost: 349,
    activityCost: 120,
    highlights: ["Aurora viewing at Cleary Summit", "Murphy Dome 360° views", "Fairbanks midnight sun", "Chena Hot Springs"],
    color: Colors.auroraPurple,
    icon: "sparkles-outline",
    days: [
      {
        id: "ah-1",
        dayNumber: 1,
        title: "Anchorage to Denali",
        stops: [
          { id: "ah-1-1", title: "Drive Parks Highway", location: "Parks Hwy AK-3", type: "drive", routeId: "parks", drivingMiles: 237, drivingTime: "4h 15m", cost: 0, notes: "Head north for darker skies", icon: "map-outline" },
        ],
        overnightCampgroundId: "riley-creek",
        overnightLocation: "Riley Creek Campground",
        totalMiles: 237,
        totalDriveTime: "4h 15m",
        dayCost: 33,
      },
      {
        id: "ah-2",
        dayNumber: 2,
        title: "Denali Day + First Aurora Attempt",
        stops: [
          { id: "ah-2-1", title: "Denali morning hike", location: "Denali NP", type: "activity", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Horseshoe Lake trail or Savage River loop", icon: "walk-outline" },
          { id: "ah-2-2", title: "Drive to Fairbanks", location: "Parks Hwy", type: "drive", routeId: "parks", drivingMiles: 125, drivingTime: "2h 45m", cost: 0, notes: "Arrive with time to prepare for aurora hunting", icon: "map-outline" },
          { id: "ah-2-3", title: "Cleary Summit aurora viewing", location: "Steese Hwy Mile 20", type: "activity", drivingMiles: 20, drivingTime: "25m", cost: 0, notes: "Best aurora spot near Fairbanks — arrive by 10 PM", icon: "sparkles-outline" },
        ],
        overnightLocation: "Fairbanks RV park",
        totalMiles: 145,
        totalDriveTime: "3h 10m",
        dayCost: 50,
      },
      {
        id: "ah-3",
        dayNumber: 3,
        title: "Fairbanks + Murphy Dome Aurora",
        stops: [
          { id: "ah-3-1", title: "UA Museum of the North", location: "Fairbanks", type: "sightseeing", drivingMiles: 0, drivingTime: "", cost: 15, notes: "Learn about aurora science and Alaska natural history", icon: "school-outline" },
          { id: "ah-3-2", title: "Chena Hot Springs", location: "Chena Hot Springs Rd", type: "activity", drivingMiles: 60, drivingTime: "1h 15m", cost: 15, notes: "Soak in natural hot springs — they have aurora viewing too", icon: "water-outline" },
          { id: "ah-3-3", title: "Murphy Dome aurora viewing", location: "Murphy Dome Rd", type: "activity", drivingMiles: 30, drivingTime: "40m", cost: 0, notes: "360-degree panoramic aurora — bring all layers!", icon: "sparkles-outline" },
        ],
        overnightLocation: "Fairbanks RV park",
        totalMiles: 90,
        totalDriveTime: "1h 55m",
        dayCost: 80,
      },
      {
        id: "ah-4",
        dayNumber: 4,
        title: "Fairbanks Exploration + Ester Dome",
        stops: [
          { id: "ah-4-1", title: "Pioneer Park", location: "Fairbanks", type: "town", drivingMiles: 0, drivingTime: "", cost: 0, notes: "Gold Rush history, salmon bake dinner", icon: "restaurant-outline" },
          { id: "ah-4-2", title: "Gold panning experience", location: "Fairbanks", type: "activity", drivingMiles: 0, drivingTime: "", cost: 30, notes: "Pan for real gold at a historic claim", icon: "diamond-outline" },
          { id: "ah-4-3", title: "Ester Dome aurora", location: "Ester", type: "activity", drivingMiles: 10, drivingTime: "15m", cost: 0, notes: "Closest premium aurora spot to town", icon: "sparkles-outline" },
        ],
        overnightLocation: "Fairbanks RV park",
        totalMiles: 10,
        totalDriveTime: "15m",
        dayCost: 80,
      },
      {
        id: "ah-5",
        dayNumber: 5,
        title: "Fairbanks to Anchorage (Return)",
        stops: [
          { id: "ah-5-1", title: "Drive Parks Highway south", location: "Parks Hwy", type: "drive", routeId: "parks", drivingMiles: 360, drivingTime: "6h 30m", cost: 0, notes: "Broad Pass aurora pullout if leaving at night!", icon: "map-outline" },
          { id: "ah-5-2", title: "Return RV", location: "Anchorage", type: "drive", drivingMiles: 0, drivingTime: "", cost: 0, notes: "End of aurora adventure", icon: "flag-outline" },
        ],
        overnightLocation: "Home",
        totalMiles: 360,
        totalDriveTime: "6h 30m",
        dayCost: 162,
      },
    ],
  },
];

export function getItineraryById(id: string): Itinerary | undefined {
  return ITINERARIES.find((i) => i.id === id);
}
