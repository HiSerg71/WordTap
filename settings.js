const toggle = document.querySelector('#enabled');
const language = document.querySelector('#target');
const quick = document.querySelector('#quick');
quick.onchange = () => chrome.storage.local.set({quick:quick.checked});
chrome.storage.local.get({enabled:true,target:'ru',quick:true}).then(settings => {
  quick.checked = settings.quick;
  toggle.checked = settings.enabled;
  language.value = settings.target;
});
toggle.onchange = () => chrome.storage.local.set({enabled:toggle.checked});
language.onchange = () => chrome.storage.local.set({target:language.value});
