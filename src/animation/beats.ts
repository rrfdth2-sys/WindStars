// Seconds on Adventure's fixed clock. Contact, dodge and link are distinct.
// Only the last input window can carry a tap into the next beat.
// Level is latched on release, including when a buffered release has to wait.
export const charges = [
  { at: .42, duration: .79, contact: .39, damage: 57, radius: 5.1, impulse: 62, title: "银辉斩" },
  { at: 1, duration: .88, contact: .34, damage: 82, radius: 5.7, impulse: 75, title: "破浪斩" },
  { at: 1.65, duration: 1.12, contact: .48, damage: 126, radius: 6.6, impulse: 96, title: "星潮回天" },
] as const;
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

// Ground Q uses seconds and metres. Contact follows the propulsion pulse.
// The second input is buffered only until the first step can transfer weight.
export const drives = {
  lunge: {duration:.67,delay:.112,pulse:.237,contact:.36,link:.431,reach:5.45,stop:1.32,damage:32,title:"踏风突进"},
  thrust:{duration:.57,delay:.053,pulse:.145,contact:.217,link:.337,reach:1.85,stop:1.06,damage:46,title:"贯星直刺"},
} as const;
export const driveBeat = (action:string) =>
  action==="lunge"||action==="thrust"?drives[action]:undefined;
