
import { useState } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { isCampusEmail, CAMPUS_HINT } from "@/lib/campus";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { auth } from "@/lib/firebase";

const GREEN = "#A3FF12";

export default function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    returnTo?: string;
    type?: string;
  }>();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const navigateAfterLogin = () => {
    if (params.returnTo === "/report") {
      router.replace({
        pathname: "/report",
        params: {
          type: params.type === "found" ? "found" : "lost",
        },
      });
    } else {
      router.replace("/home");
    }
  };

  const handleLogin = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      Alert.alert("Missing details", "Please enter your email and password.");
      return;
    }

    if (!/\S+@\S+\.\S+/.test(cleanEmail)) {
      Alert.alert("Invalid email", "Please enter a valid email address.");
      return;
    }

    if (!isCampusEmail(cleanEmail)) {
      Alert.alert(
        "Use your college mail",
        "Please use your college mail to log in.",
      );
      return;
    }

    try {
      setLoading(true);

      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);

      if (!cred.user.emailVerified) {
        const unverified = cred.user;
        await signOut(auth);
        Alert.alert(
          "Verify your email",
          "Please open the verification link we emailed you, then log in again.",
          [
            { text: "OK" },
            {
              text: "Resend email",
              onPress: async () => {
                try {
                  await sendEmailVerification(unverified);
                  Alert.alert("Sent", "Verification email sent again.");
                } catch {
                  Alert.alert("Try later", "Please wait a bit and try again.");
                }
              },
            },
          ],
        );
        return;
      }

      navigateAfterLogin();
    } catch (error: any) {
      let message = "Could not sign in. Please try again.";

      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/user-not-found"
      ) {
        message = "Incorrect email or password.";
      } else if (error.code === "auth/invalid-email") {
        message = "Please enter a valid email address.";
      } else if (error.code === "auth/too-many-requests") {
        message = "Too many attempts. Please try again later.";
      } else if (error.code === "auth/network-request-failed") {
        message = "Network error. Check your internet connection.";
      }

      Alert.alert("Login failed", message);
    } finally {
      setLoading(false);
    }
  };

  const continueAsGuest = async () => {
    try {
      setLoading(true);
      await signOut(auth);
      router.replace("/home");
    } catch {
      Alert.alert("Error", "Could not continue as guest. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          style={styles.backButton}
          onPress={() => router.replace("/home")}
        >
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          <Text style={styles.backText}>Back</Text>
        </Pressable>

        <View style={styles.logo}>
          <Ionicons name="scan-outline" size={31} color="#0A0A0A" />
        </View>

        <Text style={styles.brand}>RECOVERX</Text>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>
          Sign in to reconnect people with their belongings
        </Text>

        <View style={styles.form}>
          <Text style={styles.label}>COLLEGE EMAIL</Text>
          <View style={styles.inputBox}>
            <Ionicons name="mail-outline" size={19} color="#888888" />
            <TextInput
              style={styles.input}
              placeholder={`you${CAMPUS_HINT}`}
              placeholderTextColor="#666666"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <Text style={styles.label}>PASSWORD</Text>
          <View style={styles.inputBox}>
            <Ionicons name="lock-closed-outline" size={19} color="#888888" />
            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor="#666666"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
            <Pressable onPress={() => setShowPassword(!showPassword)}>
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color="#888888"
              />
            </Pressable>
          </View>

          <Pressable
            style={[styles.primaryButton, loading && { opacity: 0.6 }]}
            onPress={handleLogin}
            disabled={loading}
          >
            <Text style={styles.primaryButtonText}>
              {loading ? "Signing In..." : "Log In"}
            </Text>
            <Ionicons name="arrow-forward" size={19} color="#0A0A0A" />
          </Pressable>
        </View>

        <View style={styles.dividerRow}>
          <View style={styles.line} />
          <Text style={styles.orText}>NEW TO RECOVERX?</Text>
          <View style={styles.line} />
        </View>

        <Pressable
          style={styles.secondaryButton}
          onPress={() => router.push("/signup" as any)}
        >
          <Text style={styles.secondaryButtonText}>Create an account</Text>
        </Pressable>

        <Pressable
          style={styles.guestButton}
          onPress={continueAsGuest}
          disabled={loading}
        >
          <Text style={styles.guestText}>Continue as guest</Text>
        </Pressable>

        <Text style={styles.footer}>Built for your campus community</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0A0A0A" },
  content: {
    flexGrow: 1,
    paddingHorizontal: 25,
    paddingTop: 55,
    paddingBottom: 30,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 35,
  },
  backText: { color: "#FFFFFF", fontSize: 13, fontWeight: "600" },
  logo: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 17,
  },
  brand: {
    color: GREEN,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 3,
    marginBottom: 17,
  },
  title: { color: "#FFFFFF", fontSize: 31, fontWeight: "900" },
  subtitle: {
    color: "#999999",
    fontSize: 13,
    lineHeight: 21,
    marginTop: 9,
    marginBottom: 32,
  },
  form: { gap: 11 },
  label: {
    color: "#BBBBBB",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginTop: 8,
  },
  inputBox: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 15,
    backgroundColor: "#151515",
    borderWidth: 1,
    borderColor: "#303030",
    borderRadius: 14,
  },
  input: { flex: 1, color: "#FFFFFF", fontSize: 13, paddingVertical: 0 },
  primaryButton: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: GREEN,
    borderRadius: 14,
    marginTop: 18,
  },
  primaryButtonText: { color: "#0A0A0A", fontSize: 14, fontWeight: "900" },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 30,
    marginBottom: 20,
  },
  line: { flex: 1, height: 1, backgroundColor: "#292929" },
  orText: {
    color: "#777777",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  secondaryButton: {
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: GREEN,
    borderRadius: 14,
  },
  secondaryButtonText: { color: GREEN, fontSize: 13, fontWeight: "800" },
  guestButton: { alignItems: "center", paddingVertical: 18 },
  guestText: { color: "#999999", fontSize: 12, fontWeight: "600" },
  footer: {
    color: "#555555",
    fontSize: 10,
    textAlign: "center",
    marginTop: "auto",
    paddingTop: 20,
  },
});
