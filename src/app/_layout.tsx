import { Stack, ThemeProvider, DarkTheme } from "expo-router";
import { ReportsProvider } from "@/context/ReportsContext";
import { AuthProvider } from "@/context/AuthContext";
import "@/lib/crash-report";
export default function RootLayout() {
  return (
    <ThemeProvider value={DarkTheme}>
      <AuthProvider>
        <ReportsProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="login" />
            <Stack.Screen name="signup" />
            <Stack.Screen name="report" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="item/[id]" />
          </Stack>
        </ReportsProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}