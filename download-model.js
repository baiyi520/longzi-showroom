// Keep completed parts when a mobile connection stalls; retry only the failed part.
export async function downloadModel(manifest, {onProgress=()=>{}, fetchImpl=fetch, timeoutMs=20000, baseURL='./assets/mobile-parts-v1/'}={}) {
  const results=new Array(manifest.parts.length);
  let next=0, completed=0, stopped=false;
  async function worker() {
    while(!stopped && next<manifest.parts.length) {
      const index=next++, part=manifest.parts[index];
      for(let attempt=0;attempt<3;attempt++) {
        const controller=new AbortController();
        const timer=setTimeout(()=>controller.abort(),timeoutMs);
        try {
          const response=await fetchImpl(baseURL+part.file+(attempt?'?retry='+Date.now():''),{signal:controller.signal});
          if(!response.ok)throw new Error('HTTP '+response.status);
          const data=await response.arrayBuffer();
          if(data.byteLength!==part.bytes)throw new Error('下载内容不完整');
          results[index]=new Uint8Array(data);completed+=data.byteLength;
          if(!stopped)onProgress(completed,manifest.bytes,false);
          break;
        } catch(error) {
          if(attempt===2){stopped=true;throw new Error('GitHub 下载连接中断，请切换 Wi-Fi/移动网络后重试。')}
          if(stopped)return;onProgress(completed,manifest.bytes,true);
        } finally {clearTimeout(timer)}
      }
    }
  }
  await Promise.all([worker(),worker()]);
  const joined=new Uint8Array(manifest.bytes);let offset=0;
  for(const part of results){joined.set(part,offset);offset+=part.length}
  return joined.buffer;
}
