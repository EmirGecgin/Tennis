import { Stack } from 'expo-router';

/** Grup, eski sürümde yönlendiricinin ilk açık ekran olarak güncelleme ekranını seçmesini sağlar. */
export default function UpdateLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, gestureEnabled: false }}>
      <Stack.Screen name="update-required" />
    </Stack>
  );
}
