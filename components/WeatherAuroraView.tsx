import { useState, useEffect } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeInDown, FadeIn,
  useSharedValue, useAnimatedStyle, withTiming, withDelay, withRepeat, withSequence,
  Easing,
} from "react-native-reanimated";
import { GlassCard } from "@/components/GlassCard";
import Colors from "@/constants/colors";
import {
  LOCATION_WEATHER, AURORA_VIEWING_SPOTS, AURORA_DATA, DAYLIGHT_DATA,
  getWeatherIcon, getConditionLabel, getKpColor, getKpLabel,
  getAuroraConditionColor, getWeatherForRoute,
} from "@/lib/weather-data";
import type { LocationWeather, AuroraViewingSpot } from "@/lib/weather-data";

type SubView = "weather" | "aurora" | "daylight";

function AuroraProbabilityRing({ probability, kp }: { probability: number; kp: number }) {
  const progress = useSharedValue(0);
  const glow = useSharedValue(0.3);

  useEffect(() => {
    progress.value = withDelay(200, withTiming(probability / 100, { duration: 1200, easing: Easing.out(Easing.cubic) }));
    glow.value = withRepeat(withSequence(
      withTiming(0.8, { duration: 2000 }),
      withTiming(0.3, { duration: 2000 }),
    ), -1, true);
  }, [probability]);

  const ringColor = getKpColor(kp);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.6 + glow.value * 0.4,
  }));

  const segments = 36;
  const filledSegments = Math.round((probability / 100) * segments);

  return (
    <Animated.View style={[styles.ringContainer, ringStyle]}>
      <View style={styles.ringOuter}>
        {Array.from({ length: segments }).map((_, i) => {
          const angle = (i * 360) / segments - 90;
          const rad = (angle * Math.PI) / 180;
          const radius = 68;
          const x = Math.cos(rad) * radius;
          const y = Math.sin(rad) * radius;
          const filled = i < filledSegments;
          return (
            <View
              key={i}
              style={[
                styles.ringSegment,
                {
                  left: 75 + x - 3,
                  top: 75 + y - 3,
                  backgroundColor: filled ? ringColor : Colors.glacier,
                  transform: [{ rotate: `${angle + 90}deg` }],
                },
              ]}
            />
          );
        })}
        <View style={styles.ringCenter}>
          <Text style={[styles.ringPercent, { color: ringColor }]}>{probability}%</Text>
          <Text style={styles.ringLabel}>Aurora</Text>
        </View>
      </View>
    </Animated.View>
  );
}

