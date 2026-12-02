import { EntryDraftProvider } from "@/hooks/use-entry-draft";
import { Stack, useLocalSearchParams } from "expo-router";

// Goal: enter metadata first,
// then write the body on its own full-height screen where inserted images are visible
// as a thumbnail strip while writing, and inline in a GitHub-style Write / Preview toggle.

// When you navigate to /newEntry, it will first go to the default route, which is newEntry/index.tsx.
// If you navigate to /newEntry/body.tsx, then that page will be pushed onto the stack
export default function StackLayout() {
  const { tripId } = useLocalSearchParams<{
    tripId: string;
  }>();

  return (
    <EntryDraftProvider tripId={Number(tripId)}>
      <Stack>
        <Stack.Screen name="index" options={{ headerTitle: "New Post" }} />
        <Stack.Screen name="body" options={{ headerTitle: "Metadata" }} />
      </Stack>
    </EntryDraftProvider>
  );
}
