// Static copy for immediate display. npm test checks it against the archived RPC responses.
export const archivedEvents = {
  jitosol: {
    kind: 'deposit',
    signature: '5Mk4ZfhMVgoNBe4LvitnotE5aNFR2rZH7UAPQfvfrR5ZMKNNTC1Yc9WGc249Em35m6ctFBVsZcuEutFCsnxs3KeK',
    at: 1738344666000,
    slot: 317603848,
    before: {
      signature: '5XidNo9UrNY5Z3jLW7b1iCXD1Ch2ChjXpNNadeaCquyCkp5ZEH7GwcsV8XHjnqo7LCtoPmbsMkNavB2TrUxwhRwt',
      at: 1738343447000,
      slot: 317600815,
    },
    after: {
      signature: '47beFNXm14omJHJj4b9eaCMgzfqpRQ8BT2M4SHCHpj4bJyMGBomDgFDMwuTF21mChPgkWjCr27xQ4E2jTPQKb3o7',
      at: 1738344903000,
      slot: 317604447,
    },
    setup: {
      signature: '3VUrbZcubRJoYUVGNZqJh5oMq3wTMz28TBqEvLRA3ddiDCy2ck6AXx794zAgcAqXGcdxs8YasBnLSsxZXCpu6BeJ',
      at: 1738195800000,
      slot: 317235282,
    },
    seconds: 36000,
    bps: 1000,
    authority: '6hg6RMfjn3QSW6MdjH2Dg3dhF9XsVEE8CQXhjYwkRCiK',
    configSlot: 481497148,
  },
  sol: {
    kind: 'network',
    feature: 'GwtDQBghCTBgmX2cpEGNPxTEBUTQRaDMGTr5qychdGMj',
    slot: 244080000,
    at: 1706210355000,
    epoch: 565,
    before: 0.25,
    after: 0.09,
    observedEpoch: 1113,
    effective: '414634148915570360',
    deactivating: '1082323468754919',
    observedSlot: 481497495,
  },
}
