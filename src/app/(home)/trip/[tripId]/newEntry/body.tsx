import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { Linking, Pressable, ScrollView, Text, TextInput } from "react-native";

import { styles } from "@/styles/styles";

import { Button } from "@/components/button";
import { ImageThumbnailStrip } from "@/components/image-thumbnail-strip";
import { PlacesSearchModal } from "@/components/places-search-modal";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, Spacing } from "@/constants/theme";
import { useEntryDraft } from "@/hooks/use-entry-draft";
import { useTheme } from "@/hooks/use-theme";

// `body.tsx` has the body input,
// Add Picture and Save + Push; the "View Branch →" link shows there
// Sets up the provider; the form below it is what reads the draft
export default function NewEntryBodyForm() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const { state, dispatch, pickImageFromGallery, savePost, submitPost } =
    useEntryDraft();

  return (
    <>
      {state.showPlaceModal ? (
        <PlacesSearchModal
          isVisible={state.showPlaceModal}
          onClose={() =>
            dispatch({ type: "set_is_places_modal_open", value: false })
          }
          onChoosePlace={(place) => {
            const placeMarkdown = `[${place.name}](${place.website ? place.website : place.googleMapsUrl})`;
            dispatch({
              type: "insert_asset_in_body_markdown",
              value: placeMarkdown,
            });
            dispatch({ type: "add_place_to_post", value: place });
          }}
        />
      ) : null}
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
        <ThemedView style={styles.container}>
          <ThemedText type="subtitle">{state.entry.title}</ThemedText>
          {state.lastSaveTS ? (
            <ThemedText type="subtitle">
              Last Save:{" "}
              {new Date(state.lastSaveTS).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              })}
            </ThemedText>
          ) : null}
          {state.branchUrl ? (
            <Pressable onPress={() => Linking.openURL(state.branchUrl)}>
              <ThemedText type="link" style={styles.resultLink}>
                View Branch →
              </ThemedText>
            </Pressable>
          ) : null}
          <SafeAreaView>
            <Text nativeID="blogBody" style={styles.label}>
              Blog Body
            </Text>
            <TextInput
              aria-labelledby="blogBody"
              textAlignVertical="top"
              editable
              multiline={true}
              numberOfLines={15}
              onChangeText={(value) =>
                dispatch({ type: "edit_body_markdown", value })
              }
              value={state.entry.body_markdown}
              style={styles.textArea}
              onSelectionChange={(event) => {
                dispatch({
                  type: "update_cursor_selection_index",
                  value: event.nativeEvent.selection.start,
                });
              }}
            />
            <ImageThumbnailStrip images={state.images} />
            <ThemedView type="backgroundElement" style={styles.buttonRow}>
              <Button
                label="Add Picture"
                style={styles.rowButton}
                onPress={() => {
                  pickImageFromGallery();
                }}
              />
              <Button
                label="Add Place"
                style={styles.rowButton}
                onPress={() => {
                  dispatch({ type: "set_is_places_modal_open", value: true });
                }}
              />
            </ThemedView>
            <ThemedView type="backgroundElement" style={styles.buttonRow}>
              <Button
                label={state.creatingPost ? "Saving Post..." : "Save Post"}
                style={styles.rowButton}
                onPress={() => {
                  savePost();
                }}
                disabled={state.creatingPost}
              />
              <Button
                label={state.creatingBranch ? "Pushing Post..." : "Push Post"}
                style={styles.rowButton}
                onPress={() => {
                  submitPost();
                }}
                disabled={state.creatingPost || state.creatingBranch}
              />
            </ThemedView>
          </SafeAreaView>
        </ThemedView>
      </ScrollView>
    </>
  );
}
