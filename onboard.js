import canonicalize from 'canonicalize'
import { privateKeyToAccount } from 'viem/accounts'
import { toBytes } from 'viem'
import { Buffer } from 'buffer'
import { readFileSync, existsSync } from 'fs'

/**
 * Load the first valid account line from akun.txt
 * Format per line (CSV or pipe):
 *   ethAddress,ethPrivateKey,recoveryPhrase,fid,username(optional)
 * Empty lines and lines starting with # are ignored.
 */
function loadFirstPrivateKey(path = 'akun.txt') {
  if (!existsSync(path)) {
    throw new Error('akun.txt not found. Please create it with lines like: ethAddress,ethPrivateKey,recoveryPhrase,fid');
  }
  const raw = readFileSync(path, 'utf8');
  const lines = raw.split('\n')
    .map(l => l.trim())
    .filter(l => l.length > 0 && !l.startsWith('#'));

  if (lines.length === 0) {
    throw new Error('akun.txt is empty or only comments.');
  }

  const sep = lines[0].includes('|') ? '|' : ',';
  const parts = lines[0].split(sep).map(s => s.trim());
  const pk = parts[1] || ''; // second column is privateKey

  if (!pk) {
    throw new Error('Private key (column 2) missing in first line of akun.txt');
  }

  return pk.startsWith('0x') ? pk : ('0x' + pk);
}

const PRIV = loadFirstPrivateKey(); // custody private key from akun.txt
const account = privateKeyToAccount(PRIV);

function buildAuthBody() {
  const timestamp = Date.now();
  const expiresAt = timestamp + 1000 * 60 * 60 * 24; // 24 jam
  const payload = {
    authRequest: {
      method: 'generateToken',
      params: { timestamp, expiresAt }
    }
  };
  return { payload, canon: canonicalize(payload.authRequest) };
}

function bearer(sigHex) {
  return 'eip191:' + Buffer.from(toBytes(sigHex)).toString('base64');
}

const { payload, canon } = buildAuthBody();
const sig = await account.signMessage({ message: canon });
const authz = bearer(sig);

const res = await fetch('https://client.farcaster.xyz/v2/onboarding-state', {
  method: 'PUT',
  headers: {
    Authorization: `Bearer ${authz}`,
    'Content-Type': 'application/json; charset=utf-8',
  },
  body: JSON.stringify(payload),
});
console.log('status:', res.status);
console.log(await res.json());
