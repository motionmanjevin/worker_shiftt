import { Stack } from 'expo-router';

export default function StaffProfileLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="edit" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="availability" />
      <Stack.Screen name="help" />
    </Stack>
  );
}
