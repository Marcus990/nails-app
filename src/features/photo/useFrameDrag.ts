import { useRef, useState } from 'react';

import type { Point } from '@/domain/types';
import type { NailFrame } from '@/photo-analysis';

import { dragFrame, type DragTarget, type Stage } from './frameGeometry';

type FrameDragInput = { stage: Stage; onChange: (frame: NailFrame) => void };

export type FrameDrag = {
  start: (frame: NailFrame) => void;
  /** Takes the distance since the start. */
  move: (target: DragTarget, distance: Point) => void;
  end: () => void;
};

/**
 * Follows one drag. Distances count from where the frame was at the start, and the stage stays as
 * it was then, so an enlarged photo does not slide away under the finger.
 */
export function useFrameDrag({ stage, onChange }: FrameDragInput): FrameDrag & { stage: Stage } {
  const origin = useRef<{ frame: NailFrame; stage: Stage }>(undefined);
  const [heldStage, setHeldStage] = useState<Stage>();

  return {
    stage: heldStage ?? stage,
    start: (frame) => {
      origin.current = { frame, stage };
      setHeldStage(stage);
    },
    move: (target, distance) => {
      if (!origin.current) return;
      onChange(dragFrame(origin.current.frame, target, distance, origin.current.stage));
    },
    end: () => {
      origin.current = undefined;
      setHeldStage(undefined);
    },
  };
}
