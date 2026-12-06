import { Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { getCredential } from "@/lib/credentials";
import { titleToSlug } from "@/lib/markdown-helpers";
import { PlaceSearchResult, searchPlaces } from "@/lib/places";
import { listStyles, styles, viewStyles } from "@/styles/styles";
import { useState } from "react";
import {
  FlatList,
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

  const header = () => (
    <>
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
            if (!selectedPlace) return;
            props.onChoosePlace(selectedPlace);
            props.onClose();
          }}
          disabled={isSearching || !selectedPlace}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: "#208AEF" },
            pressed && styles.pressed,
            (isSearching || !selectedPlace) && styles.disabled,
          ]}
        >
          <ThemedText type="smallBold">Submit</ThemedText>
        </Pressable>
      </ThemedView>
    </>
  );

  const itemRender = (item: PlaceSearchResult) => (
    <Pressable
      onPress={() => {
        if (selectedPlace === item) {
          setSelectedPlace(null);
        } else {
          setSelectedPlace(item);
        }
      }}
    >
      <ThemedView
        type="backgroundElement"
        style={[
          localStyles.resultCard,
          selectedPlace === item && {
            backgroundColor: "#208AEF",
          },
        ]}
      >
        <ThemedText type="smallBold">{item.name}</ThemedText>
        {item.address ? (
          <ThemedText type="small" themeColor="textSecondary">
            {item.address}
          </ThemedText>
        ) : null}
        {item.website ? (
          <ThemedText type="link">{item.website}</ThemedText>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            (no website)
          </ThemedText>
        )}
      </ThemedView>
    </Pressable>
  );

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={props.isVisible}
      onRequestClose={props.onClose}
    >
      <View style={styles.backdrop}>
        {/* Sibling behind the card, so taps inside the card don't close it */}
        <Pressable style={StyleSheet.absoluteFill} onPress={props.onClose} />
        <View style={[viewStyles.modalView, localStyles.modalCard]}>
          <FlatList
            ListHeaderComponent={header()}
            style={[listStyles.list, localStyles.list]}
            contentContainerStyle={[
              listStyles.listContent,
              localStyles.listContent,
            ]}
            data={searchResults}
            keyExtractor={(place) => {
              return titleToSlug(place.address);
            }}
            renderItem={({ item }) => itemRender(item)}
            keyboardShouldPersistTaps="handled"
          />
        </View>
      </View>
    </Modal>
  );
};

const localStyles = StyleSheet.create({
  // Fixed width so the card doesn't shrink to its content,
  // and a height cap so long result lists scroll instead of overflowing
  modalCard: {
    width: "90%",
    maxHeight: "80%",
    alignItems: "stretch",
  },
  // ScrollView/FlatList default to flexGrow: 1, which stretches the list
  // to the full maxHeight even when empty; size it to its content instead
  list: {
    flexGrow: 0,
  },
  listContent: {
    flexGrow: 0,
  },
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
