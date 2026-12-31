import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, ChipGroup, SwatchDot } from '@/components';
import { radius, spacing, touchTarget, useTheme } from '@/theme';

import { ColourSlider } from './ColourSlider';
import { hsbToHex, type Hsb } from './hsb';
import { closestFamily, POLISH_FAMILIES, type Polish } from './polishes';

const POLISH_DOT_SIZE = 40;
/** Hues blend evenly between red, yellow, green, cyan, blue, magenta and red again: one stop each. */
const TRACK_STOPS = 7;
const MAX_HUE = 360;
const MAX_PERCENT = 100;

const FAMILY_OPTIONS = POLISH_FAMILIES.map(({ name }) => ({ value: name, label: name }));

type ColourPickerProps = {
  colour: Hsb;
  onChange: (colour: Hsb) => void;
  onPickPolish: (polish: Polish) => void;
};

function trackColours(colourAt: (share: number) => Hsb): string[] {
  return Array.from({ length: TRACK_STOPS }, (_, stop) =>
    hsbToHex(colourAt(stop / (TRACK_STOPS - 1))),
  );
}

/** Ready-made polish shades by family, and sliders to fine-tune any colour. */
export function ColourPicker({ colour, onChange, onPickPolish }: ColourPickerProps) {
  const hex = hsbToHex(colour);
  const [family, setFamily] = useState(() => closestFamily(hex));
  const polishes = POLISH_FAMILIES.find(({ name }) => name === family)?.polishes ?? [];

  return (
    <View style={styles.sections}>
      <View style={styles.section}>
        <AppText variant="heading">Polish shades</AppText>
        <ChipGroup
          label="Colour family"
          options={FAMILY_OPTIONS}
          value={family}
          onChange={setFamily}
          scroll
        />
        <View style={styles.polishes}>
          {polishes.map((polish) => (
            <PolishOption
              key={polish.hex}
              polish={polish}
              selected={polish.hex === hex}
              onPress={() => onPickPolish(polish)}
            />
          ))}
        </View>
      </View>
      <View style={styles.section}>
        <AppText variant="heading">Fine-tune</AppText>
        <ColourSlider
          label="Hue"
          value={colour.hue}
          max={MAX_HUE}
          valueText={`${Math.round(colour.hue)}°`}
          trackColours={trackColours((share) => ({
            hue: share * MAX_HUE,
            saturation: MAX_PERCENT,
            brightness: MAX_PERCENT,
          }))}
          onChange={(hue) => onChange({ ...colour, hue })}
        />
        <ColourSlider
          label="Saturation"
          value={colour.saturation}
          max={MAX_PERCENT}
          valueText={`${Math.round(colour.saturation)}%`}
          trackColours={trackColours((share) => ({ ...colour, saturation: share * MAX_PERCENT }))}
          onChange={(saturation) => onChange({ ...colour, saturation })}
        />
        <ColourSlider
          label="Brightness"
          value={colour.brightness}
          max={MAX_PERCENT}
          valueText={`${Math.round(colour.brightness)}%`}
          trackColours={trackColours((share) => ({ ...colour, brightness: share * MAX_PERCENT }))}
          onChange={(brightness) => onChange({ ...colour, brightness })}
        />
      </View>
    </View>
  );
}

type PolishOptionProps = { polish: Polish; selected: boolean; onPress: () => void };

function PolishOption({ polish, selected, onPress }: PolishOptionProps) {
  const colors = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={polish.name}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.polish, { borderColor: selected ? colors.text : 'transparent' }]}
    >
      <SwatchDot hex={polish.hex} name={polish.name} size={POLISH_DOT_SIZE} />
      <AppText variant="caption" style={styles.polishName}>
        {polish.name}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sections: { gap: spacing.lg },
  section: { gap: spacing.md },
  polishes: { flexDirection: 'row', flexWrap: 'wrap' },
  // Three to a row, so that names such as "Champagne gold" fit.
  polish: {
    width: '33.33%',
    minHeight: touchTarget.minimum,
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderWidth: 2,
    borderRadius: radius.md,
  },
  polishName: { textAlign: 'center' },
});
