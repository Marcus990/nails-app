import type { Step } from '@/domain/types';

const SKIN_AND_LAMP_TIP =
  "Keep polish off your skin. With gel, wipe away any that touches skin before you cure it, and follow your brand's lamp time.";

/** The opening step. Its tip always ends with the safety advice that applies to the whole set. */
export function baseCoats(instruction: string, tip?: string): Step {
  return {
    id: 'base',
    title: 'Paint the base colours',
    instruction,
    tip: tip ? `${tip} ${SKIN_AND_LAMP_TIP}` : SKIN_AND_LAMP_TIP,
    tool: 'polish-brush',
    needsSetting: true,
  };
}

/** The finishing step has no layers, because a clear coat adds nothing to draw. */
export function topCoat(instruction: string): Step {
  return {
    id: 'top-coat',
    title: 'Top coat',
    instruction,
    tool: 'polish-brush',
    needsSetting: true,
  };
}
