import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Button, Screen, SwatchDot } from '@/components';
import type { Guide, Swatch } from '@/domain/types';
import type { PolishColour } from '@/library';
import { NailSet } from '@/nail-art';
import { spacing, useTheme } from '@/theme';

import { ColourPicker } from './colour/ColourPicker';
import { hexToHsb, hsbToHex, type Hsb } from './colour/hsb';
import { nameColour } from './colour/nameColour';

const CURRENT_DOT_SIZE = 32;

export type ColourEditorProps = {
  guide: Guide;
  swatch: Swatch;
  /** The colour the design came with, when it is known. */
  original?: PolishColour;
  nailsWidth: number;
  onSave: (colour: Required<PolishColour>) => void;
  onCancel: () => void;
};

/** Changes one colour of a set. The nails stay in view and show it live; nothing is saved until asked. */
export function ColourEditor({
  guide,
  swatch,
  original,
  nailsWidth,
  onSave,
  onCancel,
}: ColourEditorProps) {
  const colors = useTheme();
  // Kept as hue, saturation and brightness: a grey written as #RRGGBB would forget its hue.
  const [colour, setColour] = useState<Hsb>(() => hexToHsb(swatch.hex));
  const hex = hsbToHex(colour);
  const known = [swatch, original].find((candidate) => candidate?.hex.toUpperCase() === hex);
  const name = known?.name ?? nameColour(hex);

  const preview = useMemo(
    () => ({
      ...guide,
      swatches: guide.swatches.map((other) => (other.id === swatch.id ? { ...other, hex } : other)),
    }),
    [guide, swatch.id, hex],
  );

  return (
    <Screen
      footer={
        <View style={styles.actions}>
          <View style={styles.action}>
            <Button label="Cancel" variant="secondary" onPress={onCancel} />
          </View>
          <View style={styles.action}>
            <Button label="Use this colour" onPress={() => onSave({ hex, name })} />
          </View>
        </View>
      }
    >
      <NailSet
        guide={preview}
        width={nailsWidth}
        outlineColor={colors.text}
        accessibilityLabel={`Your nails with ${name}`}
      />
      <ScrollView contentContainerStyle={styles.controls} style={styles.fill}>
        <View style={styles.current}>
          <SwatchDot hex={hex} name={name} size={CURRENT_DOT_SIZE} />
          <AppText variant="title" style={styles.fill}>
            {name}
          </AppText>
        </View>
        {original && original.hex.toUpperCase() !== hex && (
          <Button
            label={`Restore ${original.name ?? 'the original'}`}
            variant="secondary"
            onPress={() => setColour(hexToHsb(original.hex))}
          />
        )}
        <ColourPicker
          colour={colour}
          onChange={setColour}
          onPickPolish={(polish) => setColour(hexToHsb(polish.hex))}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  controls: { gap: spacing.md, paddingBottom: spacing.md },
  current: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
});
