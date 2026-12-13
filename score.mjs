import fs from 'node:fs';
import vm from 'node:vm';

const scene = vm.createContext({});
scene.window = scene;
for (const file of ['util.js', 'story.js', 'audio.js']) {
  vm.runInContext(fs.readFileSync(new URL(`./js/${file}`, import.meta.url), 'utf8'), scene, { filename: file });
}
const wav = await scene.G.Audio.render();
const dir = new URL('./audio/', import.meta.url);
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(new URL('final.wav', dir), Buffer.from(wav));
console.log(`生成 ${scene.G.DUR} 秒 48 kHz 双声道混音：audio/final.wav`);
