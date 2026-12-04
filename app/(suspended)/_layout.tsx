import { Stack } from 'expo-router';

/** Grup, askıdayken yönlendiricinin ilk açık ekran olarak askı ekranını seçmesini sağlar. */
export default function SuspendedLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="suspended" />
    </Stack>
  );
}
