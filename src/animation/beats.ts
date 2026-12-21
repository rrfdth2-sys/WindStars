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

// Time in seconds. The forward pulse is velocity, never a root transform.
export const aerialCuts = {
  riser: {
    duration: 0.53,
    contact: 0.2,
    link: 0.3,
    delay: 0.054,
    pulse: 0.258,
    peak: 10.6,
    title: "踏风上挑",
  },
  chase: {
    duration: 0.46,
    contact: 0.18,
    link: 0.266,
    delay: 0,
    pulse: 0.255,
    peak: 11.5,
    title: "一式 · 斜切",
  },
  returnCut: {
    duration: 0.47,
    contact: 0.167,
    link: 0.266,
    delay: 0,
    pulse: 0.263,
    peak: 10.8,
    title: "二式 · 反挑",
  },
  wheelCut: {
    duration: 0.54,
    contact: 0.267,
    link: 0.35,
    delay: 0.012,
    pulse: 0.318,
    peak: 10.5,
    title: "三式 · 回旋",
  },
} as const;
export const launchSpeed = 7.9;
export const pursuits = ["chase", "returnCut", "wheelCut"] as const;
export const airBeat = (action: string) =>
  Object.hasOwn(aerialCuts, action)
    ? aerialCuts[action as keyof typeof aerialCuts]
    : undefined;
