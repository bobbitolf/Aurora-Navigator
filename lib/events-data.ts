import Colors from "@/constants/colors";

export type EventCategory = "festival" | "wildlife" | "fishing" | "tour" | "market" | "celebration" | "sport";

export interface AlaskaEvent {
  id: string;
  name: string;
  category: EventCategory;
  startDate: string;
  endDate: string;
  month: number;
  endMonth?: number;
  location: string;
  nearestHighway: string;
  description: string;
  tips: string[];
  icon: string;
  color: string;
  urgency: "dont_miss" | "popular" | "seasonal" | null;
  allSummer?: boolean;
}

export interface WildlifeSeason {
  id: string;
  species: string;
  season: string;
  months: number[];
  locations: string[];
  icon: string;
  color: string;
  description: string;
  bestViewing: string;
}

export interface SalmonRun {
  id: string;
  species: string;
  month: number;
  monthLabel: string;
  rivers: string[];
  icon: string;
  color: string;
}

export const CATEGORY_META: Record<EventCategory, { label: string; icon: string; color: string }> = {
  festival: { label: "Festivals", icon: "musical-notes-outline", color: Colors.auroraPurple },
  wildlife: { label: "Wildlife", icon: "paw-outline", color: Colors.auroraGreen },
  fishing: { label: "Fishing", icon: "fish-outline", color: Colors.auroraBlue },
  tour: { label: "Tours", icon: "boat-outline", color: Colors.auroraPink },
  market: { label: "Markets", icon: "storefront-outline", color: Colors.gold },
  celebration: { label: "Celebrations", icon: "sparkles-outline", color: Colors.auroraGreen },
  sport: { label: "Sports", icon: "trophy-outline", color: Colors.gold },
};

