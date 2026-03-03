import { useState } from "react";
import { View, Text, StyleSheet, Pressable, Dimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { GlassCard } from "@/components/GlassCard";
import Colors from "@/constants/colors";
import {
  TRIP_PHOTOS, TRIP_STORIES, COMMUNITY_TIPS, REVIEWS, BADGES,
  DEMO_STATS, TRAVELER_OF_MONTH,
  getTipCategoryMeta, getTierStyle,
} from "@/lib/social-data";
import type { TripPhoto, TripStory, CommunityTip, Review, Badge, TravelerStats } from "@/lib/social-data";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const GRID_GAP = 4;
const GRID_COLS = 3;
const GRID_SIZE = (SCREEN_WIDTH - 40 - GRID_GAP * (GRID_COLS - 1)) / GRID_COLS;

type SubView = "photos" | "stories" | "tips" | "reviews" | "badges";

function PhotoGridItem({ photo, index }: { photo: TripPhoto; index: number }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <Animated.View entering={FadeInDown.delay(index * 40).duration(300)}>
      <Pressable onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setExpanded(!expanded);
      }}>
        <View style={pgStyles.item}>
          <LinearGradient
            colors={photo.gradient}
            style={pgStyles.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Ionicons name={photo.icon as any} size={24} color="rgba(255,255,255,0.6)" />
            {photo.routeId && (
              <View style={pgStyles.pinBadge}>
                <Ionicons name="location" size={8} color={Colors.snow} />
              </View>
            )}
          </LinearGradient>
          {expanded && (
            <Animated.View entering={FadeIn.duration(200)}>
              <GlassCard style={pgStyles.expandedCard}>
                <Text style={pgStyles.caption}>{photo.caption}</Text>
                <View style={pgStyles.metaRow}>
                  <Ionicons name="location-outline" size={10} color={Colors.frost} />
                  <Text style={pgStyles.metaText}>{photo.location}</Text>
                </View>
                <View style={pgStyles.metaRow}>
                  <Ionicons name="heart" size={10} color={Colors.auroraPink} />
                  <Text style={pgStyles.metaText}>{photo.likes} likes · {photo.date}</Text>
                </View>
                <View style={pgStyles.tagRow}>
                  {photo.tags.map((t) => (
                    <View key={t} style={pgStyles.tag}>
                      <Text style={pgStyles.tagText}>#{t}</Text>
                    </View>
                  ))}
                </View>
              </GlassCard>
            </Animated.View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const pgStyles = StyleSheet.create({
  item: { marginBottom: GRID_GAP },
  gradient: { width: GRID_SIZE, height: GRID_SIZE, borderRadius: 8, justifyContent: "center", alignItems: "center" },
  pinBadge: { position: "absolute", top: 4, right: 4, backgroundColor: Colors.auroraGreen + "80", borderRadius: 6, width: 16, height: 16, justifyContent: "center", alignItems: "center" },
  expandedCard: { padding: 8, marginTop: 4, width: GRID_SIZE },
  caption: { fontFamily: "DMSans_500Medium", fontSize: 10, color: Colors.snow, lineHeight: 14 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 3 },
  metaText: { fontFamily: "DMSans_400Regular", fontSize: 8, color: Colors.frost },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 3, marginTop: 3 },
  tag: { backgroundColor: Colors.auroraBlue + "10", borderRadius: 4, paddingHorizontal: 4, paddingVertical: 1 },
  tagText: { fontFamily: "DMSans_400Regular", fontSize: 7, color: Colors.auroraBlue },
});

function StoryCard({ story, index }: { story: TripStory; index: number }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <Animated.View entering={FadeInDown.delay(index * 60).duration(350)}>
      <Pressable onPress={() => setExpanded(!expanded)}>
        <GlassCard style={storyStyles.card}>
          <LinearGradient
            colors={[story.color + "10", "transparent"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={storyStyles.header}>
            <View style={[storyStyles.iconWrap, { backgroundColor: story.color + "18" }]}>
              <Ionicons name={story.icon as any} size={18} color={story.color} />
            </View>
            <View style={storyStyles.headerInfo}>
              <Text style={storyStyles.title}>{story.title}</Text>
              <Text style={storyStyles.meta}>
                {story.userName} · {story.location} · {story.readTime} read
              </Text>
            </View>
          </View>
          <Text style={storyStyles.excerpt} numberOfLines={expanded ? undefined : 2}>
            {expanded ? story.body : story.excerpt}
          </Text>
          <View style={storyStyles.footer}>
            <View style={storyStyles.footerLeft}>
              <Ionicons name="heart" size={12} color={Colors.auroraPink} />
              <Text style={storyStyles.footerText}>{story.likes}</Text>
              <Ionicons name="chatbubble-outline" size={12} color={Colors.frost} />
              <Text style={storyStyles.footerText}>{story.comments}</Text>
            </View>
            <Text style={storyStyles.date}>{story.date}</Text>
          </View>
        </GlassCard>
      </Pressable>
    </Animated.View>
  );
}

const storyStyles = StyleSheet.create({
  card: { padding: 14, gap: 8, marginBottom: 10, overflow: "hidden" },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconWrap: { width: 38, height: 38, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  headerInfo: { flex: 1, gap: 2 },
  title: { fontFamily: "Outfit_600SemiBold", fontSize: 15, color: Colors.snow },
  meta: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost },
  excerpt: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost, lineHeight: 18 },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  footerLeft: { flexDirection: "row", alignItems: "center", gap: 4 },
  footerText: { fontFamily: "DMSans_500Medium", fontSize: 10, color: Colors.frost },
  date: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost },
});

function TipCard({ tip, index }: { tip: CommunityTip; index: number }) {
  const cat = getTipCategoryMeta(tip.category);
  return (
    <Animated.View entering={FadeInDown.delay(index * 50).duration(300)}>
      <GlassCard style={tipStyles.card}>
        <View style={tipStyles.header}>
          <View style={[tipStyles.catBadge, { backgroundColor: cat.color + "12", borderColor: cat.color + "25" }]}>
            <Ionicons name={cat.icon as any} size={11} color={cat.color} />
            <Text style={[tipStyles.catLabel, { color: cat.color }]}>{cat.label}</Text>
          </View>
          <View style={tipStyles.upvotes}>
            <Ionicons name="arrow-up" size={10} color={Colors.auroraGreen} />
            <Text style={tipStyles.upvoteCount}>{tip.upvotes}</Text>
          </View>
        </View>
        <Text style={tipStyles.tipText}>{tip.tip}</Text>
        <View style={tipStyles.footer}>
          <Text style={tipStyles.userName}>{tip.userName}</Text>
          <Text style={tipStyles.location}>· {tip.location} · {tip.date}</Text>
        </View>
      </GlassCard>
    </Animated.View>
  );
}

const tipStyles = StyleSheet.create({
  card: { padding: 12, gap: 6, marginBottom: 8 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  catBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  catLabel: { fontFamily: "DMSans_500Medium", fontSize: 10 },
  upvotes: { flexDirection: "row", alignItems: "center", gap: 2 },
  upvoteCount: { fontFamily: "DMSans_500Medium", fontSize: 11, color: Colors.auroraGreen },
  tipText: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.snow, lineHeight: 18 },
  footer: { flexDirection: "row", alignItems: "center", gap: 2 },
  userName: { fontFamily: "DMSans_500Medium", fontSize: 10, color: Colors.auroraBlue },
  location: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost },
});

