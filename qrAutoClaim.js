import { readFileSync, existsSync } from 'fs';

const API_URL = 'https://qrcoin.fun/api/airdrop/claim';
const API_KEY = '7928227064ff5fbd952120a972e3887d0dc88e9186a21e8c2ced7aa68068fd1c';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function claimAirdrop(account) {
  try {
    const payload = {
      fid: parseInt(account.fid),
      address: account.ethAddress,
      hasNotifications: true,
      username: account.username
    };

    console.log(`   Making claim request...`);
    
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'accept': '*/*',
        'accept-language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
        'content-type': 'application/json',
        'origin': 'https://qrcoin.fun',
        'referer': 'https://qrcoin.fun/',
        'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36',
        'x-api-key': API_KEY
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    
    if (response.ok && data.success) {
      return {
        success: true,
        txHash: data.tx_hash,
        message: data.message
      };
    } else {
      return {
        success: false,
        error: data.message || data.error || 'Unknown error'
      };
    }
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}


function parseAkunLine(line) {
  const sep = line.includes('|') ? '|' : ',';
  const parts = line.split(sep).map(s => s.trim());
  const [ethAddress = '', ethPrivateKey = '', recoveryPhrase = '', fid = '', username = ''] = parts;
  return { ethAddress, ethPrivateKey, recoveryPhrase, fid, username };
}

function loadAccountsFromTxt(path = 'akun.txt') {
  if (!existsSync(path)) return [];
  const raw = readFileSync(path, 'utf8');
  const lines = raw.split('
').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  return lines.map(parseAkunLine).filter(e => e.ethAddress && e.fid && e.username);
}


main().catch(console.error);