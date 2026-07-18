import { Stack } from 'expo-router';

export default function AdminSettingsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="company" />
      <Stack.Screen name="templates" />
      <Stack.Screen name="roles" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="reports" />
      <Stack.Screen name="help" />
    </Stack>
  );
}
