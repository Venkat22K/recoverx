import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import MapView, {
  Marker,
  MapPressEvent,
  Region,
} from "react-native-maps";
import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useReports } from "@/context/ReportsContext";
import { photoToDataUri } from "@/lib/photo";

const GREEN = "#A3FF12";

const DEFAULT_REGION: Region = {
  latitude: 12.9716,
  longitude: 77.5946,
  latitudeDelta: 0.02,
  longitudeDelta: 0.02,
};

export default function ReportScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string }>();
  const { user, loading: authLoading } = useAuth();
  const { addReport } = useReports();

  const [type, setType] = useState<"LOST" | "FOUND">(
    params.type?.toUpperCase() === "FOUND" ? "FOUND" : "LOST"
  );

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [locationDetails, setLocationDetails] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);

  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const [coordinates, setCoordinates] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const [gettingLocation, setGettingLocation] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (authLoading) return;

      if (!user) {
        router.replace({
          pathname: "/login",
          params: {
            returnTo: "/report",
            type:
              params.type?.toLowerCase() === "found"
                ? "found"
                : "lost",
          },
        });
        return;
      }

      setName("");
      setCategory("");
      setLocationDetails("");
      setDescription("");
      setPhoto(null);
      setCoordinates(null);
      setRegion(DEFAULT_REGION);
      setType(
        params.type?.toUpperCase() === "FOUND" ? "FOUND" : "LOST"
      );
    }, [user, authLoading, router, params.type])
  );

  const useCurrentLocation = async () => {
    try {
      setGettingLocation(true);

      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Location permission required",
          "Allow RecoverX to access your location in your phone settings. You can also choose a location manually on the map."
        );
        return;
      }

      const servicesEnabled = await Location.hasServicesEnabledAsync();

      if (!servicesEnabled) {
        Alert.alert(
          "Location services are off",
          "Turn on Location Services or select a location manually on the map."
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = position.coords;

      setCoordinates({ latitude, longitude });
      setRegion({
        latitude,
        longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      });
    } catch (error) {
      Alert.alert(
        "Could not get location",
        "Check your GPS settings or choose a location on the map."
      );
    } finally {
      setGettingLocation(false);
    }
  };

  const selectMapLocation = (event: MapPressEvent) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setCoordinates({ latitude, longitude });
  };

  const takePhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Camera permission required",
          "Allow RecoverX to use your camera in your phone settings."
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        setPhoto(result.assets[0].uri);
      }
    } catch {
      Alert.alert("Camera error", "Could not open the camera.");
    }
  };

  const pickPhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Gallery permission required",
          "Allow RecoverX to access your photos in your phone settings."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        setPhoto(result.assets[0].uri);
      }
    } catch {
      Alert.alert("Gallery error", "Could not open your photos.");
    }
  };

  const submitReport = async () => {
    if (authLoading || submitting) return;

    if (!user) {
      Alert.alert("Login required", "Please log in to submit a report.");
      router.replace("/login");
      return;
    }

    if (!name.trim() || !category.trim()) {
      Alert.alert(
        "Missing details",
        "Please enter the item name and category."
      );
      return;
    }

    if (!coordinates) {
      Alert.alert(
        "Choose a location",
        "Use your current location or tap a spot on the map."
      );
      return;
    }

    try {
      setSubmitting(true);

      // Shrink the photo and turn it into text that every phone can show.
      let storedPhoto: string | null = null;

      if (photo) {
        try {
          storedPhoto = await photoToDataUri(photo);
        } catch (photoError) {
          console.error("Photo preparation failed:", photoError);

          Alert.alert(
            "Photo problem",
            "Could not prepare the photo. Try a different photo, or remove it and submit without one."
          );
          return;
        }
      }

      await addReport({
        userId: user.uid,
        name: name.trim(),
        category: category.trim(),
        location:
          locationDetails.trim() || "Map location selected",
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        description: description.trim(),
        status: type,
        date: new Date().toLocaleDateString(),
        photo: storedPhoto,
      });

      Alert.alert(
        "Report submitted!",
        "Your report has been saved to RecoverX.",
        [
          {
            text: "View Explore",
            onPress: () => router.replace("/explore"),
          },
        ]
      );
    } catch (error) {
      console.error("Report submission failed:", error);

      Alert.alert(
        "Submission failed",
        "Could not save your report. Check your internet connection and Firestore rules."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || !user) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={GREEN} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </Pressable>

        <Text style={styles.eyebrow}>CAMPUS LOST & FOUND</Text>
        <Text style={styles.title}>
          Make a <Text style={styles.green}>report.</Text>
        </Text>
        <Text style={styles.subtitle}>
          Tell your campus community where an item was lost or found.
        </Text>

        <Text style={styles.label}>WHAT HAPPENED?</Text>
        <View style={styles.typeRow}>
          {(["LOST", "FOUND"] as const).map((option) => (
            <Pressable
              key={option}
              onPress={() => setType(option)}
              style={[
                styles.typeButton,
                type === option && styles.typeButtonActive,
              ]}
            >
              <Ionicons
                name={
                  option === "LOST"
                    ? "search-outline"
                    : "hand-left-outline"
                }
                size={20}
                color={type === option ? "#0A0A0A" : GREEN}
              />
              <Text
                style={[
                  styles.typeText,
                  type === option && styles.typeTextActive,
                ]}
              >
                {option === "LOST" ? "I lost it" : "I found it"}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>ITEM PHOTO</Text>

        {photo ? (
          <View style={styles.photoContainer}>
            <Image source={{ uri: photo }} style={styles.photoPreview} />

            <Pressable
              style={styles.removePhoto}
              onPress={() => setPhoto(null)}
            >
              <Ionicons name="close" size={20} color="#FFFFFF" />
            </Pressable>

            <Text style={styles.photoCaption}>Photo added</Text>

            <View style={styles.photoActions}>
              <Pressable style={styles.smallPhotoButton} onPress={takePhoto}>
                <Ionicons name="camera-outline" size={17} color={GREEN} />
                <Text style={styles.smallPhotoText}>Retake</Text>
              </Pressable>
              <Pressable style={styles.smallPhotoButton} onPress={pickPhoto}>
                <Ionicons name="images-outline" size={17} color={GREEN} />
                <Text style={styles.smallPhotoText}>Change photo</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.photoOptions}>
            <Pressable style={styles.photoOption} onPress={takePhoto}>
              <View style={styles.photoIcon}>
                <Ionicons name="camera-outline" size={27} color={GREEN} />
              </View>
              <Text style={styles.photoTitle}>Take Photo</Text>
              <Text style={styles.photoSubtitle}>Use your camera</Text>
            </Pressable>

            <Pressable style={styles.photoOption} onPress={pickPhoto}>
              <View style={styles.photoIcon}>
                <Ionicons name="images-outline" size={27} color={GREEN} />
              </View>
              <Text style={styles.photoTitle}>Gallery</Text>
              <Text style={styles.photoSubtitle}>Choose existing</Text>
            </Pressable>
          </View>
        )}

        <Text style={styles.label}>ITEM NAME *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="e.g. Black water bottle"
          placeholderTextColor="#777777"
          maxLength={80}
        />

        <Text style={styles.label}>CATEGORY *</Text>
        <TextInput
          style={styles.input}
          value={category}
          onChangeText={setCategory}
          placeholder="e.g. Electronics, Bags, Documents"
          placeholderTextColor="#777777"
          maxLength={50}
        />

        <Text style={styles.label}>LOCATION ON MAP *</Text>
        <Text style={styles.mapHint}>
          Use GPS to find your position, or tap the map to place the marker.
        </Text>

        <Pressable
          style={styles.gpsButton}
          onPress={useCurrentLocation}
          disabled={gettingLocation}
        >
          {gettingLocation ? (
            <ActivityIndicator color={GREEN} />
          ) : (
            <Ionicons name="locate-outline" size={20} color={GREEN} />
          )}
          <Text style={styles.gpsButtonText}>
            {gettingLocation
              ? "Finding your location..."
              : "Use my current location"}
          </Text>
        </Pressable>

        <View style={styles.mapContainer}>
          <MapView
            style={styles.map}
            region={region}
            onRegionChangeComplete={setRegion}
            onPress={selectMapLocation}
            showsUserLocation
            showsMyLocationButton={false}
            showsCompass
            toolbarEnabled={false}
          >
            {coordinates && (
              <Marker
                coordinate={coordinates}
                draggable
                onDragEnd={(event) => {
                  setCoordinates(event.nativeEvent.coordinate);
                }}
                pinColor={GREEN}
                title="Selected item location"
                description="Drag this pin to adjust the position"
              />
            )}
          </MapView>
        </View>

        <View style={styles.coordinateCard}>
          <Ionicons
            name="location"
            size={20}
            color={coordinates ? GREEN : "#888888"}
          />
          <View style={styles.coordinateInfo}>
            <Text style={styles.coordinateTitle}>
              {coordinates ? "Location selected" : "No location selected"}
            </Text>
            <Text style={styles.coordinateText}>
              {coordinates
                ? `${coordinates.latitude.toFixed(6)}, ${coordinates.longitude.toFixed(6)}`
                : "Tap the map or use GPS"}
            </Text>
          </View>
        </View>

        <Text style={styles.label}>WHERE EXACTLY? (OPTIONAL)</Text>
        <TextInput
          style={[styles.input, styles.detailsInput]}
          value={locationDetails}
          onChangeText={setLocationDetails}
          placeholder="e.g. Library near the computers or canteen counter"
          placeholderTextColor="#777777"
          maxLength={200}
          multiline
          textAlignVertical="top"
        />

        <Text style={styles.label}>DESCRIPTION</Text>
        <TextInput
          style={[styles.input, styles.descriptionInput]}
          value={description}
          onChangeText={setDescription}
          placeholder="Add colour, features, or other details..."
          placeholderTextColor="#777777"
          multiline
          textAlignVertical="top"
          maxLength={500}
        />

        <Pressable
          style={[
            styles.submitButton,
            submitting && styles.submitDisabled,
          ]}
          onPress={submitReport}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#0A0A0A" />
          ) : (
            <>
              <Text style={styles.submitText}>
                Submit {type === "LOST" ? "Lost" : "Found"} Report
              </Text>
              <Ionicons name="arrow-forward" size={20} color="#0A0A0A" />
            </>
          )}
        </Pressable>

        <Text style={styles.note}>
          Your report is saved to the RecoverX cloud database.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0A0A0A",
    paddingTop: 48,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#0A0A0A",
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: 22,
    paddingBottom: 35,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#191919",
    borderWidth: 1,
    borderColor: "#303030",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 28,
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
    letterSpacing: -0.8,
  },
  green: { color: GREEN },
  subtitle: {
    color: "#999999",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
    marginBottom: 28,
  },
  label: {
    color: "#AAAAAA",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 10,
    marginTop: 18,
  },
  typeRow: { flexDirection: "row", gap: 12 },
  typeButton: {
    flex: 1,
    minHeight: 58,
    borderRadius: 14,
    backgroundColor: "#171717",
    borderWidth: 1,
    borderColor: "#303030",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  typeButtonActive: { backgroundColor: GREEN, borderColor: GREEN },
  typeText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  typeTextActive: { color: "#0A0A0A" },
  photoOptions: { flexDirection: "row", gap: 12 },
  photoOption: {
    flex: 1,
    minHeight: 130,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#171717",
    borderWidth: 1,
    borderColor: "#353535",
    alignItems: "center",
    justifyContent: "center",
  },
  photoIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#252D17",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  photoTitle: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  photoSubtitle: {
    color: "#888888",
    fontSize: 10,
    marginTop: 5,
    textAlign: "center",
  },
  photoContainer: {
    backgroundColor: "#171717",
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#353535",
  },
  photoPreview: { width: "100%", height: 200, resizeMode: "cover" },
  removePhoto: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#222222",
    alignItems: "center",
    justifyContent: "center",
  },
  photoCaption: {
    color: GREEN,
    fontSize: 11,
    fontWeight: "700",
    padding: 10,
  },
  photoActions: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 10,
    paddingBottom: 12,
  },
  smallPhotoButton: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
    borderRadius: 10,
    backgroundColor: "#252525",
  },
  smallPhotoText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  input: {
    backgroundColor: "#171717",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#303030",
    minHeight: 52,
    paddingHorizontal: 15,
    paddingVertical: 14,
    color: "#FFFFFF",
    fontSize: 13,
  },
  mapHint: {
    color: "#999999",
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  gpsButton: {
    minHeight: 50,
    paddingHorizontal: 15,
    borderRadius: 13,
    backgroundColor: "#171F0D",
    borderWidth: 1,
    borderColor: "#49651D",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: 12,
  },
  gpsButtonText: { color: GREEN, fontSize: 13, fontWeight: "800" },
  mapContainer: {
    height: 300,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#353535",
  },
  map: { flex: 1 },
  coordinateCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#171717",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#303030",
    padding: 13,
    marginTop: 10,
  },
  coordinateInfo: { flex: 1, gap: 4 },
  coordinateTitle: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  coordinateText: { color: "#999999", fontSize: 11 },
  detailsInput: { minHeight: 90 },
  descriptionInput: { minHeight: 110 },
  submitButton: {
    marginTop: 28,
    minHeight: 56,
    borderRadius: 15,
    backgroundColor: GREEN,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  submitDisabled: { opacity: 0.7 },
  submitText: { color: "#0A0A0A", fontSize: 14, fontWeight: "900" },
  note: {
    color: "#777777",
    fontSize: 11,
    textAlign: "center",
    marginTop: 14,
    lineHeight: 17,
  },
});