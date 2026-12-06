import { ImageMetadata } from "@/lib/lib-photo";
import { listStyles, styles } from "@/styles/styles";
import { FlatList, Image, StyleSheet, View } from "react-native";
import { ThemedView } from "./themed-view";

type ImageThumbnailStripProps = {
  images: ImageMetadata[];
};

export function ImageThumbnailStrip({ images }: ImageThumbnailStripProps) {
  const itemRender = (item: ImageMetadata) => (
    <View style={listStyles.listContent}>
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
        contentContainerStyle={listStyles.list}
        data={images}
        keyExtractor={(img) => img.path}
        renderItem={({ item }) => itemRender(item)}
      />
    </ThemedView>
  ) : null;
}

const componentStyles = StyleSheet.create({
  image: {
    borderRadius: 12,
    width: 125,
    height: 125,
  },
});