function KPGauge({ kp }: { kp: number }) {
  const fillWidth = useSharedValue(0);

  useEffect(() => {
    fillWidth.value = withDelay(300, withTiming((kp / 9) * 100, { duration: 1000, easing: Easing.out(Easing.cubic) }));
  }, [kp]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${fillWidth.value}%` as any,
  }));

  return (
    <View style={styles.kpGauge}>
      <View style={styles.kpHeader}>
        <Text style={styles.kpTitle}>KP Index</Text>
        <View style={styles.kpValueBadge}>
          <Text style={[styles.kpValue, { color: getKpColor(kp) }]}>{kp}</Text>
          <Text style={[styles.kpLabel, { color: getKpColor(kp) }]}>{getKpLabel(kp)}</Text>
        </View>
      </View>
      <View style={styles.kpTrack}>
        <Animated.View style={[styles.kpFill, fillStyle]}>
          <LinearGradient
            colors={[Colors.auroraGreen, Colors.gold, Colors.auroraPurple, Colors.danger]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>
      <View style={styles.kpScale}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <Text key={n} style={[styles.kpScaleNum, n === kp && { color: getKpColor(kp), fontFamily: "Outfit_600SemiBold" }]}>
            {n}
          </Text>
        ))}
      </View>
    </View>
  );
}

function DaylightBar({ hours, maxHours, label, sunrise, sunset }: { hours: number; maxHours: number; label: string; sunrise: string; sunset: string }) {
  const barWidth = useSharedValue(0);

  useEffect(() => {
    barWidth.value = withDelay(200, withTiming((hours / maxHours) * 100, { duration: 800, easing: Easing.out(Easing.cubic) }));
  }, [hours]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${barWidth.value}%` as any,
  }));

  return (
    <View style={styles.daylightRow}>
      <Text style={styles.daylightLabel}>{label}</Text>
      <View style={styles.daylightTrack}>
        <Animated.View style={[styles.daylightFill, barStyle]}>
          <LinearGradient
            colors={[Colors.gold + "60", Colors.gold, Colors.gold + "60"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>
      <View style={styles.daylightTimes}>
        <Text style={styles.daylightHoursText}>{hours.toFixed(1)}h</Text>
      </View>
    </View>
  );
}

function ForecastDayCard({ forecast, index }: { forecast: LocationWeather["forecast"][number]; index: number }) {
  const icon = getWeatherIcon(forecast.condition);
  return (
    <Animated.View entering={FadeInDown.delay(index * 40).duration(250)} style={styles.forecastDay}>
      <Text style={styles.forecastDayLabel}>{forecast.day}</Text>
      <Ionicons name={icon.icon as any} size={20} color={icon.color} />
      <Text style={styles.forecastHigh}>{forecast.high}°</Text>
      <Text style={styles.forecastLow}>{forecast.low}°</Text>
      <View style={styles.forecastPrecip}>
        <Ionicons name="water-outline" size={9} color={Colors.auroraBlue} />
        <Text style={styles.forecastPrecipText}>{forecast.precipChance}%</Text>
      </View>
    </Animated.View>
  );
}

function WeatherLocationCard({ location, index }: { location: LocationWeather; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const icon = getWeatherIcon(location.current.condition);

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).duration(350)}>
      <Pressable onPress={() => setExpanded(!expanded)}>
        <GlassCard style={styles.weatherCard}>
          <View style={styles.weatherTop}>
            <View style={styles.weatherLeft}>
              <Text style={styles.weatherCity}>{location.name}</Text>
              <Text style={styles.weatherRegion}>{location.region}</Text>
            </View>
            <View style={styles.weatherRight}>
              <View style={styles.weatherTempRow}>
                <Ionicons name={icon.icon as any} size={24} color={icon.color} />
                <Text style={styles.weatherTemp}>{location.current.temp}°F</Text>
              </View>
              <Text style={styles.weatherCondition}>{getConditionLabel(location.current.condition)}</Text>
            </View>
          </View>

          <View style={styles.weatherMeta}>
            <View style={styles.weatherMetaItem}>
              <Ionicons name="water-outline" size={11} color={Colors.auroraBlue} />
              <Text style={styles.weatherMetaText}>{location.current.humidity}%</Text>
            </View>
            <View style={styles.weatherMetaItem}>
              <Ionicons name="speedometer-outline" size={11} color={Colors.frost} />
              <Text style={styles.weatherMetaText}>{location.current.windSpeed} mph {location.current.windDir}</Text>
            </View>
            <View style={styles.weatherMetaItem}>
              <Ionicons name="sunny-outline" size={11} color={Colors.gold} />
              <Text style={styles.weatherMetaText}>UV {location.current.uvIndex}</Text>
            </View>
          </View>

          <View style={styles.sunTimes}>
            <View style={styles.sunItem}>
              <Ionicons name="sunny-outline" size={12} color={Colors.gold} />
              <Text style={styles.sunText}>{location.sunrise}</Text>
            </View>
            <View style={styles.daylightMini}>
              <Text style={styles.daylightMiniText}>{location.daylightHours}h {location.daylightMinutes}m daylight</Text>
            </View>
            <View style={styles.sunItem}>
              <Ionicons name="moon-outline" size={12} color={Colors.auroraPurple} />
              <Text style={styles.sunText}>{location.sunset}</Text>
            </View>
          </View>

          {location.rvWarnings.length > 0 && (
            <View style={styles.warningSection}>
              {location.rvWarnings.map((w) => (
                <View key={w} style={styles.warningRow}>
                  <Ionicons name="warning-outline" size={12} color={Colors.gold} />
                  <Text style={styles.warningText}>{w}</Text>
                </View>
              ))}
            </View>
          )}

          {expanded && (
            <Animated.View entering={FadeIn.duration(250)} style={styles.forecastGrid}>
              <Text style={styles.forecastTitle}>7-Day Forecast</Text>
              <View style={styles.forecastRow}>
                {location.forecast.map((f, i) => (
                  <ForecastDayCard key={f.day} forecast={f} index={i} />
                ))}
              </View>
            </Animated.View>
          )}

          <View style={styles.expandHint}>
            <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={14} color={Colors.frost} />
          </View>
        </GlassCard>
      </Pressable>
    </Animated.View>
  );
}

