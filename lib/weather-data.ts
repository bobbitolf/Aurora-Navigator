import Colors from "@/constants/colors";

export interface LocationWeather {
  id: string;
  name: string;
  region: string;
  nearestHighway: string;
  lat: number;
  lng: number;
  current: {
    temp: number;
    feelsLike: number;
    condition: WeatherCondition;
    humidity: number;
    windSpeed: number;
    windGust: number;
    windDir: string;
    visibility: number;
    uvIndex: number;
  };
  forecast: DayForecast[];
  sunrise: string;
  sunset: string;
  daylightHours: number;
  daylightMinutes: number;
  rvWarnings: string[];
}

export interface DayForecast {
  day: string;
  high: number;
  low: number;
  condition: WeatherCondition;
  precipChance: number;
  windSpeed: number;
}

export type WeatherCondition = "sunny" | "partly_cloudy" | "cloudy" | "rain" | "heavy_rain" | "fog" | "thunderstorm";

export interface AuroraViewingSpot {
  id: string;
  name: string;
  location: string;
  nearestHighway: string;
  mileMarker: number;
  lat: number;
  lng: number;
  description: string;
  lightPollution: "minimal" | "low" | "moderate";
  pavedAccess: boolean;
  parkingSpaces: number;
  bestDirection: string;
  tips: string[];
  rating: number;
}

export interface AuroraData {
  kpIndex: number;
  probability: number;
  bestTimeTonight: string;
  condition: "excellent" | "good" | "moderate" | "low" | "unlikely";
  forecast: AuroraForecastDay[];
  lastUpdated: string;
}

export interface AuroraForecastDay {
  day: string;
  kp: number;
  probability: number;
}

export interface DaylightData {
  month: string;
  monthNum: number;
  anchorage: { sunrise: string; sunset: string; hours: number };
  fairbanks: { sunrise: string; sunset: string; hours: number };
}

const WEATHER_ICONS: Record<WeatherCondition, { icon: string; color: string }> = {
  sunny: { icon: "sunny-outline", color: Colors.gold },
  partly_cloudy: { icon: "partly-sunny-outline", color: Colors.auroraBlue },
  cloudy: { icon: "cloud-outline", color: Colors.frost },
  rain: { icon: "rainy-outline", color: Colors.auroraBlue },
  heavy_rain: { icon: "thunderstorm-outline", color: Colors.auroraPurple },
  fog: { icon: "cloud-outline", color: Colors.frost },
  thunderstorm: { icon: "thunderstorm-outline", color: Colors.danger },
};

export function getWeatherIcon(condition: WeatherCondition) {
  return WEATHER_ICONS[condition];
}

export function getConditionLabel(condition: WeatherCondition): string {
  const labels: Record<WeatherCondition, string> = {
    sunny: "Sunny",
    partly_cloudy: "Partly Cloudy",
    cloudy: "Overcast",
    rain: "Light Rain",
    heavy_rain: "Heavy Rain",
    fog: "Foggy",
    thunderstorm: "Thunderstorm",
  };
  return labels[condition];
}