function ReviewCard({ review, index }: { review: Review; index: number }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <Animated.View entering={FadeInDown.delay(index * 50).duration(300)}>
      <Pressable onPress={() => setExpanded(!expanded)}>
        <GlassCard style={revStyles.card}>
          <View style={revStyles.header}>
            <View style={revStyles.stars}>
              {[1, 2, 3, 4, 5].map((s) => (
                <Ionicons key={s} name={s <= review.rating ? "star" : "star-outline"} size={12} color={Colors.gold} />
              ))}
            </View>
            <View style={revStyles.typeBadge}>
              <Ionicons name={review.targetType === "campground" ? "bonfire-outline" : "map-outline"} size={9} color={Colors.frost} />
              <Text style={revStyles.typeText}>{review.targetName}</Text>
            </View>
          </View>
          <Text style={revStyles.title}>{review.title}</Text>
          <Text style={revStyles.body} numberOfLines={expanded ? undefined : 2}>{review.body}</Text>
          <View style={revStyles.footer}>
            <Text style={revStyles.userName}>{review.userName}</Text>
            {review.rvType && <Text style={revStyles.rvType}>· {review.rvType}</Text>}
            <Text style={revStyles.date}>· {review.date}</Text>
            <View style={revStyles.helpful}>
              <Ionicons name="thumbs-up-outline" size={10} color={Colors.frost} />
              <Text style={revStyles.helpfulText}>{review.helpful}</Text>
            </View>
          </View>
        </GlassCard>
      </Pressable>
    </Animated.View>
  );
}

