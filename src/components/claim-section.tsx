import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useReports } from "@/context/ReportsContext";
import type { Report } from "@/context/ReportsContext";
import {
  type Claim,
  completeHandover,
  respondToClaim,
  submitClaim,
  useClaimCode,
  useMyClaim,
  useReportClaims,
  withdrawClaim,
} from "@/lib/claims";

const GREEN = "#A3FF12";
const ORANGE = "#FFB078";
const RED = "#FF7777";

function statusColor(status: Claim["status"]) {
  if (status === "ACCEPTED" || status === "COMPLETED") return GREEN;
  if (status === "DECLINED") return RED;
  return ORANGE;
}

export default function ClaimSection({ report }: { report: Report }) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const isOwner = !!user && report.userId === user.uid;

  const { claim: myClaim, loading: myClaimLoading } = useMyClaim(
    !isOwner ? report.id : undefined,
    !isOwner ? user?.uid : undefined
  );

  const { claims, loading: claimsLoading } = useReportClaims(
    isOwner ? report.id : undefined,
    isOwner ? user?.uid : undefined
  );

  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");
  const [contactInput, setContactInput] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const contact = contactInput ?? user?.email ?? "";

  if (report.status === "RECOVERED") return null;

  const isFoundReport = report.status === "FOUND";

  const copy = isFoundReport
    ? {
        askTitle: "Is this your item?",
        askText:
          "If this belongs to you, send a claim. The finder will see your message and contact details. If they accept, you'll get a 6-digit code to show when you meet.",
        button: "This is mine",
        messageLabel: "HOW CAN YOU PROVE IT'S YOURS?",
        messagePlaceholder:
          "Describe details only the owner would know: marks, colour, what's inside...",
        ownerTitle: "Ownership claims",
        ownerEmpty:
          "Nobody has claimed this item yet. Claims will appear here.",
      }
    : {
        askTitle: "Did you find this item?",
        askText:
          "If you have found it, let the owner know. They will see your message and contact details. If they accept, you'll get a 6-digit code to show when you meet.",
        button: "I found this",
        messageLabel: "WHERE DID YOU FIND IT?",
        messagePlaceholder:
          "Tell them where you found it and describe the item...",
        ownerTitle: "People who found this",
        ownerEmpty:
          "Nobody has reported finding this item yet. Responses will appear here.",
      };

  const handleSubmit = async () => {
    if (!user || submitting) return;

    const cleanMessage = message.trim();
    const cleanContact = contact.trim();

    if (cleanMessage.length < 10) {
      Alert.alert(
        "Add more details",
        "Please write at least a short sentence (10 characters or more)."
      );
      return;
    }

    if (!cleanContact) {
      Alert.alert(
        "Contact details needed",
        "Add an email or phone number so the other person can reach you."
      );
      return;
    }

    try {
      setSubmitting(true);

      await submitClaim({
        report,
        user,
        message: cleanMessage,
        contact: cleanContact,
      });

      setShowForm(false);
      setMessage("");
      setContactInput(null);
    } catch (error) {
      console.error("Claim submission failed:", error);

      Alert.alert(
        "Could not send",
        "Check your internet connection and try again. If it keeps failing, the Firestore rules may not allow claims yet."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = (claim: Claim) => {
    Alert.alert(
      "Remove your claim?",
      "You can send a new one afterwards.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await withdrawClaim(claim);
            } catch {
              Alert.alert(
                "Could not remove",
                "Check your internet connection and try again."
              );
            }
          },
        },
      ]
    );
  };

  if (authLoading) return null;

  // Signed out: ask them to log in first.
  if (!user) {
    return (
      <View style={styles.card}>
        <View style={styles.titleRow}>
          <Ionicons name="hand-right-outline" size={20} color={GREEN} />
          <Text style={styles.title}>{copy.askTitle}</Text>
        </View>

        <Text style={styles.text}>
          Log in to contact the person who reported this item.
        </Text>

        <Pressable
          style={styles.primaryButton}
          onPress={() => router.push("/login")}
        >
          <Text style={styles.primaryButtonText}>Log in to continue</Text>
        </Pressable>
      </View>
    );
  }

  // The person who created the report: review claims.
  if (isOwner) {
    return (
      <View style={styles.card}>
        <View style={styles.titleRow}>
          <Ionicons name="people-outline" size={20} color={GREEN} />
          <Text style={styles.title}>{copy.ownerTitle}</Text>
          {claims.length > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{claims.length}</Text>
            </View>
          )}
        </View>

        {claimsLoading ? (
          <ActivityIndicator color={GREEN} style={{ marginTop: 10 }} />
        ) : claims.length === 0 ? (
          <Text style={styles.text}>{copy.ownerEmpty}</Text>
        ) : (
          <View style={styles.claimList}>
            {claims.map((claim) => (
              <OwnerClaimCard key={claim.id} claim={claim} />
            ))}
          </View>
        )}
      </View>
    );
  }

  // Someone else: send a claim, or see the status of the one they sent.
  if (myClaimLoading) {
    return (
      <View style={styles.card}>
        <ActivityIndicator color={GREEN} />
      </View>
    );
  }

  if (myClaim) {
    const color = statusColor(myClaim.status);

    return (
      <View style={styles.card}>
        <View style={styles.titleRow}>
          <Ionicons name="mail-outline" size={20} color={GREEN} />
          <Text style={styles.title}>Your claim</Text>
          <View style={[styles.statusChip, { borderColor: color }]}>
            <Text style={[styles.statusChipText, { color }]}>
              {myClaim.status}
            </Text>
          </View>
        </View>

        <Text style={styles.label}>YOUR MESSAGE</Text>
        <Text style={styles.value}>{myClaim.message}</Text>

        <Text style={styles.label}>CONTACT YOU GAVE</Text>
        <Text style={styles.value}>{myClaim.contact}</Text>

        {myClaim.status === "PENDING" && (
          <Text style={styles.text}>
            Waiting for the reporter to review your claim.
          </Text>
        )}

        {myClaim.status === "ACCEPTED" && (
          <>
            <View style={styles.acceptedBox}>
              <Text style={styles.acceptedTitle}>
                Accepted! Handover details:
              </Text>
              <Text style={styles.acceptedText}>
                {myClaim.response || "No details were added."}
              </Text>
            </View>

            <HandoverCode claim={myClaim} />
          </>
        )}

        {myClaim.status === "COMPLETED" && (
          <View style={styles.acceptedBox}>
            <Text style={styles.acceptedTitle}>Handover confirmed</Text>
            <Text style={styles.acceptedText}>
              The code was verified. This item has been handed over.
            </Text>
          </View>
        )}

        {myClaim.status === "DECLINED" && (
          <View style={styles.declinedBox}>
            <Text style={styles.declinedTitle}>
              This claim was declined.
            </Text>
            {!!myClaim.response && (
              <Text style={styles.declinedText}>{myClaim.response}</Text>
            )}
          </View>
        )}

        {myClaim.status !== "COMPLETED" && (
          <Pressable
            style={styles.secondaryButton}
            onPress={() => handleWithdraw(myClaim)}
          >
            <Text style={styles.secondaryButtonText}>
              {myClaim.status === "DECLINED"
                ? "Remove claim"
                : "Withdraw claim"}
            </Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Ionicons name="hand-right-outline" size={20} color={GREEN} />
        <Text style={styles.title}>{copy.askTitle}</Text>
      </View>

      <Text style={styles.text}>{copy.askText}</Text>

      {!showForm ? (
        <Pressable
          style={styles.primaryButton}
          onPress={() => setShowForm(true)}
        >
          <Text style={styles.primaryButtonText}>{copy.button}</Text>
        </Pressable>
      ) : (
        <View style={styles.form}>
          <Text style={styles.label}>{copy.messageLabel}</Text>
          <TextInput
            style={[styles.input, styles.messageInput]}
            value={message}
            onChangeText={setMessage}
            placeholder={copy.messagePlaceholder}
            placeholderTextColor="#777777"
            multiline
            textAlignVertical="top"
            maxLength={500}
          />

          <Text style={styles.label}>HOW CAN THEY REACH YOU?</Text>
          <TextInput
            style={styles.input}
            value={contact}
            onChangeText={setContactInput}
            placeholder="Email or phone number"
            placeholderTextColor="#777777"
            autoCapitalize="none"
            maxLength={100}
          />

          <Text style={styles.hint}>
            Only the person who reported this item will see your message
            and contact details.
          </Text>

          <View style={styles.buttonRow}>
            <Pressable
              style={[styles.secondaryButton, styles.flexButton]}
              onPress={() => setShowForm(false)}
              disabled={submitting}
            >
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </Pressable>

            <Pressable
              style={[
                styles.primaryButton,
                styles.flexButton,
                submitting && { opacity: 0.6 },
              ]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#0A0A0A" />
              ) : (
                <Text style={styles.primaryButtonText}>Send claim</Text>
              )}
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

// The claimant's secret 6-digit code, shown after the claim is accepted.
function HandoverCode({ claim }: { claim: Claim }) {
  const code = useClaimCode(claim.id);

  return (
    <View style={styles.codeBox}>
      <Text style={styles.codeLabel}>YOUR HANDOVER CODE</Text>

      <Text style={styles.codeText}>
        {code ? code.split("").join(" ") : "• • • • • •"}
      </Text>

      <Text style={styles.hint}>
        Show this code to the other person when you meet. Don't share it
        before then. They type it in to confirm the handover.
      </Text>
    </View>
  );
}

function OwnerClaimCard({ claim }: { claim: Claim }) {
  const { updateReportStatus } = useReports();

  const [note, setNote] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [busy, setBusy] = useState(false);

  const color = statusColor(claim.status);

  const respond = async (status: "ACCEPTED" | "DECLINED") => {
    const cleanNote = note.trim();

    if (status === "ACCEPTED" && !cleanNote) {
      Alert.alert(
        "Add handover details",
        "Tell them where and when to meet, for example the security desk or a meeting place."
      );
      return;
    }

    try {
      setBusy(true);
      await respondToClaim(claim, status, cleanNote);
    } catch (error) {
      console.error("Responding to claim failed:", error);

      Alert.alert(
        "Could not save",
        "Check your internet connection and try again."
      );
    } finally {
      setBusy(false);
    }
  };

  const confirmHandover = async () => {
    const cleanCode = codeInput.trim();

    if (!/^\d{6}$/.test(cleanCode)) {
      Alert.alert(
        "Enter the 6-digit code",
        "Ask the other person to show you the code in their app."
      );
      return;
    }

    try {
      setBusy(true);
      await completeHandover(claim, cleanCode);
    } catch (error: any) {
      if (error?.code === "permission-denied") {
        Alert.alert(
          "Wrong code",
          "That code doesn't match. Ask the other person to check the code in their app."
        );
      } else {
        console.error("Handover failed:", error);

        Alert.alert(
          "Could not confirm",
          "Check your internet connection and try again."
        );
      }

      setBusy(false);
      return;
    }

    // The code was correct: mark the item as recovered.
    try {
      await updateReportStatus(claim.reportId, "RECOVERED");
    } catch (error) {
      console.error("Marking recovered failed:", error);

      Alert.alert(
        "Handover confirmed",
        "The code was correct, but the report could not be marked as recovered. Use the Mark as Recovered button below."
      );
    }

    setBusy(false);
  };

  return (
    <View style={styles.claimCard}>
      <View style={styles.claimHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.claimName}>{claim.claimantName}</Text>
          <Text style={styles.claimDate}>
            {new Date(claim.createdAt).toLocaleDateString()}
          </Text>
        </View>

        <View style={[styles.statusChip, { borderColor: color }]}>
          <Text style={[styles.statusChipText, { color }]}>
            {claim.status}
          </Text>
        </View>
      </View>

      <Text style={styles.label}>MESSAGE</Text>
      <Text style={styles.value}>{claim.message}</Text>

      <Text style={styles.label}>CONTACT</Text>
      <Text style={styles.value} selectable>
        {claim.contact}
      </Text>

      {claim.status === "PENDING" && (
        <View style={styles.form}>
          <Text style={styles.label}>
            HANDOVER DETAILS (WHERE AND WHEN TO MEET)
          </Text>
          <TextInput
            style={[styles.input, styles.noteInput]}
            value={note}
            onChangeText={setNote}
            placeholder="e.g. Security desk, Block A, after 4 PM"
            placeholderTextColor="#777777"
            multiline
            textAlignVertical="top"
            maxLength={300}
          />

          <View style={styles.buttonRow}>
            <Pressable
              style={[
                styles.declineButton,
                styles.flexButton,
                busy && { opacity: 0.6 },
              ]}
              onPress={() => respond("DECLINED")}
              disabled={busy}
            >
              <Text style={styles.declineButtonText}>Decline</Text>
            </Pressable>

            <Pressable
              style={[
                styles.primaryButton,
                styles.flexButton,
                busy && { opacity: 0.6 },
              ]}
              onPress={() => respond("ACCEPTED")}
              disabled={busy}
            >
              {busy ? (
                <ActivityIndicator color="#0A0A0A" />
              ) : (
                <Text style={styles.primaryButtonText}>Accept</Text>
              )}
            </Pressable>
          </View>
        </View>
      )}

      {claim.status === "ACCEPTED" && (
        <View style={styles.form}>
          {!!claim.response && (
            <>
              <Text style={styles.label}>YOUR REPLY</Text>
              <Text style={styles.value}>{claim.response}</Text>
            </>
          )}

          <Text style={styles.label}>
            HANDOVER CODE (ASK THEM TO SHOW IT)
          </Text>
          <TextInput
            style={[styles.input, styles.codeInput]}
            value={codeInput}
            onChangeText={(text) =>
              setCodeInput(text.replace(/[^0-9]/g, ""))
            }
            placeholder="000000"
            placeholderTextColor="#555555"
            keyboardType="number-pad"
            maxLength={6}
          />

          <Pressable
            style={[styles.primaryButton, busy && { opacity: 0.6 }]}
            onPress={confirmHandover}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color="#0A0A0A" />
            ) : (
              <Text style={styles.primaryButtonText}>
                Confirm handover
              </Text>
            )}
          </Pressable>
        </View>
      )}

      {claim.status === "COMPLETED" && (
        <View style={styles.acceptedBox}>
          <Text style={styles.acceptedTitle}>Handover confirmed</Text>
          <Text style={styles.acceptedText}>
            The code was verified and the item was handed over.
          </Text>
        </View>
      )}

      {claim.status === "DECLINED" && !!claim.response && (
        <>
          <Text style={styles.label}>YOUR REPLY</Text>
          <Text style={styles.value}>{claim.response}</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#151515",
    borderWidth: 1,
    borderColor: "#292929",
    borderRadius: 19,
    padding: 16,
    marginBottom: 22,
    gap: 10,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  title: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  text: {
    color: "#999999",
    fontSize: 12,
    lineHeight: 19,
  },
  hint: {
    color: "#777777",
    fontSize: 11,
    lineHeight: 17,
  },
  label: {
    color: "#AAAAAA",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.1,
    marginTop: 6,
  },
  value: {
    color: "#FFFFFF",
    fontSize: 13,
    lineHeight: 20,
  },
  form: {
    gap: 10,
    marginTop: 4,
  },
  input: {
    backgroundColor: "#171717",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#303030",
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#FFFFFF",
    fontSize: 13,
  },
  messageInput: {
    minHeight: 100,
  },
  noteInput: {
    minHeight: 70,
  },
  codeInput: {
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: 8,
    textAlign: "center",
  },
  buttonRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  flexButton: {
    flex: 1,
  },
  primaryButton: {
    minHeight: 48,
    borderRadius: 13,
    backgroundColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    marginTop: 4,
  },
  primaryButtonText: {
    color: "#0A0A0A",
    fontSize: 13,
    fontWeight: "900",
  },
  secondaryButton: {
    minHeight: 48,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#404040",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    marginTop: 4,
  },
  secondaryButtonText: {
    color: "#CCCCCC",
    fontSize: 13,
    fontWeight: "700",
  },
  declineButton: {
    minHeight: 48,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#5A2B2B",
    backgroundColor: "#241515",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    marginTop: 4,
  },
  declineButtonText: {
    color: RED,
    fontSize: 13,
    fontWeight: "800",
  },
  countBadge: {
    backgroundColor: "#29331C",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  countText: {
    color: GREEN,
    fontSize: 11,
    fontWeight: "800",
  },
  statusChip: {
    borderWidth: 1,
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusChipText: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  claimList: {
    gap: 12,
    marginTop: 4,
  },
  claimCard: {
    backgroundColor: "#101010",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#292929",
    padding: 14,
    gap: 6,
  },
  claimHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  claimName: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  claimDate: {
    color: "#777777",
    fontSize: 10,
    marginTop: 3,
  },
  acceptedBox: {
    backgroundColor: "#171D12",
    borderWidth: 1,
    borderColor: "#354624",
    borderRadius: 13,
    padding: 13,
    gap: 5,
    marginTop: 4,
  },
  acceptedTitle: {
    color: GREEN,
    fontSize: 12,
    fontWeight: "800",
  },
  acceptedText: {
    color: "#FFFFFF",
    fontSize: 13,
    lineHeight: 20,
  },
  codeBox: {
    backgroundColor: "#101A08",
    borderWidth: 1,
    borderColor: "#49651D",
    borderRadius: 13,
    padding: 16,
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  codeLabel: {
    color: GREEN,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.3,
  },
  codeText: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: 4,
  },
  declinedBox: {
    backgroundColor: "#241515",
    borderWidth: 1,
    borderColor: "#482323",
    borderRadius: 13,
    padding: 13,
    gap: 5,
    marginTop: 4,
  },
  declinedTitle: {
    color: RED,
    fontSize: 12,
    fontWeight: "800",
  },
  declinedText: {
    color: "#DDDDDD",
    fontSize: 13,
    lineHeight: 20,
  },
});