export const LOCATION_WEATHER: LocationWeather[] = [
  {
    id: "anchorage",
    name: "Anchorage",
    region: "Southcentral",
    nearestHighway: "Glenn / Seward Highway",
    lat: 61.2181,
    lng: -149.9003,
    current: { temp: 62, feelsLike: 59, condition: "partly_cloudy", humidity: 55, windSpeed: 8, windGust: 15, windDir: "SW", visibility: 10, uvIndex: 5 },
    forecast: [
      { day: "Today", high: 64, low: 48, condition: "partly_cloudy", precipChance: 20, windSpeed: 8 },
      { day: "Tue", high: 61, low: 46, condition: "rain", precipChance: 65, windSpeed: 12 },
      { day: "Wed", high: 58, low: 44, condition: "cloudy", precipChance: 40, windSpeed: 10 },
      { day: "Thu", high: 63, low: 47, condition: "sunny", precipChance: 10, windSpeed: 6 },
      { day: "Fri", high: 66, low: 49, condition: "sunny", precipChance: 5, windSpeed: 5 },
      { day: "Sat", high: 65, low: 48, condition: "partly_cloudy", precipChance: 25, windSpeed: 7 },
      { day: "Sun", high: 60, low: 45, condition: "rain", precipChance: 55, windSpeed: 14 },
    ],
    sunrise: "4:21 AM",
    sunset: "11:42 PM",
    daylightHours: 19,
    daylightMinutes: 21,
    rvWarnings: ["Gusty winds expected Tuesday — secure awnings"],
  },
  {
    id: "fairbanks",
    name: "Fairbanks",
    region: "Interior",
    nearestHighway: "Parks Highway (AK-3)",
    lat: 64.8378,
    lng: -147.7164,
    current: { temp: 68, feelsLike: 66, condition: "sunny", humidity: 40, windSpeed: 5, windGust: 10, windDir: "N", visibility: 15, uvIndex: 6 },
    forecast: [
      { day: "Today", high: 70, low: 50, condition: "sunny", precipChance: 5, windSpeed: 5 },
      { day: "Tue", high: 72, low: 52, condition: "sunny", precipChance: 0, windSpeed: 4 },
      { day: "Wed", high: 68, low: 48, condition: "partly_cloudy", precipChance: 15, windSpeed: 7 },
      { day: "Thu", high: 65, low: 46, condition: "rain", precipChance: 50, windSpeed: 10 },
      { day: "Fri", high: 67, low: 49, condition: "partly_cloudy", precipChance: 20, windSpeed: 6 },
      { day: "Sat", high: 71, low: 51, condition: "sunny", precipChance: 5, windSpeed: 4 },
      { day: "Sun", high: 69, low: 50, condition: "sunny", precipChance: 10, windSpeed: 5 },
    ],
    sunrise: "2:58 AM",
    sunset: "12:47 AM",
    daylightHours: 21,
    daylightMinutes: 49,
    rvWarnings: [],
  },
  {
    id: "seward",
    name: "Seward",
    region: "Kenai Peninsula",
    nearestHighway: "Seward Highway (AK-1/9)",
    lat: 60.1042,
    lng: -149.4422,
    current: { temp: 55, feelsLike: 52, condition: "cloudy", humidity: 72, windSpeed: 11, windGust: 20, windDir: "SE", visibility: 8, uvIndex: 3 },
    forecast: [
      { day: "Today", high: 57, low: 44, condition: "cloudy", precipChance: 45, windSpeed: 11 },
      { day: "Tue", high: 54, low: 42, condition: "rain", precipChance: 75, windSpeed: 16 },
      { day: "Wed", high: 52, low: 41, condition: "heavy_rain", precipChance: 85, windSpeed: 18 },
      { day: "Thu", high: 56, low: 43, condition: "cloudy", precipChance: 40, windSpeed: 12 },
      { day: "Fri", high: 58, low: 45, condition: "partly_cloudy", precipChance: 25, windSpeed: 8 },
      { day: "Sat", high: 59, low: 44, condition: "sunny", precipChance: 10, windSpeed: 6 },
      { day: "Sun", high: 56, low: 43, condition: "rain", precipChance: 60, windSpeed: 14 },
    ],
    sunrise: "4:35 AM",
    sunset: "11:28 PM",
    daylightHours: 18,
    daylightMinutes: 53,
    rvWarnings: ["Heavy rain Wed — reduce speed on Seward Highway", "High wind gusts — not recommended for high-profile RVs"],
  },
  {
    id: "homer",
    name: "Homer",
    region: "Kenai Peninsula",
    nearestHighway: "Sterling Highway (AK-1)",
    lat: 59.6425,
    lng: -151.5483,
    current: { temp: 54, feelsLike: 50, condition: "partly_cloudy", humidity: 68, windSpeed: 14, windGust: 22, windDir: "W", visibility: 12, uvIndex: 4 },
    forecast: [
      { day: "Today", high: 56, low: 42, condition: "partly_cloudy", precipChance: 30, windSpeed: 14 },
      { day: "Tue", high: 53, low: 40, condition: "rain", precipChance: 60, windSpeed: 16 },
      { day: "Wed", high: 55, low: 41, condition: "cloudy", precipChance: 45, windSpeed: 12 },
      { day: "Thu", high: 58, low: 43, condition: "sunny", precipChance: 10, windSpeed: 8 },
      { day: "Fri", high: 59, low: 44, condition: "sunny", precipChance: 5, windSpeed: 6 },
      { day: "Sat", high: 57, low: 43, condition: "partly_cloudy", precipChance: 20, windSpeed: 10 },
      { day: "Sun", high: 54, low: 41, condition: "rain", precipChance: 55, windSpeed: 15 },
    ],
    sunrise: "4:52 AM",
    sunset: "11:15 PM",
    daylightHours: 18,
    daylightMinutes: 23,
    rvWarnings: ["Windy conditions — secure loose items before driving"],
  },
  {
    id: "denali",
    name: "Denali Park",
    region: "Interior",
    nearestHighway: "Parks Highway (AK-3)",
    lat: 63.7331,
    lng: -148.9142,
    current: { temp: 58, feelsLike: 54, condition: "partly_cloudy", humidity: 50, windSpeed: 10, windGust: 18, windDir: "NW", visibility: 20, uvIndex: 5 },
    forecast: [
      { day: "Today", high: 60, low: 38, condition: "partly_cloudy", precipChance: 20, windSpeed: 10 },
      { day: "Tue", high: 58, low: 36, condition: "sunny", precipChance: 10, windSpeed: 6 },
      { day: "Wed", high: 55, low: 34, condition: "cloudy", precipChance: 35, windSpeed: 12 },
      { day: "Thu", high: 52, low: 32, condition: "rain", precipChance: 55, windSpeed: 14 },
      { day: "Fri", high: 57, low: 36, condition: "partly_cloudy", precipChance: 20, windSpeed: 8 },
      { day: "Sat", high: 61, low: 39, condition: "sunny", precipChance: 5, windSpeed: 5 },
      { day: "Sun", high: 59, low: 37, condition: "sunny", precipChance: 10, windSpeed: 7 },
    ],
    sunrise: "3:38 AM",
    sunset: "12:14 AM",
    daylightHours: 20,
    daylightMinutes: 36,
    rvWarnings: ["Temps drop below 40°F at night — winterize water lines"],
  },
  {
    id: "valdez",
    name: "Valdez",
    region: "Prince William Sound",
    nearestHighway: "Richardson Highway (AK-4)",
    lat: 61.1308,
    lng: -146.3483,
    current: { temp: 52, feelsLike: 48, condition: "fog", humidity: 85, windSpeed: 6, windGust: 12, windDir: "E", visibility: 3, uvIndex: 2 },
    forecast: [
      { day: "Today", high: 54, low: 42, condition: "fog", precipChance: 30, windSpeed: 6 },
      { day: "Tue", high: 52, low: 40, condition: "rain", precipChance: 70, windSpeed: 10 },
      { day: "Wed", high: 50, low: 39, condition: "heavy_rain", precipChance: 80, windSpeed: 15 },
      { day: "Thu", high: 53, low: 41, condition: "cloudy", precipChance: 45, windSpeed: 8 },
      { day: "Fri", high: 55, low: 42, condition: "partly_cloudy", precipChance: 25, windSpeed: 7 },
      { day: "Sat", high: 57, low: 43, condition: "sunny", precipChance: 10, windSpeed: 5 },
      { day: "Sun", high: 54, low: 41, condition: "rain", precipChance: 55, windSpeed: 12 },
    ],
    sunrise: "4:15 AM",
    sunset: "11:38 PM",
    daylightHours: 19,
    daylightMinutes: 23,
    rvWarnings: ["Fog advisory — reduce speed on Thompson Pass", "Heavy rain Wed — Richardson Hwy may have debris"],
  },
];

