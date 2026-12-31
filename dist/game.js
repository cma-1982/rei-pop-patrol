// START stays disabled until the game is ready, and says why if it cannot run.
const start=document.getElementById('start'),label=document.getElementById('startLabel'),error=document.getElementById('startError');
import('./mission-game.js').then(()=>{start.disabled=false;label.textContent='START'}).catch(cause=>{
 console.error(cause);label.textContent='起動できません';error.hidden=false;
 error.textContent=/webgl/i.test(String(cause?.message))?'3D表示（WebGL）を使えません。ブラウザの設定でハードウェアアクセラレーションを有効にするか、別のブラウザで開いてください。':'読み込みに失敗しました。通信を確認して、ページを再読み込みしてください。';
});
