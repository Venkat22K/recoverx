import { Report, ReportStatus, useReports } from "@/context/ReportsContext";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const GREEN = "#A3FF12";
const BG = "#0A0A0A";
const CARD = "#151515";
const MUTED = "#888888";

// Reports further apart than this are never suggested as matches.
const MAX_MATCH_DISTANCE_METERS = 1000;

// Text that report.tsx saves when the user leaves "Where exactly?" blank.
const PLACEHOLDER_LOCATION = "map location selected";

type Filter = "ALL" | ReportStatus | "MATCHES";

type MatchPair = {
  lost: Report;
  found: Report;
  score: number;
  distance: number | null;
};

const STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "and",
  "or",
  "is",
  "it",
  "with",
  "my",
  "of",
  "in",
  "on",
  "at",
  "to",
  "for",
  "near",
  "was",
  "has",
  "have",
  "this",
  "that",
  "item",
]);

// Words that mean the same thing are mapped to one shared word.
const SYNONYM_GROUPS: string[][] = [
  [
    "phone",
    "mobile",
    "smartphone",
    "cellphone",
    "iphone",
    "android",
    "telephone",
  ],
  ["bottle", "flask", "tumbler", "sipper", "thermos"],
  ["bag", "backpack", "handbag", "rucksack", "satchel", "tote"],
  ["wallet", "purse", "cardholder"],
  ["headphone", "earphone", "earbud", "airpod", "headset"],
  ["key", "keychain", "keyring"],
  [
    "glass",
    "glasses",
    "spectacle",
    "sunglass",
    "sunglasses",
    "eyeglass",
    "eyeglasses",
  ],
  ["charger", "adapter", "adaptor"],
  ["laptop", "macbook", "chromebook"],
  ["watch", "smartwatch"],
];

const SYNONYMS: Record<string, string> = {};
SYNONYM_GROUPS.forEach((group) => {
  group.forEach((word) => {
    SYNONYMS[word] = group[0];
  });
});

function normalizeWord(raw: string) {
  const direct = SYNONYMS[raw];
  if (direct) return direct;

  let word = raw;

  if (word.length > 4 && word.endsWith("ies")) {
    word = word.slice(0, -3) + "y";
  } else if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) {
    word = word.slice(0, -1);
  }

  return SYNONYMS[word] ?? word;
}

function words(value: string) {
  const result: string[] = [];

  value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .forEach((raw) => {
      if (raw.length < 2 || STOP_WORDS.has(raw)) return;

      const word = normalizeWord(raw);
      if (!result.includes(word)) result.push(word);
    });

  return result;
}

// Words only match when they are identical after plurals and synonyms
// have been normalised. Partial matches (e.g. "headphone" and "phone")
// would pair unrelated items.
function wordsMatch(a: string, b: string) {
  return a === b;
}

function similarity(a: string, b: string) {
  const first = words(a);
  const second = words(b);

  if (!first.length || !second.length) return 0;

  let common = 0;
  first.forEach((word) => {
    if (second.some((other) => wordsMatch(word, other))) common++;
  });

  const union = first.length + second.length - common;
  return union > 0 ? common / union : 0;
}

function hasCoordinates(report: Report) {
  return (
    typeof report.latitude === "number" && typeof report.longitude === "number"
  );
}

// Straight-line distance in metres between two reports, or null if either
// report has no saved coordinates.
function distanceBetween(a: Report, b: Report): number | null {
  if (!hasCoordinates(a) || !hasCoordinates(b)) return null;

  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const earthRadius = 6371000;

  const lat1 = toRadians(a.latitude as number);
  const lat2 = toRadians(b.latitude as number);
  const deltaLat = lat2 - lat1;
  const deltaLon = toRadians((b.longitude as number) - (a.longitude as number));

  const h =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

  return 2 * earthRadius * Math.asin(Math.min(1, Math.sqrt(h)));
}

function distanceToScore(distance: number) {
  if (distance <= 50) return 1;
  if (distance <= 150) return 0.8;
  if (distance <= 300) return 0.55;
  if (distance <= 600) return 0.3;
  return 0;
}

function meaningfulLocationText(value: string) {
  const text = value.trim().toLowerCase();
  return text === PLACEHOLDER_LOCATION ? "" : text;
}

