// Pass to addInitScript before navigation on the optional QA-compatible variant.
export function requestQA55(){
 const c=globalThis.document?.getElementById?.('world')
 if(typeof c?.__p0Frames55==='function')throw Error('QA history must be requested before meter installation')
 globalThis.__WS_QA_HISTORY55=true
}
// Call once after boot and at least two ordinary callbacks. Only then run an existing reader.
export function requireContinuous55(){
 const c=document.getElementById('world')
 if(c?.__p0HistoryMode55!=='continuous'||typeof c.__p0Frames55!=='function')throw Error('Expected explicit continuous QA history')
 const rows=c.__p0Frames55()
 if(!rows.length||!Number.isSafeInteger(rows.at(-1).serial))throw Error('QA history not primed')
 return rows.at(-1).serial
}
