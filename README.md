# Stake Brief

[Open the live app](https://stake-brief.vercel.app/) · [Compare staking plans](https://stake-brief.vercel.app/#/explore/staking)

Read the terms before staking on Solana. After staking, compare what changed against the plan you saved.

Stake Brief is a read-only Solana app for the CoinGecko Long Tail Consumer Apps track. Explore eight governance communities. Plan exits for staked JUP, Marinade Liquid, JitoSOL and native SOL staking. You can browse without a wallet, scan a public Solana address, or connect a compatible browser wallet for read-only discovery. The app never asks for a signature or sends a transaction.

![Top DAOs on Explore, with token prices and sector filters](docs/screens/home.png)

## Run locally

Use Node.js 22.13 or newer and npm. In the project folder, run

```sh
npm ci
npm test
npm start
```

Open [localhost:5173](http://localhost:5173/). The server listens on loopback. Keep the terminal running. Stop it with Ctrl+C. Opening the HTML directly bypasses the data service.

The public endpoints work without a key when available. To configure your own credentials, copy `.env.example` to `.env` if you haven't already created it. Set `COINGECKO_API_KEY` and choose `COINGECKO_PLAN=demo` for a Demo key or `COINGECKO_PLAN=pro` for a paid Pro API key. Restart the server after editing. For a dedicated mainnet RPC, set `SOLANA_RPC_URL` to an HTTPS endpoint. To change ports, set `PORT`.

Keep `.env` private. Keys and RPC credentials stay on the server. Never enter a private key, seed phrase or trading credentials. [CoinGecko authentication guide](https://docs.coingecko.com/reference/authentication)

## Interface and navigation

The five sections share a desktop navigation bar and a compact phone dock. Press Command+K or Ctrl+K for search, use the arrow keys to move through matches and press Escape to clear the Explore search. On Explore, select a column heading to sort or use the menus for sector and sort order.

The visual refresh uses the light palette and interactive spring solver adapted from the supplied D3 Motion Pro kit. The solver makes separate copies of the presets so settling one interaction cannot change another. The local Inter font uses tabular figures. Motion affects only presentation and follows the system reduced-motion setting. The blue and silver coin illustration was generated for this interface.

## Inspect a Solana address

Paste a public mainnet address in [Explore](https://stake-brief.vercel.app/#/explore) or [Contract](https://stake-brief.vercel.app/#/contract). Try an example includes the USDC mint, a public account and an executable program. A valid public address can be checked even when it has no entry in the staking catalog. Only verified staking products have a withdrawal model.

- The browser and server validate the complete 32-byte public key. The browser sends it to `POST /api/inspect` in a JSON body. The server checks [account ownership and executable status](https://solana.com/docs/rpc/http/getaccountinfo) at finalized commitment. A missing account, a failed read and a record with an unknown layout produce different results.
- SPL and Token-2022 mints show supply, decimals, mint and freeze authority where parsed. Token accounts show the owner, mint, frozen state and any delegate. The program view follows the loader-v3 program data pointer for deployment and upgrade settings. Custom program accounts show verified fields only. A program upgrade setting is one permission among many.
- For a system address with no data or a missing account, [token account reads](https://solana.com/docs/rpc/http/gettokenaccountsbyowner) cover both token standards. Positive balances are grouped by mint. Up to 20 mints are shown, known symbols first, with unpriced rows marked. The displayed USD subtotal excludes unpriced assets and native SOL. It can overlap staking holdings. Never add the two views as separate portfolios.
- [Recent transactions](https://solana.com/docs/rpc/http/getsignaturesforaddress) include up to three records mentioning the address. A mention does not establish control, intent or identity.
- Solana providers receive the public address. CoinGecko receives mint addresses for asset and price checks. No secret or signature is needed. The inspector does not persist search history. The separate watch feature saves only when requested. Results are snapshots. Refresh before relying on a quote.

## Explore DAOs and compare staking

Open [Top DAOs](http://localhost:5173/#/explore) to browse Jupiter, Jito, Marinade, Pyth, Orca, Kamino, Helium and Wormhole. This is a curated selection of governance communities with tokens on Solana, including multichain projects. Filter by sector and sort by market cap, volume, price change or name. The default ranking measures circulating token market value within this selection. It says nothing about treasury size, safety or future profit.

- Search for Jito to see JTO governance and JitoSOL staking separately. Try Marinade to compare MNDE governance with mSOL. The search accepts exact case-sensitive mint addresses. Profile information and official links live in `public/daos.js`.
- The [CoinGecko platform list](https://docs.coingecko.com/reference/coins-list) supplied the mint mapping on Dec 15, 2026. [Archived Solana records](docs/dao-mints.json) confirm initialized SPL mints at finalized slot 481718030. Chain records establish account type. They cannot establish project affiliation by themselves.
- `GET /api/dao-markets` batches the eight IDs through [CoinGecko markets](https://docs.coingecko.com/reference/coins-markets) and caches the result for five minutes. Each profile displays its own quote time. Seven-day charts have independent scales. Unavailable metrics appear last and profiles remain accessible if prices fail. Token logos are local copies of the projects’ icons from CoinGecko.
- Open [Compare staking](http://localhost:5173/#/explore/staking), enter a SOL amount and choose a period. Try 30 days, then rank by gain after fee. Check how the order changes when you choose a year. Both estimates use the preceding 30 complete UTC days of APY samples by default. Latest APY uses the newest reading instead. Native SOL rewards vary by validator and Jupiter rewards are distributed in JUP, so the SOL comparison covers the two liquid staking pools only.
- `GET /api/staking-yields` reads the [JitoSOL](https://defillama.com/yields/pool/0e7d0722-9054-4907-8593-567b353c0900) and [mSOL](https://defillama.com/yields/pool/b3f93865-5ec8-4662-90a0-11808e0aa2bd) base APY series from DefiLlama. Rates are cached for 15 minutes and pool fee reads for one minute. The 30-day mean requires one sample per day. Missing rates or unverified fees prevent the corresponding gain calculation.
- The illustration estimates `balance = SOL × (1 + APY / 100) ^ (days / 365)`. Gain after fee is `balance × (1 - delayed withdrawal fee) - SOL`. Claim estimates include cooldown, with no rewards during that period. The model assumes constant rates and excludes network costs, price changes and secondary market sales. See [Marinade delayed withdrawal minimum](https://docs.marinade.finance/marinade-protocol/protocol-overview/marinade-liquid/what-is-msol/) and [Jito terms](https://www.jito.network/docs/jitosol/faqs/general-faqs/).

![Compare estimated rewards and gains after the delayed withdrawal fee](docs/screens/compare.png)

## Find a position

Open [Exit planner](http://localhost:5173/#/exit-planner) and choose a product manually, or select Connect wallet. Stake Brief detects installed [Wallet Standard](https://github.com/wallet-standard/wallet-standard) providers that support Solana mainnet, connection and account changes. Select your wallet and approve public address access in the extension. The first authorized Solana mainnet account is scanned. Select a result to use its amount.

In browsers without an extension, choose Use public address. The Try a public example button uses the example wallet in the evidence package. An RPC error is shown as an unavailable check. Switching accounts clears the active connection and requires a new scan. Disconnect through the address button. Any watch you explicitly saved is independent of the current wallet session and can be removed from My watch.

### Read your portfolio

After a scan, the summary groups stake accounts and liquid staking tokens, with a USD value and the oldest included CoinGecko timestamp. Standard wallet JUP is excluded. A partial total means some checks or quotes are missing. Recorded JUP cooldowns show their claim time. Native accounts can require a separate inactivity check. If there is a matching saved position, the price contribution uses the saved quantity. Changes to balances may include transfers. The app does not infer earned rewards from a balance change.

## Follow an example through the app

1. In Compare staking enter 50 SOL and select 30 days. Compare APY, gain after the delayed withdrawal fee, and the number of days needed to cover it. The break-even calculation uses the first whole day satisfying (1 + APY / 100)^(days / 365) × (1 - exit fee) ≥ 1. It excludes cooldown, network costs, redemption limits and price movements. Missing inputs keep the figure unavailable.
2. Choose Marinade Liquid or JitoSOL. Stake Brief converts your SOL to token units at the checked pool rate. The planner saves a fixed request date and estimates rewards at the chosen APY for the remaining holding period. It applies the current fee to principal plus rewards, then estimates the next eligible boundary from the current epoch length. Longer projections are particularly uncertain. Cooldown earns no rewards in this model. Set a separate deadline, or choose Withdraw today. No withdrawal starts automatically.
3. Open Contract and then Exit planner. Set a dollar target. The verdict checks the amount, deadline, estimated proceeds, data availability and known restrictions. A native SOL epoch indicates a checkpoint. Confirm inactivity before withdrawing. All dates use UTC.
4. Save the plan. My watch compares later finalized reads against the baseline. A fee change is calculated on the saved units at the same current conversion rate for both rules. The USD estimate uses the current SOL price. A JUP timeline comparison models a new request under both sets of rules. Authority changes prompt a review without inventing a monetary cost. A historical replay is a separate illustration.
5. Choose Share report. The public snapshot excludes personal amounts, targets and addresses. You can include your plan and its estimate explicitly. Review the text, copy it, save a standalone HTML file or use your browser’s share sheet where available. No reports are uploaded by Stake Brief.

## Hosted demo and local alerts

Vercel serves public/ and routes read-only calls to api/router.js. Configure COINGECKO_PLAN and COINGECKO_API_KEY as server environment variables. No build step needs the key. Hosted watches stay in the browser and refresh while visible. The hosted API disables alert registration and delivery because the two-minute worker requires persistent storage and a continuously running process. Rate limits apply per running instance.

## Background alerts on the local server

After saving a watch, choose My watch, then Background alerts. Alerts are off by default. Use inbox only to keep a local history, or enable Web Push in a compatible browser and grant site permission. Choose Send test alert to check delivery. The inbox stores up to 25 recent events. Turn off and delete removes the server record and unsubscribes the browser. Do this before clearing site storage.

The local Node process checks every two minutes even with the tab closed. Keep the host awake, online and running the server. It watches tracked settings for JUP and liquid pools, native stake delegation and authorities, or epoch changes for a hypothetical native watch. Target reminders use the day before the UTC date. A saved JUP cooldown reminder reflects the recorded time at save. It cannot know whether the request was later cancelled. No alert signals permission to withdraw. Recheck the position first.

The server stores the push subscription if enabled, a hashed browser identifier, product IDs, monitoring baselines, reminder times, and the native stake account when applicable in the Git-ignored .private directory. Subscription records expire after 30 days without syncing. Opening the app and editing watches both sync. Push uses an encrypted payload via the browser’s push provider. Lock screens may show product names and change descriptions. Use VAPID_SUBJECT for an operator contact URI. Web Push requires a secure context such as localhost and browser support. Failed delivery can leave an inbox entry. The app cannot guarantee delivery or detect every change between checks.

The automated tests use offline fixtures and a simulated encrypted push receiver. To check a real browser, use a hypothetical watch, opt into push, send the test alert and confirm the OS notification opens My watch. No wallet connection is needed.

## Try the Jupiter flow

1. Start on Explore. Search for JUP or paste the full mint below. An unsupported product stays unverified. For the demo, choose Try an example, then Editable example.
2. In Overview, open How to withdraw. Open Staking rewards to estimate one quarter with your own assumed rate. For example, 2% on 1,000 JUP gives 20 JUP before any change in price. Jupiter does not promise that rate.
3. In Contract, check mint, freeze and upgrade permissions. Open Replay change in the contract history to inspect the dated 30-day to 7-day change. Open the latest check to compare two finalized reads. On a fresh server, you can open the recorded no-change example while waiting for a second read.
4. In Exit planner, compare full withdrawal with 500 JUP out of 1,000. The example targets $200 in nine days. The required prices are $0.20 and $0.40 respectively. Review historical price moves, change the date and save a watch.
5. Reopen My watch. Historical replay compares the old and new waits against your saved deadline. Since saving checks current settings against the saved baseline. A saved plan never initiates an unstake.
6. From Explore, try Read a public escrow to verify the example again. Where are the tokens? traces the actual accounts. A recorded custody example is also available if the position has changed or the provider is unavailable.

JUP mint on Solana mainnet

```text
JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN
```

## Try the Marinade planner

Choose Marinade Liquid, enter an mSOL amount or select a scanned balance, then optionally enter a target and date. The delayed exit estimate uses the Q32 rate and delayed unstake fee in [Marinade’s main state account](https://docs.marinade.finance/developers/contract-addresses/). The [published withdrawal guide](https://docs.marinade.finance/marinade-protocol/protocol-overview/marinade-liquid/what-is-msol/) supplies the minimum and late-request cutoff. The claim ticket is authoritative. The app cannot inspect existing tickets.

[Solana epoch information](https://solana.com/docs/rpc/http/getepochinfo) and [recent performance samples](https://solana.com/docs/rpc/http/getrecentperformancesamples) estimate the next boundary. Within the final two estimated hours, the planner adds one more epoch. Slot times vary, and a cutoff estimate may change. The state decoder follows the Marinade Finance IDL included with @marinade.finance/marinade-ts-sdk 6.1.0 and the [mSOL conversion guide](https://docs.marinade.finance/marinade-protocol/protocol-overview/marinade-liquid/msol-token/).

### Replay the Marinade fee change

Open [Marinade Contract](http://localhost:5173/#/contract/msol) and choose Replay change. For an amount-specific comparison, enter 10 mSOL in Exit planner first. The fee rose from 0.10% to 0.20% on February 4, 2026. The app shows the old and new cost at the same conversion rate. [Transaction evidence and decoder notes](docs/evidence.md#marinade-liquid-fee-replay)

Save a Marinade watch to compare withdrawal fees, pause state, reward fee setting, configuration and pause authorities, mint and freeze authorities, upgrade authority and deployment slot. Two distinct, complete readings are required for a comparison. A conversion-rate change appears separately from a contract change.

## Try JitoSOL and native SOL

1. Open [JitoSOL](http://localhost:5173/#/exit-planner/jitosol), enter an amount and compare the delayed withdrawal estimate with recent prices. The app reads the SPL pool ratio, staking withdrawal fee and last update epoch. It withholds the conversion estimate when the pool epoch cannot be confirmed. [Jito withdrawal guide](https://www.jito.network/docs/jitosol/get-started/unstaking-jitosol-flow/unstaking-overview/)
2. Open [native SOL](http://localhost:5173/#/exit-planner/sol). Scan a wallet or paste a stake account address to inspect authorities, delegation and lockups. A hypothetical example assumes a delegated stake without a lockup. The next epoch is a checkpoint. The wallet must confirm inactivity before withdrawal. A native watch requires a public stake account for authority and delegation monitoring. [Solana stake account guide](https://solana.com/docs/references/staking/stake-accounts)

### Replay the two rule changes

Open Overview without a product selected for all four historical replays. You can also open Replay change on a product’s Overview, Contract, Exit planner or saved watch.

- [JitoSOL delivery replay](http://localhost:5173/#/contract/jitosol/replay) compares direct receipt with the ten-hour hold introduced on January 31, 2025 for stake account deposits. Move the slider from immediate claim to ten hours to see the fee fall to zero. Existing JitoSOL does not incur a new exit delay. [Jito evidence](docs/evidence.md#jitosol-stake-deposit-replay)
- [Native SOL cooldown replay](http://localhost:5173/#/contract/sol/replay) compares the network limits of 25% and 9% at one epoch boundary. Switch from actual demand in epoch 1113 to a clearly labeled hypothetical 20% demand example. [Solana evidence](docs/evidence.md#native-sol-network-cooldown-replay)

Both examples default to 10 units. Enter your own amount in the planner or open the replay from a saved watch. The controls affect only the illustration. They leave your plan, watch and wallet untouched.

## How CoinGecko API is used

Address inspection uses the [platform and contract endpoint](https://docs.coingecko.com/reference/coins-contract-address) with an exact Solana mint match. [Token price requests](https://docs.coingecko.com/reference/simple-token-price) batch the displayed wallet mints. Prices older than 15 minutes are withheld. Self-reported metadata and listed market data have separate labels.

Data provided by [CoinGecko](https://www.coingecko.com/en/coins/jupiter). The server checks `coins/jupiter-exchange-solana` against the JUP symbol and Solana mint before using market data. The `simple/price` response includes the original USD quote timestamp. The app uses it for position value, illustrative rewards, exit targets and the price contribution to a saved stake.

The service batches USD quotes for `jupiter-exchange-solana`, `msol`, `jito-staked-sol` and `solana`. Each product has daily market history. The service pauses on rate limits. For mSOL, the server verifies the Solana mint returned by CoinGecko ID `msol`. It retrieves timestamped `msol` and `solana` USD prices to show the market value of mSOL separately from the SOL expected after the delayed exit fee.

The 90-day `market_chart` request supplies UTC daily prices. For a seven-day wait, each scenario compares two samples seven days apart. The planner applies each return to the selected units at the displayed price. Overlapping windows show past outcomes and do not predict future prices. USD figures exclude execution costs, slippage and future rewards. The withdrawal returns JUP.

[GeckoTerminal](https://www.geckoterminal.com/) supplies holder distribution and a sample of JUP/SOL and JUP/USDC pools. Reported accounts can include custodians, pools and exchanges. Reserves cannot guarantee execution at the displayed price.

![Personal exit estimate for a hypothetical Marinade plan](docs/screens/planner.png)

## How Solana is used

The wallet scan checks Jupiter escrow and the [standard associated token accounts](https://solana.com/docs/tokens/basics/create-token-account) for JUP, mSOL and JitoSOL. A wallet JUP balance does not count as a Jupiter stake. The scan excludes nonstandard token accounts, DeFi deposits, existing tickets and unrelated products.

Native SOL discovery uses [getProgramAccounts](https://solana.com/docs/rpc/http/getprogramaccounts) with the 200-byte stake account layout and a withdrawal-authority filter at offset 44. Up to 50 results are shown. The default public provider restricts this method, so this query goes to Solana's public mainnet RPC. Set `SOLANA_STAKE_RPC_URL` to override it. A custom `SOLANA_RPC_URL` is used for all reads unless a separate stake endpoint is set. Direct stake account lookups use the regular RPC and remain available when discovery is restricted.

The server uses finalized [getMultipleAccounts](https://solana.com/docs/rpc/http/getmultipleaccounts) reads. It checks account owners, Anchor account types, the paired locker and governor, the SPL mint and the staking program's upgrade metadata. A public wallet lookup derives the escrow and checks its owner, locker, token account, mint, authority and balances. The public example is unrelated to the viewer. Reading it gives no control over the account.

The archived [November 2025 transaction](https://explorer.solana.com/tx/KuEiXFs5NDKQX7oHovKB7yWhDZXnyK77BJwEcwkQm6PH25w1TG4t3cW17JWFCAn76RRqhKRYodpVouLq9dceyji) records the change from 2,592,000 to 604,800 seconds. The server decodes the saved event at startup. [Jupiter](https://vote.jup.ag/) supplies the user-facing withdrawal steps and published terms. The replay uses a new request and makes no assumption about requests pending at the time of the change.

See [the evidence and account map](docs/evidence.md). To check the captures offline, run `python3 docs/verify.py` with Python 3.9 or newer. The app and Node tests do not require Python.

![Historical replays for all four products](docs/screens/history.png)

## Coverage and privacy

- The app checks sources on load, on return and every two minutes while visible. The local server caches settings for 60 seconds, quotes for 90 seconds, history for 30 minutes and metadata for one day. Refresh can return the same reading. A comparison requires a later slot. Background alerts require separate opt-in.
- Monitoring compares standard and minimum durations, voting multiplier, activation threshold, mint, freeze and upgrade authorities, and deployment slot. It can miss changes between reads, unmonitored fields and new announcements. This is not a security audit.
- Public position lookup sends the public address to the configured RPC after you request a check. Saving a watch stores one plan per product, its baseline and any selected public address in this browser. That address can be checked again on return. Remove deletes the watch. Shared reports exclude personal addresses. Amounts and goals are opt-in.
- A full cooldown uses the recorded escrow end time when present. An active partial request can have separate claim dates that this build cannot verify. A simulated partial exit is illustrative. Confirm all claims on Jupiter. Dates use UTC.
- When a source fails, inspect Sources for timestamps. A dated reference quote or series can appear with a warning. A missing chain read cannot yield a no-change result. Try a dedicated provider after repeated rate limits.
- All four products have dated historical replays. Native SOL uses a feature activation, protocol code and archived stake history. Jupiter, Marinade and JitoSOL use executed transactions. The app contains no AI dependency.
- The custody diagram, cooldown timeline, historical comparison and market bars respect reduced motion. Fonts and icons are local. Wallet discovery uses the locally bundled @wallet-standard/app 1.1.1 registry. See the Inter, Newsreader, Source Sans 3, Wallet Standard and Lucide license files in `public/assets`.

## Project map

| Path | Purpose |
| --- | --- |
| `public/insights.js` and `lib/portfolio.js` | Personal verdicts, impact, wallet values and fee break-even |
| `public/alerts.js`, `public/notify-sw.js` and `lib/alerts.js` | Opt-in background monitoring, inbox and Web Push |
| `public/studio.css`, `public/interactions.js`, `public/d3motion-core.js` | Responsive interface, keyboard controls and spring animations |
| `server.js` | Local web server, static files and read-only API |
| `lib/discovery.js`, `lib/stake.js`, `public/wallet.js` | Solana wallet scanning, connection lifecycle and Marinade reads |
| `lib/solana.js` | Account decoding, position checks and historical event |
| `lib/markets.js`, `lib/network.js` | Market validation, server-only credentials, caching and RPC |
| `public/app.js`, `public/model.js` | Screens, local watch, planner and comparison logic |
| `public/product.js`, `public/reference.js` | Product registry, source links and dated fallback data |
| `lib/replays.js`, `public/replay-data.js` | JitoSOL and native SOL historical checks and browser data |
| `tests/`, `docs/` | Offline tests, captured responses, verification script and screenshots |