const revStyles = StyleSheet.create({
  card: { padding: 12, gap: 6, marginBottom: 8 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  stars: { flexDirection: "row", gap: 1 },
  typeBadge: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: Colors.glass, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, borderWidth: 1, borderColor: Colors.glassBorder },
  typeText: { fontFamily: "DMSans_400Regular", fontSize: 9, color: Colors.frost },
  title: { fontFamily: "Outfit_600SemiBold", fontSize: 13, color: Colors.snow },
  body: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost, lineHeight: 18 },
  footer: { flexDirection: "row", alignItems: "center", gap: 3 },
  userName: { fontFamily: "DMSans_500Medium", fontSize: 10, color: Colors.auroraBlue },
  rvType: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost },
  date: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost },
  helpful: { flexDirection: "row", alignItems: "center", gap: 2, marginLeft: "auto" },
  helpfulText: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost },
});

function BadgeItem({ badge, index }: { badge: Badge; index: number }) {
  const tier = getTierStyle(badge.tier);
  const pct = Math.min(100, Math.round((badge.progress / badge.total) * 100));
  return (
    <Animated.View entering={FadeInDown.delay(index * 40).duration(300)}>
      <GlassCard style={[badgeStyles.card, { borderColor: badge.earned ? tier.border : Colors.glassBorder }]}>
        <View style={badgeStyles.row}>
          <View style={[badgeStyles.iconWrap, { backgroundColor: badge.earned ? badge.color + "18" : Colors.glass }]}>
            <Ionicons name={badge.icon as any} size={18} color={badge.earned ? badge.color : Colors.frost + "40"} />
          </View>
          <View style={badgeStyles.info}>
            <View style={badgeStyles.nameRow}>
              <Text style={[badgeStyles.name, !badge.earned && { color: Colors.frost + "60" }]}>{badge.name}</Text>
              {badge.earned && (
                <Ionicons name="checkmark-circle" size={12} color={Colors.auroraGreen} />
              )}
            </View>
            <Text style={badgeStyles.desc}>{badge.description}</Text>
            {!badge.earned && (
              <View style={badgeStyles.progressWrap}>
                <View style={badgeStyles.progressTrack}>
                  <View style={[badgeStyles.progressFill, { width: `${pct}%` as any, backgroundColor: badge.color }]} />
                </View>
                <Text style={badgeStyles.progressText}>{badge.progress}/{badge.total}</Text>
              </View>
            )}
          </View>
        </View>
      </GlassCard>
    </Animated.View>
  );
}

