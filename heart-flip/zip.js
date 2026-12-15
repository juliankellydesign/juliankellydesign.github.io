// ZIP32 writer. Deflate locally when available, falling back to stored entries.
(() => {
  'use strict';
  const encoder = new TextEncoder();
  const table = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let i = 0; i < 8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
    return n;
  });
  function crc32(bytes) {
    let n = 0xffffffff;
    for (const b of bytes) n = (n >>> 8) ^ table[(n ^ b) & 255];
    return (n ^ 0xffffffff) >>> 0;
  }

  function pack(files) {
    if (files.length >= 0xffff) throw new RangeError('Too many files for ZIP32');
    const names = new Set();
    let localSize = 0, directorySize = 0;
    const entries = files.map(({ name, bytes, deflated }) => {
      if (typeof name !== 'string' || /[\\\0]|(^|\/)\.\.?(\/|$)|^\w:/.test(name) ||
          name.split('/').includes('') || names.has(name)) throw new Error('Invalid or duplicate ZIP filename');
      names.add(name);
      const path = encoder.encode(name);
      if (path.length > 0xffff) throw new RangeError('Filename too long');
      if (typeof bytes === 'string') bytes = encoder.encode(bytes);
      if (!(bytes instanceof Uint8Array)) throw new TypeError('Expected a string or Uint8Array');
      const offset = localSize;
      const payload=deflated||bytes;
      localSize += 30 + path.length + payload.length;
      directorySize += 46 + path.length;
      return { path, offset, payload, method:deflated?8:0, size:bytes.length, crc:crc32(bytes) };
    });
    const size = localSize + directorySize + 22;
    if (size >= 0xffffffff) throw new RangeError('Archive too large for ZIP32');
    const out = new Uint8Array(size);
    const view = new DataView(out.buffer);
    const u16 = (at, n) => view.setUint16(at, n, true);
    const u32 = (at, n) => view.setUint32(at, n, true);
    let dir = localSize;
    for (const { path, offset, payload, method, size, crc } of entries) {
      u32(offset, 0x04034b50);
      u16(offset + 4, 20);
      u16(offset + 6, 0x0800); // UTF-8
      u16(offset + 8, method);
      u16(offset + 12, 33); // Stable DOS date, 1980-01-01
      u32(offset + 14, crc);
      u32(offset + 18, payload.length);
      u32(offset + 22, size);
      u16(offset + 26, path.length);
      out.set(path, offset + 30);
      out.set(payload, offset + 30 + path.length);

      u32(dir, 0x02014b50);
      u16(dir + 4, 20);
      out.copyWithin(dir + 6, offset + 4, offset + 30);
      u32(dir + 42, offset);
      out.set(path, dir + 46);
      dir += 46 + path.length;
    }
    u32(dir, 0x06054b50);
    u16(dir + 8, entries.length);
    u16(dir + 10, entries.length);
    u32(dir + 12, directorySize);
    u32(dir + 16, localSize);
    return out;
  }

  function files(animation) {
    return [
      { name: 'manifest.json', bytes: '{"version":"1","animations":[{"id":"animation"}]}' },
      { name: 'animations/animation.json', bytes: typeof animation === 'string' ? animation : JSON.stringify(animation) },
    ];
  }
  function lottie(animation){return pack(files(animation))}
  async function compact(animation){
    const items=files(animation);
    try{
      const stream=new Blob([items[1].bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
      items[1].deflated=new Uint8Array(await new Response(stream).arrayBuffer());
    }catch{ /* Older browser. The stored ZIP format is lossless as well. */ }
    return pack(items);
  }
  window.ZipKit = Object.freeze({ pack, lottie, compact });
})();
