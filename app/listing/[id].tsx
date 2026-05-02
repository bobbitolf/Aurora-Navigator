import { useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useAuth } from "@/contexts/AuthContext";
import { useCategoryTheme } from "@/contexts/CategoryThemeContext";
import { apiRequest } from "@/lib/query-client";
import {
  CategorySlug,
  categoryAccent,
  formatCents,
  ListingDetailResponse,
} from "@/lib/marketplace";

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { user, isGuest } = useAuth();
  const { setCategory } = useCategoryTheme();
  const screenW = Dimensions.get("window").width;

  const detailQ = useQuery<ListingDetailResponse>({
    queryKey: [`/api/listings/${id}/detail`],
    enabled: !!id,
  });

  const favsQ = useQuery<{ favorites: Array<{ id: string }> }>({
    queryKey: ["/api/favorites"],
    enabled: !!user,
  });
  const isFav = !!favsQ.data?.favorites?.some((f) => f.id === id);
  const favMut = useMutation({
    mutationFn: async () => {
      if (isFav) {
        await apiRequest("DELETE", `/api/favorites/${id}`);
      } else {
        await apiRequest("POST", `/api/favorites/${id}`);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/favorites"] }),
  });

  const data = detailQ.data;
  const accent = data?.category?.accentColor || categoryAccent(data?.category?.slug as CategorySlug | undefined) || Colors.auroraGreen;

  // Apply category theme on mount
  if (data?.category?.slug) {
    setCategory(data.category.slug as CategorySlug);
  }

  if (detailQ.isLoading || !data) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={Colors.auroraGreen} />
      </View>
    );
  }

  const listing = data.listing;
  const media = data.media.length > 0 ? data.media : (listing.coverUrl ? [{ id: "cover", url: listing.coverUrl }] : []);
  const ratingNum = listing.rating != null ? Number(listing.rating) : null;
  const topPad = Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top;

  return (
    <View style={styles.container} testID="listing-detail-screen">
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        {/* Gallery */}
        <View style={[styles.gallery, { height: 320 }]}>
          {media.length > 0 ? (
            <FlatList
              data={media}
              horizontal
              pagingEnabled
              keyExtractor={(m: any) => m.id}
              showsHorizontalScrollIndicator={false}
              renderItem={({ item }: any) => (
                <Image source={{ uri: item.url }} style={{ width: screenW, height: 320 }} resizeMode="cover" />
              )}
            />
          ) : (
            <View style={[StyleSheet.absoluteFillObject, { backgroundColor: accent + "30" }]} />
          )}
          <View style={[styles.galleryOverlay, { paddingTop: topPad + 8 }]}>
            <AnimatedPressable onPress={() => router.back()} style={styles.iconBtn}>
              <Ionicons name="arrow-back" size={20} color={Colors.snow} />
            </AnimatedPressable>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {user && (
                <AnimatedPressable
                  onPress={() => favMut.mutate()}
                  style={styles.iconBtn}
                  testID="favorite-toggle"
                >
                  <Ionicons name={isFav ? "heart" : "heart-outline"} size={20} color={isFav ? Colors.danger : Colors.snow} />
                </AnimatedPressable>
              )}
              {data.vendor?.id && user && (
                <AnimatedPressable
                  onPress={() =>
                    router.push({
                      pathname: "/messages/[userId]",
                      params: { userId: data.vendor!.id! },
                    })
                  }
                  style={styles.iconBtn}
                >
                  <Ionicons name="chatbubble-outline" size={20} color={Colors.snow} />
                </AnimatedPressable>
              )}
            </View>
          </View>
          {data.category && (
            <View style={[styles.cornerBadge, { borderColor: accent }]}>
              <Text style={[styles.cornerBadgeText, { color: accent }]}>{data.category.name?.toUpperCase()}</Text>
            </View>
          )}
        </View>

        <View style={styles.body}>
          {/* Title */}
          <Text style={styles.title}>{listing.title}</Text>
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            <Text style={styles.location}>{listing.pickupCity || data.state?.name || listing.stateCode}</Text>
            {ratingNum != null && (
              <View style={styles.ratingPill}>
                <Ionicons name="star" size={12} color={Colors.gold} />
                <Text style={styles.ratingText}>
                  {ratingNum.toFixed(1)} ({listing.reviewCount} reviews)
                </Text>
              </View>
            )}
          </View>

          {/* Vendor */}
          {data.vendor?.name && (
            <View style={styles.vendorCard}>
              <View style={styles.vendorAvatar}>
                <Text style={styles.vendorAvatarText}>{data.vendor.name.slice(0, 1).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.vendorName}>{data.vendor.name}</Text>
                <Text style={styles.vendorMeta}>
                  {data.vendor.city || ""} · {Number(data.vendor.rating ?? 0).toFixed(1)} ★ ·{" "}
                  {data.vendor.reviewCount ?? 0} reviews
                </Text>
              </View>
              {user && data.vendor.id && (
                <AnimatedPressable
                  onPress={() => router.push({ pathname: "/messages/[userId]", params: { userId: data.vendor!.id! } })}
                  style={[styles.smallCta, { borderColor: accent }]}
                >
                  <Ionicons name="chatbubble-outline" size={14} color={accent} />
                  <Text style={[styles.smallCtaText, { color: accent }]}>Message</Text>
                </AnimatedPressable>
              )}
            </View>
          )}

          {/* Description */}
          {listing.description && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>About this rental</Text>
              <Text style={styles.bodyText}>{listing.description}</Text>
            </View>
          )}

          {/* Specs */}
          {Array.isArray(listing.specs) && listing.specs.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Specs</Text>
              <View style={styles.specGrid}>
                {listing.specs.map((s, i) => (
                  <View key={i} style={styles.specItem}>
                    <Ionicons name={s.icon as any} size={16} color={accent} />
                    <View>
                      <Text style={styles.specVal}>{s.value}</Text>
                      <Text style={styles.specLabel}>{s.label}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Amenities */}
          {Array.isArray(listing.amenities) && listing.amenities.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Included</Text>
              <View style={styles.amenityWrap}>
                {listing.amenities.map((a) => (
                  <View key={a} style={styles.amenityChip}>
                    <Ionicons name="checkmark" size={12} color={accent} />
                    <Text style={styles.amenityText}>{a}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Pricing */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pricing</Text>
            <View style={styles.priceRow}><Text style={styles.priceLabel}>Daily rate</Text><Text style={styles.priceVal}>{formatCents(listing.pricePerDay)}</Text></View>
            {listing.cleaningFee > 0 && (
              <View style={styles.priceRow}><Text style={styles.priceLabel}>Cleaning fee</Text><Text style={styles.priceVal}>{formatCents(listing.cleaningFee)}</Text></View>
            )}
            {listing.securityDeposit > 0 && (
              <View style={styles.priceRow}><Text style={styles.priceLabel}>Security deposit (refundable)</Text><Text style={styles.priceVal}>{formatCents(listing.securityDeposit)}</Text></View>
            )}
          </View>

          {/* Reviews */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reviews ({data.reviews.length})</Text>
            {data.reviews.length === 0 ? (
              <Text style={styles.bodyText}>No reviews yet.</Text>
            ) : (
              data.reviews.slice(0, 5).map((r) => (
                <View key={r.id} style={styles.reviewItem}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={styles.reviewName}>{r.customerName ?? "PickRV traveler"}</Text>
                    <View style={{ flexDirection: "row", gap: 2, alignItems: "center" }}>
                      <Ionicons name="star" size={11} color={Colors.gold} />
                      <Text style={styles.reviewRating}>{r.rating}/5</Text>
                    </View>
                  </View>
                  {r.title && <Text style={styles.reviewTitle}>{r.title}</Text>}
                  {r.body && <Text style={styles.reviewBody}>{r.body}</Text>}
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>

      {/* Sticky CTA */}
      <View style={[styles.stickyCta, { paddingBottom: insets.bottom + 12 }]}>
        <View>
          <Text style={[styles.priceVal, { color: accent, fontSize: 20 }]}>{formatCents(listing.pricePerDay)}</Text>
          <Text style={styles.priceLabel}>per day</Text>
        </View>
        <AnimatedPressable
          onPress={() => {
            if (!user) {
              router.push("/auth");
              return;
            }
            router.push({ pathname: "/booking/new", params: { listingId: listing.id } });
          }}
          style={[styles.bookCta, { backgroundColor: accent }]}
          disabled={isGuest && !user}
          testID="book-now-cta"
        >
          <Text style={styles.bookCtaText}>{user ? "Book now" : "Sign in to book"}</Text>
          <Ionicons name="arrow-forward" size={16} color={Colors.midnight} />
        </AnimatedPressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.midnight },
  loading: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: Colors.midnight },
  gallery: { width: "100%", backgroundColor: Colors.glass, position: "relative" },
  galleryOverlay: { position: "absolute", top: 0, left: 0, right: 0, padding: 16, flexDirection: "row", justifyContent: "space-between" },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: "rgba(11,17,32,0.6)",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: Colors.glassBorder,
  },
  cornerBadge: {
    position: "absolute", bottom: 14, left: 14,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12,
    backgroundColor: "rgba(11,17,32,0.7)",
    borderWidth: 1,
  },
  cornerBadgeText: { fontFamily: "DMSans_700Bold", fontSize: 10, letterSpacing: 0.5 },
  body: { padding: 20, gap: 14 },
  title: { fontFamily: "Outfit_700Bold", fontSize: 26, color: Colors.snow },
  location: { fontFamily: "DMSans_500Medium", fontSize: 13, color: Colors.frost },
  ratingPill: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingText: { fontFamily: "DMSans_600SemiBold", fontSize: 12, color: Colors.snow },
  vendorCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 12, borderRadius: 14, borderWidth: 1, borderColor: Colors.glassBorder, backgroundColor: Colors.glass,
  },
  vendorAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.auroraGreen + "30", alignItems: "center", justifyContent: "center" },
  vendorAvatarText: { fontFamily: "Outfit_700Bold", color: Colors.auroraGreen, fontSize: 16 },
  vendorName: { fontFamily: "Outfit_600SemiBold", color: Colors.snow, fontSize: 14 },
  vendorMeta: { fontFamily: "DMSans_400Regular", color: Colors.frost, fontSize: 11 },
  smallCta: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, borderWidth: 1 },
  smallCtaText: { fontFamily: "DMSans_600SemiBold", fontSize: 11 },
  section: { marginTop: 18, gap: 10 },
  sectionTitle: { fontFamily: "Outfit_700Bold", color: Colors.snow, fontSize: 16 },
  bodyText: { fontFamily: "DMSans_400Regular", fontSize: 13, color: Colors.ice, lineHeight: 20 },
  specGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  specItem: {
    flexDirection: "row", gap: 8, alignItems: "center",
    backgroundColor: Colors.glass, borderColor: Colors.glassBorder, borderWidth: 1,
    paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, minWidth: "45%",
  },
  specVal: { fontFamily: "Outfit_600SemiBold", color: Colors.snow, fontSize: 13 },
  specLabel: { fontFamily: "DMSans_400Regular", color: Colors.frost, fontSize: 10 },
  amenityWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  amenityChip: {
    flexDirection: "row", gap: 4, alignItems: "center",
    backgroundColor: Colors.glass, borderColor: Colors.glassBorder, borderWidth: 1,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14,
  },
  amenityText: { fontFamily: "DMSans_500Medium", color: Colors.snow, fontSize: 11 },
  priceRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  priceLabel: { fontFamily: "DMSans_400Regular", color: Colors.frost, fontSize: 12 },
  priceVal: { fontFamily: "Outfit_600SemiBold", color: Colors.snow, fontSize: 13 },
  reviewItem: {
    padding: 12, borderRadius: 12, borderWidth: 1, borderColor: Colors.glassBorder,
    backgroundColor: Colors.glass, gap: 4, marginBottom: 8,
  },
  reviewName: { fontFamily: "Outfit_600SemiBold", color: Colors.snow, fontSize: 13 },
  reviewRating: { fontFamily: "DMSans_600SemiBold", color: Colors.snow, fontSize: 11 },
  reviewTitle: { fontFamily: "Outfit_600SemiBold", color: Colors.snow, fontSize: 12 },
  reviewBody: { fontFamily: "DMSans_400Regular", color: Colors.ice, fontSize: 12, lineHeight: 18 },
  stickyCta: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingTop: 14,
    backgroundColor: Colors.midnight, borderTopWidth: 1, borderTopColor: Colors.glassBorder,
  },
  bookCta: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 14, paddingHorizontal: 20, borderRadius: 24 },
  bookCtaText: { fontFamily: "Outfit_700Bold", color: Colors.midnight, fontSize: 14 },
});
