# Crystal Spring: exact B23 acceptance

Runtime `2084ffaae356294c40bb5d8b8a0d4cae5c389543`; B23 districts SHA-256 `928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080`. Re-run `CHROMIUM=<chromium> node tests/crystal-spring-watercourse.mjs <fixture> <output>`.

PASS: TypeScript and actual Chromium WebGL / Rapier before-after. Three unchanged stock roof contacts, four unchanged floors/bridge probes, 831 colliders before and after, synthetic old save retained, crystal-creek depth unchanged at 0.291 m. Actual same-camera visual review: roof mouth appears attached; narrower fall enters original flowing creek; landing view is clear of stock colliders. Scoped waterfall approval, not whole cave geology. 156 / 10 / 8 triangles. Android NOT RUN.

Private screenshot + receipt archive SHA-256: `b2236295577d227fb2e207c85d6c6b80b3cf46c9e7abae4878ffac7fadf6c6bc`.

```json
{
  "data": {
    "worldSource": [
      -149.192375,
      0.9720001907348634,
      -81.55
    ],
    "worldImpact": [
      -148.98791,
      -9.722999999999999,
      -82.1
    ],
    "roof": [
      1.0000001907348635,
      1.0000001907348635,
      1.0000001907348635
    ],
    "basinY": -9.729,
    "basinDepth": 0.29100000000000037,
    "before": {
      "water": [
        {
          "body": "crystal-creek",
          "level": -9.729,
          "depth": 0.29100000000000037
        },
        {
          "body": "crystal-creek",
          "level": -9.729,
          "depth": 0.29100000000000037
        },
        {
          "body": "crystal-creek",
          "level": -9.729,
          "depth": 0.29100000000000037
        }
      ],
      "floors": [
        0.7349995970726013,
        0.8499994277954102,
        0.8499993681907654,
        0.8577286005020142
      ],
      "roofs": [
        1.0000001907348635,
        1.0000001907348635,
        1.0000001907348635
      ],
      "colliders": 831,
      "standing": true,
      "marker": "retained-old-crystal-spring",
      "save": [
        -145.3000030517578,
        -9.700000038146973,
        -86
      ]
    },
    "after": {
      "water": [
        {
          "body": "crystal-creek",
          "level": -9.729,
          "depth": 0.29100000000000037
        },
        {
          "body": "crystal-creek",
          "level": -9.729,
          "depth": 0.29100000000000037
        },
        {
          "body": "crystal-creek",
          "level": -9.729,
          "depth": 0.29100000000000037
        }
      ],
      "floors": [
        0.7349995970726013,
        0.8499994277954102,
        0.8499993681907654,
        0.8577286005020142
      ],
      "roofs": [
        1.0000001907348635,
        1.0000001907348635,
        1.0000001907348635
      ],
      "colliders": 831,
      "standing": true,
      "marker": "retained-old-crystal-spring",
      "save": [
        -145.3000030517578,
        -9.700000038146973,
        -86
      ]
    },
    "triangles": [
      156,
      10,
      8
    ]
  },
  "cameras": [
    {
      "key": "eye",
      "revised": false,
      "eye": [
        -151.4,
        -7.66,
        -89.8
      ],
      "target": [
        -149.16,
        -4.42,
        -82
      ],
      "distance": 8.73814625650086,
      "occlusionRay": 22
    },
    {
      "key": "eye",
      "revised": true,
      "eye": [
        -151.4,
        -7.66,
        -89.8
      ],
      "target": [
        -149.16,
        -4.42,
        -82
      ],
      "distance": 8.73814625650086,
      "occlusionRay": 22
    },
    {
      "key": "source",
      "revised": false,
      "eye": [
        -151.8,
        -5.65,
        -86.4
      ],
      "target": [
        -149.192375,
        0.9720001907348634,
        -81.55
      ],
      "distance": 8.612380313636743,
      "occlusionRay": 8.648796081542969
    },
    {
      "key": "source",
      "revised": true,
      "eye": [
        -151.8,
        -5.65,
        -86.4
      ],
      "target": [
        -149.192375,
        0.9720001907348634,
        -81.55
      ],
      "distance": 8.612380313636743,
      "occlusionRay": 8.648796081542969
    },
    {
      "key": "landing",
      "revised": false,
      "eye": [
        -151.45,
        -7.73,
        -88
      ],
      "target": [
        -148.98791,
        -9.562999999999999,
        -82.1
      ],
      "distance": 6.650697419677128,
      "occlusionRay": 8.12435245513916
    },
    {
      "key": "landing",
      "revised": true,
      "eye": [
        -151.45,
        -7.73,
        -88
      ],
      "target": [
        -148.98791,
        -9.562999999999999,
        -82.1
      ],
      "distance": 6.650697419677128,
      "occlusionRay": 8.12435245513916
    }
  ]
}```