function formatDistance(distance: number) {
  if (distance < 50) return "Less than 50 m apart";
  if (distance < 1000) {
    return `About ${Math.round(distance / 10) * 10} m apart`;
  }
  return `About ${(distance / 1000).toFixed(1)} km apart`;
}

function calculateMatch(
  lost: Report,
  found: Report,
): { score: number; distance: number | null } | null {
  const distance = distanceBetween(lost, found);

  // Too far apart to be the same item.
  if (distance !== null && distance > MAX_MATCH_DISTANCE_METERS) {
    return null;
  }

  const nameScore = similarity(lost.name, found.name);

  const categoryScore =
    lost.category.trim().toLowerCase() === found.category.trim().toLowerCase()
      ? 1
      : similarity(lost.category, found.category);

  let locationScore = 0;

  if (distance !== null) {
    // Both reports have GPS coordinates: use the real distance.
    locationScore = distanceToScore(distance);
  } else {
    // Fall back to comparing the typed location text.
    const lostText = meaningfulLocationText(lost.location);
    const foundText = meaningfulLocationText(found.location);

    if (lostText && foundText) {
      locationScore = similarity(lostText, foundText);
    }
  }

  const descriptionScore = similarity(lost.description, found.description);

  const score = Math.min(
    100,
    Math.round(
      nameScore * 40 +
        categoryScore * 25 +
        locationScore * 20 +
        descriptionScore * 15,
    ),
  );

  if (
    nameScore < 0.15 ||
    (locationScore === 0 && descriptionScore === 0 && categoryScore === 0) ||
    score < 20
  ) {
    return null;
  }

  return { score, distance };
}

function buildMatches(reports: Report[]): MatchPair[] {
  const lostReports = reports.filter((r) => r.status === "LOST");
  const foundReports = reports.filter((r) => r.status === "FOUND");
  const pairs: MatchPair[] = [];

  lostReports.forEach((lost) => {
    foundReports.forEach((found) => {
      const result = calculateMatch(lost, found);

      if (result) {
        pairs.push({
          lost,
          found,
          score: result.score,
          distance: result.distance,
        });
      }
    });
  });

  return pairs.sort((a, b) => b.score - a.score);
}

function StatusBadge({ status }: { status: ReportStatus }) {
  const color =
    status === "LOST" ? "#FF6666" : status === "FOUND" ? GREEN : "#70B7FF";

  return (
    <View
      style={[
        styles.statusBadge,
        {
          borderColor: color + "55",
          backgroundColor: color + "12",
        },
      ]}
    >
      <Text style={[styles.statusText, { color }]}>{status}</Text>
    </View>
  );
}

function ReportCard({
  report,
  onPress,
}: {
  report: Report;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.reportCard, pressed && styles.pressed]}
      onPress={onPress}
    >
      {report.photo ? (
        <Image source={{ uri: report.photo }} style={styles.photo} />
      ) : (
        <View style={styles.photoPlaceholder}>
          <Ionicons name="cube-outline" size={30} color={GREEN} />
        </View>
      )}

      <View style={styles.cardContent}>
        <Text style={styles.itemName} numberOfLines={1}>
          {report.name}
        </Text>

        <StatusBadge status={report.status} />

        <Text style={styles.category}>{report.category}</Text>

        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={14} color={MUTED} />
          <Text style={styles.location} numberOfLines={1}>
            {report.location}
          </Text>
        </View>

        {!!report.description && (
          <Text style={styles.description} numberOfLines={2}>
            {report.description}
          </Text>
        )}

        <Text style={styles.date}>{report.date}</Text>
      </View>

      <Ionicons name="chevron-forward" size={19} color={MUTED} />
    </Pressable>
  );
}