export const EVENTS: AlaskaEvent[] = [
  {
    id: "midnight-sun",
    name: "Midnight Sun Festival",
    category: "celebration",
    startDate: "Jun 21",
    endDate: "Jun 21",
    month: 6,
    location: "Fairbanks",
    nearestHighway: "Parks Highway (AK-3)",
    description: "Celebrate the summer solstice with 22+ hours of daylight. Downtown street fair, live music, midnight baseball game, and the famous Midnight Sun Run.",
    tips: ["Book accommodations months ahead", "Bring an eye mask for sleeping", "The Midnight Sun Baseball Game starts at 10:30 PM with no artificial lights"],
    icon: "sunny-outline",
    color: Colors.gold,
    urgency: "dont_miss",
  },
  {
    id: "state-fair",
    name: "Alaska State Fair",
    category: "festival",
    startDate: "Aug 22",
    endDate: "Sep 2",
    month: 8,
    endMonth: 9,
    location: "Palmer",
    nearestHighway: "Glenn Highway (AK-1)",
    description: "Alaska's biggest event! Giant vegetables (100lb+ cabbages), carnival rides, live concerts, rodeo, and the best food scene in the state.",
    tips: ["Go on a weekday to avoid crowds", "Don't miss the giant vegetable weigh-off", "Try the salmon corn chowder and reindeer sausage"],
    icon: "ribbon-outline",
    color: Colors.auroraGreen,
    urgency: "dont_miss",
  },
  {
    id: "silver-salmon-derby",
    name: "Seward Silver Salmon Derby",
    category: "fishing",
    startDate: "Aug 9",
    endDate: "Aug 17",
    month: 8,
    location: "Seward",
    nearestHighway: "Seward Highway (AK-1/9)",
    description: "Alaska's most prestigious fishing tournament. Compete for cash prizes while targeting silver salmon in Resurrection Bay.",
    tips: ["Charter boats book up months in advance", "Entry fee includes chance at $10,000+ prizes", "Non-anglers can enjoy the weigh-in station drama"],
    icon: "trophy-outline",
    color: Colors.gold,
    urgency: "popular",
  },
  {
    id: "bear-paw",
    name: "Bear Paw Festival",
    category: "festival",
    startDate: "Jul 11",
    endDate: "Jul 13",
    month: 7,
    location: "Eagle River",
    nearestHighway: "Glenn Highway (AK-1)",
    description: "Three days of community fun — parade, carnival, running events, live music, and the famous Slippery Salmon Toss competition.",
    tips: ["The Slippery Salmon Toss is hilarious and free to watch", "Great for families with kids", "Eagle River is just 20 min from Anchorage"],
    icon: "paw-outline",
    color: Colors.auroraPink,
    urgency: "popular",
  },
  {
    id: "forest-fair",
    name: "Girdwood Forest Fair",
    category: "festival",
    startDate: "Jul 4",
    endDate: "Jul 6",
    month: 7,
    location: "Girdwood",
    nearestHighway: "Seward Highway (AK-1/9)",
    description: "Artisan craft fair in the rainforest! Handmade goods, live music stages, organic food vendors, and a magical atmosphere under old-growth spruce.",
    tips: ["Cash only for most vendors", "Wear rain layers — Girdwood is the rainforest", "Kids' area has free face painting and activities"],
    icon: "leaf-outline",
    color: Colors.auroraPurple,
    urgency: "popular",
  },
  {
    id: "bluegrass",
    name: "Talkeetna Bluegrass Festival",
    category: "festival",
    startDate: "Aug 1",
    endDate: "Aug 3",
    month: 8,
    location: "Talkeetna",
    nearestHighway: "Parks Highway (AK-3)",
    description: "Three days of bluegrass and folk music with Denali views. Camp on-site, enjoy local brews, and experience small-town Alaska charm.",
    tips: ["On-site camping is included with your ticket", "Talkeetna has great restaurants and bars", "Clear days offer stunning Denali views from the festival grounds"],
    icon: "musical-notes-outline",
    color: Colors.auroraBlue,
    urgency: "popular",
  },
  {
    id: "halibut-derby",
    name: "Homer Jackpot Halibut Derby",
    category: "fishing",
    startDate: "May 1",
    endDate: "Sep 15",
    month: 5,
    endMonth: 9,
    location: "Homer",
    nearestHighway: "Sterling Highway (AK-1)",
    description: "All-summer fishing competition in the Halibut Capital of the World. Cash prizes for the largest halibut caught each day and for the season.",
    tips: ["Half-day charters are available from Homer Spit", "Season-long derby — enter anytime", "Homer Spit has great restaurants for your catch"],
    icon: "fish-outline",
    color: Colors.auroraBlue,
    urgency: "seasonal",
    allSummer: true,
  },
  {
    id: "whale-watching",
    name: "Whale Watching Season",
    category: "tour",
    startDate: "May 1",
    endDate: "Sep 30",
    month: 5,
    endMonth: 9,
    location: "Kenai Fjords / Seward",
    nearestHighway: "Seward Highway (AK-1/9)",
    description: "Humpback whales, orcas, gray whales, and sea otters in Resurrection Bay and Kenai Fjords. Full-day and half-day boat tours from Seward.",
    tips: ["Book a full-day tour to see tidewater glaciers AND whales", "Take motion sickness medication before boarding", "Waterproof layers and binoculars are essential"],
    icon: "water-outline",
    color: Colors.auroraBlue,
    urgency: "seasonal",
    allSummer: true,
  },
  {
    id: "bear-viewing",
    name: "Roadside Bear Viewing",
    category: "wildlife",
    startDate: "Jul 1",
    endDate: "Sep 30",
    month: 7,
    endMonth: 9,
    location: "Statewide — Homer, Sterling Hwy, Denali",
    nearestHighway: "Sterling Highway (AK-1)",
    description: "Brown and black bears are highly active along salmon streams. Best roadside viewing at Russian River, Brooks Falls (day trip from Homer), and Denali Park Road.",
    tips: ["Keep 100 yards from bears — use telephoto lenses", "Carry bear spray on all hikes", "Russian River has viewing platforms with guaranteed sightings in July"],
    icon: "paw-outline",
    color: Colors.auroraGreen,
    urgency: "dont_miss",
  },
  {
    id: "anchorage-market",
    name: "Anchorage Saturday Market",
    category: "market",
    startDate: "May 10",
    endDate: "Sep 13",
    month: 5,
    endMonth: 9,
    location: "Anchorage Downtown",
    nearestHighway: "Glenn Highway / Seward Highway",
    description: "Alaska's largest open-air market. Local produce, handmade crafts, Native art, smoked salmon, and live entertainment every Saturday.",
    tips: ["Arrive early for the best selection", "Try the birch syrup and smoked salmon samples", "ATM on site but cash preferred by many vendors"],
    icon: "storefront-outline",
    color: Colors.gold,
    urgency: null,
    allSummer: true,
  },
  {
    id: "talkeetna-market",
    name: "Talkeetna Farmers Market",
    category: "market",
    startDate: "May 17",
    endDate: "Sep 6",
    month: 5,
    endMonth: 9,
    location: "Talkeetna Village Park",
    nearestHighway: "Parks Highway (AK-3)",
    description: "Small-town charm with local produce, baked goods, handmade soaps, and mountain views. Every Saturday morning.",
    tips: ["Combine with a Talkeetna town walk and brewery visit", "Local honey and jams make great souvenirs", "Views of Denali from the park on clear days"],
    icon: "storefront-outline",
    color: Colors.gold,
    urgency: null,
    allSummer: true,
  },
  {
    id: "homer-market",
    name: "Homer Farmers Market",
    category: "market",
    startDate: "May 24",
    endDate: "Sep 13",
    month: 5,
    endMonth: 9,
    location: "Homer Ocean Drive",
    nearestHighway: "Sterling Highway (AK-1)",
    description: "Oceanside market with local seafood, organic vegetables, artisan crafts, and live music. Saturdays with Kachemak Bay backdrop.",
    tips: ["Fresh halibut and salmon available direct from fishermen", "The ocean views from the market are spectacular", "Combine with a visit to Homer Spit"],
    icon: "storefront-outline",
    color: Colors.gold,
    urgency: null,
    allSummer: true,
  },
  {
    id: "july-4th",
    name: "4th of July Celebrations",
    category: "celebration",
    startDate: "Jul 4",
    endDate: "Jul 4",
    month: 7,
    location: "Statewide",
    nearestHighway: "All highways",
    description: "Fireworks at midnight sun! Parades in Seward (oldest in Alaska since 1915), Anchorage, Fairbanks. The famous Mt. Marathon Race in Seward — 3,022ft mountain sprint.",
    tips: ["Seward's Mt. Marathon Race is a must-see spectacle", "Anchorage has the largest fireworks show", "Book everything weeks ahead — it's the busiest travel weekend"],
    icon: "star-outline",
    color: Colors.danger,
    urgency: "dont_miss",
  },
  {
    id: "solstice-events",
    name: "Summer Solstice Celebrations",
    category: "celebration",
    startDate: "Jun 20",
    endDate: "Jun 22",
    month: 6,
    location: "Anchorage / Statewide",
    nearestHighway: "All highways",
    description: "The longest day of the year! Anchorage's Mayor's Marathon, outdoor concerts, solstice yoga, and community gatherings celebrating endless daylight.",
    tips: ["In Fairbanks, the sun barely dips below the horizon", "Great photography opportunity — golden hour lasts for hours", "Layer up — evenings are cool even in June"],
    icon: "sunny-outline",
    color: Colors.gold,
    urgency: "popular",
  },
];

