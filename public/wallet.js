// Only the Wallet Standard connection, account change and disconnect features are used.
export function walletSession(registry, onReset) {
  let active = null,
    generation = 0,
    off
  const supported = (a) => a?.chains?.includes('solana:mainnet')
  function list() {
    return registry
      .get()
      .filter(
        (w) =>
          supported(w) &&
          typeof w.features?.['standard:connect']?.connect === 'function' &&
          typeof w.features?.['standard:events']?.on === 'function',
      )
  }
  function clear(reason) {
    const old = active
    active = null
    generation++
    off?.()
    off = null
    if (old) onReset(old.address, reason)
  }
  registry.on('unregister', (...items) => {
    if (active && items.includes(active.wallet)) clear('Wallet unavailable.')
  })
  async function connect(wallet) {
    if (!list().includes(wallet) || active) throw Error('unavailable')
    const token = ++generation
    const result = await wallet.features['standard:connect'].connect()
    if (token !== generation || !list().includes(wallet)) return null
    const accounts = result.accounts.filter(supported)
    if (!accounts.length) throw Error('network')
    const address = accounts[0].address
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) throw Error('address')
    off = wallet.features['standard:events'].on('change', (event) => {
      if (token !== generation) return
      if (
        (event.accounts && event.accounts.filter(supported)[0]?.address !== address) ||
        (event.chains && !event.chains.includes('solana:mainnet'))
      )
        clear('Wallet account changed. Connect again to scan the new account.')
    })
    active = { wallet, address }
    return address
  }
  async function disconnect() {
    const wallet = active?.wallet
    clear('Disconnected from Stake Brief.')
    try {
      await wallet?.features?.['standard:disconnect']?.disconnect()
    } catch {}
  }
  return {
    list,
    connect,
    disconnect,
    cancel() {
      if (!active) generation++
    },
    get address() {
      return active?.address
    },
  }
}
