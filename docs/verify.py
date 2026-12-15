"""Read-only evidence check. Run with Python 3.9+ from the extracted folder."""
import base64
import datetime as dt
import hashlib
import json
import struct
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data"
PROGRAM = "voTpe3tHQ7AjQHMapgSue2HJFAh2cGsdokqN3XqmVSj"
LOCKER = "CVMdMd79no569tjc5Sq7kzz8isbfCcFyBS5TLGsrZ5dN"
MINT = "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN"
GOVERNOR = "EZjEbaSd1KrTUKHNGhyHj42PxnoK742aGaNNqb9Rcpgu"
GOV_PROGRAM = "GovaE4iu227srtG2s3tZzB4RmWBzw8sTwrCLZz7kN7rY"
ESCROW = "12yBumovNmrA2w84BDP2SPeHgMymjNTCExv8EYCEBtVD"
COIN = "jupiter-exchange-solana"

def read(name):
    return json.loads((DATA / (name + ".json")).read_text())

def utc(seconds):
    return dt.datetime.fromtimestamp(seconds, dt.timezone.utc).isoformat()

def key(address):
    n = 0
    for c in address:
        n = n * 58 + "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz".index(c)
    return n.to_bytes(32, "big")

def tag(name):
    return hashlib.sha256(name.encode()).digest()[:8]

def check(ok, message):
    if not ok:
        raise ValueError(message)

def account(entry, owner, kind):
    check(entry["owner"] == owner, "Unexpected program owner")
    data = base64.b64decode(entry["data"][0])
    check(data[:8] == tag("account:" + kind), "Wrong account type")
    return data

# The event carries a public key followed by old and new Borsh LockerParams.
tx = read("change")["result"]
logs = tx["meta"]["logMessages"]
check(tx["meta"]["err"] is None and "Program " + PROGRAM + " success" in logs, "Change failed")
check("Program log: Instruction: SetLockerParams" in logs, "Missing instruction")
events = [base64.b64decode(s[14:]) for s in logs if s.startswith("Program data: ")]
event, = [v for v in events if v[:8] == tag("event:LockerSetParamsEvent")]
check(event[8:40] == key(LOCKER), "Wrong locker in event")
old, new = [struct.unpack_from("<BQQQ", event, i) for i in (40, 65)]
check((old[2], new[2]) == (2592000, 604800), "Change differs from report")
print("Change", utc(tx["blockTime"]), "slot", tx["slot"], old[2]//86400, "to", new[2]//86400, "days")
first = read("accounts")["result"]
second = read("recheck")["result"]
_, governor, program, mint = first["value"]
check(account(governor, GOV_PROGRAM, "Governor")[49:81] == key(LOCKER), "Governor mismatch")
check(program["executable"] and mint["owner"] == "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "Program or mint mismatch")
check(base64.b64decode(mint["data"][0])[44:46] == bytes([6, 1]), "Mint decimals or initialization")
for snapshot, timefile in [(first, "firstTime"), (second, "blocktime")]:
    locker = account(snapshot["value"][0], PROGRAM, "Locker")
    check(locker[41:73] == key(MINT) and locker[89:121] == key(GOVERNOR), "Locker mismatch")
    check(struct.unpack_from("<BQQQ", locker, 121) == new, "Parameters differ")
    print("Locker", utc(read(timefile)["result"]), "slot", snapshot["context"]["slot"], new[2], "seconds")
sample = read("sample3")["result"]
message = sample["transaction"]["message"]
addresses = message["accountKeys"]
ix, = [i for i in message["instructions"] if addresses[i["programIdIndex"]] == PROGRAM]
pool, escrow, owner = [addresses[n] for n in ix["accounts"]]
check(pool == LOCKER and escrow == ESCROW and sample["meta"]["err"] is None, "Example mismatch")
data = account(second["value"][1], PROGRAM, "Escrow")
check(data[8:40] == key(pool) and data[40:72] == key(owner), "Escrow mismatch")
amount, start, end = struct.unpack_from("<Qqq", data, 105)
check(amount > 0 and data[161] == 0 and struct.unpack_from("<Q", data, 162)[0] == 0, "Check full vs partial status")
check(start == sample["blockTime"] and end-start == new[2], "Time mismatch")
print("Sample cooldown at snapshot", utc(start), "to", utc(end))
identity = read("identity")
check(identity["id"] == COIN and identity["solana"] == MINT, "CoinGecko mapping mismatch")
quote = read("cg")[COIN]
value = 1000 * quote["usd"]
week = read("week")
check(week[-1][0] - week[0][0] == 604800000, "Wrong interval")
move = week[-1][1] / week[0][1] - 1
print("CoinGecko", utc(quote["last_updated_at"]), "USD per JUP", quote["usd"])
print(f"Example only, 1000 JUP at snapshot ${value:.2f}. Prior week {move:.2%}. Repeating that move would give ${value*(1+move):.2f}.")
