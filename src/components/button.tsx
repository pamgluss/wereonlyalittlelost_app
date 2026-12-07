import { Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Spacing } from "@/constants/theme";

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled,
  style,
}: ButtonProps) {
  const variantPressableStyling = () => {
    switch (variant) {
      case "primary":
        return primaryStyles;
      case "secondary":
        return secondaryStyles;
      case "danger":
        return dangerStyles;
    }
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        variantPressableStyling().buttonBody,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <ThemedText
        type="smallBold"
        style={[styles.label, variantPressableStyling().label]}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flex: 1,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.two,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    color: "white",
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.5,
  },
});

const primaryStyles = StyleSheet.create({
  buttonBody: {
    backgroundColor: "#2e2e2e",
  },
  label: {},
});

const secondaryStyles = StyleSheet.create({
  buttonBody: {
    backgroundColor: "white",
    borderColor: "#efd105",
    borderWidth: 2,
  },
  label: {
    color: "#2e2e2e",
  },
});

const dangerStyles = StyleSheet.create({
  buttonBody: {
    backgroundColor: "red",
  },
  label: {},
});
