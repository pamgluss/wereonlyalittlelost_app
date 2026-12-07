import { Stack } from "expo-router";

export default function HomeLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="trip/[tripId]" options={{ headerShown: false }} />
      <Stack.Screen
        name="trip/[tripId]/[entrySlug]"
        options={{ headerTitle: "Trip Entries" }}
      />
      <Stack.Screen
        name="trip/[tripId]/newEntry"
        options={{ headerShown: false }}
      />
    </Stack>
  );
}
