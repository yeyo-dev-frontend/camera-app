// Default red/cyan channel matrices used when a filter defines none.
export function CHROMATIC_RED_FALLBACK(intensity: number): number[] {
  "worklet";
  return [
    0.95,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0.32 * intensity,
    0,
  ];
}

export function CHROMATIC_CYAN_FALLBACK(intensity: number): number[] {
  "worklet";
  return [
    0,
    0,
    0,
    0,
    0,
    0,
    0.32,
    0,
    0,
    0,
    0,
    0,
    0.95,
    0,
    0,
    0,
    0,
    0,
    0.3 * intensity,
    0,
  ];
}
