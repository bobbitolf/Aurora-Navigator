import { Stack } from "expo-router";
import Colors from "@/constants/colors";

export default function ShopLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Colors.midnight },
        headerTintColor: Colors.snow,
        headerTitleStyle: { fontFamily: "Outfit_700Bold" },
        contentStyle: { backgroundColor: Colors.midnight },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="index" options={{ title: "Shop" }} />
      <Stack.Screen name="equipment" options={{ title: "Equipment Store" }} />
      <Stack.Screen name="merch" options={{ title: "PickRV Merch" }} />
      <Stack.Screen name="state/[code]" options={{ title: "State Merch" }} />
      <Stack.Screen name="product/[id]" options={{ title: "Product" }} />
      <Stack.Screen name="merch/[id]" options={{ title: "Design" }} />
      <Stack.Screen name="cart" options={{ title: "Cart" }} />
      <Stack.Screen name="checkout" options={{ title: "Checkout", presentation: "modal" }} />
      <Stack.Screen name="orders" options={{ title: "My Orders" }} />
      <Stack.Screen name="order/[id]" options={{ title: "Order" }} />
    </Stack>
  );
}
