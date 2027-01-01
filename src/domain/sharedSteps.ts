import type { Step } from './types';

const SKIN_AND_LAMP_TIP =
  "Keep polish off your skin. With gel, wipe away any that touches skin before you cure it, and follow your brand's lamp time.";

/** Ends a tip with the advice that every guide gives in its first step. */
export function withSafetyAdvice(tip?: string): string {
  return tip ? `${tip} ${SKIN_AND_LAMP_TIP}` : SKIN_AND_LAMP_TIP;
}

/** The last step of every guide. It has no layers, because a clear coat adds nothing to draw. */
export function topCoat(instruction: string): Step {
  return {
    id: 'top-coat',
    title: 'Top coat',
    instruction,
    tools: ['polish-brush'],
    needsSetting: true,
  };
}
