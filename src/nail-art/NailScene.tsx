import {
  BlurMask,
  Group,
  LinearGradient,
  Path,
  RadialGradient,
  RoundedRect,
  vec,
} from '@shopify/react-native-skia';
import { useMemo } from 'react';

import type { Layer, NailLength, NailShape, Swatch } from '@/domain/types';
import { contrastRatio } from '@/theme';

import {
  fadeGradient,
  markFillRule,
  markPath,
  nailOutlinePath,
  nailSize,
  type FadeGradient,
  type FillRule,
  type Size,
} from './geometry';
import { visibleLayers } from './visibleLayers';
import { withAlpha } from './withAlpha';

export type NailSceneProps = {
  shape: NailShape;
  length: NailLength;
  layers: readonly Layer[];
  swatches: readonly Swatch[];
  /** Width of the nail in points. Its height follows from `length`. */
  width: number;
  /** Draw only what is painted once this step is finished. */
  throughStepId?: string;
  /** All step ids of the guide in order. Pass it with `throughStepId`. */
  stepIds?: readonly string[];
  /** Emphasise the marks of this step. */
  highlightStepId?: string;
  /** Line around the marks of the highlighted step. It gets a halo that keeps it visible. */
  highlightColor?: string;
  mode?: 'color' | 'outline';
  /**
   * Every line in outline mode, and the soft edge of the nail in colour mode. Pass the text colour of
   * the theme, so that the nail stands out from the surface behind it.
   */
  outlineColor?: string;
  /** Flip left and right, for decals that are applied face down. */
  mirrored?: boolean;
};

type PaintedLayer = {
  path: string;
  fillRule: FillRule;
  color: string;
  opacity: number;
  gradient?: FadeGradient;
  /** Path to trace for this layer. A full coat is traced as the nail itself. */
  outline: string;
  isFullCoat: boolean;
  stepId: string;
};

/** One dark and one light colour, so that one of the two shows on any polish. */
const DARK_INK = '#1F1330';
const LIGHT_INK = '#FFFFFF';
/** An unpainted natural tip, so the nail is visible before its first coat. */
const BARE_NAIL_COLOR = '#F5E6DF';
const EDGE_SHADE_COLOR = DARK_INK;
const GLOSS_COLOR = LIGHT_INK;
/** A light edge has to be stronger to separate dark polish from a dark screen. */
const EDGE_OPACITY = { dark: 0.14, light: 0.45 } as const;

/** Line widths as a share of the nail width, but never thinner than `MIN_LINE`. */
const LINE_SHARE = 0.012;
const HIGHLIGHT_SHARE = 0.02;
const HALO_SHARE = 0.045;
const MIN_LINE = 1;

function lineWidth(share: number, width: number): number {
  return Math.max(MIN_LINE, share * width);
}

function toneOf(color: string): 'dark' | 'light' {
  return contrastRatio(color, DARK_INK) > contrastRatio(color, LIGHT_INK) ? 'light' : 'dark';
}

function paintLayers(
  layers: readonly Layer[],
  swatches: readonly Swatch[],
  size: Size,
  nailOutline: string,
): PaintedLayer[] {
  const colors = new Map(swatches.map(({ id, hex }) => [id, hex]));
  return layers.flatMap(({ mark, swatchId, stepId, opacity = 1, fade }) => {
    const color = colors.get(swatchId);
    const path = markPath(mark, size);
    if (!color || !path) return [];
    const isFullCoat = mark.kind === 'fill';
    return {
      path,
      fillRule: markFillRule(mark),
      color,
      opacity,
      gradient: fade && fadeGradient(fade, size),
      outline: isFullCoat ? nailOutline : path,
      isFullCoat,
      stepId,
    };
  });
}

function FadeShader({ gradient, color }: { gradient: FadeGradient; color: string }) {
  const { area, stops } = gradient;
  const colors = stops.map(({ opacity }) => withAlpha(color, opacity));
  const positions = stops.map(({ position }) => position);
  return area.kind === 'linear' ? (
    <LinearGradient
      start={vec(area.start.x, area.start.y)}
      end={vec(area.end.x, area.end.y)}
      colors={colors}
      positions={positions}
    />
  ) : (
    <RadialGradient
      c={vec(area.center.x, area.center.y)}
      r={area.radius}
      colors={colors}
      positions={positions}
    />
  );
}

