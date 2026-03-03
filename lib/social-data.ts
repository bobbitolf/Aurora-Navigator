import Colors from "@/constants/colors";

export interface TripPhoto {
  id: string;
  userId: string;
  userName: string;
  caption: string;
  location: string;
  routeId?: string;
  campgroundId?: string;
  tags: string[];
  likes: number;
  date: string;
  gradient: [string, string];
  icon: string;
}

export interface TripStory {
  id: string;
  userId: string;
  userName: string;
  title: string;
  excerpt: string;
  body: string;
  routeId?: string;
  location: string;
  date: string;
  readTime: string;
  likes: number;
  comments: number;
  color: string;
  icon: string;
}

export interface CommunityTip {
  id: string;
  userId: string;
  userName: string;
  routeId?: string;
  campgroundId?: string;
  location: string;
  tip: string;
  category: "driving" | "camping" | "wildlife" | "weather" | "food" | "gear";
  upvotes: number;
  date: string;
}

export interface Review {
  id: string;
  userId: string;
  userName: string;
  targetType: "campground" | "route";
  targetId: string;
  targetName: string;
  rating: number;
  title: string;
  body: string;
  date: string;
  helpful: number;
  rvType?: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  tier: "bronze" | "silver" | "gold" | "aurora";
  earned: boolean;
  progress: number;
  total: number;
}

export interface TravelerStats {
  milesDriven: number;
  parksVisited: number;
  campgroundsStayed: number;
  routesCompleted: number;
  photosShared: number;
  tipsGiven: number;
  reviewsWritten: number;
  daysOnRoad: number;
  wildlifeSpotted: number;
  sunsetsCaught: number;
}

export interface TravelerOfMonth {
  userName: string;
  location: string;
  miles: number;
  parks: number;
  quote: string;
  travelStyle: string;
  badge: string;
}

export const TRAVELER_OF_MONTH: TravelerOfMonth = {
  userName: "Sarah & Mike",
  location: "Portland, OR",
  miles: 2340,
  parks: 8,
  quote: "Alaska changed our lives. The midnight sun, the bears at Russian River, the aurora over Fairbanks — we'll never forget this trip.",
  travelStyle: "Adventure",
  badge: "Grand Loop Champion",
};

export const DEMO_STATS: TravelerStats = {
  milesDriven: 1247,
  parksVisited: 5,
  campgroundsStayed: 8,
  routesCompleted: 3,
  photosShared: 24,
  tipsGiven: 7,
  reviewsWritten: 4,
  daysOnRoad: 12,
  wildlifeSpotted: 15,
  sunsetsCaught: 9,
};

export const BADGES: Badge[] = [
  { id: "first-mile", name: "First Mile", description: "Start your Alaska RV adventure", icon: "flag-outline", color: Colors.auroraGreen, tier: "bronze", earned: true, progress: 1, total: 1 },
  { id: "road-warrior", name: "Road Warrior", description: "Drive 500 miles across Alaska", icon: "car-outline", color: Colors.auroraBlue, tier: "silver", earned: true, progress: 500, total: 500 },
  { id: "mile-master", name: "Mile Master", description: "Drive 1,000 miles across Alaska", icon: "speedometer-outline", color: Colors.gold, tier: "gold", earned: true, progress: 1247, total: 1000 },
  { id: "grand-tour", name: "Grand Tour", description: "Drive 2,000 miles in a single trip", icon: "earth-outline", color: Colors.auroraPurple, tier: "aurora", earned: false, progress: 1247, total: 2000 },
  { id: "park-ranger", name: "Park Ranger", description: "Visit 3 national/state parks", icon: "leaf-outline", color: Colors.auroraGreen, tier: "silver", earned: true, progress: 5, total: 3 },
  { id: "park-legend", name: "Park Legend", description: "Visit all 6 parks in the app", icon: "trophy-outline", color: Colors.gold, tier: "gold", earned: false, progress: 5, total: 6 },
  { id: "night-owl", name: "Night Owl", description: "Camp at 5 different campgrounds", icon: "moon-outline", color: Colors.auroraPurple, tier: "silver", earned: true, progress: 8, total: 5 },
  { id: "aurora-chaser", name: "Aurora Chaser", description: "Witness the northern lights", icon: "sparkles-outline", color: Colors.auroraPink, tier: "aurora", earned: false, progress: 0, total: 1 },
  { id: "wildlife-watcher", name: "Wildlife Watcher", description: "Spot 10 wildlife species", icon: "paw-outline", color: Colors.auroraGreen, tier: "silver", earned: true, progress: 15, total: 10 },
  { id: "storyteller", name: "Storyteller", description: "Share 5 trip photos", icon: "camera-outline", color: Colors.auroraBlue, tier: "bronze", earned: true, progress: 24, total: 5 },
  { id: "community-hero", name: "Community Hero", description: "Write 3 reviews", icon: "chatbubble-outline", color: Colors.gold, tier: "bronze", earned: true, progress: 4, total: 3 },
  { id: "glacier-walker", name: "Glacier Walker", description: "Visit Exit Glacier or Matanuska", icon: "snow-outline", color: Colors.auroraBlue, tier: "gold", earned: true, progress: 1, total: 1 },
];

