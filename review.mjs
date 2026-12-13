// 使用现有有声剪辑器，仅监听本机；不启动导出。
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {Module} from 'node:module';
import {existsSync} from 'node:fs';
const root = path.dirname(fileURLToPath(import.meta.url));
for (const dir of [
  path.resolve(root, '../spotlight/bin'),
  path.resolve(root, '../meritocracy_film/tools/ffmpeg'),
  path.resolve(root, '../空心claude版/tools/bin'),
]) {
  if (existsSync(path.join(dir, 'ffmpeg.exe'))) {
    process.env.PATH = dir + path.delimiter + process.env.PATH;
    break;
  }
}
for (const nm of [
  path.resolve(root, '../spotlight/node_modules'),
  path.join(os.homedir(), 'AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules'),
]) {
  if (existsSync(path.join(nm, 'playwright-core'))) {
    process.env.NODE_PATH = [nm, process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
    Module._initPaths();
    break;
  }
}
const {createEditorServer} = await import(pathToFileURL(path.join(os.homedir(),'.claude/skills/motion-showreel/scripts/editor.mjs')).href);
const {server,close}=await createEditorServer(root,{size:'1920x1080',fps:30,audio:'audio/final.wav',quality:{workers:2,subframes:1,dpr:1,crf:15}});
await new Promise(resolve=>server.close(resolve));
server.listen(43819,'127.0.0.1',()=>console.log('有声工作区：http://127.0.0.1:43819/editor'));
for (const sig of ['SIGINT','SIGTERM']) process.once(sig,()=>close().then(()=>process.exit(0)));
