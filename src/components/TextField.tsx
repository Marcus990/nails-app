import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { radius, spacing, touchTarget, typography, useTheme } from '@/theme';

import { AppText } from './AppText';

export type TextFieldProps = Pick<
  TextInputProps,
  'value' | 'onChangeText' | 'onSubmitEditing' | 'maxLength' | 'autoFocus' | 'selectTextOnFocus'
> & {
  /** Shown above the field and read by VoiceOver. */
  label: string;
};

/** One line of text to type. */
export function TextField({ label, ...input }: TextFieldProps) {
  const colors = useTheme();
  return (
    <View style={styles.field}>
      {/* The field itself carries the label for VoiceOver. */}
      <AppText variant="label" tone="muted" accessible={false}>
        {label}
      </AppText>
      <TextInput
        {...input}
        accessibilityLabel={label}
        returnKeyType="done"
        style={[
          styles.input,
          { color: colors.text, backgroundColor: colors.surface, borderColor: colors.textMuted },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  input: {
    minHeight: touchTarget.comfortable,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
  },
});
