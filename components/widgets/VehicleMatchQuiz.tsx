import { ComponentProps, useMemo, useState } from "react";
import { StyleSheet, View, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { GlassCard } from "@/components/GlassCard";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import Colors, { CategoryColors } from "@/constants/colors";

type MdiName = ComponentProps<typeof MaterialCommunityIcons>["name"];
type IoniconName = ComponentProps<typeof Ionicons>["name"];

type Answers = {
  group?: "solo" | "couple" | "family" | "crew";
  terrain?: "highway" | "offroad" | "water" | "snow";
  season?: "summer" | "winter" | "any";
  comfort?: "basic" | "comfort" | "luxury";
};

type CategoryKey = keyof typeof CATEGORY_META;

const CATEGORY_META: Record<
  string,
  { label: string; icon: MdiName; tagline: string }
> = {
  rv: { label: "RV / Motorhome", icon: "rv-truck", tagline: "Sleep, drive, repeat" },
  motor: { label: "Car / SUV", icon: "car-sports", tagline: "Daily-driver freedom" },
  jeep: { label: "Jeep / 4x4", icon: "car-pickup", tagline: "Trails & dirt" },
  boat: { label: "Boat", icon: "sail-boat", tagline: "On the water" },
  snowmobile: { label: "Snowmobile", icon: "snowflake", tagline: "Winter playground" },
  trailer: { label: "Trailer", icon: "truck-trailer", tagline: "Tow your own" },
  equipment: { label: "Heavy gear", icon: "tractor", tagline: "Job-site ready" },
};

type Question = {
  key: keyof Answers;
  title: string;
  options: { value: string; label: string; icon: IoniconName }[];
};

const QUESTIONS: Question[] = [
  {
    key: "group",
    title: "Who's coming along?",
    options: [
      { value: "solo", label: "Just me", icon: "person" },
      { value: "couple", label: "2 of us", icon: "people" },
      { value: "family", label: "3–4", icon: "people-circle" },
      { value: "crew", label: "5+", icon: "people-circle-outline" },
    ],
  },
  {
    key: "terrain",
    title: "Where are you going?",
    options: [
      { value: "highway", label: "Highway", icon: "speedometer" },
      { value: "offroad", label: "Off-road", icon: "trail-sign" },
      { value: "water", label: "Water", icon: "water" },
      { value: "snow", label: "Snow", icon: "snow" },
    ],
  },
  {
    key: "season",
    title: "When?",
    options: [
      { value: "summer", label: "Summer", icon: "sunny" },
      { value: "winter", label: "Winter", icon: "snow" },
      { value: "any", label: "Anytime", icon: "calendar" },
    ],
  },
  {
    key: "comfort",
    title: "Comfort level?",
    options: [
      { value: "basic", label: "Just essentials", icon: "leaf" },
      { value: "comfort", label: "Comfortable", icon: "bed" },
      { value: "luxury", label: "Top of the line", icon: "diamond" },
    ],
  },
];

function recommend(a: Answers): { category: CategoryKey; score: number } {
  const scores: Partial<Record<CategoryKey, number>> = {};
  const bump = (k: CategoryKey, n: number) => {
    scores[k] = (scores[k] ?? 0) + n;
  };

  if (a.terrain === "water") bump("boat", 100);
  if (a.terrain === "snow") bump("snowmobile", 100);
  if (a.terrain === "offroad") {
    bump("jeep", 80);
    bump("rv", 10);
  }
  if (a.terrain === "highway") {
    bump("rv", 50);
    bump("motor", 50);
  }

  if (a.group === "family" || a.group === "crew") {
    bump("rv", 60);
    bump("trailer", 20);
  }
  if (a.group === "solo" || a.group === "couple") {
    bump("motor", 30);
    bump("jeep", 20);
  }

  if (a.season === "winter") {
    bump("snowmobile", 40);
    bump("jeep", 20);
  }
  if (a.season === "summer") {
    bump("boat", 30);
    bump("rv", 20);
  }

  if (a.comfort === "luxury") {
    bump("rv", 30);
    bump("boat", 20);
  }
  if (a.comfort === "basic") {
    bump("trailer", 30);
    bump("jeep", 10);
  }

  const ranked = (Object.entries(scores) as [CategoryKey, number][]).sort(
    (x, y) => y[1] - x[1],
  );
  const top = ranked[0] ?? (["rv", 60] as [CategoryKey, number]);
  const totalPossible = 220;
  const pct = Math.min(99, Math.round((top[1] / totalPossible) * 100) + 50);
  return { category: top[0], score: pct };
}

export function VehicleMatchQuiz() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const done = step >= QUESTIONS.length;
  const result = useMemo(() => (done ? recommend(answers) : null), [done, answers]);

  function pick(value: string) {
    const q = QUESTIONS[step];
    setAnswers((prev) => ({ ...prev, [q.key]: value }));
    setStep((s) => s + 1);
  }

  function reset() {
    setStep(0);
    setAnswers({});
  }

  if (done && result) {
    const meta = CATEGORY_META[result.category];
    const accent = CategoryColors[result.category] ?? Colors.auroraGreen;
    return (
      <GlassCard style={styles.card}>
        <LinearGradient
          colors={[accent + "22", "transparent"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.header}>
          <View style={[styles.iconWrap, { backgroundColor: accent + "22" }]}>
            <Ionicons name="sparkles" size={18} color={accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Your match</Text>
            <Text style={styles.subtitle}>Based on 4 quick answers</Text>
          </View>
          <AnimatedPressable
            scaleDown={0.9}
            haptic="light"
            onPress={reset}
            style={styles.resetBtn}
            testID="vmq-reset"
          >
            <Ionicons name="refresh" size={16} color={Colors.frost} />
          </AnimatedPressable>
        </View>

        <Animated.View entering={FadeIn.duration(400)} style={styles.resultBody}>
          <View style={[styles.resultIcon, { backgroundColor: accent + "1A" }]}>
            <MaterialCommunityIcons name={meta.icon} size={48} color={accent} />
          </View>
          <Text style={[styles.resultTitle, { color: accent }]}>{meta.label}</Text>
          <Text style={styles.resultTagline}>{meta.tagline}</Text>
          <View style={[styles.scorePill, { borderColor: accent + "55" }]}>
            <View
              style={[
                styles.scoreBar,
                { width: `${result.score}%`, backgroundColor: accent },
              ]}
            />
            <Text style={styles.scoreText}>{result.score}% match</Text>
          </View>
        </Animated.View>
      </GlassCard>
    );
  }

  const q = QUESTIONS[step];
  return (
    <GlassCard style={styles.card}>
      <View style={styles.header}>
        <View style={[styles.iconWrap, { backgroundColor: Colors.auroraPurple + "22" }]}>
          <Ionicons name="help-circle" size={18} color={Colors.auroraPurple} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>What should you rent?</Text>
          <Text style={styles.subtitle}>
            Question {step + 1} of {QUESTIONS.length}
          </Text>
        </View>
      </View>

      <View style={styles.progress}>
        {QUESTIONS.map((_, i) => (
          <View
            key={i}
            style={[
              styles.progressDot,
              i <= step && { backgroundColor: Colors.auroraGreen, width: 24 },
            ]}
          />
        ))}
      </View>

      <Animated.View
        key={q.key}
        entering={FadeIn.duration(250)}
        exiting={FadeOut.duration(150)}
      >
        <Text style={styles.qTitle}>{q.title}</Text>
        <View style={styles.optionsGrid}>
          {q.options.map((opt) => (
            <AnimatedPressable
              key={opt.value}
              scaleDown={0.94}
              haptic="medium"
              onPress={() => pick(opt.value)}
              style={styles.optionChip}
              testID={`vmq-${q.key}-${opt.value}`}
            >
              <Ionicons name={opt.icon} size={18} color={Colors.snow} />
              <Text style={styles.optionLabel}>{opt.label}</Text>
            </AnimatedPressable>
          ))}
        </View>
      </Animated.View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: { padding: 18, gap: 14, overflow: "hidden", minHeight: 280 },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  title: { fontFamily: "Outfit_600SemiBold", fontSize: 16, color: Colors.snow },
  subtitle: { fontFamily: "DMSans_400Regular", fontSize: 12, color: Colors.frost, marginTop: 2 },
  resetBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.glassLight,
    justifyContent: "center",
    alignItems: "center",
  },
  progress: { flexDirection: "row", gap: 6, alignItems: "center" },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.glassBorder,
  },
  qTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 18,
    color: Colors.snow,
    marginBottom: 12,
  },
  optionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  optionChip: {
    flexBasis: "47%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 14,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: 14,
  },
  optionLabel: { fontFamily: "DMSans_500Medium", fontSize: 14, color: Colors.snow },
  resultBody: { alignItems: "center", gap: 10, paddingVertical: 8 },
  resultIcon: {
    width: 88,
    height: 88,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  resultTitle: { fontFamily: "Outfit_700Bold", fontSize: 22 },
  resultTagline: { fontFamily: "DMSans_400Regular", fontSize: 13, color: Colors.frost },
  scorePill: {
    marginTop: 8,
    width: "100%",
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    backgroundColor: Colors.glassLight,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  scoreBar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    opacity: 0.35,
  },
  scoreText: { fontFamily: "Outfit_600SemiBold", fontSize: 12, color: Colors.snow, letterSpacing: 0.5 },
});
