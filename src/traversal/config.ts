export const defaultConfig = {
  gravity: 9.81,
  maxSubstep: 1 / 120,
  characterHeight: 1.7,
  glide: {
    bestSpeed: 14,        // m/s，最佳滑翔空速
    glideRatio: 10,       // 水平距离 / 下降高度
    stallSpeed: 8,
    maxSpeed: 38,
    maxLoad: 3,           // 最大过载 (g)
    maxClimb: 0.6,        // rad
    maxDive: 0.8,         // rad
    pitchTau: 0.35,       // s，越大越“重”
    speedStability: 0.25, // rad，松手时自动回到最佳空速
    maxBank: 0.85,        // rad
    bankTau: 0.25,
    windTau: 0.6,         // s，阵风响应延迟
    minDeployHeight: 1.5, // m
  },
  flight: {
    speed: 11,
    boostSpeed: 20,
    verticalSpeed: 7,
    diveSpeed: 7,
    accelTau: 0.35,
    brakeTau: 0.55,       // 松手后的滑行感
    maxAccel: 22,
    windInfluence: 0.35,  // 0=无视风，1=完全随风
  },
  swim: {
    floatSubmersion: 0.75, // 静止漂浮时浸没比例
    enterAt: 0.65,
    exitAt: 0.4,
    speed: 2.6,
    boostSpeed: 4,
    linearDrag: 1.6,
    quadraticDrag: 0.5,
    verticalLinearDrag: 2.5,
    verticalQuadraticDrag: 0.6,
    riseAccel: 4,
    diveAccel: 7,
  },
};
export type TraversalConfig = typeof defaultConfig;
