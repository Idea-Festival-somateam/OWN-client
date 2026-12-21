import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";

import { colors } from "@/constants/theme";

type Props = TextInputProps & {
  label: string;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
};

export function TextField({
  label,
  hint,
  error,
  hideLabel,
  style,
  ...props
}: Props) {
  return (
    <View style={styles.wrap}>
      {!hideLabel && <Text style={styles.label}>{label}</Text>}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.placeholder}
        autoCapitalize="none"
        autoCorrect={false}
        style={[styles.input, !!error && styles.inputError, style]}
        {...props}
      />
      {!!(error || hint) && (
        <Text style={[styles.hint, !!error && styles.error]}>
          {error || hint}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 13, color: colors.subText },
  input: {
    fontSize: 17,
    color: colors.text,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  inputError: { borderBottomColor: colors.danger },
  hint: { fontSize: 12, color: colors.subText },
  error: { color: colors.danger },
});
