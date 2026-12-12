chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || message?.type !== 'translate') return;
  const {text, target} = message;
  if (typeof text !== 'string' || !text.trim() || text.length > 1000 ||
      !['ru','uk','en','pl','de','es','fr'].includes(target)) return;
  const query = new URLSearchParams({client:'gtx', sl:'auto', tl:target, dt:'t', q:text});
  fetch('https://translate.googleapis.com/translate_a/single?' + query, {
    credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer',
    signal: AbortSignal.timeout(9000)
  }).then(async response => {
    if (!response.ok) throw Error();
    const data = await response.json();
    const result = data[0].map(part => part?.[0] || '').join('').trim();
    if (!result) throw Error();
    reply({result});
  }).catch(() => reply({error:true}));
  return true;
});