export const AURORA_VIEWING_SPOTS: AuroraViewingSpot[] = [
  {
    id: "cleary-summit",
    name: "Cleary Summit",
    location: "Fairbanks, Mile 20 Steese Hwy",
    nearestHighway: "Parks Highway (AK-3)",
    mileMarker: 20,
    lat: 64.9381,
    lng: -147.4692,
    description: "Premier aurora viewing location north of Fairbanks. High elevation with unobstructed northern horizon. The go-to spot for locals and visitors alike.",
    lightPollution: "minimal",
    pavedAccess: true,
    parkingSpaces: 15,
    bestDirection: "North",
    tips: ["Arrive before 10 PM for parking", "Bring a thermos — temps drop fast", "Tripod essential for photography"],
    rating: 4.9,
  },
  {
    id: "murphy-dome",
    name: "Murphy Dome",
    location: "Fairbanks area, Murphy Dome Rd",
    nearestHighway: "Parks Highway (AK-3)",
    mileMarker: 0,
    lat: 64.9517,
    lng: -148.3508,
    description: "Former military radar site with 360-degree views. One of the highest paved-access points near Fairbanks. Spectacular panoramic aurora displays.",
    lightPollution: "minimal",
    pavedAccess: true,
    parkingSpaces: 20,
    bestDirection: "All directions",
    tips: ["Road is steep — RVs should use low gear", "No cell service at the top", "Bring all supplies — nothing nearby"],
    rating: 4.8,
  },
  {
    id: "ester-dome",
    name: "Ester Dome",
    location: "Ester, west of Fairbanks",
    nearestHighway: "Parks Highway (AK-3)",
    mileMarker: 0,
    lat: 64.8764,
    lng: -148.0619,
    description: "Close to Fairbanks but above the light pollution. University of Alaska research site area with excellent northern exposure.",
    lightPollution: "low",
    pavedAccess: true,
    parkingSpaces: 10,
    bestDirection: "North",
    tips: ["Closest premium spot to Fairbanks hotels", "Can combine with Ester community visit", "Less crowded than Cleary Summit"],
    rating: 4.6,
  },
  {
    id: "hatcher-pass",
    name: "Hatcher Pass",
    location: "Palmer, Hatcher Pass Rd",
    nearestHighway: "Glenn Highway (AK-1)",
    mileMarker: 49,
    lat: 61.7764,
    lng: -149.2631,
    description: "Alpine setting with mountain backdrop. The paved section offers stunning aurora above old mining ruins. Independence Mine adds a dramatic foreground.",
    lightPollution: "low",
    pavedAccess: true,
    parkingSpaces: 30,
    bestDirection: "North",
    tips: ["Paved only to Independence Mine — don't go beyond", "Mountain backdrop makes incredible photos", "Check road conditions — closes seasonally"],
    rating: 4.7,
  },
  {
    id: "turnagain-arm",
    name: "Turnagain Arm Pullouts",
    location: "Seward Highway, Miles 90-115",
    nearestHighway: "Seward Highway (AK-1/9)",
    mileMarker: 100,
    lat: 61.0000,
    lng: -149.5000,
    description: "Multiple paved pullouts along Turnagain Arm south of Anchorage. Water reflections double the aurora display. Closest viewing to Anchorage.",
    lightPollution: "moderate",
    pavedAccess: true,
    parkingSpaces: 50,
    bestDirection: "North across Turnagain Arm",
    tips: ["Bird Point and McHugh Creek pullouts are best", "Aurora reflects on the water for dramatic photos", "20 min from Anchorage — easy to check and return"],
    rating: 4.3,
  },
  {
    id: "broad-pass",
    name: "Broad Pass",
    location: "Parks Highway, Mile 195",
    nearestHighway: "Parks Highway (AK-3)",
    mileMarker: 195,
    lat: 63.3000,
    lng: -149.1500,
    description: "Wide open tundra with minimal light pollution at the highest point on the Parks Highway. Dark skies in every direction with mountain silhouettes.",
    lightPollution: "minimal",
    pavedAccess: true,
    parkingSpaces: 12,
    bestDirection: "All directions",
    tips: ["Summit Lake Lodge nearby if you need warmth", "Very exposed — wind can be intense", "RV-friendly pullouts available"],
    rating: 4.5,
  },
];

