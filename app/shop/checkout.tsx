import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View, Alert, Platform } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { GlassCard } from "@/components/GlassCard";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { apiRequest } from "@/lib/query-client";
import { formatCents } from "@/lib/shop";

interface OrderResponse {
  order: {
    id: string;
    orderNumber: string;
    total: number;
    status: string;
    stripePaymentIntentId?: string | null;
  };
  items: unknown[];
  totals: { subtotal: number; shipping: number; tax: number; total: number };
  accessToken: string | null;
}

interface PaymentIntentResponse {
  paymentIntentId: string;
  clientSecret: string | null;
  publishableKey: string | null;
  mock?: boolean;
}

export default function CheckoutScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { items, toCheckoutItems, clear, subtotal } = useCart();
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState(user?.fullName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [postalCode, setPostalCode] = useState("");

  if (items.length === 0) {
    return (
      <View style={[styles.container, { padding: 24, alignItems: "center", justifyContent: "center" }]}>
        <Ionicons name="cart-outline" size={36} color={Colors.frost} />
        <Text style={styles.empty}>Your cart is empty.</Text>
      </View>
    );
  }

  async function placeOrder() {
    if (!name || !email || !line1 || !city || !stateCode || !postalCode) {
      Alert.alert("Missing details", "Please complete name, email and shipping address.");
      return;
    }
    if (stateCode.length !== 2) {
      Alert.alert("State", "Use a 2-letter state code (e.g. AK, CA).");
      return;
    }
    setSubmitting(true);
    try {
      const orderRes = await apiRequest("POST", "/api/shop/orders", {
        customerEmail: email,
        customerName: name,
        customerPhone: phone || undefined,
        shippingAddress: {
          line1,
          line2: line2 || undefined,
          city,
          state: stateCode.toUpperCase(),
          postalCode,
          country: "US",
        },
        items: toCheckoutItems(),
      });
      const order = (await orderRes.json()) as OrderResponse;
      const tokenQuery = order.accessToken ? `?token=${encodeURIComponent(order.accessToken)}` : "";

      const piRes = await apiRequest(
        "POST",
        `/api/shop/orders/${order.order.id}/payment-intent${tokenQuery}`,
      );
      const pi = (await piRes.json()) as PaymentIntentResponse;

      // No Stripe publishable key in this environment — confirm via the demo
      // confirm endpoint so the order graduates to "paid" + Printful submit.
      if (pi.mock) {
        await apiRequest(
          "POST",
          `/api/shop/orders/${order.order.id}/confirm-demo${tokenQuery}`,
        );
      }

      clear();
      router.replace({
        pathname: "/shop/order/[id]",
        params: { id: order.order.id, ...(order.accessToken ? { token: order.accessToken } : {}) },
      });
    } catch (err) {
      const msg = (err as Error).message ?? "Could not place order";
      Alert.alert("Checkout failed", msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAwareScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 20, paddingBottom: 60, gap: 14 }}
      bottomOffset={20}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.h2}>Contact</Text>
      <GlassCard style={styles.card}>
        <Field label="Full name" value={name} onChangeText={setName} placeholder="Jane Explorer" testID="checkout-name" />
        <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" placeholder="you@example.com" autoCapitalize="none" testID="checkout-email" />
        <Field label="Phone (optional)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+1 555 123 4567" />
      </GlassCard>

      <Text style={styles.h2}>Shipping address</Text>
      <GlassCard style={styles.card}>
        <Field label="Address line 1" value={line1} onChangeText={setLine1} placeholder="123 Main St" testID="checkout-line1" />
        <Field label="Address line 2" value={line2} onChangeText={setLine2} placeholder="Apt 4B (optional)" />
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 2 }}>
            <Field label="City" value={city} onChangeText={setCity} placeholder="Anchorage" testID="checkout-city" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="State" value={stateCode} onChangeText={setStateCode} placeholder="AK" autoCapitalize="characters" maxLength={2} testID="checkout-state" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="ZIP" value={postalCode} onChangeText={setPostalCode} keyboardType="number-pad" placeholder="99501" testID="checkout-zip" />
          </View>
        </View>
      </GlassCard>

      <Text style={styles.h2}>Order summary</Text>
      <GlassCard style={styles.card}>
        {items.map((it) => (
          <View key={it.key} style={styles.row}>
            <Text style={styles.itemTitle} numberOfLines={1}>
              {it.quantity} × {it.title}
            </Text>
            <Text style={styles.itemPrice}>{formatCents(it.unitPrice * it.quantity)}</Text>
          </View>
        ))}
        <View style={styles.divider} />
        <View style={styles.row}>
          <Text style={styles.sumLabel}>Subtotal</Text>
          <Text style={styles.sumValue}>{formatCents(subtotal)}</Text>
        </View>
        <Text style={styles.hint}>Shipping & 8.25% tax added at confirmation.</Text>
      </GlassCard>

      <AnimatedPressable
        onPress={placeOrder}
        style={[styles.placeBtn, submitting && { opacity: 0.6 }]}
        disabled={submitting}
        testID="checkout-place-order"
      >
        <Ionicons name={submitting ? "hourglass-outline" : "lock-closed-outline"} size={18} color={Colors.midnight} />
        <Text style={styles.placeLabel}>{submitting ? "Placing order…" : "Pay & place order"}</Text>
      </AnimatedPressable>
      <Text style={styles.legal}>
        By placing this order you agree to PickRV terms. Test environment — no real card is charged.
      </Text>
    </KeyboardAwareScrollView>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: any;
  autoCapitalize?: any;
  maxLength?: number;
  testID?: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{props.label}</Text>
      <TextInput
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        placeholderTextColor={Colors.frost + "80"}
        keyboardType={props.keyboardType}
        autoCapitalize={props.autoCapitalize ?? "sentences"}
        maxLength={props.maxLength}
        style={styles.input}
        testID={props.testID}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  h2: { fontFamily: "Outfit_700Bold", fontSize: 16, color: Colors.snow },
  card: { padding: 14, gap: 10 },
  field: { gap: 4 },
  fieldLabel: { fontFamily: "DMSans_700Bold", fontSize: 11, color: Colors.frost, letterSpacing: 0.5 },
  input: {
    backgroundColor: Colors.glassLight,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === "ios" ? 12 : 8,
    fontFamily: "DMSans_400Regular",
    fontSize: 14,
    color: Colors.snow,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  itemTitle: { fontFamily: "DMSans_400Regular", fontSize: 13, color: Colors.snow, flex: 1 },
  itemPrice: { fontFamily: "DMSans_700Bold", fontSize: 13, color: Colors.snow },
  divider: { height: 1, backgroundColor: Colors.glassBorder, marginVertical: 4 },
  sumLabel: { fontFamily: "DMSans_400Regular", fontSize: 13, color: Colors.frost },
  sumValue: { fontFamily: "Outfit_700Bold", fontSize: 16, color: Colors.snow },
  hint: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost },
  placeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: Colors.auroraGreen,
  },
  placeLabel: { fontFamily: "Outfit_700Bold", fontSize: 15, color: Colors.midnight },
  legal: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost, textAlign: "center" },
  empty: { fontFamily: "DMSans_400Regular", color: Colors.frost, marginTop: 10 },
});
