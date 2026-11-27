import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useReports } from "@/context/ReportsContext";

const GREEN = "#A3FF12";

// Add a real support email here to show a "Contact support" button.
// Leave it empty and the button stays hidden.
const SUPPORT_EMAIL = "";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const HOW_IT_WORKS_STEPS = [
  {
    title: "Log in or create an account",
    text: "You need an account to submit a report. You can browse Explore as a guest.",
  },
  {
    title: "Report a lost or found item",
    text: "On Home, tap \"I lost it\" if you lost something or \"I found it\" if you found something.",
  },
  {
    title: "Add the details",
    text: "Enter the item name and category, add a photo if you can, and pick the location on the map or use your current location.",
  },
  {
    title: "Browse the campus feed",
    text: "Open Explore to search all reports. Filter by Lost, Found or Recovered.",
  },
  {
    title: "Check potential matches",
    text: "In Explore, open the filter menu and choose Potential Matches to see lost and found reports that look similar.",
  },
  {
    title: "Open a report",
    text: "Tap any item to see its description, location and date.",
  },
  {
    title: "Mark it as recovered",
    text: "When an item has been returned to its owner, mark the report as Recovered so others know it is resolved.",
  },
];

const FAQS = [
  {
    question: "My report won't submit",
    answer:
      "Make sure you are logged in, and that you filled in the item name, the category and a map location. Then check your internet connection and try again.",
  },
  {
    question: "Location isn't working",
    answer:
      "Allow location access for Expo Go or RecoverX in your phone settings, and make sure Location Services are turned on. You can also tap the map to place the pin yourself.",
  },
  {
    question: "Camera or photos won't open",
    answer:
      "Allow camera and photo access in your phone settings. A photo is optional, so you can still submit a report without one.",
  },
  {
    question: "I can't log in",
    answer:
      "Check that your email and password are correct and that you have an internet connection. If you have no account yet, tap \"Create an account\" on the login screen.",
  },
  {
    question: "I lost something. What should I do?",
    answer:
      "Submit a Lost report with as many details as you can, including a clear name, category, description and the place you last had it. Then check Explore and Potential Matches regularly for found reports.",
  },
  {
    question: "I found something. What should I do?",
    answer:
      "Submit a Found report with a photo, a description and the exact spot where you found it, so the owner can recognise it.",
  },
];