export const AURORA_DATA: AuroraData = {
  kpIndex: 4,
  probability: 65,
  bestTimeTonight: "11:30 PM – 2:30 AM",
  condition: "good",
  forecast: [
    { day: "Tonight", kp: 4, probability: 65 },
    { day: "Tomorrow", kp: 3, probability: 45 },
    { day: "Wed", kp: 2, probability: 25 },
    { day: "Thu", kp: 5, probability: 78 },
    { day: "Fri", kp: 3, probability: 40 },
    { day: "Sat", kp: 4, probability: 60 },
    { day: "Sun", kp: 2, probability: 20 },
  ],
  lastUpdated: "12 min ago",
};

export const DAYLIGHT_DATA: DaylightData[] = [
  { month: "May", monthNum: 5, anchorage: { sunrise: "5:30 AM", sunset: "10:45 PM", hours: 17.25 }, fairbanks: { sunrise: "4:15 AM", sunset: "11:45 PM", hours: 19.5 } },
  { month: "June", monthNum: 6, anchorage: { sunrise: "4:20 AM", sunset: "11:42 PM", hours: 19.37 }, fairbanks: { sunrise: "2:58 AM", sunset: "12:47 AM", hours: 21.82 } },
  { month: "July", monthNum: 7, anchorage: { sunrise: "4:55 AM", sunset: "11:20 PM", hours: 18.42 }, fairbanks: { sunrise: "3:30 AM", sunset: "12:15 AM", hours: 20.75 } },
  { month: "August", monthNum: 8, anchorage: { sunrise: "6:05 AM", sunset: "10:10 PM", hours: 16.08 }, fairbanks: { sunrise: "5:00 AM", sunset: "11:00 PM", hours: 18.0 } },
  { month: "September", monthNum: 9, anchorage: { sunrise: "7:30 AM", sunset: "8:30 PM", hours: 13.0 }, fairbanks: { sunrise: "7:00 AM", sunset: "9:00 PM", hours: 14.0 } },
];

