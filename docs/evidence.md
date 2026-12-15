# Stake Brief | Phase 0 evidence

Reviewed 14 December 2026. All times below are UTC. This is a read-only check of [Jupiter DAO governance staking](https://vote.jup.ag/) on Solana mainnet. The asset is JUP. This check covers neither native SOL staking nor JupSOL.

## What changed for a holder

Someone who already staked JUP and starts a new standard unstake under the current rule waits 7 days before claiming, 23 days less than under the previous rule.

| Evidence | Finding |
| --- | --- |
| [June 2025 DAO FAQ](https://discuss.jup.ag/t/jup-dao-faq-june-2025-edition/38967) | The forum described a 30-day countdown. |
| [Finalized transaction](https://explorer.solana.com/tx/KuEiXFs5NDKQX7oHovKB7yWhDZXnyK77BJwEcwkQm6PH25w1TG4t3cW17JWFCAn76RRqhKRYodpVouLq9dceyji) | On 24 Nov 2025 at 23:51:44 UTC, slot 382304357, the locker program ran SetLockerParams. Its LockerSetParamsEvent recorded maxStakeDuration changing from 2,592,000 to 604,800 seconds. The minimum remained 86,400 seconds. Jupiter uses the maximum for the standard countdown. |
| [Jupiter announcement](https://x.com/JupiterExchange/status/1993139909704786178) and [readable copy](https://twstalker.com/JupiterExchange/status/1993139909704786178) | On 25 Nov 2025 UTC, Jupiter described the shorter window as part of Fresh Start Phase 2 and cited holder feedback. The announcement and execution fall on different UTC dates. In Lagos both occurred on 25 Nov. |
| [Jupiter staking FAQ and controls](https://vote.jup.ag/) | Jupiter describes seven days and a restriction on claiming Active Staking Rewards during cooldown. On Jupiter, connect the relevant wallet, choose Unstake, select the amount and confirm there. After the countdown, return to claim the unlocked JUP. The reward claim is a separate action. Stake Brief needs no wallet connection or signing. |
| Two finalized reads | The four locker parameters matched at slots 481305829 and 481306133 on 14 Dec 2026 at 06:14:54 and 06:16:00. This checks the parameters at two points only. |
| [Public example transaction](https://explorer.solana.com/tx/2AUQR6uAqdQxfWzG5gJqiqjZYE7KSVbAtZsvP18ZwVYftY71ATk7AVUrZypkDwm8zdocvZpo4KTS7dhK1kc2Q51j) | A full unstake had started at 06:01:08 on 14 Dec 2026. The escrow recorded an end of 06:01:08 on 21 Dec. This was pending at the second read. The holder could change it later. No claim or owner identity is inferred. |

The change transaction contains no individual escrow accounts. The sources reviewed do not establish a universal rule for requests pending during the 2025 switch. Use the stored end time for a specific full unstake. Partial requests have their own expiration fields. A token balance alone cannot prove a staked position. The example below uses a hypothetical amount unrelated to the public escrow.

## Address map

| Role | Solana mainnet address | Check |
| --- | --- | --- |
| JUP mint | `JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN` | Initialized SPL mint with six decimals. Matches the locker tokenMint and CoinGecko Solana platform entry. |
| Locked voter program | `voTpe3tHQ7AjQHMapgSue2HJFAh2cGsdokqN3XqmVSj` | Executable program that owns the locker and escrow and emitted the parameter change. |
| [JUP locker](https://explorer.solana.com/address/CVMdMd79no569tjc5Sq7kzz8isbfCcFyBS5TLGsrZ5dN) | `CVMdMd79no569tjc5Sq7kzz8isbfCcFyBS5TLGsrZ5dN` | Locker discriminator, JUP mint and governor link match. This account stores the rule. |
| Governor | `EZjEbaSd1KrTUKHNGhyHj42PxnoK742aGaNNqb9Rcpgu` | Governor discriminator and reverse link to the locker. |
| Governance program | `GovaE4iu227srtG2s3tZzB4RmWBzw8sTwrCLZz7kN7rY` | Owns the governor account. |
| Example escrow | `12yBumovNmrA2w84BDP2SPeHgMymjNTCExv8EYCEBtVD` | Escrow type, locker, owner and ToggleMaxLock transaction matched at capture. Use as a dated example only. |

The [Jupiter client](https://vote.jup.ag/assets/useGovernance-Czp3VTNm.js) supplied the account definitions and address seeds. The filename may rotate. The [Jupiter platform list](https://github.com/jup-ag/platform-list/blob/main/CONTRIBUTING.md) also names the programs. The locker is derived from the UTF-8 seed Locker and base public key `bJ1TRoFo2P6UHVwqdiipp6Qhp2HaaHpLowZ5LHet8Gm` under the locked voter program. A user's escrow uses Escrow, the locker public key and the owner's public key under the same program. Derivations were checked during research. The offline script checks the captured fields and links.

## What the price adds

Data provided by [CoinGecko](https://www.coingecko.com/en/coins/jupiter). API ID `jupiter-exchange-solana`. Check the mint even when the ticker matches.

- At 06:13:28 on 14 Dec 2026, the [USD price endpoint](https://api.coingecko.com/api/v3/simple/price?ids=jupiter-exchange-solana&vs_currencies=usd&include_last_updated_at=true) returned $0.202599. A hypothetical 1,000 JUP had a market value of $202.60. A $200 goal requires a price of at least $0.20 per JUP before costs.
- The [daily series](https://api.coingecko.com/api/v3/coins/jupiter-exchange-solana/market_chart?vs_currency=usd&days=90&interval=daily) moved from $0.211281 on 7 Dec to $0.200922 on 14 Dec at 00:00 UTC. The unrounded seven-day return was approximately -4.9032%. A repeat of that percentage on the snapshot value would give $192.67, or $7.33 below the illustrative goal. This is a scenario, not a forecast. It assumes unchanged units and excludes fees, slippage and rewards. The unlock returns JUP. No USD conversion is performed.
- The price scenario concerns December 2026. Keep it separate from the November 2025 rule replay. CoinGecko may revise recent samples. Preserve their timestamps.

## Reproduce the evidence

From the project root, run `python3 docs/verify.py` with Python 3.9 or later. No packages, network, wallet or keys are needed. It checks the saved responses for internal consistency, then prints the findings. It cannot authenticate the snapshots independently. For fresh verification, use the transaction links or query Solana mainnet.

- `data/change.json` and `data/sample3.json` are getTransaction responses with JSON encoding, finalized commitment and maxSupportedTransactionVersion 0. The signatures are in each result. The script decodes the event using the first eight SHA-256 bytes of event:LockerSetParamsEvent, then a 32-byte locker address and two little-endian parameter structures.
- `data/accounts.json` is getMultipleAccounts for locker, governor, locked voter program and mint, in that order. `data/recheck.json` is a second read for locker and example escrow. Both used base64 and finalized commitment at [Solana mainnet RPC](https://api.mainnet-beta.solana.com). The two time files contain getBlockTime results for those slots. Repeating the reads returns current state, which can differ.
- `data/identity.json` contains selected fields from [CoinGecko metadata](https://api.coingecko.com/api/v3/coins/jupiter-exchange-solana?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false&sparkline=false) with platforms.solana saved as solana. `data/cg.json` holds the price response. `data/week.json` contains the eight midnight samples spanning seven days from the 90-day chart. No API key was used. For an app, keep any keys server-side in environment variables.

The examples use public accounts. The sample is labelled in the interface and does not imply ownership. A new RPC lookup can differ from the recorded example.

## Paired custody read

The [escrow](https://explorer.solana.com/address/12yBumovNmrA2w84BDP2SPeHgMymjNTCExv8EYCEBtVD) and [JUP token account](https://explorer.solana.com/address/3pdEwpxXvAhUY9BBQwDzE4KbXoNMorCKWaP3tQEXaAir) were read together at [slot 481334795](https://explorer.solana.com/block/481334795), 14 Dec 2026 at 08:00:08 UTC. The token account held 755.420185 JUP. The custody view uses this slot. The earlier two reads above supply the no-change comparison. Run `npm test` to check the displayed custody example against `tests/position.json` and the block time in `tests/position-time.json`.

## Marinade Liquid fee replay

The [Solana transaction at slot 397952453](https://explorer.solana.com/tx/35oDSUNfcms61BguwPnjw6xyLmBLZ1wSr2vK8tP75BnwMUeHN4WZ6tMg1uaQMtWtoEsFwA4waM18YTCoKZ4MxVLH) executed at 07:01:31 UTC on 4 February 2026. It changed the delayed unstake fee from 0.10% to 0.20%. Existing holders requesting a new delayed withdrawal paid an additional 0.001 SOL per gross SOL. The replay makes no claim about previously issued tickets.

The saved finalized JSON in `data/marinade-change.json` contains a successful ConfigMarinade instruction. The decoder checks the Anchor discriminator for ConfigMarinadeEvent and matches the event state key to the [documented Marinade state](https://docs.marinade.finance/developers/contract-addresses/). Using the Marinade TypeScript SDK 6.1.0 IDL, eight absent optional fields precede the delayed fee change. The two little-endian FeeCents values at offsets 49 and 53 are 1,000 and 2,000, divided by 1,000,000 to obtain the fee fractions. Run `npm test` to check these findings.

The [published Marinade withdrawal guide](https://docs.marinade.finance/marinade-protocol/protocol-overview/marinade-liquid/what-is-msol/) explains ticket timing and the current published fee. [MIP-18](https://forum.marinade.finance/t/mip-18-marinade-fee-structure-revamp-updated/1967) provides proposal context. The replay uses the executed event for the date and amounts. Both fee amounts in the illustration use the same recent mSOL conversion rate.

## JitoSOL and native stake checks

The [Jito stake pool](https://www.jito.network/stakepool/Jito4APyf642JPZPx3hGc6WWJ8zPKtRbRs4P815Awbb/) links to the JitoSOL mint. The reader checks program ownership, pool mint, token program and mint precision, then uses the total lamports and pool token supply to estimate the conversion. The delayed path uses the stake withdrawal fee in the SPL Stake Pool layout. The [Jito guide](https://www.jito.network/docs/jitosol/get-started/unstaking-jitosol-flow/unstaking-overview/) explains how this withdrawal creates a stake account. Estimates exclude network costs and rent.

Native accounts are checked against the [Solana stake program](https://solana.com/docs/references/staking/stake-accounts). The address in `tests/delegation.json` is a public pool-controlled stake account used only to test the decoder. It is unrelated to the viewer. A recorded deactivation epoch alone cannot establish that the full amount is now available.

## JitoSOL stake deposit replay

On 31 January 2025 at 17:31:06 UTC, the [stake pool authority switch](https://explorer.solana.com/tx/5Mk4ZfhMVgoNBe4LvitnotE5aNFR2rZH7UAPQfvfrR5ZMKNNTC1Yc9WGc249Em35m6ctFBVsZcuEutFCsnxs3KeK) at slot 317603848 changed how someone converting an existing Solana stake account receives newly minted JitoSOL. [Jito’s guide](https://www.jito.network/docs/jitosol/user-guides/interceptor/) explains the ten-hour hold and early claim charge. JitoSOL already in a wallet, direct SOL deposits and the normal delayed exit to SOL are outside this change. [JIP-9](https://forum.jito.network/t/jip-9-adopt-interceptor-liquidity-defense/444) explains the liquidity rationale.

| Evidence | What the decoder checks |
| --- | --- |
| [Setup at slot 317235282](https://explorer.solana.com/tx/3VUrbZcubRJoYUVGNZqJh5oMq3wTMz28TBqEvLRA3ddiDCy2ck6AXx794zAgcAqXGcdxs8YasBnLSsxZXCpu6BeJ) | The Interceptor initialization instruction identifies the pool, mint and authority. The two fee parameters are 36,000 seconds and 1,000 basis points. Setup preceded the switch. |
| [Deposit at slot 317600815](https://explorer.solana.com/tx/5XidNo9UrNY5Z3jLW7b1iCXD1Ch2ChjXpNNadeaCquyCkp5ZEH7GwcsV8XHjnqo7LCtoPmbsMkNavB2TrUxwhRwt) | The SPL deposit used the original authority and the destination JitoSOL token account belonged to the depositor in this sample. |
| Switch at slot 317603848 | The inner SPL instruction bytes 0f00 mean SetFundingAuthority for StakeDeposit. The first account is the Jito pool and the third is the Interceptor authority. |
| [Deposit at slot 317604447](https://explorer.solana.com/tx/47beFNXm14omJHJj4b9eaCMgzfqpRQ8BT2M4SHCHpj4bJyMGBomDgFDMwuTF21mChPgkWjCr27xQ4E2jTPQKb3o7) | An Interceptor instruction invoked the SPL pool. Its deposit destination is the new authority’s vault. |
| [Interceptor account](https://explorer.solana.com/address/6hg6RMfjn3QSW6MdjH2Dg3dhF9XsVEE8CQXhjYwkRCiK) | A paired read at slot 481497148 links the same mint, pool, authority, vault, duration and initial fee. |

The replay applies the documented linear decline to a hypothetical newly minted amount. The slider uses whole hours. Actual token rounding can differ. A watch amount supplies the size of the example, not evidence of a pending claim.

## Native SOL network cooldown replay

The [feature account](https://explorer.solana.com/address/GwtDQBghCTBgmX2cpEGNPxTEBUTQRaDMGTr5qychdGMj) records activation at [slot 244080000](https://explorer.solana.com/block/244080000) on 25 January 2024 at 19:19:15 UTC. The mainnet epoch schedule maps this slot to the start of epoch 565. The [feature definition](https://github.com/solana-labs/solana/blob/master/sdk/src/feature_set.rs#L623-L625) names the feature. The [historical rate constants](https://github.com/solana-labs/solana/blob/master/sdk/program/src/stake/state.rs#L22-L30) specify 25% before activation and 9% afterwards. These rates apply to aggregate stake activation and deactivation. They are not a charge on an individual account.

The [cooldown calculation](https://github.com/solana-labs/solana/blob/master/sdk/program/src/stake/state.rs#L671-L683) allocates a share of the network budget to each cooling stake. For a fully active stake starting deactivation, the replay illustrates the first boundary as amount times the smaller of 1 and the rate divided by network demand. Network demand is deactivating stake divided by effective stake. This comparison holds demand fixed, omits lamport rounding and does not predict completion time.

The [stake history sysvar](https://explorer.solana.com/address/SysvarStakeHistory1111111111111111111111111) recorded 414,634,148,915,570,360 effective lamports and 1,082,323,468,754,919 deactivating lamports for epoch 1113. That later sample, captured at slot 481497495, provides a 0.261% demand example. Both limits cover it. At a hypothetical 20% demand, a 10 SOL example cools 10 SOL under the prior rule and 4.5 SOL under the new one at the first boundary. Actual withdrawals depend on stake history, inactivity and lockups. See [Solana stake accounts](https://solana.com/docs/references/staking/stake-accounts).

### Reproduce both replays

Run `npm test` from the project root. The server checks the snapshots in `docs/data/replays` with `lib/replays.js`. Tests compare the results with the static copy used by the browser for fast display. These checks establish internal consistency. For independent verification use the linked records or a Solana mainnet archival RPC.

- The four Jito transaction files contain finalized getTransaction results with JSON encoding and maxSupportedTransactionVersion 0. The paired account response uses getMultipleAccounts with the pool first and Interceptor authority second. Decoder fields follow the SPL stake pool and @jito-foundation/stake-deposit-interceptor-sdk 1.7.1 layouts.
- The native files contain finalized getAccountInfo results for the feature and stake history, getEpochSchedule and a getBlock response for the activation slot with transaction details and rewards omitted. Live sysvar history rolls forward.
