export const motionConfig = {
  duration: { fast: 0.18, enter: 0.38, reveal: 0.55 },
  easing: [0.22, 1, 0.36, 1] as const,
  viewport: { once: true, amount: 0.15 },
} as const;

export const sceneLimits = {
  highPixelRatio: 1.5,
  mediumPixelRatio: 1.25,
  staticMaxCores: 2,
  highMinCores: 7,
} as const;