const badgeStyles = StyleSheet.create({
  card: { padding: 10, marginBottom: 6, borderWidth: 1 },
  row: { flexDirection: "row", gap: 10, alignItems: "center" },
  iconWrap: { width: 38, height: 38, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  info: { flex: 1, gap: 2 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  name: { fontFamily: "Outfit_600SemiBold", fontSize: 13, color: Colors.snow },
  desc: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost },
  progressWrap: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  progressTrack: { flex: 1, height: 4, backgroundColor: Colors.glass, borderRadius: 2, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 2 },
  progressText: { fontFamily: "DMSans_400Regular", fontSize: 9, color: Colors.frost },
});

function StatCard({ icon, value, label, color }: { icon: string; value: string | number; label: string; color: string }) {
  return (
    <View style={statStyles.card}>
      <Ionicons name={icon as any} size={16} color={color} />
      <Text style={statStyles.value}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

const statStyles = StyleSheet.create({
  card: { alignItems: "center", gap: 2, width: "30%" as any },
  value: { fontFamily: "Outfit_700Bold", fontSize: 18, color: Colors.snow },
  label: { fontFamily: "DMSans_400Regular", fontSize: 9, color: Colors.frost, textAlign: "center" },
});

function TravelerOfMonthCard() {
  const t = TRAVELER_OF_MONTH;
  return (
    <GlassCard style={tomStyles.card}>
      <LinearGradient
        colors={[Colors.auroraPurple + "10", Colors.auroraGreen + "05"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={tomStyles.header}>
        <Ionicons name="trophy" size={18} color={Colors.gold} />
        <Text style={tomStyles.headerText}>Traveler of the Month</Text>
      </View>
      <View style={tomStyles.profile}>
        <View style={tomStyles.avatar}>
          <LinearGradient colors={[Colors.gold, Colors.auroraPurple]} style={tomStyles.avatarGrad}>
            <Text style={tomStyles.avatarText}>{t.userName.charAt(0)}</Text>
          </LinearGradient>
        </View>
        <View style={tomStyles.profileInfo}>
          <Text style={tomStyles.name}>{t.userName}</Text>
          <Text style={tomStyles.location}>{t.location} · {t.travelStyle}</Text>
          <View style={tomStyles.statsRow}>
            <Text style={tomStyles.statItem}>{t.miles.toLocaleString()} mi</Text>
            <Text style={tomStyles.statItem}>{t.parks} parks</Text>
          </View>
        </View>
      </View>
      <Text style={tomStyles.quote}>"{t.quote}"</Text>
      <View style={tomStyles.badgeRow}>
        <Ionicons name="ribbon-outline" size={12} color={Colors.gold} />
        <Text style={tomStyles.badgeText}>{t.badge}</Text>
      </View>
    </GlassCard>
  );
}

const tomStyles = StyleSheet.create({
  card: { padding: 14, gap: 10, overflow: "hidden", marginBottom: 10 },
  header: { flexDirection: "row", alignItems: "center", gap: 6 },
  headerText: { fontFamily: "Outfit_600SemiBold", fontSize: 14, color: Colors.gold },
  profile: { flexDirection: "row", gap: 10, alignItems: "center" },
  avatar: {},
  avatarGrad: { width: 42, height: 42, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  avatarText: { fontFamily: "Outfit_700Bold", fontSize: 18, color: "#fff" },
  profileInfo: { flex: 1, gap: 2 },
  name: { fontFamily: "Outfit_600SemiBold", fontSize: 15, color: Colors.snow },
  location: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost },
  statsRow: { flexDirection: "row", gap: 8 },
  statItem: { fontFamily: "DMSans_500Medium", fontSize: 10, color: Colors.auroraGreen },
  quote: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost, lineHeight: 17, fontStyle: "italic" },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  badgeText: { fontFamily: "DMSans_500Medium", fontSize: 10, color: Colors.gold },
});

export function SocialView() {
  const [subView, setSubView] = useState<SubView>("photos");

  const subTabs: { key: SubView; label: string; icon: string }[] = [
    { key: "photos", label: "Photos", icon: "camera-outline" },
    { key: "stories", label: "Stories", icon: "book-outline" },
    { key: "tips", label: "Tips", icon: "bulb-outline" },
    { key: "reviews", label: "Reviews", icon: "star-outline" },
    { key: "badges", label: "Badges", icon: "ribbon-outline" },
  ];

  const earnedCount = BADGES.filter((b) => b.earned).length;

  return (
    <View style={styles.container}>
      <GlassCard style={styles.statsCard}>
        <View style={styles.statsGrid}>
          <StatCard icon="speedometer-outline" value={DEMO_STATS.milesDriven.toLocaleString()} label="Miles Driven" color={Colors.auroraBlue} />
          <StatCard icon="leaf-outline" value={DEMO_STATS.parksVisited} label="Parks Visited" color={Colors.auroraGreen} />
          <StatCard icon="bonfire-outline" value={DEMO_STATS.campgroundsStayed} label="Campgrounds" color={Colors.auroraPurple} />
          <StatCard icon="map-outline" value={DEMO_STATS.routesCompleted} label="Routes Done" color={Colors.gold} />
          <StatCard icon="paw-outline" value={DEMO_STATS.wildlifeSpotted} label="Wildlife Spotted" color={Colors.auroraGreen} />
          <StatCard icon="sunny-outline" value={DEMO_STATS.sunsetsCaught} label="Sunsets" color={Colors.gold} />
        </View>
      </GlassCard>

      <View style={styles.subToggle}>
        {subTabs.map((tab) => (
          <Pressable
            key={tab.key}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSubView(tab.key);
            }}
            style={({ pressed }) => [styles.subTab, subView === tab.key && styles.subTabActive, pressed && { opacity: 0.7 }]}
          >
            <Ionicons name={tab.icon as any} size={14} color={subView === tab.key ? Colors.auroraGreen : Colors.frost} />
            <Text style={[styles.subTabText, subView === tab.key && styles.subTabTextActive]}>{tab.label}</Text>
          </Pressable>
        ))}
      </View>

      {subView === "photos" && (
        <Animated.View entering={FadeIn.duration(300)}>
          <Text style={styles.sectionHeader}>Trip Gallery</Text>
          <Text style={styles.sectionSub}>{TRIP_PHOTOS.length} photos · Tap to expand</Text>
          <View style={styles.photoGrid}>
            {TRIP_PHOTOS.map((photo, i) => (
              <PhotoGridItem key={photo.id} photo={photo} index={i} />
            ))}
          </View>
        </Animated.View>
      )}

      {subView === "stories" && (
        <Animated.View entering={FadeIn.duration(300)}>
          <TravelerOfMonthCard />
          <Text style={styles.sectionHeader}>Trip Stories</Text>
          <Text style={styles.sectionSub}>{TRIP_STORIES.length} stories · Tap to read more</Text>
          {TRIP_STORIES.map((story, i) => (
            <StoryCard key={story.id} story={story} index={i} />
          ))}
        </Animated.View>
      )}

      {subView === "tips" && (
        <Animated.View entering={FadeIn.duration(300)}>
          <Text style={styles.sectionHeader}>Community Tips</Text>
          <Text style={styles.sectionSub}>{COMMUNITY_TIPS.length} tips from fellow RVers</Text>
          {COMMUNITY_TIPS.map((tip, i) => (
            <TipCard key={tip.id} tip={tip} index={i} />
          ))}
        </Animated.View>
      )}

      {subView === "reviews" && (
        <Animated.View entering={FadeIn.duration(300)}>
          <Text style={styles.sectionHeader}>Reviews</Text>
          <Text style={styles.sectionSub}>{REVIEWS.length} reviews · Routes & Campgrounds</Text>
          {REVIEWS.map((review, i) => (
            <ReviewCard key={review.id} review={review} index={i} />
          ))}
        </Animated.View>
      )}

      {subView === "badges" && (
        <Animated.View entering={FadeIn.duration(300)}>
          <GlassCard style={styles.badgeSummary}>
            <View style={styles.badgeSummaryRow}>
              <View style={styles.badgeSummaryItem}>
                <Text style={styles.badgeSummaryValue}>{earnedCount}</Text>
                <Text style={styles.badgeSummaryLabel}>Earned</Text>
              </View>
              <View style={styles.badgeSummaryItem}>
                <Text style={[styles.badgeSummaryValue, { color: Colors.frost }]}>{BADGES.length - earnedCount}</Text>
                <Text style={styles.badgeSummaryLabel}>In Progress</Text>
              </View>
              <View style={styles.badgeSummaryItem}>
                <Text style={[styles.badgeSummaryValue, { color: Colors.auroraPurple }]}>{BADGES.length}</Text>
                <Text style={styles.badgeSummaryLabel}>Total</Text>
              </View>
            </View>
          </GlassCard>
          <Text style={styles.sectionHeader}>Achievement Badges</Text>
          {BADGES.map((badge, i) => (
            <BadgeItem key={badge.id} badge={badge} index={i} />
          ))}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  statsCard: { padding: 14 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 14 },
  subToggle: { flexDirection: "row", gap: 4, backgroundColor: Colors.glass, borderRadius: 12, padding: 3, borderWidth: 1, borderColor: Colors.glassBorder },
  subTab: { flex: 1, alignItems: "center", gap: 2, paddingVertical: 8, borderRadius: 9 },
  subTabActive: { backgroundColor: Colors.auroraGreen + "12" },
  subTabText: { fontFamily: "DMSans_500Medium", fontSize: 9, color: Colors.frost },
  subTabTextActive: { color: Colors.auroraGreen },
  sectionHeader: { fontFamily: "Outfit_600SemiBold", fontSize: 16, color: Colors.snow },
  sectionSub: { fontFamily: "DMSans_400Regular", fontSize: 11, color: Colors.frost, marginTop: -8 },
  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: GRID_GAP },
  badgeSummary: { padding: 14, marginBottom: 4 },
  badgeSummaryRow: { flexDirection: "row", justifyContent: "space-around" },
  badgeSummaryItem: { alignItems: "center", gap: 2 },
  badgeSummaryValue: { fontFamily: "Outfit_700Bold", fontSize: 22, color: Colors.auroraGreen },
  badgeSummaryLabel: { fontFamily: "DMSans_400Regular", fontSize: 10, color: Colors.frost },
});