function formatDate(value?: string) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function SettingsScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { reports } = useReports();

  const [loggingOut, setLoggingOut] = useState(false);
  const [howOpen, setHowOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const myReportCount = user
    ? reports.filter((report) => report.userId === user.uid).length
    : 0;

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/profile");
    }
  };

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
            Alert.alert("Error", "Could not log out. Please try again.");
          } finally {
            setLoggingOut(false);
          }
        },
      },
    ]);
  };

  const contactSupport = async () => {
    if (!SUPPORT_EMAIL) return;

    try {
      await Linking.openURL(
        `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
          "RecoverX support"
        )}`
      );
    } catch {
      Alert.alert(
        "Could not open email",
        `Please email us at ${SUPPORT_EMAIL}.`
      );
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Pressable style={styles.backButton} onPress={goBack}>
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </Pressable>

        <Text style={styles.eyebrow}>RECOVERX</Text>
        <Text style={styles.title}>
          App <Text style={styles.green}>settings</Text>
        </Text>
        <Text style={styles.subtitle}>
          Manage your account and get help using RecoverX.
        </Text>

        {/* ACCOUNT */}
        <Text style={styles.sectionTitle}>ACCOUNT</Text>

        {user ? (
          <View style={styles.card}>
            <View style={styles.accountTop}>
              <View style={styles.accountIcon}>
                <Ionicons name="person-outline" size={25} color={GREEN} />
              </View>

              <View style={styles.accountInfo}>
                <Text style={styles.name}>
                  {user.displayName || "RecoverX User"}
                </Text>
                <Text style={styles.email}>
                  {user.email || "No email available"}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <AccountRow
              icon="calendar-outline"
              label="Member since"
              value={formatDate(user.metadata?.creationTime)}
            />
            <AccountRow
              icon="time-outline"
              label="Last sign-in"
              value={formatDate(user.metadata?.lastSignInTime)}
            />
            <AccountRow
              icon="documents-outline"
              label="Reports submitted"
              value={String(myReportCount)}
            />
            
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.accountTop}>
              <View style={styles.accountIcon}>
                <Ionicons name="person-outline" size={25} color={GREEN} />
              </View>

              <View style={styles.accountInfo}>
                <Text style={styles.name}>Guest</Text>
                <Text style={styles.email}>
                  You're browsing without an account
                </Text>
              </View>
            </View>

            <Text style={styles.guestText}>
              Log in or sign up to report lost and found items.
            </Text>

            <View style={styles.guestButtons}>
              <Pressable
                style={styles.outlineButton}
                onPress={() => router.push("/login")}
              >
                <Text style={styles.outlineButtonText}>Log in</Text>
              </Pressable>

              <Pressable
                style={styles.filledButton}
                onPress={() => router.push("/signup")}
              >
                <Text style={styles.filledButtonText}>Sign up</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* HOW RECOVERX WORKS */}
        <Text style={styles.sectionTitle}>HOW RECOVERX WORKS</Text>

        <View style={styles.card}>
          <Pressable
            style={styles.accordionHeader}
            onPress={() => setHowOpen(!howOpen)}
          >
            <View style={styles.itemIcon}>
              <Ionicons name="book-outline" size={22} color={GREEN} />
            </View>

            <View style={styles.itemInfo}>
              <Text style={styles.itemTitle}>How RecoverX works</Text>
              <Text style={styles.itemSubtitle}>
                Learn how to report and recover items
              </Text>
            </View>

            <Ionicons
              name={howOpen ? "chevron-up" : "chevron-down"}
              size={19}
              color="#777777"
            />
          </Pressable>

          {howOpen && (
            <View style={styles.steps}>
              {HOW_IT_WORKS_STEPS.map((step, index) => (
                <View key={step.title} style={styles.stepRow}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>{index + 1}</Text>
                  </View>

                  <View style={styles.stepBody}>
                    <Text style={styles.stepTitle}>{step.title}</Text>
                    <Text style={styles.stepText}>{step.text}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* HELP & SUPPORT */}
        <Text style={styles.sectionTitle}>HELP & SUPPORT</Text>

        <View style={styles.card}>
          <Pressable
            style={styles.accordionHeader}
            onPress={() => setHelpOpen(!helpOpen)}
          >
            <View style={styles.itemIcon}>
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={22}
                color={GREEN}
              />
            </View>

            <View style={styles.itemInfo}>
              <Text style={styles.itemTitle}>Help & support</Text>
              <Text style={styles.itemSubtitle}>
                Answers to common problems
              </Text>
            </View>

            <Ionicons
              name={helpOpen ? "chevron-up" : "chevron-down"}
              size={19}
              color="#777777"
            />
          </Pressable>

          {helpOpen && (
            <View style={styles.faqList}>
              {FAQS.map((faq, index) => {
                const open = openFaq === index;

                return (
                  <View key={faq.question} style={styles.faqItem}>
                    <Pressable
                      style={styles.faqHeader}
                      onPress={() => setOpenFaq(open ? null : index)}
                    >
                      <Text style={styles.faqQuestion}>{faq.question}</Text>
                      <Ionicons
                        name={open ? "remove" : "add"}
                        size={18}
                        color={GREEN}
                      />
                    </Pressable>

                    {open && (
                      <Text style={styles.faqAnswer}>{faq.answer}</Text>
                    )}
                  </View>
                );
              })}

              {!!SUPPORT_EMAIL && (
                <Pressable
                  style={styles.supportButton}
                  onPress={contactSupport}
                >
                  <Ionicons name="mail-outline" size={18} color={GREEN} />
                  <Text style={styles.supportButtonText}>
                    Contact support
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>

        {/* PREFERENCES & SECURITY */}
        <Text style={styles.sectionTitle}>PREFERENCES & SECURITY</Text>

        <SettingsItem
          icon="shield-checkmark-outline"
          title="Privacy & security"
          subtitle="How your account and reports are handled"
          onPress={() =>
            Alert.alert(
              "Privacy & security",
              "RecoverX uses Firebase Authentication for accounts and Cloud Firestore for reports. Your reports are associated with your account. Avoid including passwords or sensitive personal information in report descriptions."
            )
          }
        />

        <SettingsItem
          icon="notifications-outline"
          title="Notifications"
          subtitle="Notification features are coming soon"
          onPress={() =>
            Alert.alert(
              "Coming soon",
              "RecoverX notifications can be added later for report updates and recovered items."
            )
          }
        />

        {/* SESSION */}
        {user && (
          <>
            <Text style={styles.sectionTitle}>SESSION</Text>

            <Pressable
              style={styles.logoutButton}
              onPress={handleLogout}
              disabled={loggingOut}
            >
              <Ionicons name="log-out-outline" size={20} color="#FF7777" />
              <Text style={styles.logoutText}>
                {loggingOut ? "Logging out..." : "Log out"}
              </Text>
              <Ionicons
                name="chevron-forward"
                size={18}
                color="#FF7777"
              />
            </Pressable>
          </>
        )}

        <Text style={styles.footer}>
          RECOVERX · CAMPUS LOST & FOUND
        </Text>
      </ScrollView>
    </View>
  );
}

function AccountRow({
  icon,
  label,
  value,
}: {
  icon: IconName;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.accountRow}>
      <Ionicons name={icon} size={17} color={GREEN} />
      <Text style={styles.accountRowLabel}>{label}</Text>
      <Text style={styles.accountRowValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function SettingsItem({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.item,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
    >
      <View style={styles.itemIcon}>
        <Ionicons name={icon} size={22} color={GREEN} />
      </View>

      <View style={styles.itemInfo}>
        <Text style={styles.itemTitle}>{title}</Text>
        <Text style={styles.itemSubtitle}>{subtitle}</Text>
      </View>

      <Ionicons
        name="chevron-forward"
        size={19}
        color="#777777"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0A0A0A",
    paddingTop: 55,
  },
  content: {
    paddingHorizontal: 22,
    paddingBottom: 40,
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
  },
  green: {
    color: GREEN,
  },
  subtitle: {
    color: "#999999",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
    marginBottom: 25,
  },
  sectionTitle: {
    color: "#888888",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
    marginTop: 25,
    marginBottom: 12,
  },
  card: {
    backgroundColor: "#151515",
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#303030",
    padding: 17,
  },
  accountTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  accountIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "#20291A",
    alignItems: "center",
    justifyContent: "center",
  },
  accountInfo: {
    flex: 1,
  },
  name: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  email: {
    color: "#999999",
    fontSize: 11,
    marginTop: 5,
  },
  divider: {
    height: 1,
    backgroundColor: "#292929",
    marginVertical: 16,
  },
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
  },
  accountRowLabel: {
    flex: 1,
    color: "#999999",
    fontSize: 12,
  },
  accountRowValue: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
    maxWidth: "50%",
  },
  guestText: {
    color: "#999999",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 14,
  },
  guestButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  outlineButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineButtonText: {
    color: GREEN,
    fontSize: 12,
    fontWeight: "800",
  },
  filledButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
  },
  filledButtonText: {
    color: "#0A0A0A",
    fontSize: 12,
    fontWeight: "900",
  },
  accordionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  steps: {
    marginTop: 18,
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: "#292929",
    paddingTop: 18,
  },
  stepRow: {
    flexDirection: "row",
    gap: 12,
  },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#20291A",
    borderWidth: 1,
    borderColor: "#354624",
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberText: {
    color: GREEN,
    fontSize: 11,
    fontWeight: "900",
  },
  stepBody: {
    flex: 1,
  },
  stepTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  stepText: {
    color: "#999999",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 4,
  },
  faqList: {
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#292929",
  },
  faqItem: {
    borderBottomWidth: 1,
    borderBottomColor: "#262626",
    paddingVertical: 14,
  },
  faqHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  faqQuestion: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  faqAnswer: {
    color: "#999999",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 10,
  },
  supportButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: GREEN,
    marginTop: 16,
  },
  supportButtonText: {
    color: GREEN,
    fontSize: 12,
    fontWeight: "800",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#151515",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#292929",
    padding: 14,
    marginBottom: 10,
  },
  pressed: {
    opacity: 0.7,
  },
  itemIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: "#20291A",
    alignItems: "center",
    justifyContent: "center",
  },
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  itemSubtitle: {
    color: "#888888",
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    backgroundColor: "#241515",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#482323",
  },
  logoutText: {
    flex: 1,
    color: "#FF7777",
    fontSize: 13,
    fontWeight: "800",
  },
  footer: {
    color: "#555555",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.3,
    textAlign: "center",
    marginTop: 30,
  },
});