// Seconds on the source presentation timeline, calibrated against the footage.
export const milestones = {
  opening: 0,
  approach: 0.5,
  arms: 2.25,
  orbit: 4.42,
  profile: 5.5,
  frontal: 7.75,
  portrait: 9.38,
  finalApproach: 12.05,
}

export const segments = [
  { until: 0.8, fps: 12 },
  { until: 2.15, fps: 18 },
  { until: 3.1, fps: 24 },
  { until: 4.42, fps: 18 },
  { until: 9.38, fps: 24 },
  { until: 12.05, fps: 18 },
  { until: Infinity, fps: 12 },
]
