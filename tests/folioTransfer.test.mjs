import assert from 'node:assert/strict';
import { test } from 'node:test';

test('the new Folio tab can read the bundle once in sequential chunks', async () => {
  let handler, destination;
  globalThis.chrome = {
    runtime: { id: 'a'.repeat(32), onMessageExternal: {addListener: fn => {handler = fn;}} },
    tabs: { create: async ({url}) => {destination = url; return {id: 2};} }
  };
  try {
    const { sendToFolio } = await import('../src/background/folioTransfer.js');
    const chunkSize = 512 * 1024;
    const bytes = new Uint8Array(chunkSize + 4);
    bytes.set([1, 2, 3, 4], chunkSize);
    const delivery = sendToFolio(new Blob([bytes]));
    const token = new URLSearchParams(new URL(destination).hash.slice(1)).get('transfer');
    const sender = {url: destination, frameId: 0, tab: {id: 2}};
    const request = (action, offset, from = sender) => new Promise(resolve => {
      assert.equal(handler({type: 'pesumate:folio', token, action, offset}, from, resolve), true);
    });
    assert.equal((await request('info', undefined, {...sender, tab: {id: 5}})).ok, false);
    assert.equal((await request('info')).size, bytes.length);
    assert.equal((await request('read', chunkSize)).ok, false);
    assert.equal(Buffer.from((await request('read', 0)).data, 'base64').length, chunkSize);
    assert.equal((await request('done')).ok, false);
    assert.deepEqual([...Buffer.from((await request('read', chunkSize)).data, 'base64')], [1, 2, 3, 4]);
    assert.equal((await request('done')).ok, true);
    assert.equal(await delivery, true);
    assert.equal((await request('info')).ok, false);

    const fallback = sendToFolio(new Blob([bytes]));
    const nextToken = new URLSearchParams(new URL(destination).hash.slice(1)).get('transfer');
    const nextSender = { ...sender, url: destination };
    const nextRequest = action => new Promise(resolve =>
      handler({type: 'pesumate:folio', token: nextToken, action}, nextSender, resolve));
    await nextRequest('info');
    await nextRequest('failed');
    assert.equal(await fallback, false);
  } finally { delete globalThis.chrome; }
});
