import type { RVVehicle, Booking, ActivityItem } from "./types";

export const FLEET: RVVehicle[] = [
  {
    id: "rv-1",
    name: "Denali Explorer",
    type: "class_a",
    year: 2024,
    make: "Thor",
    model: "Palazzo 37.5",
    length: "38 ft",
    sleeps: 6,
    pricePerDay: 249,
    mileageIncluded: 100,
    extraMileRate: 0.35,
    fuelType: "Diesel",
    transmission: "Automatic",
    amenities: [
      "Full Kitchen",
      "King Bed",
      "Washer/Dryer",
      "50A Power",
      "Generator",
      "Backup Camera",
      "Leveling Jacks",
      "Heated Tanks",
    ],
    specs: [
      { label: "Length", value: "38 ft", icon: "resize-outline" },
      { label: "Sleeps", value: "6", icon: "people-outline" },
      { label: "Fresh Water", value: "100 gal", icon: "water-outline" },
      { label: "Fuel", value: "Diesel", icon: "flash-outline" },
    ],
    iconName: "rv-truck",
    accentColor: "#00E89D",
  },
  {
    id: "rv-2",
    name: "Glacier Cruiser",
    type: "class_c",
    year: 2024,
    make: "Winnebago",
    model: "View 24D",
    length: "25 ft",
    sleeps: 4,
    pricePerDay: 199,
    mileageIncluded: 100,
    extraMileRate: 0.30,
    fuelType: "Gas",
    transmission: "Automatic",
    amenities: [
      "Kitchenette",
      "Queen Bed",
      "Overhead Bunk",
      "30A Power",
      "Generator",
      "Awning",
      "Heated Tanks",
      "Bluetooth Stereo",
    ],
    specs: [
      { label: "Length", value: "25 ft", icon: "resize-outline" },
      { label: "Sleeps", value: "4", icon: "people-outline" },
      { label: "Fresh Water", value: "44 gal", icon: "water-outline" },
      { label: "Fuel", value: "Gas", icon: "flash-outline" },
    ],
    iconName: "truck",
    accentColor: "#38BDF8",
  },
  {
    id: "rv-3",
    name: "Tundra Scout",
    type: "truck_camper",
    year: 2024,
    make: "Lance",
    model: "1172",
    length: "11 ft",
    sleeps: 2,
    pricePerDay: 169,
    mileageIncluded: 150,
    extraMileRate: 0.25,
    fuelType: "Gas",
    transmission: "Automatic",
    amenities: [
      "Compact Kitchen",
      "Queen Bed",
      "Furnace",
      "Solar Panel",
      "Awning",
      "Outdoor Shower",
      "4WD Truck",
      "Bear Spray Kit",
    ],
    specs: [
      { label: "Length", value: "11 ft", icon: "resize-outline" },
      { label: "Sleeps", value: "2", icon: "people-outline" },
      { label: "Fresh Water", value: "30 gal", icon: "water-outline" },
      { label: "Fuel", value: "Gas", icon: "flash-outline" },
    ],
    iconName: "truck-outline",
    accentColor: "#8B5CF6",
  },
  {
    id: "rv-4",
    name: "Aurora Van",
    type: "campervan",
    year: 2024,
    make: "Storyteller",
    model: "Mode LT",
    length: "19 ft",
    sleeps: 2,
    pricePerDay: 149,
    mileageIncluded: 150,
    extraMileRate: 0.20,
    fuelType: "Gas",
    transmission: "Automatic",
    amenities: [
      "Mini Kitchen",
      "Convertible Bed",
      "Roof Fan",
      "Solar Panel",
      "USB Ports",
      "Swivel Seats",
      "Pop-top Roof",
      "Camp Chairs",
    ],
    specs: [
      { label: "Length", value: "19 ft", icon: "resize-outline" },
      { label: "Sleeps", value: "2", icon: "people-outline" },
      { label: "Fresh Water", value: "21 gal", icon: "water-outline" },
      { label: "Fuel", value: "Gas", icon: "flash-outline" },
    ],
    iconName: "van-utility",
    accentColor: "#F472B6",
  },
];

export function createDemoBooking(userId: string): Booking {
  const now = new Date();
  const startDate = new Date(now);
  startDate.setDate(startDate.getDate() + 12);
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 7);

  return {
    id: "bk-demo-1",
    userId,
    vehicleId: "rv-2",
    status: "confirmed",
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    pickupLocation: "Anchorage, AK",
    dropoffLocation: "Anchorage, AK",
    totalPrice: 1393,
    route: "Parks Highway to Denali",
    createdAt: now.toISOString(),
  };
}

export function createDemoActivity(): ActivityItem[] {
  const now = new Date();
  return [
    {
      id: "act-1",
      type: "booking_created",
      title: "Booking Confirmed",
      description: "Glacier Cruiser reserved for 7 days",
      timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
      icon: "checkmark-circle-outline",
      color: "#10B981",
    },
    {
      id: "act-2",
      type: "payment",
      title: "Payment Processed",
      description: "$1,393.00 charged to card ending 4242",
      timestamp: new Date(now.getTime() - 2.5 * 60 * 60 * 1000).toISOString(),
      icon: "card-outline",
      color: "#38BDF8",
    },
    {
      id: "act-3",
      type: "reminder",
      title: "Pre-Trip Checklist",
      description: "Complete your packing checklist before pickup",
      timestamp: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(),
      icon: "clipboard-outline",
      color: "#FBBF24",
    },
    {
      id: "act-4",
      type: "review",
      title: "Route Suggestion",
      description: "Parks Highway is perfect for your travel style",
      timestamp: new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString(),
      icon: "navigate-outline",
      color: "#8B5CF6",
    },
  ];
}

export function getVehicleById(id: string): RVVehicle | undefined {
  return FLEET.find((v) => v.id === id);
}
