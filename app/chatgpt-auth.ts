import { AsyncLocalStorage } from "node:async_hooks";
export const identity = new AsyncLocalStorage<{userId:string} | null>();
export async function getChatGPTUser(){ return identity.getStore() ?? null }
