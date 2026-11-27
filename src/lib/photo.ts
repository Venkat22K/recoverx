import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

// Firestore documents are limited to about 1 MB in total, so the photo
// text must stay well below that.
const MAX_BASE64_LENGTH = 400000;

// Tries a decent size first, then smaller if the result is still too big.
const ATTEMPTS = [
  { width: 600, compress: 0.6 },
  { width: 480, compress: 0.45 },
  { width: 360, compress: 0.35 },
];

export async function photoToDataUri(uri: string): Promise<string> {
  // Already a web link or a stored photo: keep it as it is.
  if (uri.startsWith("data:") || uri.startsWith("http")) {
    return uri;
  }

  for (const attempt of ATTEMPTS) {
    const context = ImageManipulator.manipulate(uri);
    context.resize({ width: attempt.width });

    const image = await context.renderAsync();

    const result = await image.saveAsync({
      format: SaveFormat.JPEG,
      compress: attempt.compress,
      base64: true,
    });

    if (result.base64 && result.base64.length <= MAX_BASE64_LENGTH) {
      return `data:image/jpeg;base64,${result.base64}`;
    }
  }

  throw new Error("Photo is too large to store.");
}