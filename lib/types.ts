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

export interface Vehicle {
  id: string;
  name: string;
  type: VehicleType;
  pricePerDay: number;
  capacity: number;
  features: string[];
  iconName: string;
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
