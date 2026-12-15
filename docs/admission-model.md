# Factory admission reference v1

This model is independent of the proposed physical production simulation. A trusted admission authority atomically checks receipts against source revision, lease epoch and policy version. The producer cannot issue receipts. Cancellation prevents publication; retries fence stale work; a release is unique. The model uses one work order, two gates, two revisions, two epochs, two policy versions and one release. Operations are atomic; the real runtime must establish refinement, durable storage, authorization and crash-safe effects separately. No liveness, cryptographic or guest parity claim.

Run `node formal/admission-model.mjs`. Operations 0..10 are accept, claim, repair, retry, policy change, test, proof, forged publish, admit, cancel, duplicate. All reachable abstract states are explored; each deliberately weakened policy must exhibit an unsafe release. Current local reference execution:

```json
{
  "scope": "BOUNDED_ABSTRACT_ADMISSION_ONLY",
  "correct": {
    "states": 494,
    "edges": 816,
    "releases": 8,
    "bad": 0,
    "witness": null
  },
  "mutants": {
    "stale": {
      "states": 587,
      "edges": 909,
      "releases": 101,
      "bad": 93,
      "witness": [
        0,
        1,
        5,
        4,
        6,
        8
      ]
    },
    "skip": {
      "states": 521,
      "edges": 843,
      "releases": 35,
      "bad": 27,
      "witness": [
        0,
        1,
        5,
        8
      ]
    },
    "forged": {
      "states": 502,
      "edges": 979,
      "releases": 16,
      "bad": 8,
      "witness": [
        0,
        1,
        7
      ]
    },
    "cancel": {
      "states": 502,
      "edges": 824,
      "releases": 16,
      "bad": 8,
      "witness": [
        0,
        1,
        5,
        6,
        9,
        8
      ]
    },
    "duplicate": {
      "states": 502,
      "edges": 832,
      "releases": 8,
      "bad": 8,
      "witness": [
        0,
        1,
        5,
        6,
        8,
        10
      ]
    }
  }
}
```