export const SALMON_RUNS: SalmonRun[] = [
  { id: "kings-jun", species: "King Salmon", month: 6, monthLabel: "June", rivers: ["Kenai River", "Copper River", "Kasilof River"], icon: "fish-outline", color: Colors.gold },
  { id: "sockeye-jul", species: "Sockeye Salmon", month: 7, monthLabel: "July", rivers: ["Russian River", "Kenai River", "Kasilof River"], icon: "fish-outline", color: Colors.danger },
  { id: "pink-jul", species: "Pink Salmon", month: 7, monthLabel: "July", rivers: ["Resurrection Creek", "Valdez streams", "Prince William Sound"], icon: "fish-outline", color: Colors.auroraPink },
  { id: "silver-aug", species: "Silver Salmon", month: 8, monthLabel: "August", rivers: ["Seward", "Homer", "Kenai River", "Bird Creek"], icon: "fish-outline", color: Colors.auroraBlue },
];

export const WILDLIFE_SEASONS: WildlifeSeason[] = [
  {
    id: "whales",
    species: "Humpback & Orca Whales",
    season: "May – September",
    months: [5, 6, 7, 8, 9],
    locations: ["Kenai Fjords", "Resurrection Bay", "Prince William Sound"],
    icon: "water-outline",
    color: Colors.auroraBlue,
    description: "Humpbacks feed in nutrient-rich waters. Orca pods hunt in family groups.",
    bestViewing: "Full-day boat tour from Seward",
  },
  {
    id: "bears",
    species: "Brown & Black Bears",
    season: "July – September",
    months: [7, 8, 9],
    locations: ["Russian River", "Brooks Falls", "Denali", "Homer"],
    icon: "paw-outline",
    color: Colors.auroraGreen,
    description: "Bears congregate at salmon streams during spawning runs. Peak viewing mid-July through August.",
    bestViewing: "Russian River viewing platforms",
  },
  {
    id: "moose",
    species: "Moose",
    season: "May – September",
    months: [5, 6, 7, 8, 9],
    locations: ["Kenai NWR", "Denali", "Anchorage area", "Palmer"],
    icon: "leaf-outline",
    color: Colors.auroraPurple,
    description: "Cows with calves in spring, bulls in velvet through summer. Commonly seen roadside.",
    bestViewing: "Dawn and dusk along highways",
  },
  {
    id: "eagles",
    species: "Bald Eagles",
    season: "May – September",
    months: [5, 6, 7, 8, 9],
    locations: ["Homer Spit", "Haines", "Kenai River", "Seward"],
    icon: "eye-outline",
    color: Colors.snow,
    description: "Alaska has more bald eagles than all other states combined. Nest near coastlines and rivers.",
    bestViewing: "Homer Spit — eagles everywhere",
  },
  {
    id: "puffins",
    species: "Puffins & Seabirds",
    season: "June – August",
    months: [6, 7, 8],
    locations: ["Kenai Fjords", "Kachemak Bay", "Resurrection Bay"],
    icon: "happy-outline",
    color: Colors.auroraPink,
    description: "Horned and tufted puffins nest on rocky islands. Best seen on boat tours.",
    bestViewing: "Kenai Fjords boat tour",
  },
];

