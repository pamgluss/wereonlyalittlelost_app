import { Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { getCredential } from "@/lib/credentials";
import { PlaceSearchResult, searchPlaces } from "@/lib/places";
import { styles, viewStyles } from "@/styles/styles";
import { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { ThemedText } from "./themed-text";
import { ThemedView } from "./themed-view";

type PlacesSearchModalProps = {
  isVisible: boolean;
  onClose: () => void;
  onChoosePlace: (place: PlaceSearchResult) => void;
};
export const PlacesSearchModal = (props: PlacesSearchModalProps) => {
  const [placesQuery, setPlacesQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PlaceSearchResult[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<PlaceSearchResult | null>(
    null,
  );

  const theme = useTheme();

  async function runSearchPlace() {
    setSelectedPlace(null);
    setIsSearching(true);
    setSearchResults([]);

    const apiKey = await getCredential("google_places_key");
    if (!apiKey) {
      setIsSearching(false);
      return;
    }
    const query = placesQuery.trim();
    if (!query) {
      setIsSearching(false);
      return;
    }

    try {
      const results = await searchPlaces({ apiKey, query, maxResults: 5 });
      setSearchResults(results);
      setIsSearching(false);
    } catch (err) {
      setIsSearching(false);
    }
  }

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={props.isVisible}
      onRequestClose={props.onClose}
    >
      <Pressable style={styles.backdrop} onPress={() => props.onClose()}>
        <View style={viewStyles.centeredView}>
          <View style={viewStyles.modalView}>
            <Text style={styles.modalText}>Google Places search</Text>

            <TextInput
              value={placesQuery}
              onChangeText={setPlacesQuery}
              editable={!isSearching}
              autoCapitalize="none"
              autoCorrect={false}
              style={[
                styles.input,
                localStyles.searchInput,
                {
                  borderColor: theme.backgroundElement,
                  color: theme.text,
                  backgroundColor: theme.backgroundElement,
                },
              ]}
            />
            <ThemedView type="backgroundElement" style={styles.buttonRow}>
              <Pressable
                onPress={runSearchPlace}
                disabled={isSearching}
                style={({ pressed }) => [
                  styles.button,
                  { backgroundColor: "#208AEF" },
                  pressed && styles.pressed,
                  isSearching && styles.disabled,
                ]}
              >
                <ThemedText type="smallBold">
                  {isSearching ? "Searching…" : "Search"}
                </ThemedText>
              </Pressable>
              <Pressable
                onPress={() => {
                  props.onChoosePlace(selectedPlace!);
                  props.onClose();
                }}
                disabled={isSearching || !selectedPlace}
                style={({ pressed }) => [
                  styles.button,
                  { backgroundColor: "#208AEF" },
                  pressed && styles.pressed,
                  isSearching && styles.disabled,
                ]}
              >
                <ThemedText type="smallBold">Submit</ThemedText>
              </Pressable>
            </ThemedView>

            {searchResults.length > 0 && (
              <ThemedView style={localStyles.resultsList}>
                {searchResults.map((place, index) => (
                  <Pressable
                    key={index}
                    onPress={() => setSelectedPlace(place)}
                  >
                    <ThemedView
                      key={index}
                      type="backgroundElement"
                      style={[
                        localStyles.resultCard,
                        selectedPlace === place && {
                          backgroundColor: "#208AEF",
                        },
                      ]}
                    >
                      <ThemedText type="smallBold">{place.name}</ThemedText>
                      {place.address ? (
                        <ThemedText type="small" themeColor="textSecondary">
                          {place.address}
                        </ThemedText>
                      ) : null}
                      {place.website ? (
                        <ThemedText type="link">{place.website}</ThemedText>
                      ) : (
                        <ThemedText type="small" themeColor="textSecondary">
                          (no website)
                        </ThemedText>
                      )}
                    </ThemedView>
                  </Pressable>
                ))}
              </ThemedView>
            )}
          </View>
        </View>
      </Pressable>
    </Modal>
  );
};

const localStyles = StyleSheet.create({
  // modalView centers its children, which shrinks the input to its content;
  // stretch it to the modal's width (set by the button row)
  searchInput: {
    alignSelf: "stretch",
  },
  resultsList: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  resultCard: {
    padding: Spacing.three,
    borderRadius: Spacing.two,
    gap: Spacing.one,
  },
});