export const TRIP_PHOTOS: TripPhoto[] = [
  { id: "p1", userId: "demo", userName: "You", caption: "Sunrise over Denali — waited 3 days for this clear view!", location: "Denali National Park", routeId: "parks", tags: ["denali", "sunrise", "mountains"], likes: 42, date: "Aug 2026", gradient: [Colors.auroraPurple, Colors.auroraBlue], icon: "sunny-outline" },
  { id: "p2", userId: "demo", userName: "You", caption: "Mama bear and cubs at Russian River", location: "Russian River", campgroundId: "russian-river", tags: ["wildlife", "bears", "fishing"], likes: 87, date: "Jul 2026", gradient: [Colors.auroraGreen, "#0d3320"], icon: "paw-outline" },
  { id: "p3", userId: "demo", userName: "You", caption: "Homer Spit at golden hour — 4.5 miles of paradise", location: "Homer", routeId: "sterling", tags: ["homer", "sunset", "coast"], likes: 63, date: "Jul 2026", gradient: [Colors.gold, "#4a3500"], icon: "sunny-outline" },
  { id: "p4", userId: "demo", userName: "You", caption: "Exit Glacier up close — the scale is unreal", location: "Kenai Fjords NP", campgroundId: "exit-glacier", tags: ["glacier", "hiking", "kenai"], likes: 55, date: "Jul 2026", gradient: [Colors.auroraBlue, "#0a1929"], icon: "snow-outline" },
  { id: "p5", userId: "demo", userName: "You", caption: "Midnight sun over Fairbanks — 11 PM and still bright", location: "Fairbanks", routeId: "parks", tags: ["midnight-sun", "fairbanks", "summer"], likes: 71, date: "Jun 2026", gradient: [Colors.gold, Colors.auroraPurple], icon: "sunny-outline" },
  { id: "p6", userId: "demo", userName: "You", caption: "Our RV at Riley Creek — Denali right out the window", location: "Riley Creek CG", campgroundId: "riley-creek", tags: ["camping", "denali", "rv"], likes: 38, date: "Aug 2026", gradient: [Colors.auroraGreen, Colors.auroraBlue], icon: "car-outline" },
  { id: "p7", userId: "community", userName: "Jake T.", caption: "Whale breach in Kenai Fjords — once in a lifetime!", location: "Kenai Fjords", routeId: "seward", tags: ["whales", "wildlife", "ocean"], likes: 124, date: "Jul 2026", gradient: [Colors.auroraBlue, "#001a33"], icon: "water-outline" },
  { id: "p8", userId: "community", userName: "Lisa M.", caption: "Matanuska Glacier walk — felt like another planet", location: "Glenn Highway", routeId: "glenn", tags: ["glacier", "hiking", "glenn"], likes: 96, date: "Jun 2026", gradient: [Colors.frost, "#2a3a4a"], icon: "snow-outline" },
  { id: "p9", userId: "community", userName: "The Johnsons", caption: "Family fishing at the Kenai — the kids caught their first salmon!", location: "Kenai River", routeId: "sterling", tags: ["fishing", "family", "kenai"], likes: 78, date: "Jul 2026", gradient: [Colors.auroraGreen, Colors.gold], icon: "fish-outline" },
];

