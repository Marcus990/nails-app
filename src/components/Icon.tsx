import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

const DEFAULT_ICON_SIZE = 22;

/** App icon names mapped to SF Symbols on iOS and Material Symbols elsewhere. */
const symbols = {
  add: { ios: 'plus', android: 'add', web: 'add' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  delete: { ios: 'trash', android: 'delete', web: 'delete' },
  down: { ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' },
  next: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  previous: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  remove: { ios: 'minus', android: 'remove', web: 'remove' },
  settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
  share: { ios: 'square.and.arrow.up', android: 'share', web: 'share' },
  stretchAcross: { ios: 'arrow.left.and.right', android: 'swap_horiz', web: 'swap_horiz' },
  stretchDown: { ios: 'arrow.up.and.down', android: 'swap_vert', web: 'swap_vert' },
  turn: { ios: 'arrow.clockwise', android: 'rotate_right', web: 'rotate_right' },
  up: { ios: 'chevron.up', android: 'keyboard_arrow_up', web: 'keyboard_arrow_up' },
} satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof symbols;

export type IconProps = {
  name: IconName;
  color: ColorValue;
  size?: number;
};

/** Decorative only: the control or text around an icon must carry its meaning. */
export function Icon({ name, color, size = DEFAULT_ICON_SIZE }: IconProps) {
  return (
    <SymbolView
      name={symbols[name]}
      tintColor={color}
      size={size}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
