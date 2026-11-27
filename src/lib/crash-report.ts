import { Alert } from "react-native";

const g: any = globalThis;
const previous = g.ErrorUtils?.getGlobalHandler?.();

g.ErrorUtils?.setGlobalHandler?.((error: any, isFatal?: boolean) => {
  try {
    Alert.alert(
      isFatal ? "Fatal error" : "Error",
      String(error?.message ?? error) +
        "\n\n" +
        String(error?.stack ?? "").slice(0, 900),
    );
  } catch {}
  // For fatal errors, don't call the old handler: it would close the app
  // before you can read the message.
  if (!isFatal && previous) previous(error, isFatal);
});