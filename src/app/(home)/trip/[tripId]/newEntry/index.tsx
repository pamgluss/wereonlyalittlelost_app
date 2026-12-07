// `index.tsx` has the metadata fields and a "Write post →" button,
// disabled while the title is empty

import { Button } from "@/components/button";
import { TagInput } from "@/components/tag-input";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, Spacing } from "@/constants/theme";
import { useEntryDraft } from "@/hooks/use-entry-draft";
import { useTheme } from "@/hooks/use-theme";
import { DIFFICULTIES, getTripById, RATINGS } from "@/lib/db";
import { styles } from "@/styles/styles";
import Picker from "@expo/ui/community/picker";
import { DatePickerDialog, Host } from "@expo/ui/jetpack-compose";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, Switch, Text, TextInput, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

// The existing form minus the body `TextInput`,
// Add Picture/Add Place, and Save buttons.
// One button at the bottom: **"Write post →"** → `router.push` to `./body`
// (disabled until title is set, since the slug derives from it).
export default function NewEntryMetadataForm() {
  const { tripId } = useLocalSearchParams<{
    tripId: string;
  }>();

  const id = Number(tripId);
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const { state, dispatch } = useEntryDraft();
  const [datePickerVisible, setDatePickerVisible] = useState(false);

  const refresh = useCallback(async () => {
    dispatch({ type: "set_is_loading", value: true });
    const tripDetails = await getTripById(id);
    dispatch({ type: "set_trip_details", value: tripDetails });
    dispatch({ type: "set_is_loading", value: false });
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const render = () => {
    if (state.loading) {
      return (
        <ThemedText type="small" themeColor="textSecondary">
          Loading…
        </ThemedText>
      );
    }

    if (!state.trip) {
      return (
        <ThemedText type="small" themeColor="textSecondary">
          Error: trip could not load - cannot create new entry.
        </ThemedText>
      );
    }

    return (
      <SafeAreaView>
        {form()}
        <View style={styles.rowContainer}>
          <Button
            style={styles.rowButton}
            label="Write post →"
            onPress={() => {
              router.push({
                pathname: "/trip/[tripId]/newEntry/body",
                params: { tripId: String(state.trip!.id) },
              });
            }}
            disabled={!state.trip || !state.entry.title}
          />
        </View>
      </SafeAreaView>
    );
  };

  const form = () => {
    return (
      <>
        <TextInput
          style={styles.input}
          onChangeText={(value) => dispatch({ type: "edit_title", value })}
          value={state.entry.title}
          placeholder="Entry Title"
        />

        <View style={styles.rowContainer}>
          <Text>Date: {state.entry.date}</Text>
          <Button
            style={styles.rowButton}
            label="Change"
            onPress={() => setDatePickerVisible(true)}
          />
        </View>
        {datePickerVisible && (
          <Host>
            <DatePickerDialog
              onDateSelected={(date) => {
                if (date !== null) {
                  const stringifiedDate = date.toISOString();
                  dispatch({ value: stringifiedDate, type: "pick_date" });
                  setDatePickerVisible(false);
                }
              }}
              initialDate={state.entry.date}
              variant="picker"
              onDismissRequest={() => setDatePickerVisible(false)}
            />
          </Host>
        )}

        <Text nativeID="tags" style={styles.label}>
          Tags
        </Text>
        <TagInput
          aria-labelledby="tags"
          tags={state.entry.tags ?? []}
          onChange={(tags) => dispatch({ type: "edit_tags", value: tags })}
        />

        <Text nativeID="hikeOptions">Hike Options</Text>
        <View style={styles.rowContainer} aria-labelledby="hikeOptions">
          <Text nativeID="difficulty" style={styles.label}>
            Difficulty
          </Text>
          <Picker
            style={{ flex: 1 }}
            selectedValue={state.entry.difficulty}
            onValueChange={(value) =>
              dispatch({ type: "edit_difficulty", value })
            }
          >
            {DIFFICULTIES.map((difficulty) => {
              return (
                <Picker.Item
                  key={difficulty}
                  label={
                    difficulty
                      ? difficulty[0].toUpperCase() + difficulty.slice(1)
                      : "N/A"
                  }
                  value={difficulty}
                />
              );
            })}
          </Picker>

          <Text nativeID="rating" style={styles.label}>
            Rating
          </Text>
          <Picker
            style={{ flex: 1 }}
            selectedValue={state.entry.rating}
            onValueChange={(value) => dispatch({ type: "edit_rating", value })}
          >
            {RATINGS.map((rating) => {
              return (
                <Picker.Item
                  key={rating}
                  label={
                    rating ? rating[0].toUpperCase() + rating.slice(1) : "N/A"
                  }
                  value={rating}
                />
              );
            })}
          </Picker>
        </View>

        <View style={styles.rowContainer}>
          <Text nativeID="draftSwitch" style={styles.label}>
            Entry Is a Draft
          </Text>
          <Switch
            aria-labelledby="draftSwitch"
            trackColor={{ false: "#767577", true: "#cedbf8" }}
            thumbColor={state.entry.draft ? "#81b0ff" : "#f4f3f4"}
            ios_backgroundColor="#3e3e3e"
            onValueChange={(value) =>
              dispatch({ type: "change_draft_status", value })
            }
            value={state.entry.draft}
          />
        </View>
      </>
    );
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.contentContainer,
        {
          paddingTop: insets.top + Spacing.four,
          paddingBottom: insets.bottom + BottomTabInset + Spacing.four,
        },
      ]}
    >
      <ThemedView style={styles.container}>{render()}</ThemedView>
    </ScrollView>
  );
}
