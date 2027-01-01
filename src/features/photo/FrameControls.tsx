import { StyleSheet, View } from 'react-native';

import { AppText, Button, IconButton, Stepper, type IconName } from '@/components';
import type { Point } from '@/domain/types';
import type { NailFrame } from '@/photo-analysis';
import { spacing, touchTarget } from '@/theme';

import { FRAME_LIMITS, moveFrame, scaleFrame, turnFrame, type Stage } from './frameGeometry';

type FrameControlsProps = {
  frame: NailFrame;
  /** Moves are measured on the screen, so they are finer while the photo is enlarged. */
  stage: Stage;
  onChange: (frame: NailFrame) => void;
};

const MOVE_POINTS = 2;
const SIZE_FACTOR = 1.04;
const DEGREE = Math.PI / 180;
const TURN_DEGREES = 2;
const HALF_TURN_DEGREES = 180;

const moves: { icon: IconName; label: string; by: Point }[] = [
  { icon: 'previous', label: 'Move left', by: { x: -MOVE_POINTS, y: 0 } },
  { icon: 'next', label: 'Move right', by: { x: MOVE_POINTS, y: 0 } },
  { icon: 'up', label: 'Move up', by: { x: 0, y: -MOVE_POINTS } },
  { icon: 'down', label: 'Move down', by: { x: 0, y: MOVE_POINTS } },
];

function describeTurn(rotation: number): string {
  const degrees = Math.round(rotation / DEGREE);
  if (degrees === 0) return 'Upright';
  return `${Math.abs(degrees)}° ${degrees > 0 ? 'right' : 'left'}`;
}

/** Small exact changes to the selected frame, also for people who cannot drag. */
export function FrameControls({ frame, stage, onChange }: FrameControlsProps) {
  const { width, aspect } = FRAME_LIMITS;
  const scale = (factors: { width?: number; height?: number }) => () =>
    onChange(scaleFrame(frame, factors));
  const turn = (degrees: number) => () => onChange(turnFrame(frame, degrees * DEGREE));

  return (
    <View>
      <View style={styles.row}>
        <AppText variant="label" style={styles.label}>
          Position
        </AppText>
        {moves.map(({ icon, label, by }) => (
          <IconButton
            key={label}
            icon={icon}
            label={label}
            onPress={() => onChange(moveFrame(frame, by, stage))}
          />
        ))}
      </View>
      <Stepper
        label="Width"
        valueText={`${(frame.width * 100).toFixed(1)}%`}
        directions={['narrower', 'wider']}
        onDecrease={frame.width > width.min ? scale({ width: 1 / SIZE_FACTOR }) : undefined}
        onIncrease={frame.width < width.max ? scale({ width: SIZE_FACTOR }) : undefined}
      />
      <Stepper
        label="Length"
        valueText={`${frame.aspect.toFixed(2)} × width`}
        directions={['shorter', 'longer']}
        onDecrease={frame.aspect > aspect.min ? scale({ height: 1 / SIZE_FACTOR }) : undefined}
        onIncrease={frame.aspect < aspect.max ? scale({ height: SIZE_FACTOR }) : undefined}
      />
      <Stepper
        label="Turn"
        valueText={describeTurn(frame.rotation)}
        directions={['left', 'right']}
        onDecrease={turn(-TURN_DEGREES)}
        onIncrease={turn(TURN_DEGREES)}
      />
      <Button label="Swap tip and cuticle" variant="secondary" onPress={turn(HALF_TURN_DEGREES)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchTarget.minimum,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  label: { flex: 1, minWidth: spacing.xxl },
});