export default function ExploreScreen() {
  const router = useRouter();
  const { reports } = useReports();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  const matches = useMemo(() => buildMatches(reports), [reports]);

  const filteredReports = useMemo(() => {
    const query = search.trim().toLowerCase();

    return reports.filter((report) => {
      if (filter === "MATCHES") return false;
      if (filter !== "ALL" && report.status !== filter) return false;

      const searchable = [
        report.name,
        report.category,
        report.location,
        report.description,
      ]
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [reports, filter, search]);

  const filteredMatches = useMemo(() => {
    const query = search.trim().toLowerCase();

    return matches.filter((pair) => {
      const searchable = [
        pair.lost.name,
        pair.lost.category,
        pair.lost.location,
        pair.lost.description,
        pair.found.name,
        pair.found.category,
        pair.found.location,
        pair.found.description,
      ]
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [matches, search]);

  const openReport = (id: string) => {
    router.push({
      pathname: "/item/[id]",
      params: { id },
    });
  };

  const selectFilter = (nextFilter: Filter) => {
    setFilter(nextFilter);
    setShowFilterMenu(false);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>RECOVERX</Text>
            <Text style={styles.title}>Explore</Text>
            <Text style={styles.subtitle}>
              Find what matters. Return what belongs.
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="search" size={23} color={GREEN} />
          </View>
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={20} color={MUTED} />

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={
              filter === "MATCHES"
                ? "Search potential matches..."
                : "Search items, categories, locations..."
            }
            placeholderTextColor="#666666"
            style={styles.searchInput}
            returnKeyType="search"
          />

          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")} hitSlop={10}>
              <Ionicons name="close-circle" size={19} color={MUTED} />
            </Pressable>
          )}
        </View>

        {/* Main filters */}
        <View style={styles.filterRow}>
          {(["ALL", "LOST", "FOUND"] as const).map((item) => (
            <Pressable
              key={item}
              onPress={() => selectFilter(item)}
              style={[
                styles.filterChip,
                filter === item && styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === item && styles.activeFilterText,
                ]}
              >
                {item === "ALL" ? "All" : item === "LOST" ? "Lost" : "Found"}
              </Text>
            </Pressable>
          ))}

          <Pressable
            onPress={() => setShowFilterMenu(true)}
            style={[
              styles.filterIconButton,
              (filter === "RECOVERED" || filter === "MATCHES") &&
                styles.activeFilter,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Open more filters"
          >
            <Ionicons
              name="options-outline"
              size={20}
              color={
                filter === "RECOVERED" || filter === "MATCHES" ? BG : GREEN
              }
            />
            {(filter === "RECOVERED" || filter === "MATCHES") && (
              <View style={styles.activeDot} />
            )}
          </Pressable>
        </View>

        {/* More filters popup */}
        <Modal
          visible={showFilterMenu}
          transparent
          animationType="fade"
          onRequestClose={() => setShowFilterMenu(false)}
          statusBarTranslucent
        >
          <View style={styles.modalOverlay}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setShowFilterMenu(false)}
            />

            <View style={styles.filterMenu}>
              <View style={styles.menuHeader}>
                <View>
                  <Text style={styles.menuTitle}>More filters</Text>
                  <Text style={styles.menuSubtitle}>
                    Choose what you want to see
                  </Text>
                </View>

                <Pressable
                  onPress={() => setShowFilterMenu(false)}
                  hitSlop={12}
                >
                  <Ionicons name="close" size={23} color="#FFFFFF" />
                </Pressable>
              </View>

              <Pressable
                style={[
                  styles.menuOption,
                  filter === "RECOVERED" && styles.selectedMenuOption,
                ]}
                onPress={() => selectFilter("RECOVERED")}
              >
                <View style={styles.menuOptionIcon}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={23}
                    color={GREEN}
                  />
                </View>

                <View style={styles.menuOptionContent}>
                  <Text style={styles.menuOptionTitle}>Recovered</Text>
                  <Text style={styles.menuOptionSubtitle}>
                    Items that have been returned or resolved
                  </Text>
                </View>

                {filter === "RECOVERED" && (
                  <Ionicons name="checkmark" size={20} color={GREEN} />
                )}
              </Pressable>

              <Pressable
                style={[
                  styles.menuOption,
                  filter === "MATCHES" && styles.selectedMenuOption,
                ]}
                onPress={() => selectFilter("MATCHES")}
              >
                <View style={styles.menuOptionIcon}>
                  <Ionicons
                    name="git-compare-outline"
                    size={23}
                    color={GREEN}
                  />
                </View>

                <View style={styles.menuOptionContent}>
                  <Text style={styles.menuOptionTitle}>Potential Matches</Text>
                  <Text style={styles.menuOptionSubtitle}>
                    Find similar LOST and FOUND reports
                  </Text>
                </View>

                {matches.length > 0 && (
                  <View style={styles.countBadge}>
                    <Text style={styles.countText}>{matches.length}</Text>
                  </View>
                )}

                {filter === "MATCHES" && (
                  <Ionicons name="checkmark" size={20} color={GREEN} />
                )}
              </Pressable>

              <Pressable
                style={styles.clearFilterButton}
                onPress={() => {
                  setFilter("ALL");
                  setSearch("");
                  setShowFilterMenu(false);
                }}
              >
                <Text style={styles.clearFilterText}>Clear filters</Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        {/* Results */}
        {filter === "MATCHES" ? (
          <>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Ionicons name="git-compare" size={20} color={GREEN} />
                <Text style={styles.sectionTitle}>Potential Matches</Text>
              </View>
              <Text style={styles.resultCount}>
                {filteredMatches.length} found
              </Text>
            </View>

            <Text style={styles.matchIntro}>
              Possible LOST and FOUND pairs ranked by similarity and distance.
              Check the details before deciding whether they are the same item.
            </Text>

            {filteredMatches.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIcon}>
                  <Ionicons
                    name="git-compare-outline"
                    size={32}
                    color={GREEN}
                  />
                </View>

                <Text style={styles.emptyTitle}>No matches yet</Text>
                <Text style={styles.emptyText}>
                  {reports.some((r) => r.status === "LOST") &&
                  reports.some((r) => r.status === "FOUND")
                    ? "No likely matches were found. Try another search or add more item details."
                    : "Report both a LOST item and a FOUND item to discover possible matches."}
                </Text>

                <Pressable
                  style={styles.outlineButton}
                  onPress={() => {
                    setSearch("");
                    setFilter("ALL");
                  }}
                >
                  <Text style={styles.outlineButtonText}>Browse all items</Text>
                </Pressable>
              </View>
            ) : (
              filteredMatches.map((pair) => (
                <View
                  key={`${pair.lost.id}-${pair.found.id}`}
                  style={styles.matchCard}
                >
                  <View style={styles.matchCardHeader}>
                    <View style={styles.matchLabel}>
                      <Ionicons
                        name="sparkles-outline"
                        size={16}
                        color={GREEN}
                      />
                      <Text style={styles.matchLabelText}>POSSIBLE MATCH</Text>
                    </View>

                    <View style={styles.scoreBadge}>
                      <Text style={styles.scoreText}>{pair.score}%</Text>
                    </View>
                  </View>

                  {pair.distance !== null && (
                    <View style={styles.distanceRow}>
                      <Ionicons
                        name="location-outline"
                        size={14}
                        color={GREEN}
                      />
                      <Text style={styles.distanceText}>
                        {formatDistance(pair.distance)}
                      </Text>
                    </View>
                  )}

                  <View style={styles.pairRow}>
                    <View style={styles.pairItem}>
                      {pair.lost.photo ? (
                        <Image
                          source={{ uri: pair.lost.photo }}
                          style={styles.pairPhoto}
                        />
                      ) : (
                        <View style={styles.pairPhotoPlaceholder}>
                          <Ionicons
                            name="cube-outline"
                            size={24}
                            color={GREEN}
                          />
                        </View>
                      )}

                      <StatusBadge status="LOST" />

                      <Text style={styles.pairName} numberOfLines={2}>
                        {pair.lost.name}
                      </Text>

                      <Text style={styles.pairLocation} numberOfLines={2}>
                        {pair.lost.location}
                      </Text>

                      <Pressable
                        style={styles.viewButton}
                        onPress={() => openReport(pair.lost.id)}
                      >
                        <Text style={styles.viewButtonText}>View lost</Text>
                      </Pressable>
                    </View>

                    <View style={styles.linkColumn}>
                      <Ionicons
                        name="git-compare-outline"
                        size={22}
                        color={GREEN}
                      />
                      <View style={styles.linkLine} />
                    </View>

                    <View style={styles.pairItem}>
                      {pair.found.photo ? (
                        <Image
                          source={{ uri: pair.found.photo }}
                          style={styles.pairPhoto}
                        />
                      ) : (
                        <View style={styles.pairPhotoPlaceholder}>
                          <Ionicons
                            name="cube-outline"
                            size={24}
                            color={GREEN}
                          />
                        </View>
                      )}

                      <StatusBadge status="FOUND" />

                      <Text style={styles.pairName} numberOfLines={2}>
                        {pair.found.name}
                      </Text>

                      <Text style={styles.pairLocation} numberOfLines={2}>
                        {pair.found.location}
                      </Text>

                      <Pressable
                        style={styles.viewButton}
                        onPress={() => openReport(pair.found.id)}
                      >
                        <Text style={styles.viewButtonText}>View found</Text>
                      </Pressable>
                    </View>
                  </View>

                  <Text style={styles.matchDisclaimer}>
                    Similarity score only — confirm item details with the owner.
                  </Text>
                </View>
              ))
            )}
          </>
        ) : (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {filter === "ALL"
                  ? "All Items"
                  : filter === "RECOVERED"
                    ? "Recovered Items"
                    : `${filter} Items`}
              </Text>
              <Text style={styles.resultCount}>
                {filteredReports.length} items
              </Text>
            </View>

            {filteredReports.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="file-tray-outline" size={32} color={GREEN} />
                </View>

                <Text style={styles.emptyTitle}>No items found</Text>
                <Text style={styles.emptyText}>
                  {search
                    ? "Try a different search term."
                    : "No reports in this category yet. New reports will appear here."}
                </Text>

                {search.length > 0 && (
                  <Pressable
                    style={styles.outlineButton}
                    onPress={() => setSearch("")}
                  >
                    <Text style={styles.outlineButtonText}>Clear search</Text>
                  </Pressable>
                )}
              </View>
            ) : (
              filteredReports.map((report) => (
                <ReportCard
                  key={report.id}
                  report={report}
                  onPress={() => openReport(report.id)}
                />
              ))
            )}
          </>
        )}

        <View style={styles.footer}>
          <Ionicons name="shield-checkmark-outline" size={15} color={MUTED} />
          <Text style={styles.footerText}>
            Match suggestions are generated on this device.
          </Text>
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 58,
    paddingBottom: 35,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  eyebrow: {
    color: GREEN,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 3,
    marginBottom: 7,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 32,
    fontWeight: "800",
  },
  subtitle: {
    color: MUTED,
    fontSize: 12,
    marginTop: 5,
  },
  headerIcon: {
    height: 48,
    width: 48,
    borderRadius: 16,
    backgroundColor: "#1C2510",
    borderWidth: 1,
    borderColor: "#34451B",
    alignItems: "center",
    justifyContent: "center",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: "#292929",
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
    gap: 10,
    marginBottom: 18,
  },
  searchInput: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 13,
    paddingVertical: 0,
  },
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 24,
  },
  filterChip: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#303030",
    backgroundColor: CARD,
    paddingHorizontal: 17,
    paddingVertical: 11,
  },
  activeFilter: {
    backgroundColor: GREEN,
    borderColor: GREEN,
  },
  filterText: {
    color: "#AAAAAA",
    fontSize: 11,
    fontWeight: "800",
  },
  activeFilterText: {
    color: BG,
  },
  filterIconButton: {
    width: 42,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#303030",
    backgroundColor: CARD,
    marginLeft: "auto",
  },
  activeDot: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#0A0A0A",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  filterMenu: {
    backgroundColor: "#151515",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: "#303030",
    padding: 22,
    paddingBottom: 35,
  },
  menuHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 22,
  },
  menuTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
  },
  menuSubtitle: {
    color: "#888888",
    fontSize: 12,
    marginTop: 5,
  },
  menuOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#292929",
    backgroundColor: "#101010",
    marginBottom: 10,
  },
  selectedMenuOption: {
    borderColor: "#465B2B",
    backgroundColor: "#1B2412",
  },
  menuOptionIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#202719",
    alignItems: "center",
    justifyContent: "center",
  },
  menuOptionContent: {
    flex: 1,
  },
  menuOptionTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  menuOptionSubtitle: {
    color: "#888888",
    fontSize: 11,
    marginTop: 4,
    lineHeight: 16,
  },
  countBadge: {
    backgroundColor: "#29331C",
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  countText: {
    color: GREEN,
    fontSize: 10,
    fontWeight: "800",
  },
  clearFilterButton: {
    alignItems: "center",
    paddingVertical: 13,
    marginTop: 5,
  },
  clearFilterText: {
    color: GREEN,
    fontSize: 13,
    fontWeight: "700",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "800",
  },
  resultCount: {
    color: MUTED,
    fontSize: 11,
  },
  reportCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: "#262626",
    borderRadius: 17,
    padding: 12,
    marginBottom: 12,
    gap: 12,
  },
  pressed: {
    opacity: 0.75,
  },
  photo: {
    width: 82,
    height: 92,
    borderRadius: 12,
    backgroundColor: "#222222",
  },
  photoPlaceholder: {
    width: 82,
    height: 92,
    borderRadius: 12,
    backgroundColor: "#202719",
    alignItems: "center",
    justifyContent: "center",
  },
  cardContent: {
    flex: 1,
    gap: 6,
  },
  itemName: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    flexShrink: 1,
  },
  statusBadge: {
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 3,
    alignSelf: "flex-start",
  },
  statusText: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  category: {
    color: GREEN,
    fontSize: 11,
    fontWeight: "600",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  location: {
    color: "#AAAAAA",
    fontSize: 11,
    flex: 1,
  },
  description: {
    color: "#888888",
    fontSize: 11,
    lineHeight: 16,
  },
  date: {
    color: "#666666",
    fontSize: 10,
  },
  matchIntro: {
    color: "#999999",
    fontSize: 12,
    lineHeight: 18,
    marginTop: -5,
    marginBottom: 18,
  },
  matchCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: "#30362A",
    borderRadius: 18,
    padding: 14,
    marginBottom: 15,
  },
  matchCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  matchLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  matchLabelText: {
    color: GREEN,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  scoreBadge: {
    backgroundColor: "#273617",
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#465B2B",
  },
  scoreText: {
    color: GREEN,
    fontWeight: "900",
    fontSize: 14,
  },
  distanceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: -4,
    marginBottom: 14,
  },
  distanceText: {
    color: "#AAAAAA",
    fontSize: 11,
    fontWeight: "600",
  },
  pairRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 8,
  },
  pairItem: {
    flex: 1,
    alignItems: "flex-start",
    minWidth: 0,
  },
  pairPhoto: {
    width: "100%",
    height: 95,
    borderRadius: 10,
    backgroundColor: "#222222",
    marginBottom: 9,
  },
  pairPhotoPlaceholder: {
    width: "100%",
    height: 95,
    borderRadius: 10,
    backgroundColor: "#202719",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 9,
  },
  pairName: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    marginTop: 8,
    minHeight: 34,
  },
  pairLocation: {
    color: "#999999",
    fontSize: 10,
    marginTop: 5,
    minHeight: 26,
  },
  viewButton: {
    width: "100%",
    alignItems: "center",
    backgroundColor: "#222222",
    borderRadius: 9,
    paddingVertical: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#383838",
  },
  viewButtonText: {
    color: GREEN,
    fontSize: 11,
    fontWeight: "800",
  },
  linkColumn: {
    width: 25,
    alignItems: "center",
    paddingTop: 35,
  },
  linkLine: {
    width: 1,
    flex: 1,
    minHeight: 30,
    backgroundColor: "#38432A",
    marginTop: 7,
  },
  matchDisclaimer: {
    color: "#777777",
    fontSize: 10,
    lineHeight: 15,
    marginTop: 14,
  },
  emptyState: {
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 36,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: "#262626",
    borderRadius: 18,
  },
  emptyIcon: {
    width: 65,
    height: 65,
    borderRadius: 22,
    backgroundColor: "#202719",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 8,
  },
  emptyText: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center",
    marginBottom: 18,
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: GREEN,
    borderRadius: 11,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  outlineButtonText: {
    color: GREEN,
    fontSize: 12,
    fontWeight: "800",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 16,
  },
  footerText: {
    color: MUTED,
    fontSize: 10,
  },
});
