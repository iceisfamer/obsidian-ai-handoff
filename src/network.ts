import * as timers from 'node:timers';
export async function withNetworkTimeout<T>(operation:PromiseLike<T>,milliseconds=60000):Promise<T> {
  let timer:ReturnType<typeof timers.setTimeout>|undefined;
  try {
    return await Promise.race([Promise.resolve(operation),new Promise<never>((_resolve,reject)=>{timer=timers.setTimeout(()=>reject(new Error('网络请求超时，请检查连接后重试。')),milliseconds);})]);
  } finally {timers.clearTimeout(timer);}
}
