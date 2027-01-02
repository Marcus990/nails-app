import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components';
import { radius, spacing, touchTarget, typography, useTheme } from '@/theme';

/** Longer names would be cut off in most places that show them. */
const MAX_TITLE_LENGTH = 60;

type RenameFormProps = {
  title: string;
  onSave: (title: string) => void;
  onCancel: () => void;
};

export function RenameForm({ title, onSave, onCancel }: RenameFormProps) {
  const colors = useTheme();
  const [draft, setDraft] = useState(title);
  const isBlank = draft.trim() === '';
  const save = () => {
    if (!isBlank) onSave(draft);
  };

  return (
    <View style={styles.form}>
      <TextInput
        accessibilityLabel="Set name"
        autoFocus
        selectTextOnFocus
        maxLength={MAX_TITLE_LENGTH}
        returnKeyType="done"
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={save}
        style={[
          styles.input,
          { color: colors.text, backgroundColor: colors.surface, borderColor: colors.textMuted },
        ]}
      />
      <View style={styles.actions}>
        <Button label="Save name" variant="secondary" disabled={isBlank} onPress={save} />
        <Button label="Cancel" variant="quiet" onPress={onCancel} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.sm },
  input: {
    minHeight: touchTarget.comfortable,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    fontSize: typography.heading.fontSize,
    fontFamily: typography.heading.fontFamily,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
