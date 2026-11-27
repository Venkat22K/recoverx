import { useAuth } from "@/context/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

const GREEN = "#A3FF12";
const BG = "#0A0A0A";
const CARD = "#151515";
const MUTED = "#929292";

export default function HomeScreen() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const openReport = (type: "lost" | "found") => {
   
    if (!loading && !user) {
      router.push({
        pathname: "/login",
        params: { returnTo: "/report", type },
      });
      return;
    }

    router.push({ pathname: "/report", params: { type } });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <View style={styles.logoRow}>
            <View style={styles.logoIcon}>
              <Ionicons name="search" size={23} color={BG} />
            </View>
            <Text style={styles.logoText}>
              Recover<Text style={styles.green}>X</Text>
            </Text>
          </View>

          <View style={styles.campusBadge}>
            <View style={styles.onlineDot} />
            <Text style={styles.campusText}>CAMPUS CONNECT</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroTag}>
            <Ionicons name="sparkles" size={14} color={GREEN} />
            <Text style={styles.heroTagText}>LOST & FOUND, SIMPLIFIED</Text>
          </View>

          <Text style={styles.heroTitle}>
            Lost something?{"\n"}
            <Text style={styles.green}>Let's find it</Text>
          </Text>

          <Text style={styles.heroDescription}>
            One campus. One community{"\n"}
            Let's help every lost item find its way home
          </Text>

          <View style={styles.heroDecoration}>
            <Ionicons name="scan-outline" size={104} color={GREEN} />
          </View>
          <View style={styles.heroBottomLine} />
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Make a move</Text>
            <Text style={styles.sectionSubtitle}>
              What brings you here today?
            </Text>
          </View>
          <Ionicons name="flash-outline" size={23} color={GREEN} />
        </View>

        <View style={styles.reportRow}>
          <Pressable
            style={({ pressed }) => [
              styles.reportCard,
              styles.lostCard,
              pressed && styles.pressed,
            ]}
            onPress={() => openReport("lost")}
          >
            <View style={styles.reportTop}>
              <View style={styles.reportIcon}>
                <Ionicons name="search" size={24} color={GREEN} />
              </View>
            </View>

            <Text style={styles.reportTitle}>I lost it</Text>
            <Text style={styles.reportDescription}>
              Tell the campus what you're missing
            </Text>

            <View style={styles.cardLabel}>
              <Text style={styles.cardLabelText}>REPORT LOST</Text>
            </View>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.reportCard,
              styles.foundCard,
              pressed && styles.pressed,
            ]}
            onPress={() => openReport("found")}
          >
            <View style={styles.reportTop}>
              <View style={styles.reportIcon}>
                <Ionicons name="hand-left-outline" size={24} color={GREEN} />
              </View>
            </View>

            <Text style={styles.reportTitle}>I found it</Text>
            <Text style={styles.reportDescription}>
              Help someone get their item back
            </Text>

            <View style={styles.cardLabel}>
              <Text style={styles.cardLabelText}>REPORT FOUND</Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Your campus feed</Text>
            <Text style={styles.sectionSubtitle}>See what's been reported</Text>
          </View>

          <Pressable
            style={styles.seeAllButton}
            onPress={() => router.push("/explore")}
          >
            <Text style={styles.seeAllText}>View all</Text>
            <Ionicons name="arrow-forward" size={15} color={GREEN} />
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [styles.feedCard, pressed && styles.pressed]}
          onPress={() => router.push("/explore")}
        >
          <View style={styles.feedIcon}>
            <Ionicons name="file-tray-outline" size={29} color={GREEN} />
          </View>

          <View style={styles.feedText}>
            <Text style={styles.feedTitle}>Find your missing item</Text>
            <Text style={styles.feedDescription}>
              Browse lost and found reports from your campus community
            </Text>

            <View style={styles.feedLinkRow}>
              <Text style={styles.feedLink}>OPEN EXPLORE</Text>
              <Ionicons name="arrow-forward" size={12} color={GREEN} />
            </View>
          </View>

          <Ionicons name="chevron-forward" size={19} color={MUTED} />
        </Pressable>

        <View style={styles.footer}>
          <Ionicons name="shield-checkmark-outline" size={16} color={GREEN} />
          <Text style={styles.footerText}>Built for your campus community</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  content: {
    paddingTop: 56,
    paddingBottom: 24,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 22,
    marginBottom: 30,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logoIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: -1,
  },
  green: {
    color: GREEN,
  },
  campusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#151515",
    borderColor: "#292929",
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: GREEN,
  },
  campusText: {
    color: "#BBBBBB",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  hero: {
    marginHorizontal: 20,
    padding: 22,
    paddingTop: 23,
    minHeight: 250,
    borderRadius: 25,
    backgroundColor: "#141A0E",
    borderWidth: 1,
    borderColor: "#354326",
    overflow: "hidden",
    marginBottom: 32,
  },
  heroTag: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 7,
    marginBottom: 22,
  },
  heroTagText: {
    color: GREEN,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 35,
    lineHeight: 42,
    fontWeight: "900",
    letterSpacing: -1.3,
  },
  heroDescription: {
    color: "#B0B0B0",
    fontSize: 13,
    lineHeight: 21,
    marginTop: 12,
    maxWidth: 255,
  },
  heroDecoration: {
    position: "absolute",
    right: -15,
    bottom: 25,
    opacity: 0.12,
    transform: [{ rotate: "-15deg" }],
  },
  heroBottomLine: {
    position: "absolute",
    bottom: 0,
    left: 22,
    right: 22,
    height: 3,
    backgroundColor: GREEN,
    opacity: 0.7,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  sectionHeader: {
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  sectionSubtitle: {
    color: MUTED,
    fontSize: 12,
    marginTop: 5,
  },
  reportRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 32,
  },
  reportCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 190,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
  },
  lostCard: {
    backgroundColor: "#171E11",
    borderColor: "#3A4D28",
  },
  foundCard: {
    backgroundColor: "#161616",
    borderColor: "#303030",
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.98 }],
  },
  reportTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 19,
  },
  reportIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: "#252F1D",
    alignItems: "center",
    justifyContent: "center",
  },
  reportTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 7,
  },
  reportDescription: {
    color: "#A0A0A0",
    fontSize: 11,
    lineHeight: 17,
    minHeight: 35,
  },
  cardLabel: {
    alignSelf: "flex-start",
    backgroundColor: "#252F1D",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 7,
    marginTop: 12,
  },
  cardLabelText: {
    color: GREEN,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  seeAllButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  seeAllText: {
    color: GREEN,
    fontSize: 12,
    fontWeight: "800",
  },
  feedCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 22,
    padding: 16,
    borderRadius: 18,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: "#292929",
    gap: 13,
  },
  feedIcon: {
    width: 51,
    height: 51,
    borderRadius: 15,
    backgroundColor: "#20291A",
    alignItems: "center",
    justifyContent: "center",
  },
  feedText: {
    flex: 1,
  },
  feedTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 6,
  },
  feedDescription: {
    color: MUTED,
    fontSize: 11,
    lineHeight: 17,
  },
  feedLinkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 10,
  },
  feedLink: {
    color: GREEN,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 27,
  },
  footerText: {
    color: "#777777",
    fontSize: 11,
  },
});
