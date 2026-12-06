import { Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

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
  const theme = useTheme();
  const isPrimary = variant === "primary";

  const variantPressableStyling = () => {
    switch (variant) {
      case "primary":
        return styles.primary;
      case "secondary":
        return [styles.secondary, { borderColor: theme.backgroundElement }];
      case "danger":
        return styles.danger;
    }
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        variantPressableStyling(),
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <ThemedText type="smallBold" style={styles.label}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: Spacing.three,
    borderRadius: Spacing.two,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: {
    backgroundColor: "#208AEF",
  },
  secondary: {
    borderWidth: 1,
  },
  danger: {
    color: "white",
    backgroundColor: "red",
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
