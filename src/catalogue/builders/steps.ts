import { withSafetyAdvice } from '@/domain/sharedSteps';
import type { Step } from '@/domain/types';

/** The opening step. Its tip always ends with the safety advice that applies to the whole set. */
export function baseCoats(instruction: string, tip?: string): Step {
  return {
    id: 'base',
    title: 'Paint the base colours',
    instruction,
    tip: withSafetyAdvice(tip),
    tools: ['polish-brush'],
    needsSetting: true,
  };
}
