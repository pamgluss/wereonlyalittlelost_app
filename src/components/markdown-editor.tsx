import { ThemedView } from "@/components/themed-view";
import { updateEntry } from "@/lib/db";
import { styles } from "@/styles/styles";
import Picker from "@expo/ui/community/picker";
import { useState } from "react";
import { Alert, Text, TextInput } from "react-native";
import { Button } from "./button";
/**
 * My goal for this component is to show
 * a) A toggle to toggle between markdown editing and markdown preview
 * b) A text input box with markdown editing vs a live display of the rendered markdown
 * For the rendered markdown we're going to start naive: just show images and links rendered
 * Then later either use a library or have claude put something together for us
 */

const EDITOR_OPTS = ["View", "Edit", "Preview"] as const;
type EditorOpts = (typeof EDITOR_OPTS)[number];

type MarkdownEditorProps = {
  entryId: number;
  markdown: string;
  onMarkdownSave: (markdown: string) => void;
};
export default function MarkdownEditor(props: MarkdownEditorProps) {
  const [editorView, setEditorView] = useState<EditorOpts>("View");
  const [editedMarkdown, setEditedMarkdown] = useState(props.markdown);
  const [isSaving, setIsSaving] = useState(false);

  // TODO: For now no image/place support
  const saveEntry = async () => {
    setIsSaving(true);
    if (editedMarkdown === props.markdown) {
      setIsSaving(false);
      return; // nothing to do
    }
    try {
      const encodedMarkdown = btoa(editedMarkdown);
      await updateEntry(props.entryId, {
        body_markdown: encodedMarkdown,
      });
      setIsSaving(false);
    } catch (err) {
      Alert.alert("Error encoding markdown", JSON.stringify(err));
      setIsSaving(false);
      return;
    }
  };

  const markdownView = () => {
    switch (editorView) {
      case "View":
        return (
          <Text selectable style={styles.codeText}>
            {editedMarkdown}
          </Text>
        );
      case "Edit":
        return (
          <>
            <TextInput
              textAlignVertical="top"
              editable
              multiline={true}
              numberOfLines={15}
              onChangeText={(value) => setEditedMarkdown(value)}
              value={editedMarkdown}
              style={styles.textArea}
              // onSelectionChange={(event) => {
              //   dispatch({
              //     type: "update_cursor_selection_index",
              //     value: event.nativeEvent.selection.start,
              //   });
              // }}
            />
            <ThemedView type="backgroundElement" style={styles.buttonRow}>
              <Button
                label={isSaving ? "Saving.." : "Save Post"}
                style={styles.rowButton}
                onPress={() => {
                  saveEntry();
                }}
                disabled={isSaving}
              />
            </ThemedView>
          </>
        );
      case "Preview":
    }
  };

  return (
    <ThemedView style={styles.container}>
      <Picker
        style={{ flex: 1 }}
        selectedValue={editorView}
        onValueChange={(value) => setEditorView(value)}
      >
        {EDITOR_OPTS.map((opt) => {
          return <Picker.Item label={opt} value={opt} />;
        })}
      </Picker>
      {markdownView()}
    </ThemedView>
  );
}
