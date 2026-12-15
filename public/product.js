export const addrs = {
  mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
  program: 'voTpe3tHQ7AjQHMapgSue2HJFAh2cGsdokqN3XqmVSj',
  locker: 'CVMdMd79no569tjc5Sq7kzz8isbfCcFyBS5TLGsrZ5dN',
  escrow: '12yBumovNmrA2w84BDP2SPeHgMymjNTCExv8EYCEBtVD',
  holder: '3pdEwpxXvAhUY9BBQwDzE4KbXoNMorCKWaP3tQEXaAir',
  wallet: 'n617imvxB2iawQ9We4MzkvjehhmsGYU9NKnLLP5MWm1',
  upgrade: 'CvQZZ23qYDWF2RUpxYJ8y9K4skmuvYEEjH7fK58jtipQ',
  data: '6XnsKDi1W6VnNc7Jh9AvnK8WJ1S6MzTsKRtB6e48tVGv',
  governor: 'EZjEbaSd1KrTUKHNGhyHj42PxnoK742aGaNNqb9Rcpgu',
}
export const urls = {
  jup: 'https://vote.jup.ag/',
  cg: 'https://www.coingecko.com/en/coins/jupiter',
  faq: 'https://discuss.jup.ag/t/jup-dao-faq-june-2025-edition/38967',
  tx: 'https://explorer.solana.com/tx/KuEiXFs5NDKQX7oHovKB7yWhDZXnyK77BJwEcwkQm6PH25w1TG4t3cW17JWFCAn76RRqhKRYodpVouLq9dceyji',
  sample:
    'https://explorer.solana.com/tx/2AUQR6uAqdQxfWzG5gJqiqjZYE7KSVbAtZsvP18ZwVYftY71ATk7AVUrZypkDwm8zdocvZpo4KTS7dhK1kc2Q51j',
  post: 'https://x.com/JupiterExchange/status/1993139909704786178',
}

// Finalized escrow and SPL account read, with the slot time from getBlockTime.
export const archival = {
  ...Object.fromEntries(
    ['owner', 'escrow', 'holder'].map((k, i) => [k, addrs[['wallet', 'escrow', 'holder'][i]]]),
  ),
  held: 755.420185,
  qty: 755.420185,
  partial: 0,
  start: 1797228068000,
  end: 1797832868000,
  locked: false,
  frozen: false,
  slot: 481334795,
  at: 1797235208000,
}

export const marinade = {
  mint: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So',
  state: '8szGkuLTAux9XMgZ2vtY39jVSowEcpBfFfD8hXSEqdGC',
  program: 'MarBmsSgKXdrN1egZf5sqe1TMai9K1rChYNDJgjq7aD',
  cg: 'https://www.coingecko.com/en/coins/marinade-staked-sol',
  docs: 'https://docs.marinade.finance/marinade-protocol/protocol-overview/marinade-liquid/what-is-msol/',
}

export const stakeProducts = {
  msol: {
    ...marinade,
    name: 'Marinade Liquid',
    unit: 'mSOL',
    id: 'msol',
    period: '~1 epoch',
    desc: 'Liquid staking',
    icon: 'Waves',
    programData: '4PQH9YmfuKrVyZaibkLYpJZPv2FPaybhq2GAuBcWMSBf',
  },
  jitosol: {
    name: 'JitoSOL',
    unit: 'JitoSOL',
    desc: 'Liquid staking',
    icon: 'Layers',
    period: 'Up to 1 epoch',
    id: 'jito-staked-sol',
    mint: 'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn',
    program: 'SPoo1Ku8WFXoNDMHPsrGSTSG1Y47rzgn41SLUNakuHy',
    state: 'Jito4APyf642JPZPx3hGc6WWJ8zPKtRbRs4P815Awbb',
    programData: 'EmiU8AQkB2sswTxVB6aCmsAJftoowZGGDXuytm6X65R3',
    cg: 'https://www.coingecko.com/en/coins/jito-staked-sol',
    docs: 'https://www.jito.network/docs/jitosol/get-started/unstaking-jitosol-flow/unstaking-overview/',
  },
  sol: {
    name: 'Native SOL',
    unit: 'SOL',
    icon: 'Landmark',
    period: 'Variable',
    desc: 'Validator delegation',
    id: 'solana',
    program: 'Stake11111111111111111111111111111111111111',
    cg: 'https://www.coingecko.com/en/coins/solana',
    docs: 'https://solana.com/docs/references/staking/stake-accounts',
  },
}
