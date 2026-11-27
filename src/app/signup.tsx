import { auth } from "@/lib/firebase";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { isCampusEmail, CAMPUS_HINT } from "@/lib/campus";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut,
  updateProfile,
} from "firebase/auth";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const GREEN = "#A3FF12";

export default function SignupScreen() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const openLogin = () => {
    router.replace("/login" as any);
  };

  const handleSignup = async () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password || !confirmPassword) {
      Alert.alert("Missing details", "Please fill in all the fields.");
      return;
    }

    if (!/\S+@\S+\.\S+/.test(cleanEmail)) {
      Alert.alert("Invalid email", "Please enter a valid email address.");
      return;
    }

    if (!isCampusEmail(cleanEmail)) {
      Alert.alert(
        "Use your college mail",
        "Please use your college mail to sign up.",
      );
      return;
    }

    if (password.length < 6) {
      Alert.alert(
        "Weak password",
        "Your password must contain at least 6 characters.",
      );
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Passwords don't match", "Please check your passwords.");
      return;
    }

    try {
      setLoading(true);

      const credential = await createUserWithEmailAndPassword(
        auth,
        cleanEmail,
        password,
      );

      await updateProfile(credential.user, {
        displayName: cleanName,
      });

      await sendEmailVerification(credential.user);
      await signOut(auth);

      Alert.alert(
        "Verify your email",
        `We sent a verification link to ${cleanEmail}. Open it (check spam too), then log in.`,
        [{ text: "Go to login", onPress: openLogin }],
      );
    } catch (error: any) {
      let message = "Could not create your account. Please try again.";

      if (error.code === "auth/email-already-in-use") {
        message = "An account already exists with this email. Try logging in.";
      } else if (error.code === "auth/invalid-email") {
        message = "Please enter a valid email address.";
      } else if (error.code === "auth/weak-password") {
        message = "Please choose a stronger password.";
      } else if (error.code === "auth/network-request-failed") {
        message = "Network error. Check your internet connection.";
      }

      Alert.alert("Signup failed", message);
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
        <Pressable style={styles.backButton} onPress={openLogin}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          <Text style={styles.backText}>Back</Text>
        </Pressable>

        <View style={styles.logo}>
          <Ionicons name="scan-outline" size={31} color="#0A0A0A" />
        </View>

        <Text style={styles.brand}>RECOVERX</Text>
        <Text style={styles.title}>Join your campus</Text>
        <Text style={styles.subtitle}>
          Create an account and help lost belongings find their way home
        </Text>

        <View style={styles.form}>
          <Text style={styles.label}>FULL NAME</Text>
          <View style={styles.inputBox}>
            <Ionicons name="person-outline" size={19} color="#888888" />
            <TextInput
              style={styles.input}
              placeholder="Enter your full name"
              placeholderTextColor="#666666"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />
          </View>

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
              placeholder="At least 6 characters"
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

          <Text style={styles.label}>CONFIRM PASSWORD</Text>
          <View style={styles.inputBox}>
            <Ionicons
              name="shield-checkmark-outline"
              size={19}
              color="#888888"
            />
            <TextInput
              style={styles.input}
              placeholder="Enter your password again"
              placeholderTextColor="#666666"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
          </View>

          <Pressable
            style={[styles.primaryButton, loading && { opacity: 0.6 }]}
            onPress={handleSignup}
            disabled={loading}
          >
            <Text style={styles.primaryButtonText}>
              {loading ? "Creating Account..." : "Create Account"}
            </Text>
            <Ionicons name="arrow-forward" size={19} color="#0A0A0A" />
          </Pressable>
        </View>

        <View style={styles.loginRow}>
          <Text style={styles.loginText}>Already have an account?</Text>
          <Pressable onPress={openLogin}>
            <Text style={styles.loginLink}> Log in</Text>
          </Pressable>
        </View>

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
    paddingTop: 45,
    paddingBottom: 25,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 25,
  },
  backText: { color: "#FFFFFF", fontSize: 13, fontWeight: "600" },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },
  brand: {
    color: GREEN,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 3,
    marginBottom: 13,
  },
  title: { color: "#FFFFFF", fontSize: 29, fontWeight: "900" },
  subtitle: {
    color: "#999999",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 8,
    marginBottom: 20,
  },
  form: { gap: 9 },
  label: {
    color: "#BBBBBB",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.1,
    marginTop: 5,
  },
  inputBox: {
    height: 51,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    backgroundColor: "#151515",
    borderWidth: 1,
    borderColor: "#303030",
    borderRadius: 13,
  },
  input: { flex: 1, color: "#FFFFFF", fontSize: 13, paddingVertical: 0 },
  primaryButton: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: GREEN,
    borderRadius: 14,
    marginTop: 14,
  },
  primaryButtonText: { color: "#0A0A0A", fontSize: 13, fontWeight: "900" },
  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 24,
  },
  loginText: { color: "#999999", fontSize: 12 },
  loginLink: { color: GREEN, fontSize: 12, fontWeight: "800" },
  footer: {
    color: "#555555",
    fontSize: 10,
    textAlign: "center",
    marginTop: "auto",
    paddingTop: 20,
  },
});
