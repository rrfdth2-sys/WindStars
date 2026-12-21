// Seconds on Adventure's fixed clock. Contact, dodge and link are distinct.
// Only the last input window can carry a tap into the next beat.
export const beats = [
  { duration: 0.46, contact: 0.217, dodge: 0.283, link: 0.333, buffer: 0.225 },
  { duration: 0.5, contact: 0.217, dodge: 0.3, link: 0.367, buffer: 0.233 },
  { duration: 0.54, contact: 0.25, dodge: 0.333, link: 0.417, buffer: 0.245 },
  { duration: 0.71, contact: 0.417, dodge: 0.5, link: 0.6, buffer: 0.25 },
] as const;
export const beat = (action: string) =>
  action.startsWith("slash") ? beats[Number(action.at(-1)) - 1] : undefined;

// Times in seconds on Adventure's existing simulation clock. Speed is
// vertical takeoff for the rising cut and peak forward speed for the chase.
export const aerialCuts = {
  riser: { duration: 0.56, contact: 0.2, cooldown: 3, speed: 7.9 },
  chase: { duration: 0.52, contact: 0.217, cooldown: 2, speed: 6.6 },
} as const;