export const TRIP_STORIES: TripStory[] = [
  {
    id: "s1",
    userId: "demo",
    userName: "You",
    title: "The Day Denali Came Out",
    excerpt: "After 3 cloudy days at Riley Creek, we woke to crystal clear skies. The mountain was massive, filling the entire horizon...",
    body: "After 3 cloudy days at Riley Creek, we woke to crystal clear skies. The mountain was massive, filling the entire horizon. They say only 30% of visitors actually see the summit — we got lucky. We grabbed the first shuttle bus to Eielson Visitor Center, and the 8-hour journey through Denali's backcountry was worth every minute. Caribou crossed right in front of us. A grizzly was digging for roots on a hillside 200 yards away. And at every turn, Denali towered above.",
    routeId: "parks",
    location: "Denali National Park",
    date: "Aug 15, 2026",
    readTime: "3 min",
    likes: 34,
    comments: 8,
    color: Colors.auroraGreen,
    icon: "snow-outline",
  },
  {
    id: "s2",
    userId: "demo",
    userName: "You",
    title: "Midnight Sun Fishing at Russian River",
    excerpt: "11 PM and the sun was still up. The sockeye were running thick. Bears on both banks...",
    body: "11 PM and the sun was still up. The sockeye were running thick — you could see them pushing upstream in waves of crimson. Bears on both banks, fishing alongside us, completely unbothered. We caught our limit in under 2 hours, then just stood in the river watching the bears work. One sow with two cubs came within 50 feet and never even looked our way. This is what Alaska is about.",
    routeId: "sterling",
    location: "Russian River",
    date: "Jul 22, 2026",
    readTime: "2 min",
    likes: 56,
    comments: 12,
    color: Colors.auroraBlue,
    icon: "fish-outline",
  },
  {
    id: "s3",
    userId: "community",
    userName: "Adventure Amy",
    title: "RV-ing Thompson Pass in the Rain",
    excerpt: "They told us not to take the Class A over Thompson Pass. We did it anyway...",
    body: "They told us not to take the Class A over Thompson Pass. We did it anyway. The Richardson Highway through Keystone Canyon was breathtaking — waterfalls cascading down 1,000-foot walls on both sides. Thompson Pass itself was a white-knuckle experience at 2,678 feet, but the views of Worthington Glacier made it all worth it. Valdez was the reward — Columbia Glacier cruise the next morning was the highlight of our entire trip.",
    routeId: "richardson",
    location: "Thompson Pass → Valdez",
    date: "Jul 5, 2026",
    readTime: "4 min",
    likes: 89,
    comments: 21,
    color: Colors.auroraPurple,
    icon: "rainy-outline",
  },
];

export const COMMUNITY_TIPS: CommunityTip[] = [
  { id: "t1", userId: "u1", userName: "RoadTrip Rick", routeId: "parks", location: "Parks Highway", tip: "Fill up gas in Cantwell (mile 210) — next station is 80 miles. RV fuel stops are scarce on this stretch.", category: "driving", upvotes: 45, date: "Aug 2026" },
  { id: "t2", userId: "u2", userName: "Camping Kate", campgroundId: "riley-creek", location: "Riley Creek", tip: "Sites 20-35 have the best Denali views and morning sun. Request one when you arrive — first come, first served.", category: "camping", upvotes: 38, date: "Jul 2026" },
  { id: "t3", userId: "u3", userName: "Wildlife Will", routeId: "seward", location: "Seward Highway", tip: "Stop at Bird Point (mile 96) around sunset. Beluga whales chase salmon in Turnagain Arm — magical.", category: "wildlife", upvotes: 62, date: "Jun 2026" },
  { id: "t4", userId: "u4", userName: "Foodie Fiona", location: "Homer", tip: "Skip the tourist restaurants on the Spit. La Baleine Café has the best halibut tacos in Alaska. Cash only.", category: "food", upvotes: 51, date: "Jul 2026" },
  { id: "t5", userId: "u5", userName: "Gear Gary", location: "All Routes", tip: "Bring a windshield sun shade for midnight sun sleeping. Even blackout curtains can't block 22 hours of daylight.", category: "gear", upvotes: 73, date: "Jun 2026" },
  { id: "t6", userId: "u6", userName: "Weather Wendy", routeId: "richardson", location: "Thompson Pass", tip: "Check webcams before driving Thompson Pass — fog can roll in fast. Also carry chains even in summer.", category: "weather", upvotes: 41, date: "Jul 2026" },
  { id: "t7", userId: "u7", userName: "Camp Chris", campgroundId: "russian-river", location: "Russian River", tip: "Bear canisters are required. Store ALL food in your RV with windows closed. We had a bear try our door handle at 3 AM.", category: "camping", upvotes: 88, date: "Jul 2026" },
  { id: "t8", userId: "u8", userName: "Trail Tina", routeId: "glenn", location: "Glenn Highway", tip: "Stop at Sheep Mountain Lodge (mile 113) for pie and wifi. The sheep viewing from the parking lot is incredible.", category: "driving", upvotes: 34, date: "Aug 2026" },
];

