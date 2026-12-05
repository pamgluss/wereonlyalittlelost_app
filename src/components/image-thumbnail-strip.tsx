import { ImageMetadata } from "@/lib/lib-photo";
import { styles } from "@/styles/styles";
import { FlatList, Image, StyleSheet, View } from "react-native";
import { ThemedView } from "./themed-view";

type ImageThumbnailStripProps = {
  images: ImageMetadata[];
};

export function ImageThumbnailStrip({ images }: ImageThumbnailStripProps) {
  const itemRender = (item: ImageMetadata) => (
    <View style={componentStyles.listContent}>
      <Image
        key={item.path}
        source={{
          uri: String(item.uri),
        }}
        style={componentStyles.image}
      />
    </View>
  );

  return images.length > 0 ? (
    <ThemedView style={styles.section}>
      <FlatList
        horizontal
        contentContainerStyle={componentStyles.list}
        data={images}
        keyExtractor={(img) => img.path}
        renderItem={({ item }) => itemRender(item)}
      />
    </ThemedView>
  ) : null;
}

const componentStyles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  listContent: {
    padding: 6,
    gap: 12, // Uniform spacing between items
    flexGrow: 1,
  },
  image: {
    borderRadius: 12,
    width: 125,
    height: 125,
  },
});
