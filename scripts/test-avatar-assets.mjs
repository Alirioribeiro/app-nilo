import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
const base = 'src/assets/images/avatar';
const image = readFileSync(`${base}/idle.webp`);
assert.equal(image.toString('ascii', 0, 4), 'RIFF');
assert.equal(image.toString('ascii', 8, 12), 'WEBP');
assert.equal(image.toString('ascii', 12, 16), 'VP8X');
assert.ok(image[20] & 0x10, 'O WebP precisa de canal alfa');
assert.equal(image.readUIntLE(24, 3) + 1, 512);
assert.equal(image.readUIntLE(27, 3) + 1, 512);
assert.ok(image.length >= 60000 && image.length <= 102400, 'WebP deve ficar entre 60 e 100 KB');
const config = 'src/data/avatarAssets.ts';
const text = readFileSync(config, 'utf8');
for (const match of text.matchAll(/from ['"]([^'"]+\.(?:webp|png))['"]/g)) assert.ok(existsSync(resolve(dirname(config), match[1])), `Asset ausente: ${match[1]}`);
for (const file of readdirSync('src/components').filter(f => f.endsWith('.tsx'))) assert.ok(!readFileSync(`src/components/${file}`, 'utf8').includes('MascotAvatarSVG'), `SVG antigo em ${file}`);
assert.ok(!existsSync('src/components/MascotAvatarSVG.tsx'));
const entry = readFileSync('src/index.css', 'utf8');
for (const name of ['interaction','avatar']) {
  const file = './nilo-ui/' + name + '.css';
  assert.ok(entry.includes('@import "' + file + '";'), 'CSS modular não conectado: ' + file);
  assert.match(readFileSync(resolve('src',file),'utf8'), /prefers-reduced-motion: reduce/);
}
console.log('Avatar: WebP 512px com alfa, tamanho, imports, remoção SVG e CSS de movimento reduzido verificados.');
