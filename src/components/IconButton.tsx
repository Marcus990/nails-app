import { Pressable, StyleSheet } from 'react-native';

import { touchTarget, useTheme } from '@/theme';

import { Icon, type IconName } from './Icon';
import { pressedStyle } from './pressedStyle';

export type IconButtonProps = {
  icon: IconName;
  /** Says what the button does. Read by VoiceOver, since the icon has no visible text. */
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export function IconButton({ icon, label, onPress, disabled = false }: IconButtonProps) {
  const colors = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressedStyle(pressed)]}
    >
      <Icon name={icon} color={disabled ? colors.border : colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: touchTarget.minimum,
    height: touchTarget.minimum,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