export const REVIEWS: Review[] = [
  { id: "r1", userId: "demo", userName: "You", targetType: "campground", targetId: "riley-creek", targetName: "Riley Creek Campground", rating: 5, title: "The gold standard of Denali camping", body: "Large, level RV sites with full hookups. Short walk to the visitor center. We saw moose on our site twice. The shuttle system is convenient and the rangers are incredibly helpful.", date: "Aug 2026", helpful: 12, rvType: "Class C" },
  { id: "r2", userId: "demo", userName: "You", targetType: "route", targetId: "seward", targetName: "Seward Highway", rating: 5, title: "America's most scenic drive — no contest", body: "Every mile is stunning. Turnagain Arm views, mountain passes, and the wildlife! We saw moose, eagles, and beluga whales all in one drive. Take your time and stop at every pullout.", date: "Jul 2026", helpful: 23, rvType: "Class C" },
  { id: "r3", userId: "demo", userName: "You", targetType: "campground", targetId: "russian-river", targetName: "Russian River Campground", rating: 4, title: "Amazing fishing, just watch for bears", body: "Prime salmon fishing right from camp. The bears are real though — had one in camp at 3 AM. Bring bear spray and use the food storage lockers. Sites are a bit tight for larger RVs.", date: "Jul 2026", helpful: 18, rvType: "Class C" },
  { id: "r4", userId: "u2", userName: "Camping Kate", targetType: "campground", targetId: "exit-glacier", targetName: "Exit Glacier Campground", rating: 4, title: "Small but perfectly located", body: "Walk to Exit Glacier trailhead. Sites are small — best for vans and truck campers. No hookups but the setting is unbeatable. Book way in advance for July.", date: "Jun 2026", helpful: 9 },
  { id: "r5", userId: "u3", userName: "Wildlife Will", targetType: "route", targetId: "parks", targetName: "Parks Highway", rating: 4, title: "The classic Alaska drive", body: "Talkeetna detour is a must. The highway itself is well-maintained and RV-friendly. Denali views start around mile 160 on clear days. Gas stations are spaced reasonably.", date: "Aug 2026", helpful: 15, rvType: "Class A" },
  { id: "r6", userId: "u4", userName: "Foodie Fiona", targetType: "route", targetId: "sterling", targetName: "Sterling Highway", rating: 5, title: "Homer or bust!", body: "The drive from Soldotna to Homer is one of the most beautiful stretches of road in the world. Baycrest Hill viewpoint is mandatory. Homer Spit is the perfect destination.", date: "Jul 2026", helpful: 20 },
];

const TIP_CATEGORY_META: Record<string, { icon: string; color: string; label: string }> = {
  driving: { icon: "car-outline", color: Colors.auroraBlue, label: "Driving" },
  camping: { icon: "bonfire-outline", color: Colors.auroraGreen, label: "Camping" },
  wildlife: { icon: "paw-outline", color: Colors.auroraPurple, label: "Wildlife" },
  weather: { icon: "cloud-outline", color: Colors.frost, label: "Weather" },
  food: { icon: "restaurant-outline", color: Colors.gold, label: "Food" },
  gear: { icon: "construct-outline", color: Colors.auroraPink, label: "Gear" },
};

export function getTipCategoryMeta(category: string) {
  return TIP_CATEGORY_META[category] || TIP_CATEGORY_META.driving;
}

const TIER_STYLES: Record<string, { bg: string; border: string; label: string }> = {
  bronze: { bg: "#8B451310", border: "#8B451330", label: "Bronze" },
  silver: { bg: Colors.frost + "10", border: Colors.frost + "30", label: "Silver" },
  gold: { bg: Colors.gold + "10", border: Colors.gold + "30", label: "Gold" },
  aurora: { bg: Colors.auroraPurple + "10", border: Colors.auroraPurple + "30", label: "Aurora" },
};

export function getTierStyle(tier: string) {
  return TIER_STYLES[tier] || TIER_STYLES.bronze;
}
