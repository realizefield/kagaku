/* 【解説】四国めたん（VOICEVOX）の音声に合わせてポップのスライドを切り替える。
   データ：window.KOE = { パネルID: [ {ic, t, d, say, a, point} ... ] }
   a（mp3）が読めないときは、ブラウザの読み上げで代わりに話す。 */
(function(){
  var cur=null; // いま再生中のプレーヤー
  var audio=new Audio(); audio.preload='auto';
  function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
  function speakFallback(text,done){
    if(!('speechSynthesis' in window)){setTimeout(done,1500);return;}
    var ss=speechSynthesis; if(ss.speaking||ss.pending) ss.cancel();
    setTimeout(function(){
      var u=new SpeechSynthesisUtterance(text);u.lang='ja-JP';
      var v=ss.getVoices().filter(function(x){return /^ja/i.test(x.lang);})[0]; if(v)u.voice=v;
      u.onend=done; u.onerror=done; window.__koeU=u; ss.resume(); ss.speak(u);
    },120);
  }
  function Player(box){
    var id=box.getAttribute('data-koe'), slides=(window.KOE||{})[id]||[];
    if(!slides.length) return;
    var i=0, playing=false, token=0;
    var head=el('div','koe-head'); head.appendChild(el('span','koe-tag','【解説】'));
    head.appendChild(el('span','koe-who','四国めたんが説明します。聞きながらスライドを見よう'));
    var playBtn=el('button','koe-play','▶ 聞く'); head.appendChild(playBtn);
    var stage=el('div','koe-stage'), card=el('div','koe-card'); stage.appendChild(card);
    var ctrl=el('div','koe-ctrl'), prev=el('button','', '⏮'), next=el('button','','⏭'), dots=el('div','koe-dots');
    ctrl.appendChild(prev); ctrl.appendChild(dots); ctrl.appendChild(next);
    var sub=el('div','koe-sub',''), credit=el('div','koe-credit','音声：VOICEVOX 四国めたん');
    box.appendChild(head); box.appendChild(stage); box.appendChild(ctrl); box.appendChild(sub); box.appendChild(credit);
    slides.forEach(function(s,k){var d=el('span','koe-dot');d.title=(k+1)+'';d.onclick=function(){go(k,playing);};dots.appendChild(d);});
    function show(k){
      var s=slides[k]; card.className='koe-card'+(s.point?' point':''); void card.offsetWidth; card.classList.add('pop');
      card.innerHTML=(s.ic?'<div class="koe-ic">'+s.ic+'</div>':'')+(s.t?'<div class="koe-t">'+s.t+'</div>':'')+(s.d?'<div class="koe-d">'+s.d+'</div>':'');
      sub.textContent=s.say||'';
      [].forEach.call(dots.children,function(d,j){d.className='koe-dot'+(j===k?' on':j<k?' done':'');});
      if(window.renderMathInElement){try{renderMathInElement(card,{delimiters:[{left:'\\(',right:'\\)',display:false}],throwOnError:false});}catch(e){}}
    }
    function stopAll(){token++;audio.pause();if(window.speechSynthesis)speechSynthesis.cancel();}
    function setPlaying(p){playing=p;playBtn.textContent=p?'⏸ 一時停止':(i>=slides.length-1&&!p&&box.dataset.done?'↺ もう一度聞く':'▶ 聞く');}
    function go(k,autoplay){
      stopAll(); i=Math.max(0,Math.min(slides.length-1,k)); show(i);
      if(autoplay) speakCur(); else setPlaying(false);
    }
    function speakCur(){
      if(cur&&cur!==api) cur.pause(); cur=api;
      var my=++token, s=slides[i]; setPlaying(true);
      var done=function(){ if(my!==token) return; if(i<slides.length-1){ setTimeout(function(){ if(my!==token)return; i++; show(i); speakCur(); },350);} else { box.dataset.done='1'; setPlaying(false);} };
      if(s.a){
        audio.onended=done;
        audio.onerror=function(){ if(my!==token)return; speakFallback(s.say||'',done); };
        audio.src=s.a; audio.currentTime=0;
        var pr=audio.play(); if(pr&&pr.catch) pr.catch(function(){ if(my!==token)return; speakFallback(s.say||'',done); });
      } else speakFallback(s.say||'',done);
    }
    var api={pause:function(){stopAll();setPlaying(false);}};
    playBtn.onclick=function(){
      if(playing){api.pause();return;}
      if(box.dataset.done&&i>=slides.length-1){box.dataset.done='';i=0;show(0);}
      speakCur();
    };
    prev.onclick=function(){go(i-1,playing);}; next.onclick=function(){go(i+1,playing);};
    show(0);
  }
  function init(){ [].forEach.call(document.querySelectorAll('.koe[data-koe]'),function(b){ if(!b.dataset.ready){b.dataset.ready='1';Player(b);} }); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
