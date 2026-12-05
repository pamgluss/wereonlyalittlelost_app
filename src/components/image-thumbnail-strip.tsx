// - [ ] Hidden when there are no images
// - [ ] Shows one thumbnail per picked image, in pick order, with the filename under it
// - [ ] Scrolls horizontally once it overflows
// - [ ] Tapping a thumbnail inserts its markdown at the current cursor
// - [ ] Stays visible above the keyboard along with the toolbar
import { ImageMetadata } from "@/lib/lib-photo";
import { styles } from "@/styles/styles";
import { FlatList, Image } from "react-native";
import { ThemedView } from "./themed-view";

type ImageThumbnailStripProps = {
  images: ImageMetadata[];
};

export function ImageThumbnailStrip({ images }: ImageThumbnailStripProps) {
  const itemRender = (item: ImageMetadata) => (
    <Image
      key={item.path}
      source={{
        uri: String(item.uri),
      }}
      style={{ width: 150, height: 150 }}
    />
  );

  return images.length > 0 ? (
    <ThemedView style={styles.section}>
      <FlatList
        horizontal
        data={images}
        keyExtractor={(img) => img.path}
        renderItem={({ item }) => itemRender(item)}
      />
    </ThemedView>
  ) : null;
}
