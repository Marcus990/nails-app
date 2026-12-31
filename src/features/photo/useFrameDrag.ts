import { useRef, useState } from 'react';

import type { Point } from '@/domain/types';
import type { NailFrame } from '@/photo-analysis';

import { dragFrame, grabAt, type Grab, type Stage } from './frameGeometry';

type FrameDragInput = {
  stage: Stage;
  frames: readonly NailFrame[];
  selectedFrameId: string;
  onSelect: (frameId: string) => void;
  onChange: (frame: NailFrame) => void;
};

type Drag = Grab & { from: Point; stage: Stage };

/**
 * Follows one drag. Distances count from where the finger first touched and where the frame was
 * then. The stage stays as it was too, so an enlarged photo does not slide away under the finger.
 */
export function useFrameDrag({
  stage,
  frames,
  selectedFrameId,
  onSelect,
  onChange,
}: FrameDragInput) {
  const drag = useRef<Drag>(undefined);
  const [heldStage, setHeldStage] = useState<Stage>();

  const move = ({ x, y }: Point) => {
    if (!drag.current) return;
    const { frame, target, from, stage: heldAt } = drag.current;
    onChange(dragFrame(frame, target, { x: x - from.x, y: y - from.y }, heldAt));
  };

  return {
    stage: heldStage ?? stage,
    /** The finger touched the stage. It may still turn out to be a tap. */
    touch: (from: Point) => {
      const grab = grabAt(from, { frames, selectedFrameId }, stage);
      drag.current = grab && { ...grab, from, stage };
    },
    /** The finger has moved far enough to drag, which for a small nudge is all it moves. */
    start: (at: Point) => {
      if (!drag.current) return;
      setHeldStage(drag.current.stage);
      onSelect(drag.current.frame.id);
      move(at);
    },
    move,
    end: () => {
      drag.current = undefined;
      setHeldStage(undefined);
    },
  };
}
