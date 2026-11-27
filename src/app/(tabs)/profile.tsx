
import { useState, useCallback } from "react";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useReports, ReportStatus } from "@/context/ReportsContext";
import { useAuth } from "@/context/AuthContext";

const GREEN = "#A3FF12";
const FILTERS = ["ALL", "LOST", "FOUND", "RECOVERED"] as const;

export default function ProfileScreen() {
  const router = useRouter();
  const { reports, loading: reportsLoading } = useReports();
  const { user, loading: authLoading, logout } = useAuth();

  const loading = authLoading || reportsLoading;

  const [selectedFilter, setSelectedFilter] = useState<string>("ALL");
  const [loggingOut, setLoggingOut] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setSelectedFilter("ALL");
    }, [])
  );

  // Show only reports submitted by the signed-in user.
  const myReports = reports.filter(
    (report) => report.userId === user?.uid
  );

  const lostCount = myReports.filter(
    (report) => report.status === "LOST"
  ).length;

  const foundCount = myReports.filter(
    (report) => report.status === "FOUND"
  ).length;

  const recoveredCount = myReports.filter(
    (report) => report.status === "RECOVERED"
  ).length;

  const filteredReports = myReports.filter(
    (report) =>
      selectedFilter === "ALL" ||
      report.status === selectedFilter
  );

  const statusColor = (status: ReportStatus) =>
    status === "LOST" ? "#FFB078" : GREEN;

  const handleLogout = () => {
    Alert.alert("Log out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          try {
            setLoggingOut(true);
            await logout();
            router.replace("/home");
          } catch {
            Alert.alert(
              "Error",
              "Could not log out. Please try again."
            );
          } finally {
            setLoggingOut(false);
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={GREEN} />
        <Text style={styles.profileSubtitle}>
          Loading your account...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>YOUR ACCOUNT</Text>
            <Text style={styles.title}>
              My <Text style={styles.green}>Profile</Text>
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons
              name="person-outline"
              size={25}
              color={GREEN}
            />
          </View>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={34} color={GREEN} />
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>
              {user?.displayName || "Guest User"}
            </Text>

            <Text
              style={styles.profileSubtitle}
              numberOfLines={2}
            >
              {user?.email || "Campus community member"}
            </Text>

            <View style={styles.memberBadge}>
              <Ionicons
                name={
                  user
                    ? "shield-checkmark-outline"
                    : "person-outline"
                }
                size={13}
                color={GREEN}
              />
              <Text style={styles.memberBadgeText}>
                {user ? "SIGNED IN" : "GUEST"}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.authCard}>
          <View style={styles.authInfo}>
            <Text style={styles.settingsTitle}>
              {user
                ? "You're signed in"
                : "Get more from RecoverX"}
            </Text>

            <Text style={styles.settingsSubtitle}>
              {user
                ? "Manage your campus account"
                : "Sign in to report lost and found items"}
            </Text>
          </View>

          {user ? (
            <Pressable
              style={styles.authButton}
              onPress={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? (
                <ActivityIndicator
                  color={GREEN}
                  size="small"
                />
              ) : (
                <>
                  <Ionicons
                    name="log-out-outline"
                    size={17}
                    color={GREEN}
                  />
                  <Text style={styles.authButtonText}>
                    Log out
                  </Text>
                </>
              )}
            </Pressable>
          ) : (
            <View style={styles.authActions}>
              <Pressable
                style={styles.authButton}
                onPress={() => router.push("/login")}
              >
                <Text style={styles.authButtonText}>
                  Log in
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.authButton,
                  styles.signupButton,
                ]}
                onPress={() => router.push("/signup")}
              >
                <Text
                  style={[
                    styles.authButtonText,
                    styles.signupButtonText,
                  ]}
                >
                  Sign up
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        <Text style={styles.sectionTitle}>My activity</Text>

        <View style={styles.statsRow}>
          <StatCard
            icon="documents-outline"
            label="Total reports"
            value={myReports.length}
          />

          <StatCard
            icon="search-outline"
            label="Lost"
            value={lostCount}
            iconColor="#FFB078"
          />

          <StatCard
            icon="checkmark-circle-outline"
            label="Found"
            value={foundCount}
          />
        </View>

        <View style={styles.recoveredStat}>
          <View style={styles.recoveredIcon}>
            <Ionicons
              name="checkmark-done-circle-outline"
              size={23}
              color={GREEN}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.recoveredLabel}>
              Items recovered
            </Text>
            <Text style={styles.profileSubtitle}>
              Items marked as returned to their owners
            </Text>
          </View>

          <Text style={styles.recoveredNumber}>
            {recoveredCount}
          </Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My reports</Text>
          <Text style={styles.count}>
            {filteredReports.length} ITEMS
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {FILTERS.map((filter) => (
            <Pressable
              key={filter}
              onPress={() => setSelectedFilter(filter)}
              style={[
                styles.filterButton,
                selectedFilter === filter &&
                  styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  selectedFilter === filter &&
                    styles.activeFilterText,
                ]}
              >
                {filter === "ALL"
                  ? "All"
                  : filter.charAt(0) +
                    filter.slice(1).toLowerCase()}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {filteredReports.length > 0 ? (
          <View style={styles.reportList}>
            {filteredReports.map((report) => (
              <Pressable
                key={report.id}
                style={({ pressed }) => [
                  styles.reportCard,
                  pressed && styles.pressedCard,
                ]}
                onPress={() =>
                  router.push({
                    pathname: "/item/[id]",
                    params: { id: report.id },
                  })
                }
              >
                {report.photo ? (
                  <Image
                    source={{ uri: report.photo }}
                    style={styles.reportPhoto}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.reportIcon}>
                    <Ionicons
                      name="cube-outline"
                      size={25}
                      color={GREEN}
                    />
                  </View>
                )}

                <View style={styles.reportInfo}>
                  <Text
                    style={styles.reportName}
                    numberOfLines={2}
                  >
                    {report.name}
                  </Text>

                  <Text style={styles.reportCategory}>
                    {report.category}
                  </Text>

                  <View style={styles.locationRow}>
                    <Ionicons
                      name="location-outline"
                      size={13}
                      color="#888888"
                    />
                    <Text
                      style={styles.locationText}
                      numberOfLines={2}
                    >
                      {report.location}
                    </Text>
                  </View>

                  <Text style={styles.reportDate}>
                    {report.date}
                  </Text>

                  {!!report.description && (
                    <Text
                      style={styles.reportDescription}
                      numberOfLines={2}
                    >
                      {report.description}
                    </Text>
                  )}

                  <Text
                    style={[
                      styles.statusText,
                      {
                        color: statusColor(report.status),
                      },
                    ]}
                  >
                    {report.status}
                  </Text>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={17}
                  color="#777777"
                />
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons
              name="file-tray-outline"
              size={36}
              color={GREEN}
            />

            <Text style={styles.emptyTitle}>
              {myReports.length === 0
                ? "No reports yet"
                : "No reports in this filter"}
            </Text>

            <Text style={styles.emptyText}>
              {myReports.length === 0
                ? "Your submitted reports will appear here."
                : "Choose another filter to see your reports."}
            </Text>

            {user && (
              <Pressable
                style={styles.createReportButton}
                onPress={() => router.push("/report")}
              >
                <Ionicons
                  name="add"
                  size={17}
                  color="#0A0A0A"
                />
                <Text style={styles.createReportText}>
                  Create a report
                </Text>
              </Pressable>
            )}
          </View>
        )}

        
<Pressable
  style={styles.settingsCard}
  onPress={() => router.push("/settings")}
>
  <Ionicons
    name="settings-outline"
    size={21}
    color={GREEN}
  />

  <View style={{ flex: 1 }}>
    <Text style={styles.settingsTitle}>
      App settings
    </Text>
    <Text style={styles.settingsSubtitle}>
      Account settings and preferences
    </Text>
  </View>

  <Ionicons
    name="chevron-forward"
    size={19}
    color="#777777"
  />
</Pressable>



        <Text style={styles.footer}>
          RecoverX · Helping lost items find their way home
        </Text>
      </ScrollView>
    </View>
  );
}

function StatCard({
  icon,
  label,
  value,
  iconColor = GREEN,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  value: number;
  iconColor?: string;
}) {
  return (
    <View style={styles.statCard}>
      <View style={styles.statIcon}>
        <Ionicons
          name={icon}
          size={21}
          color={iconColor}
        />
      </View>

      <Text style={styles.statNumber}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0A0A0A",
    paddingTop: 55,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#0A0A0A",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  content: {
    paddingHorizontal: 22,
    paddingBottom: 35,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 25,
  },
  eyebrow: {
    color: GREEN,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.7,
    marginBottom: 10,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 32,
    fontWeight: "900",
  },
  green: {
    color: GREEN,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: "#192014",
    borderWidth: 1,
    borderColor: "#354624",
    alignItems: "center",
    justifyContent: "center",
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    backgroundColor: "#151515",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#292929",
    padding: 17,
    marginBottom: 16,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 21,
    backgroundColor: "#20291A",
    borderWidth: 1,
    borderColor: "#354624",
    alignItems: "center",
    justifyContent: "center",
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 5,
  },
  profileSubtitle: {
    color: "#999999",
    fontSize: 11,
    lineHeight: 17,
  },
  memberBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    marginTop: 8,
  },
  memberBadgeText: {
    color: GREEN,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },
  authCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    backgroundColor: "#151515",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#354624",
    padding: 16,
    marginBottom: 30,
  },
  authInfo: {
    flex: 1,
  },
  authActions: {
    gap: 10,
  },
  authButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: GREEN,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  authButtonText: {
    color: GREEN,
    fontSize: 11,
    fontWeight: "800",
  },
  signupButton: {
    backgroundColor: GREEN,
  },
  signupButtonText: {
    color: "#0A0A0A",
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
  statsRow: {
    flexDirection: "row",
    gap: 9,
    marginTop: 16,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#151515",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#292929",
    paddingVertical: 14,
    paddingHorizontal: 9,
  },
  statIcon: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: "#20291A",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },
  statNumber: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
  },
  statLabel: {
    color: "#999999",
    fontSize: 10,
    marginTop: 5,
  },
  recoveredStat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#151515",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#354624",
    padding: 14,
    marginBottom: 30,
  },
  recoveredIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#20291A",
    alignItems: "center",
    justifyContent: "center",
  },
  recoveredLabel: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 4,
  },
  recoveredNumber: {
    color: GREEN,
    fontSize: 24,
    fontWeight: "900",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  count: {
    color: GREEN,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  filters: {
    gap: 9,
    paddingBottom: 17,
  },
  filterButton: {
    paddingVertical: 9,
    paddingHorizontal: 15,
    borderRadius: 22,
    backgroundColor: "#191919",
    borderWidth: 1,
    borderColor: "#303030",
  },
  activeFilter: {
    backgroundColor: GREEN,
    borderColor: GREEN,
  },
  filterText: {
    color: "#AAAAAA",
    fontSize: 11,
    fontWeight: "700",
  },
  activeFilterText: {
    color: "#0A0A0A",
  },
  reportList: {
    gap: 12,
  },
  reportCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    backgroundColor: "#151515",
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#292929",
    padding: 13,
  },
  pressedCard: {
    opacity: 0.75,
  },
  reportPhoto: {
    width: 70,
    height: 88,
    borderRadius: 12,
    backgroundColor: "#202020",
  },
  reportIcon: {
    width: 70,
    height: 88,
    borderRadius: 12,
    backgroundColor: "#20291A",
    alignItems: "center",
    justifyContent: "center",
  },
  reportInfo: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  reportName: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  reportCategory: {
    color: "#AAAAAA",
    fontSize: 11,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  locationText: {
    color: "#888888",
    fontSize: 10,
    flexShrink: 1,
  },
  reportDate: {
    color: "#777777",
    fontSize: 10,
  },
  reportDescription: {
    color: "#999999",
    fontSize: 10,
    lineHeight: 15,
  },
  statusText: {
    fontSize: 9,
    fontWeight: "900",
    marginTop: 3,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#141414",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#303030",
    padding: 27,
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    marginTop: 13,
    marginBottom: 7,
  },
  emptyText: {
    color: "#999999",
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center",
  },
  createReportButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: GREEN,
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginTop: 16,
  },
  createReportText: {
    color: "#0A0A0A",
    fontSize: 11,
    fontWeight: "800",
  },
  settingsCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#151515",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#292929",
    padding: 16,
    marginTop: 25,
  },
  settingsTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  settingsSubtitle: {
    color: "#888888",
    fontSize: 10,
    marginTop: 4,
  },
  footer: {
    color: "#666666",
    fontSize: 10,
    textAlign: "center",
    marginTop: 25,
    lineHeight: 17,
  },
});