function AuroraSpotCard({ spot, index }: { spot: AuroraViewingSpot; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const pollutionColors = { minimal: Colors.auroraGreen, low: Colors.gold, moderate: Colors.auroraPink };

  return (
    <Animated.View entering={FadeInDown.delay(index * 50).duration(300)}>
      <Pressable onPress={() => setExpanded(!expanded)}>
        <GlassCard style={styles.spotCard}>
          <View style={styles.spotTop}>
            <View style={[styles.spotIcon, { backgroundColor: Colors.auroraPurple + "18" }]}>
              <Ionicons name="sparkles-outline" size={18} color={Colors.auroraPurple} />
            </View>
            <View style={styles.spotInfo}>
              <Text style={styles.spotName}>{spot.name}</Text>
              <Text style={styles.spotLocation}>{spot.location}</Text>
            </View>
            <View style={styles.spotRating}>
              <Ionicons name="star" size={11} color={Colors.gold} />
              <Text style={styles.spotRatingText}>{spot.rating}</Text>
            </View>
          </View>

          <View style={styles.spotMeta}>
            <View style={[styles.spotBadge, { borderColor: pollutionColors[spot.lightPollution] + "40" }]}>
              <View style={[styles.spotDot, { backgroundColor: pollutionColors[spot.lightPollution] }]} />
              <Text style={[styles.spotBadgeText, { color: pollutionColors[spot.lightPollution] }]}>
                {spot.lightPollution} light
              </Text>
            </View>
            <View style={styles.spotBadge}>
              <Ionicons name="car-outline" size={9} color={Colors.frost} />
              <Text style={styles.spotBadgeText}>Paved access</Text>
            </View>
            <View style={styles.spotBadge}>
              <Ionicons name="compass-outline" size={9} color={Colors.frost} />
              <Text style={styles.spotBadgeText}>{spot.bestDirection}</Text>
            </View>
            <View style={styles.spotBadge}>
              <Ionicons name="resize-outline" size={9} color={Colors.frost} />
              <Text style={styles.spotBadgeText}>{spot.parkingSpaces} spots</Text>
            </View>
          </View>

          {expanded && (
            <Animated.View entering={FadeIn.duration(250)} style={styles.spotExpanded}>
              <Text style={styles.spotDesc}>{spot.description}</Text>
              <View style={styles.spotTips}>
                {spot.tips.map((tip) => (
                  <View key={tip} style={styles.spotTipRow}>
                    <Ionicons name="checkmark-circle-outline" size={11} color={Colors.auroraPurple} />
                    <Text style={styles.spotTipText}>{tip}</Text>
                  </View>
                ))}
              </View>
            </Animated.View>
          )}
        </GlassCard>
      </Pressable>
    </Animated.View>
  );
}

interface Props {
  selectedRouteId: string | null;
}

export function WeatherAuroraView({ selectedRouteId }: Props) {
  const [subView, setSubView] = useState<SubView>("weather");

  const displayLocations = selectedRouteId
    ? getWeatherForRoute(selectedRouteId)
    : LOCATION_WEATHER;

  return (
    <Animated.View entering={FadeIn.duration(300)} style={styles.container}>
      <View style={styles.subToggle}>
        {([
          { key: "weather" as SubView, label: "Weather", icon: "partly-sunny-outline" },
          { key: "aurora" as SubView, label: "Aurora", icon: "sparkles-outline" },
          { key: "daylight" as SubView, label: "Daylight", icon: "sunny-outline" },
        ]).map((item) => (
          <Pressable
            key={item.key}
            onPress={() => setSubView(item.key)}
            style={[styles.subBtn, subView === item.key && styles.subBtnActive]}
          >
            <Ionicons
              name={item.icon as any}
              size={14}
              color={subView === item.key ? Colors.auroraGreen : Colors.frost}
            />
            <Text style={[styles.subLabel, subView === item.key && styles.subLabelActive]}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {subView === "weather" && (
        <>
          <Text style={styles.sectionTitle}>
            {selectedRouteId ? "Route Weather" : "Alaska Weather"}
          </Text>
          <Text style={styles.sectionSub}>
            {displayLocations.length} location{displayLocations.length !== 1 ? "s" : ""} · tap for 7-day forecast
          </Text>
          {displayLocations.map((loc, i) => (
            <WeatherLocationCard key={loc.id} location={loc} index={i} />
          ))}
        </>
      )}

      {subView === "aurora" && (
        <>
          <GlassCard style={styles.auroraHero}>
            <LinearGradient
              colors={[Colors.auroraPurple + "12", Colors.auroraGreen + "08", "transparent"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Text style={styles.auroraHeroTitle}>Aurora Forecast</Text>
            <Text style={styles.auroraUpdated}>Updated {AURORA_DATA.lastUpdated}</Text>

            <View style={styles.auroraCenter}>
              <AuroraProbabilityRing probability={AURORA_DATA.probability} kp={AURORA_DATA.kpIndex} />
            </View>

            <KPGauge kp={AURORA_DATA.kpIndex} />

            <View style={styles.auroraBestTime}>
              <Ionicons name="moon-outline" size={14} color={Colors.auroraPurple} />
              <Text style={styles.auroraBestTimeText}>
                Best viewing: {AURORA_DATA.bestTimeTonight}
              </Text>
            </View>

            <Text style={styles.auroraForecastTitle}>7-Day Aurora Forecast</Text>
            <View style={styles.auroraForecastRow}>
              {AURORA_DATA.forecast.map((day, i) => (
                <Animated.View key={day.day} entering={FadeInDown.delay(i * 50).duration(250)} style={styles.auroraForecastDay}>
                  <Text style={styles.auroraForecastLabel}>{day.day}</Text>
                  <View style={[styles.auroraForecastKP, { borderColor: getKpColor(day.kp) + "50" }]}>
                    <Text style={[styles.auroraForecastKPText, { color: getKpColor(day.kp) }]}>
                      {day.kp}
                    </Text>
                  </View>
                  <Text style={styles.auroraForecastProb}>{day.probability}%</Text>
                </Animated.View>
              ))}
            </View>
          </GlassCard>

          <Text style={styles.sectionTitle}>Viewing Spots</Text>
          <Text style={styles.sectionSub}>
            {AURORA_VIEWING_SPOTS.length} paved-access locations
          </Text>
          {AURORA_VIEWING_SPOTS.map((spot, i) => (
            <AuroraSpotCard key={spot.id} spot={spot} index={i} />
          ))}
        </>
      )}

      {subView === "daylight" && (
        <>
          <GlassCard style={styles.daylightHero}>
            <LinearGradient
              colors={[Colors.gold + "10", "transparent"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.daylightHeroHeader}>
              <Ionicons name="sunny-outline" size={22} color={Colors.gold} />
              <Text style={styles.daylightHeroTitle}>Alaska Daylight Hours</Text>
            </View>
            <Text style={styles.daylightHeroSub}>
              Up to 22 hours of daylight in Fairbanks during summer solstice
            </Text>

            <Text style={styles.daylightCity}>Anchorage</Text>
            {DAYLIGHT_DATA.map((d) => (
              <DaylightBar
                key={`anc-${d.monthNum}`}
                hours={d.anchorage.hours}
                maxHours={24}
                label={d.month}
                sunrise={d.anchorage.sunrise}
                sunset={d.anchorage.sunset}
              />
            ))}

            <Text style={[styles.daylightCity, { marginTop: 16 }]}>Fairbanks</Text>
            {DAYLIGHT_DATA.map((d) => (
              <DaylightBar
                key={`fbx-${d.monthNum}`}
                hours={d.fairbanks.hours}
                maxHours={24}
                label={d.month}
                sunrise={d.fairbanks.sunrise}
                sunset={d.fairbanks.sunset}
              />
            ))}
          </GlassCard>

          <GlassCard style={styles.daylightTipsCard}>
            <Text style={styles.daylightTipsTitle}>Midnight Sun Tips</Text>
            {[
              "Pack an eye mask — it never gets fully dark June–July",
              "Golden hour photography lasts for hours, not minutes",
              "Fairbanks has near 24-hour daylight around June 21",
              "By late August, northern lights become visible again",
              "RV window covers are essential for sleeping",
            ].map((tip) => (
              <View key={tip} style={styles.daylightTipRow}>
                <Ionicons name="sunny-outline" size={11} color={Colors.gold} />
                <Text style={styles.daylightTipText}>{tip}</Text>
              </View>
            ))}
          </GlassCard>
        </>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  subToggle: {
    flexDirection: "row",
    gap: 6,
    backgroundColor: Colors.glass,
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  subBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 8,
    borderRadius: 9,
  },
  subBtnActive: {
    backgroundColor: Colors.auroraGreen + "15",
  },
  subLabel: {
    fontFamily: "DMSans_500Medium",
    fontSize: 12,
    color: Colors.frost,
  },
  subLabelActive: {
    color: Colors.auroraGreen,
  },
  sectionTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 16,
    color: Colors.snow,
    marginTop: 4,
  },
  sectionSub: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
  },
  weatherCard: {
    padding: 14,
    gap: 10,
    marginBottom: 8,
  },
  weatherTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  weatherLeft: {
    gap: 2,
  },
  weatherCity: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 16,
    color: Colors.snow,
  },
  weatherRegion: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
  },
  weatherRight: {
    alignItems: "flex-end",
    gap: 2,
  },
  weatherTempRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  weatherTemp: {
    fontFamily: "Outfit_700Bold",
    fontSize: 24,
    color: Colors.snow,
  },
  weatherCondition: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
  },
  weatherMeta: {
    flexDirection: "row",
    gap: 12,
  },
  weatherMetaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  weatherMetaText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
  },
  sunTimes: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.glass,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  sunItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  sunText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 10,
    color: Colors.snow,
  },
  daylightMini: {
    backgroundColor: Colors.gold + "15",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  daylightMiniText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 10,
    color: Colors.gold,
  },
  warningSection: {
    gap: 4,
  },
  warningRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    backgroundColor: Colors.gold + "08",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: Colors.gold + "15",
  },
  warningText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.gold,
    flex: 1,
  },
  forecastGrid: {
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.glassBorder,
    paddingTop: 10,
  },
  forecastTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 13,
    color: Colors.snow,
  },
  forecastRow: {
    flexDirection: "row",
    gap: 4,
  },
  forecastDay: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingVertical: 6,
    backgroundColor: Colors.glass,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  forecastDayLabel: {
    fontFamily: "DMSans_500Medium",
    fontSize: 9,
    color: Colors.frost,
  },
  forecastHigh: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 12,
    color: Colors.snow,
  },
  forecastLow: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
  },
  forecastPrecip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  forecastPrecipText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 8,
    color: Colors.auroraBlue,
  },
  expandHint: {
    alignItems: "center",
    paddingTop: 2,
  },
  ringContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 8,
  },
  ringOuter: {
    width: 150,
    height: 150,
    position: "relative",
  },
  ringSegment: {
    position: "absolute",
    width: 6,
    height: 12,
    borderRadius: 3,
  },
  ringCenter: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  ringPercent: {
    fontFamily: "Outfit_700Bold",
    fontSize: 28,
  },
  ringLabel: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
  },
  kpGauge: {
    gap: 6,
  },
  kpHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  kpTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 13,
    color: Colors.snow,
  },
  kpValueBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  kpValue: {
    fontFamily: "Outfit_700Bold",
    fontSize: 18,
  },
  kpLabel: {
    fontFamily: "DMSans_500Medium",
    fontSize: 11,
  },
  kpTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.glacier,
    overflow: "hidden",
  },
  kpFill: {
    height: "100%",
    borderRadius: 4,
    overflow: "hidden",
  },
  kpScale: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  kpScaleNum: {
    fontFamily: "DMSans_400Regular",
    fontSize: 9,
    color: Colors.frost,
  },
  auroraHero: {
    padding: 16,
    gap: 12,
    overflow: "hidden",
  },
  auroraHeroTitle: {
    fontFamily: "Outfit_700Bold",
    fontSize: 20,
    color: Colors.snow,
  },
  auroraUpdated: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
    marginTop: -8,
  },
  auroraCenter: {
    alignItems: "center",
  },
  auroraBestTime: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "center",
    backgroundColor: Colors.auroraPurple + "12",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.auroraPurple + "25",
  },
  auroraBestTimeText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 12,
    color: Colors.auroraPurple,
  },
  auroraForecastTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 13,
    color: Colors.snow,
  },
  auroraForecastRow: {
    flexDirection: "row",
    gap: 4,
  },
  auroraForecastDay: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingVertical: 8,
    backgroundColor: Colors.glass,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  auroraForecastLabel: {
    fontFamily: "DMSans_500Medium",
    fontSize: 9,
    color: Colors.frost,
  },
  auroraForecastKP: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
  },
  auroraForecastKPText: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 11,
  },
  auroraForecastProb: {
    fontFamily: "DMSans_400Regular",
    fontSize: 9,
    color: Colors.frost,
  },
  spotCard: {
    padding: 12,
    gap: 8,
    marginBottom: 8,
  },
  spotTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  spotIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  spotInfo: {
    flex: 1,
    gap: 2,
  },
  spotName: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 14,
    color: Colors.snow,
  },
  spotLocation: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.frost,
  },
  spotRating: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  spotRatingText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 12,
    color: Colors.gold,
  },
  spotMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
  },
  spotBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  spotDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  spotBadgeText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 9,
    color: Colors.frost,
  },
  spotExpanded: {
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.glassBorder,
    paddingTop: 8,
  },
  spotDesc: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
    lineHeight: 16,
  },
  spotTips: {
    gap: 4,
  },
  spotTipRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 5,
  },
  spotTipText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 10,
    color: Colors.snow,
    flex: 1,
    lineHeight: 15,
  },
  daylightHero: {
    padding: 16,
    gap: 8,
    overflow: "hidden",
  },
  daylightHeroHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  daylightHeroTitle: {
    fontFamily: "Outfit_700Bold",
    fontSize: 18,
    color: Colors.snow,
  },
  daylightHeroSub: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    color: Colors.frost,
    lineHeight: 17,
  },
  daylightCity: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 14,
    color: Colors.auroraGreen,
    marginTop: 8,
  },
  daylightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 3,
  },
  daylightLabel: {
    fontFamily: "DMSans_500Medium",
    fontSize: 10,
    color: Colors.frost,
    width: 32,
  },
  daylightTrack: {
    flex: 1,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.glacier,
    overflow: "hidden",
  },
  daylightFill: {
    height: "100%",
    borderRadius: 7,
    overflow: "hidden",
  },
  daylightTimes: {
    width: 32,
    alignItems: "flex-end",
  },
  daylightHoursText: {
    fontFamily: "DMSans_500Medium",
    fontSize: 10,
    color: Colors.gold,
  },
  daylightTipsCard: {
    padding: 14,
    gap: 8,
  },
  daylightTipsTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 14,
    color: Colors.snow,
  },
  daylightTipRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  daylightTipText: {
    fontFamily: "DMSans_400Regular",
    fontSize: 11,
    color: Colors.frost,
    flex: 1,
    lineHeight: 16,
  },
});