export const MONTHS = [
  { num: 5, name: "May", short: "May" },
  { num: 6, name: "June", short: "Jun" },
  { num: 7, name: "July", short: "Jul" },
  { num: 8, name: "August", short: "Aug" },
  { num: 9, name: "September", short: "Sep" },
];

export function getEventsForMonth(month: number): AlaskaEvent[] {
  return EVENTS.filter((e) => {
    if (e.allSummer) return true;
    if (e.endMonth) return month >= e.month && month <= e.endMonth;
    return e.month === month;
  });
}

export function getEventsByCategory(category: EventCategory): AlaskaEvent[] {
  return EVENTS.filter((e) => e.category === category);
}

export function getEventsNearRoute(routeId: string): AlaskaEvent[] {
  const routeHighways: Record<string, string[]> = {
    parks: ["Parks Highway (AK-3)", "All highways"],
    seward: ["Seward Highway (AK-1/9)", "All highways"],
    sterling: ["Sterling Highway (AK-1)", "All highways"],
    glenn: ["Glenn Highway (AK-1)", "All highways"],
    richardson: ["Richardson Highway (AK-4)", "All highways"],
    "kenai-spur": ["Sterling Highway (AK-1)", "All highways"],
  };
  const highways = routeHighways[routeId] || [];
  return EVENTS.filter((e) => highways.some((h) => e.nearestHighway.includes(h.replace(" (AK-3)", "").replace(" (AK-1/9)", "").replace(" (AK-1)", "").replace(" (AK-4)", "")) || e.nearestHighway === "All highways"));
}
