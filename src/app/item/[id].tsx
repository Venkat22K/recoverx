import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import MapView, { Marker } from "react-native-maps";
import { useReports } from "@/context/ReportsContext";
import { useAuth } from "@/context/AuthContext";
import ClaimSection from "@/components/claim-section";
import {
  View,
  Text,
  Image,
  ScrollView,
  Pressable,
  StyleSheet,
  Alert,
  Linking,
} from "react-native";

const GREEN = "#A3FF12";

export default function ItemDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { reports, updateReportStatus } = useReports();
  const { user } = useAuth();

  const report = reports.find((item) => item.id === id);

  // Only the person who created the report may mark it as recovered.
  const isOwner = !!user && !!report && report.userId === user.uid;

  const hasCoordinates =
    report?.latitude != null && report?.longitude != null;

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/explore");
    }
  };

  const openInMaps = async () => {
    if (
      !report ||
      report.latitude == null ||
      report.longitude == null
    ) {
      return;
    }

    const url = `https://www.google.com/maps/search/?api=1&query=${report.latitude},${report.longitude}`;

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        "Could not open Maps",
        "Your phone could not open a maps app or browser."
      );
    }
  };

  const markRecovered = () => {
    if (!report || report.status === "RECOVERED") return;

    if (!isOwner) {
      Alert.alert(
        "Not allowed",
        "Only the person who created this report can mark it as recovered."
      );
      return;
    }

    Alert.alert(
      "Mark as recovered?",
      `Has "${report.name}" been returned to its owner?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Yes, recovered",
          onPress: async () => {
            try {
              await updateReportStatus(report.id, "RECOVERED");

              Alert.alert(
                "Item recovered",
                "The report status has been updated."
              );
            } catch {
              Alert.alert(
                "Update failed",
                "Could not update this report. Check your internet connection and try again."
              );
            }
          },
        },
      ]
    );
  };

  if (!report) {
    return (
      <View style={styles.center}>
        <Ionicons
          name="alert-circle-outline"
          size={48}
          color={GREEN}
        />

        <Text style={styles.title}>Item not found</Text>

        <Text style={styles.muted}>
          This report may no longer be available.
        </Text>

        <Pressable
          style={styles.button}
          onPress={goBack}
        >
          <Text style={styles.buttonText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const statusColor =
    report.status === "LOST"
      ? "#FFB078"
      : GREEN;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Pressable
          style={styles.backButton}
          onPress={goBack}
          hitSlop={10}
        >
          <Ionicons
            name="arrow-back"
            size={22}
            color="#FFFFFF"
          />

          <Text style={styles.backText}>Back</Text>
        </Pressable>

        {report.photo ? (
          <Image
            source={{ uri: report.photo }}
            style={styles.photo}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.photoPlaceholder}>
            <Ionicons
              name="cube-outline"
              size={64}
              color={GREEN}
            />
          </View>
        )}

        <View style={styles.headingRow}>
          <View style={styles.heading}>
            <Text style={styles.eyebrow}>
              ITEM DETAILS
            </Text>

            <Text style={styles.title}>
              {report.name}
            </Text>

            <Text style={styles.muted}>
              {report.category}
            </Text>
          </View>

          <View
            style={[
              styles.badge,
              { borderColor: statusColor },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                { color: statusColor },
              ]}
            >
              {report.status}
            </Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <InfoRow
            icon="location-outline"
            label="Location"
            value={report.location}
          />

          <InfoRow
            icon="calendar-outline"
            label="Reported"
            value={report.date}
          />

          <InfoRow
            icon="document-text-outline"
            label="Description"
            value={
              report.description ||
              "No description provided."
            }
          />

          {report.latitude != null &&
            report.longitude != null && (
              <InfoRow
                icon="navigate-outline"
                label="GPS Coordinates"
                value={`${report.latitude.toFixed(6)}, ${report.longitude.toFixed(6)}`}
              />
            )}
        </View>

        {hasCoordinates && (
          <View style={styles.mapSection}>
            <Text style={styles.mapLabel}>ON THE MAP</Text>

            <View style={styles.mapContainer}>
              <MapView
                style={styles.map}
                initialRegion={{
                  latitude: report.latitude as number,
                  longitude: report.longitude as number,
                  latitudeDelta: 0.005,
                  longitudeDelta: 0.005,
                }}
                scrollEnabled={false}
                zoomEnabled={false}
                rotateEnabled={false}
                pitchEnabled={false}
                toolbarEnabled={false}
              >
                <Marker
                  coordinate={{
                    latitude: report.latitude as number,
                    longitude: report.longitude as number,
                  }}
                  pinColor={GREEN}
                  title={report.name}
                  description={report.location}
                />
              </MapView>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.mapsButton,
                pressed && styles.pressed,
              ]}
              onPress={openInMaps}
            >
              <Ionicons
                name="navigate-outline"
                size={19}
                color={GREEN}
              />

              <Text style={styles.mapsButtonText}>
                Open in Maps
              </Text>
            </Pressable>
          </View>
        )}

        <ClaimSection report={report} />

        {report.status === "RECOVERED" ? (
          <View style={styles.recoveredCard}>
            <Ionicons
              name="checkmark-circle"
              size={25}
              color={GREEN}
            />

            <View style={{ flex: 1 }}>
              <Text style={styles.recoveredTitle}>
                Item recovered!
              </Text>

              <Text style={styles.muted}>
                This item has been marked as returned.
              </Text>
            </View>
          </View>
        ) : isOwner ? (
          <Pressable
            style={styles.button}
            onPress={markRecovered}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={21}
              color="#0A0A0A"
            />

            <Text style={styles.buttonText}>
              Mark as Recovered
            </Text>
          </Pressable>
        ) : (
          <View style={styles.noteCard}>
            <Ionicons
              name="information-circle-outline"
              size={21}
              color="#888888"
            />

            <Text style={styles.noteText}>
              Only the person who created this report can mark it
              as recovered.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons
          name={icon}
          size={21}
          color={GREEN}
        />
      </View>

      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>
          {label}
        </Text>

        <Text style={styles.infoValue}>
          {value}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0A0A0A",
  },

  content: {
    padding: 22,
    paddingTop: 55,
    paddingBottom: 40,
  },

  center: {
    flex: 1,
    backgroundColor: "#0A0A0A",
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
    gap: 12,
  },

  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 22,
  },

  backText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },

  photo: {
    width: "100%",
    height: 270,
    borderRadius: 22,
    backgroundColor: "#171717",
    marginBottom: 23,
  },

  photoPlaceholder: {
    width: "100%",
    height: 230,
    borderRadius: 22,
    backgroundColor: "#171D12",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 23,
  },

  headingRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 24,
  },

  heading: {
    flex: 1,
    gap: 7,
  },

  eyebrow: {
    color: GREEN,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.7,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "900",
  },

  muted: {
    color: "#999999",
    fontSize: 13,
    lineHeight: 20,
  },

  badge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 7,
    marginTop: 15,
  },

  badgeText: {
    fontSize: 9,
    fontWeight: "900",
  },

  infoCard: {
    backgroundColor: "#151515",
    borderWidth: 1,
    borderColor: "#292929",
    borderRadius: 19,
    padding: 16,
    gap: 21,
    marginBottom: 22,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 13,
  },

  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#20291A",
    alignItems: "center",
    justifyContent: "center",
  },

  infoLabel: {
    color: "#888888",
    fontSize: 11,
    marginBottom: 5,
  },

  infoValue: {
    color: "#FFFFFF",
    fontSize: 14,
    lineHeight: 21,
  },

  mapSection: {
    marginBottom: 22,
  },

  mapLabel: {
    color: "#AAAAAA",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 10,
  },

  mapContainer: {
    height: 200,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#353535",
  },

  map: {
    flex: 1,
  },

  mapsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    borderWidth: 1,
    borderColor: GREEN,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 12,
  },

  mapsButtonText: {
    color: GREEN,
    fontSize: 13,
    fontWeight: "800",
  },

  pressed: {
    opacity: 0.75,
  },

  button: {
    backgroundColor: GREEN,
    borderRadius: 15,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },

  buttonText: {
    color: "#0A0A0A",
    fontWeight: "900",
    fontSize: 14,
  },

  noteCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 15,
    borderRadius: 14,
    backgroundColor: "#151515",
    borderWidth: 1,
    borderColor: "#292929",
  },

  noteText: {
    flex: 1,
    color: "#888888",
    fontSize: 12,
    lineHeight: 18,
  },

  recoveredCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 17,
    borderRadius: 16,
    backgroundColor: "#171D12",
    borderWidth: 1,
    borderColor: "#354624",
  },

  recoveredTitle: {
    color: GREEN,
    fontWeight: "800",
    fontSize: 15,
    marginBottom: 4,
  },
});