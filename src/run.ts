import { parseArgs } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';

import { initGdocsClient } from './write-to-gdocs.ts';
import { transcribeMicrophone } from './transcribe.ts';
import { fixup } from './fixup.ts';

const { positionals: argv, values } = parseArgs({ allowPositionals: true, options: { tab: { type: 'string' } } });
if (argv.length !== 1) {
  console.error('usage: node src/run.ts docid [--tab "tab name"]');
  process.exit(1);
}
const [docId] = argv;

await checkBalance();

const write = await initGdocsClient(docId, values.tab);

let writing: Promise<void> | null = null;
let queue = '';

let backup = fs.createWriteStream(`backup ${(new Date).toISOString().replace('T', ' ').replace(/:/g, '-').slice(0, 19)}.txt`, { flags:'a' });

transcribeMicrophone(async (text: string) => {
  backup.write(text);
  queue += text;
  // avoid simultaneous writes because they can race
  if (!writing) {
    while (queue !== '') {
      try {
        let orig = queue;
        queue = fixup(queue);
        // fixups can make nonempty into empty
        if (queue !== '') {
          if (orig === queue) {
            console.log(`${JSON.stringify(queue)}`);
          } else {
            console.log(`${JSON.stringify(orig)} -> ${JSON.stringify(queue)}`);
          }
          let start = Date.now();
          writing = write(queue);
          queue = '';
          await writing;
          let diff = Date.now() - start;
          if (diff > 5000) {
            console.log(`!! long docs post: ${Math.floor(diff/1000)} seconds`);
          }
        }
      } finally {
        writing = null;
      }
    }
  }
});

async function checkBalance() {
  let keyFile = path.join(import.meta.dirname, '../SONIOX_BALANCE_KEY.txt');
  if (!fs.existsSync(keyFile)) {
    console.error(`\x1b[33mWarning: SONIOX_BALANCE_KEY.txt not found, so we can't check your Soniox balance. Create an organization API key with the "Balance and spend" permission (see https://docs.soniox.com/console/organization-api#overview) and save it in SONIOX_BALANCE_KEY.txt.\x1b[0m`);
    return;
  }
  let key = fs.readFileSync(keyFile, 'utf8').trim();
  let res = await fetch('https://api.soniox.com/v1/organization/balance', {
    headers: { Authorization: `Bearer ${key}` },
  });
  if (!res.ok) {
    loudWarning(`Could not check Soniox balance: HTTP ${res.status} ${await res.text()}`);
    return;
  }
  let body: any = await res.json();
  if (body.invoice_billing_enabled) return;
  let balance = Number(body.available_balance_usd);
  if (typeof body.available_balance_usd !== 'string' || Number.isNaN(balance)) {
    throw new Error(`unexpected balance response: ${JSON.stringify(body)}`);
  }
  if (balance < 10) {
    loudWarning(`Soniox balance is only $${balance.toFixed(2)}! Top up at https://console.soniox.com/ before you run out.`);
  }
}

function loudWarning(msg: string) {
  let bar = '!'.repeat(msg.length + 8);
  console.error(`\x1b[1;37;41m\n${bar}\n!!! ${msg} !!!\n${bar}\x1b[0m\n`);
}
