export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string;
  onboardingCompleted: boolean;
  preferredVehicleType: VehicleType | null;
  travelStyle: TravelStyle | null;
  notificationsEnabled: boolean;
  useMetric: boolean;
}

export type VehicleType = "class_a" | "class_c" | "truck_camper" | "campervan";
export type TravelStyle = "adventure" | "comfort" | "budget" | "family";

export interface RVVehicle {
  id: string;
  name: string;
  type: VehicleType;
  year: number;
  make: string;
  model: string;
  length: string;
  sleeps: number;
  pricePerDay: number;
  mileageIncluded: number;
  extraMileRate: number;
  fuelType: string;
  transmission: string;
  amenities: string[];
  specs: VehicleSpec[];
  iconName: string;
  accentColor: string;
}

export interface VehicleSpec {
  label: string;
  value: string;
  icon: string;
}

export type BookingStatus =
  | "pending"
  | "confirmed"
  | "pickup"
  | "on_road"
  | "return"
  | "completed"
  | "cancelled"
  | "refunded";

export interface Booking {
  id: string;
  userId: string;
  vehicleId: string;
  status: BookingStatus;
  startDate: string;
  endDate: string;
  pickupLocation: string;
  dropoffLocation: string;
  totalPrice: number;
  route: string;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  type: "booking_created" | "status_changed" | "review" | "payment" | "reminder";
  title: string;
  description: string;
  timestamp: string;
  icon: string;
  color: string;
}

export interface AlaskaRoute {
  id: string;
  name: string;
  distance: string;
  highlight: string;
  iconName: string;
}

export interface AlaskaEvent {
  id: string;
  name: string;
  date: string;
  location: string;
  iconName: string;
}