function PolishLayer({ layer }: { layer: PaintedLayer }) {
  const { path, fillRule, color, opacity, gradient } = layer;
  return (
    <Path path={path} fillType={fillRule} color={color} opacity={opacity}>
      {gradient && <FadeShader gradient={gradient} color={color} />}
    </Path>
  );
}

/**
 * Rounds the nail with darker sides and a soft edge, which also keeps white polish visible on a
 * white screen, and adds one soft streak of reflected light.
 */
function Gloss({
  size: { width, height },
  outline,
  edgeColor,
}: {
  size: Size;
  outline: string;
  edgeColor: string;
}) {
  const shade = [0.16, 0, 0, 0.16].map((alpha) => withAlpha(EDGE_SHADE_COLOR, alpha));
  const streak = { x: width * 0.2, y: height * 0.16, width: width * 0.13, height: height * 0.56 };
  return (
    <>
      <Path path={outline}>
        <LinearGradient
          start={vec(0, 0)}
          end={vec(width, 0)}
          colors={shade}
          positions={[0, 0.22, 0.78, 1]}
        />
      </Path>
      <Path
        path={outline}
        style="stroke"
        strokeWidth={lineWidth(LINE_SHARE, width) * 2}
        color={withAlpha(edgeColor, EDGE_OPACITY[toneOf(edgeColor)])}
      />
      <RoundedRect {...streak} r={streak.width / 2}>
        <LinearGradient
          start={vec(0, streak.y)}
          end={vec(0, streak.y + streak.height)}
          colors={[0.5, 0.26, 0].map((alpha) => withAlpha(GLOSS_COLOR, alpha))}
        />
        <BlurMask blur={width * 0.025} style="normal" />
      </RoundedRect>
    </>
  );
}

/** Traces the marks of a step; a halo of the opposite tone keeps the line visible on any polish. */
function Highlight({
  layers,
  width,
  color,
}: {
  layers: PaintedLayer[];
  width: number;
  color: string;
}) {
  const haloColor = toneOf(color) === 'light' ? DARK_INK : LIGHT_INK;
  const lines = [
    { color: haloColor, strokeWidth: lineWidth(HALO_SHARE, width) },
    { color, strokeWidth: lineWidth(HIGHLIGHT_SHARE, width) },
  ];
  return lines.map((line) =>
    layers.map(({ outline }, index) => (
      <Path
        key={`${line.color}-${index}`}
        path={outline}
        style="stroke"
        strokeJoin="round"
        {...line}
      />
    )),
  );
}

/** Skia elements for one nail with its top left corner at the origin. Draw it inside a `Canvas`. */
export function NailScene({
  shape,
  length,
  layers,
  swatches,
  width,
  throughStepId,
  stepIds,
  highlightStepId,
  highlightColor = DARK_INK,
  mode = 'color',
  outlineColor = DARK_INK,
  mirrored = false,
}: NailSceneProps) {
  const size = useMemo(() => nailSize(length, width), [length, width]);
  const outline = useMemo(() => nailOutlinePath(shape, size), [shape, size]);
  const painted = useMemo(
    () => paintLayers(visibleLayers(layers, { throughStepId, stepIds }), swatches, size, outline),
    [layers, throughStepId, stepIds, swatches, size, outline],
  );
  const highlighted = painted.filter(({ stepId }) => stepId === highlightStepId);
  const line = lineWidth(LINE_SHARE, width);

  return (
    <Group clip={outline} transform={mirrored ? [{ translateX: width }, { scaleX: -1 }] : []}>
      {mode === 'color' ? (
        <>
          <Path path={outline} color={BARE_NAIL_COLOR} />
          {painted.map((layer, index) => (
            <PolishLayer key={index} layer={layer} />
          ))}
          <Gloss size={size} outline={outline} edgeColor={outlineColor} />
        </>
      ) : (
        painted
          .filter(({ isFullCoat }) => !isFullCoat)
          .map(({ path }, index) => (
            <Path key={index} path={path} style="stroke" strokeWidth={line} color={outlineColor} />
          ))
      )}
      <Highlight layers={highlighted} width={width} color={highlightColor} />
      {mode === 'outline' && (
        // Half of this line is clipped away, so the drawn edge stays exactly life-size.
        <Path path={outline} style="stroke" strokeWidth={line * 2} color={outlineColor} />
      )}
    </Group>
  );
}