export function getKpColor(kp: number): string {
  if (kp <= 1) return Colors.frost;
  if (kp <= 2) return Colors.auroraBlue;
  if (kp <= 3) return Colors.auroraGreen;
  if (kp <= 4) return Colors.gold;
  if (kp <= 5) return Colors.auroraPink;
  if (kp <= 6) return Colors.auroraPurple;
  return Colors.danger;
}

export function getKpLabel(kp: number): string {
  if (kp <= 1) return "Quiet";
  if (kp <= 2) return "Low";
  if (kp <= 3) return "Moderate";
  if (kp <= 4) return "Active";
  if (kp <= 5) return "Storm";
  if (kp <= 6) return "Strong Storm";
  return "Severe Storm";
}

export function getAuroraConditionColor(condition: AuroraData["condition"]): string {
  const colors = {
    excellent: Colors.auroraGreen,
    good: Colors.gold,
    moderate: Colors.auroraBlue,
    low: Colors.frost,
    unlikely: Colors.frost,
  };
  return colors[condition];
}

export function getWeatherForRoute(routeId: string): LocationWeather[] {
  const routeLocations: Record<string, string[]> = {
    parks: ["anchorage", "denali", "fairbanks"],
    seward: ["anchorage", "seward"],
    sterling: ["seward", "homer"],
    glenn: ["anchorage", "valdez"],
    richardson: ["valdez"],
    "kenai-spur": ["homer"],
  };
  const locationIds = routeLocations[routeId] || [];
  return LOCATION_WEATHER.filter((l) => locationIds.includes(l.id));
}
