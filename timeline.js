// 工作区和离线验收复用影片本身的时间表，不另抄报错/点火时刻。
import fs from 'node:fs';
import vm from 'node:vm';
const context=vm.createContext({});context.window=context;
for(const file of ['util','story'])vm.runInContext(fs.readFileSync(new URL(`./js/${file}.js`,import.meta.url),'utf8'),context);
const {T}=context.G;
export const DUR=T.end;
const starts=[['唤醒',0],['选模',T.ptOpen],['越界',T.drag0],['权限与输入',T.permOpen],['检索',T.search0],['捷径',T.aside],['生成',T.code0],['运行',T.run0],['Windows 报错',T.error],['四战',T.stageIn],['字母变换',T.sweep],['邮件',T.mailHit],['回到房间',T.pullOut0],['爆燃',T.ignition]];
export const SHOTS=starts.map(([id,t0],i)=>({id,t0,t1:starts[i+1]?.[1]??DUR}));
export const HOLDS=[[T.error+.5,T.stageIn],[T.mailHit+1,T.mailHoldEnd]];
export const DROPS=[T.overMax,T.error,T.ignition];
