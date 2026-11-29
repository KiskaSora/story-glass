const SGFiles = (() => {
    const directory = 'user/images/story_glass/';
    const maxImage = 4 * 1024 * 1024;
    const maxArchive = 32 * 1024 * 1024;
    const pathPattern = /^\/?user\/images\/story_glass\/([a-f0-9]{64})\.webp$/;

    function reference(value) {
        const match = typeof value?.path === 'string' && pathPattern.exec(value.path);
        if (!match || match[1] !== value.hash) return null;
        return { path: '/' + directory + match[1] + '.webp', hash: match[1], format: 'webp' };
    }

    async function hash(bytes) {
        if (globalThis.crypto?.subtle) {
            const result = await crypto.subtle.digest('SHA-256', bytes);
            return Array.from(new Uint8Array(result), byte => byte.toString(16).padStart(2, '0')).join('');
        }
        // Web Crypto is restricted on plain HTTP network addresses.
        const k = [
            0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
            0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
            0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
            0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
            0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
            0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
            0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
            0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2,
        ];
        const h = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
        const padded = new Uint8Array(Math.ceil((bytes.length + 9) / 64) * 64);
        padded.set(bytes);
        padded[bytes.length] = 128;
        const data = new DataView(padded.buffer);
        data.setUint32(padded.length - 4, bytes.length * 8);
        const w = new Uint32Array(64);
        const rotate = (x, n) => x >>> n | x << (32 - n);
        for (let offset = 0; offset < padded.length; offset += 64) {
            for (let i = 0; i < 16; i++) w[i] = data.getUint32(offset + 4 * i);
            for (let i = 16; i < 64; i++) {
                const x = w[i - 15], y = w[i - 2];
                w[i] = w[i - 16] + (rotate(x, 7) ^ rotate(x, 18) ^ x >>> 3)
                    + w[i - 7] + (rotate(y, 17) ^ rotate(y, 19) ^ y >>> 10);
            }
            let [a,b,c,d,e,f,g,z] = h;
            for (let i = 0; i < 64; i++) {
                const t1 = (z + (rotate(e,6) ^ rotate(e,11) ^ rotate(e,25))
                    + ((e & f) ^ (~e & g)) + k[i] + w[i]) | 0;
                const t2 = ((rotate(a,2) ^ rotate(a,13) ^ rotate(a,22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
                [a,b,c,d,e,f,g,z] = [(t1+t2)|0,a,b,c,(d+t1)|0,e,f,g];
            }
            for (const [i, value] of [a,b,c,d,e,f,g,z].entries()) h[i] += value;
        }
        return Array.from(h, word => word.toString(16).padStart(8, '0')).join('');
    }

    function isWebp(bytes) {
        return bytes.length >= 16 && String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF'
            && String.fromCharCode(...bytes.subarray(8, 12)) === 'WEBP';
    }

    function imageStore(host, context) {
        const uploads = new Map();
        const prepared = new Map();

        async function load(ref, missing = false) {
            const response = await host.fetch(ref.path, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
            if (missing && response.status === 404) return null;
            if (!response.ok) throw new Error('Не удалось прочитать файл аватарки (' + response.status + ').');
            const bytes = new Uint8Array(await response.arrayBuffer());
            if (bytes.length > maxImage || !isWebp(bytes) || await hash(bytes) !== ref.hash) {
                throw new Error('Контрольная сумма файла аватарки не совпала.');
            }
            return bytes;
        }

        function upload(bytes, digest) {
            if (uploads.has(digest)) return uploads.get(digest);
            const task = (async () => {
                const ref = reference({ path: directory + digest + '.webp', hash: digest });
                if (await load(ref, true)) return ref;
                const payload = await new Promise((resolve, reject) => {
                    const reader = new host.FileReader();
                    reader.onload = () => resolve(String(reader.result).split(',')[1]);
                    reader.onerror = () => reject(new Error('Не удалось прочитать WebP.'));
                    reader.readAsDataURL(new host.Blob([bytes], { type: 'image/webp' }));
                });
                const response = await host.fetch('/api/images/upload', {
                    method: 'POST', headers: context().getRequestHeaders(),
                    body: JSON.stringify({ image: payload, format: 'webp', ch_name: 'story_glass', filename: digest }),
                    signal: AbortSignal.timeout(15000),
                });
                if (!response.ok) throw new Error('SillyTavern не сохранил аватарку (' + response.status + ').');
                const result = await response.json();
                if (!reference({ ...ref, path: result.path })) throw new Error('SillyTavern вернул неожиданный путь аватарки.');
                await load(ref);
                return ref;
            })();
            uploads.set(digest, task);
            task.finally(() => uploads.delete(digest)).catch(() => {});
            return task;
        }

        async function optimize(blob) {
            if (!blob.size || blob.size > 20 * 1024 * 1024) throw new Error('Размер изображения должен быть от 1 байта до 20 МБ.');
            const original = new Uint8Array(await blob.arrayBuffer());
            const sourceHash = await hash(original);
            let pending = prepared.get(sourceHash);
            if (!pending) {
                pending = (async () => {
                    const url = host.URL.createObjectURL(blob);
                    try {
                        const image = new host.Image();
                        image.src = url;
                        await image.decode();
                        if (!image.naturalWidth || !image.naturalHeight) throw new Error('Изображение без размеров.');
                        // Existing optimized avatars keep their original pixels and bytes.
                        if (isWebp(original) && original.length <= 256 * 1024 && image.naturalWidth <= 256 && image.naturalHeight <= 256) {
                            return { bytes: original, digest: sourceHash };
                        }
                        const canvas = host.document.createElement('canvas');
                        const size = Math.min(256, image.naturalWidth, image.naturalHeight);
                        canvas.width = canvas.height = size;
                        const side = Math.min(image.naturalWidth, image.naturalHeight);
                        canvas.getContext('2d').drawImage(image, (image.naturalWidth-side)/2, (image.naturalHeight-side)/2, side, side, 0, 0, size, size);
                        const encoded = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .84));
                        if (encoded?.type !== 'image/webp') throw new Error('Браузер не поддерживает сохранение WebP.');
                        const bytes = new Uint8Array(await encoded.arrayBuffer());
                        return { bytes, digest: await hash(bytes) };
                    } finally {
                        host.URL.revokeObjectURL(url);
                    }
                })();
                prepared.set(sourceHash, pending);
                if (prepared.size > 32) prepared.delete(prepared.keys().next().value);
                pending.catch(() => { if (prepared.get(sourceHash) === pending) prepared.delete(sourceHash); });
            }
            const { bytes, digest } = await pending;
            return upload(bytes, digest);
        }

        async function convert(profile, archive = null) {
            const next = structuredClone(profile);
            const checked = new Map();
            for (const person of next.profiles) {
                if (person.avatar) {
                    const [header, payload] = person.avatar.split(',');
                    const bytes = Uint8Array.from(host.atob(payload), c => c.charCodeAt(0));
                    person.avatarFile = await optimize(new host.Blob([bytes], { type: header.slice(5).split(';')[0] }));
                } else if (person.avatarFile && !checked.has(person.avatarFile.hash)) {
                    const ref = person.avatarFile;
                    if (archive) {
                        const bytes = archive.get('images/' + ref.hash + '.webp');
                        if (!bytes || bytes.length > maxImage || !isWebp(bytes) || await hash(bytes) !== ref.hash) {
                            throw new Error('В ZIP отсутствует аватарка или не совпала её контрольная сумма.');
                        }
                        await upload(bytes, ref.hash);
                    } else {
                        await load(ref);
                    }
                    checked.set(ref.hash, ref);
                }
                delete person.avatar;
            }
            return next;
        }

        async function list() {
            const response = await host.fetch('/api/images/list', {
                method: 'POST', headers: context().getRequestHeaders(),
                body: JSON.stringify({ folder: 'story_glass' }),
                signal: AbortSignal.timeout(15000),
            });
            if (!response.ok) throw new Error('Не удалось получить список файлов Story Glass.');
            const names = await response.json();
            if (!Array.isArray(names)) throw new Error('SillyTavern вернул неожиданный список файлов.');
            return names.map(name => {
                const match = typeof name === 'string' && /^([a-f0-9]{64})\.webp$/.exec(name);
                return match ? reference({ path: directory + name, hash: match[1] }) : null;
            }).filter(Boolean);
        }

        async function restore(ref, bytes) {
            if (!reference(ref) || !bytes || bytes.length > maxImage || !isWebp(bytes) || await hash(bytes) !== ref.hash) {
                throw new Error('Резервная копия содержит повреждённый файл.');
            }
            return upload(bytes, ref.hash);
        }

        async function remove(ref) {
            if (!reference(ref)) throw new Error('Недопустимый путь файла.');
            const response = await host.fetch('/api/images/delete', {
                method: 'POST', headers: context().getRequestHeaders(),
                body: JSON.stringify({ path: ref.path.slice(1) }),
                signal: AbortSignal.timeout(15000),
            });
            if (!response.ok && response.status !== 404) throw new Error('Не удалось удалить файл ' + ref.hash + '.');
        }

        async function size(ref) {
            try {
                const response = await host.fetch(ref.path, { method: 'HEAD', signal: AbortSignal.timeout(6000) });
                const header = response.headers.get('content-length');
                return response.ok && header !== null && /^\d+$/.test(header) ? Number(header) : null;
            } catch {
                return null;
            }
        }

        return { load, optimize, convert, list, restore, remove, size };
    }

    function crc32(bytes) {
        let crc = -1;
        for (const byte of bytes) {
            crc ^= byte;
            for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
        }
        return (crc ^ -1) >>> 0;
    }

    // ZIP Store keeps already-compressed WebP files portable without a bundled dependency.
    function zip(entries) {
        const encoder = new TextEncoder();
        const chunks = [], directory = [];
        let offset = 0, directorySize = 0;
        for (const [key, bytes] of entries) {
            if (offset + bytes.length > maxArchive) throw new Error('ZIP превышает 32 МБ.');
            const name = encoder.encode(key), crc = crc32(bytes);
            const local = new Uint8Array(30 + name.length), central = new Uint8Array(46 + name.length);
            const l = new DataView(local.buffer), c = new DataView(central.buffer);
            l.setUint32(0, 0x04034b50, true);
            l.setUint16(4, 20, true);
            l.setUint16(12, 33, true);
            l.setUint32(14, crc, true);
            l.setUint32(18, bytes.length, true);
            l.setUint32(22, bytes.length, true);
            l.setUint16(26, name.length, true);
            local.set(name, 30);
            c.setUint32(0, 0x02014b50, true);
            c.setUint16(4, 20, true);
            central.set(local.subarray(4, 28), 6);
            c.setUint32(42, offset, true);
            central.set(name, 46);
            chunks.push(local, bytes);
            directory.push(central);
            offset += local.length + bytes.length;
            directorySize += central.length;
        }
        const end = new DataView(new ArrayBuffer(22));
        end.setUint32(0, 0x06054b50, true);
        end.setUint16(8, entries.size, true);
        end.setUint16(10, entries.size, true);
        end.setUint32(12, directorySize, true);
        end.setUint32(16, offset, true);
        if (offset + directorySize + 22 > maxArchive) throw new Error('ZIP превышает 32 МБ.');
        return new Blob([...chunks, ...directory, end.buffer], { type: 'application/zip' });
    }

    function unzip(buffer) {
        if (buffer.byteLength < 22 || buffer.byteLength > maxArchive) throw new Error('Недопустимый размер ZIP.');
        const bytes = new Uint8Array(buffer), data = new DataView(buffer);
        const short = at => data.getUint16(at, true), long = at => data.getUint32(at, true);
        const end = bytes.length - 22;
        const count = short(end + 10), directory = long(end + 16);
        if (long(end) !== 0x06054b50 || !count || count > 4001 || directory + long(end + 12) !== end
            || short(end + 4) || short(end + 6) || short(end + 8) !== count || short(end + 20)) {
            throw new Error('Ожидается ZIP, созданный Story Glass.');
        }
        const result = new Map(), decoder = new TextDecoder();
        let offset = 0;
        while (offset < directory) {
            if (offset + 30 > directory || long(offset) !== 0x04034b50 || short(offset + 6) || short(offset + 8)) {
                throw new Error('Неподдерживаемый способ упаковки ZIP.');
            }
            const size = long(offset + 18), from = offset + 30;
            const nameEnd = from + short(offset + 26);
            const payload = nameEnd + short(offset + 28);
            const to = payload + size;
            const name = decoder.decode(bytes.subarray(from, nameEnd));
            if (to > directory || size !== long(offset + 22) || result.has(name)
                || !(/^images\/[a-f0-9]{64}\.webp$/.test(name) || name === 'profile.json')) {
                throw new Error('Недопустимый файл в ZIP.');
            }
            const file = bytes.subarray(payload, to);
            if (crc32(file) !== long(offset + 14)) throw new Error('Повреждённый файл в ZIP.');
            result.set(name, file);
            offset = to;
        }
        if (result.size !== count || !result.has('profile.json')) throw new Error('В ZIP отсутствует профиль.');
        return result;
    }

    return { reference, imageStore, hash, zip, unzip, maxArchive };
})();
export { SGFiles };
