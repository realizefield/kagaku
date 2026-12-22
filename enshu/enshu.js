/* 演習ページ：空欄をタップ → その空欄の4択 ／ 赤シートで自己採点
   設定は window.ENSHU = {blank, bar, sticky, hide:[], show:[], extra:[], sect, key} */
(function(){
  var C = window.ENSHU || {};
  var blanks = [].slice.call(document.querySelectorAll(C.blank || '.drop-zone'));
  blanks.forEach(function(b){ if(!b.getAttribute('data-ans') && b.getAttribute('data-ans-set')) b.setAttribute('data-ans', b.getAttribute('data-ans-set')); });
  blanks = blanks.filter(function(b){ return b.getAttribute('data-ans'); });
  if(!blanks.length) return;
  var KEY = 'enshu_mode';
  var mode = localStorage.getItem(KEY) === 'rs' ? 'rs' : 'q';
  var pop = null, popFor = null;

  (C.hide||[]).forEach(function(s){ [].forEach.call(document.querySelectorAll(s), function(e){ e.style.display='none'; }); });
  (C.show||[]).forEach(function(s){ [].forEach.call(document.querySelectorAll(s), function(e){ e.style.display=''; }); });

  function kind(s){
    if(/^[①-⑳]+$/.test(s)) return 'c';
    if(/^[+\-−]?[0-9.]+$/.test(s)) return 'n';
    if(/[A-Za-z₀-₉⁰-⁹⁺⁻]/.test(s)) return 'f';
    if(/^[ァ-ヶー・]+$/.test(s)) return 'k';
    return 'j';
  }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  var allAns = []; blanks.forEach(function(b){ var a=b.getAttribute('data-ans'); if(allAns.indexOf(a)<0) allAns.push(a); });
  var extra = (C.extra||[]).filter(function(w){ return w && allAns.indexOf(w)<0; });

  function near(a){ /* 数の答え：近い数を作る */
    var v=parseFloat(a.replace('−','-')), o=[], d=[1,2,3,-1,-2,-3,10,-10];
    if(!isFinite(v)) return o;
    d.forEach(function(x){ var y=v+x; if(y>=0||/^[+\-−]/.test(a)) o.push(String(y)); });
    return o;
  }
  function choicesFor(b){
    var ans = b.getAttribute('data-ans'), k = kind(ans);
    if(/^[①-⑳]+$/.test(ans)){  /* 番号を選ぶ問題：同じ個数の別の組み合わせ */
      var CN='①②③④⑤⑥⑦⑧⑨⑩', mx=Math.max(5, Math.max.apply(null, ans.split('').map(function(c){ return CN.indexOf(c)+1; })));
      var o=[], guard=0;
      while(o.length<3 && guard++<200){
        var pick=shuffle(CN.slice(0,mx).split('')).slice(0,ans.length).sort(function(a,c){ return CN.indexOf(a)-CN.indexOf(c); }).join('');
        if(pick!==ans && o.indexOf(pick)<0) o.push(pick);
      }
      return shuffle(o.concat([ans]));
    }
    var ng = [ans], g = b.getAttribute('data-group');
    if(g) blanks.forEach(function(x){ if(x.getAttribute('data-group')===g) ng.push(x.getAttribute('data-ans')); });
    var sec = b.closest(C.sect || '.section-box, table, .fill-block') || document;
    var secAns = []; blanks.forEach(function(x){ if(sec.contains(x)) secAns.push(x.getAttribute('data-ans')); });
    var tiers = [
      secAns.filter(function(w){ return kind(w)===k; }),
      allAns.filter(function(w){ return kind(w)===k; }),
      extra.filter(function(w){ return kind(w)===k; }),
      k==='n' ? near(ans) : [],
      allAns.concat(extra).filter(function(w){ return kind(w)!=='c'; })
    ];
    var out = [];
    tiers.forEach(function(t){
      t = shuffle(t.filter(function(w){ return ng.indexOf(w)<0 && out.indexOf(w)<0; }));
      t.sort(function(a,b2){ return Math.abs(a.length-ans.length) - Math.abs(b2.length-ans.length); });
      t.forEach(function(w){ if(out.length<3 && out.indexOf(w)<0) out.push(w); });
    });
    return shuffle(out.concat([ans]));
  }

  /* 上の帯 */
  var bar = document.createElement('div');
  bar.className = 'es-bar' + (C.sticky ? ' es-sticky' : '');
  bar.innerHTML =
    '<div class="es-modes"><button class="es-mode q" data-m="q">📝 4択で解く</button><button class="es-mode r" data-m="rs">🟥 赤シートで覚える</button></div>' +
    '<div class="es-info"><span class="es-score"></span><span class="es-acts"></span></div>' +
    '<div class="es-help"></div><div class="es-done"></div>';
  var at = document.querySelector(C.bar || '.sticky-header');
  if(C.barAfter) at.parentNode.insertBefore(bar, at.nextSibling); else at.insertBefore(bar, at.firstChild);
  var scoreEl = bar.querySelector('.es-score'), actsEl = bar.querySelector('.es-acts'),
      helpEl = bar.querySelector('.es-help'), doneEl = bar.querySelector('.es-done');
  [].forEach.call(bar.querySelectorAll('.es-mode'), function(btn){
    btn.onclick = function(){ setMode(btn.getAttribute('data-m')); };
  });

  function base(b){
    b.classList.remove('correct','wrong','filled','hint','selected','es-q','es-ok','es-ng','es-open','es-rs','es-peek','es-maru','es-batsu');
    b.classList.add('es-b');
  }
  function visible(){ return blanks.filter(function(b){ return b.offsetParent !== null; }); }

  function setMode(m){
    mode = m; localStorage.setItem(KEY, m); closePop();
    [].forEach.call(bar.querySelectorAll('.es-mode'), function(x){ x.classList.toggle('on', x.getAttribute('data-m')===m); });
    blanks.forEach(function(b){
      base(b); b._miss = 0; b._done = false; b._mark = '';
      if(m==='q'){ b.textContent = '？'; b.classList.add('es-q'); }
      else { b.textContent = b.getAttribute('data-ans'); b.classList.add('es-rs'); }
    });
    if(m==='q'){
      helpEl.textContent = '空欄をタップすると、その空欄の答えの候補が4つ出ます。正しいものを選びましょう。';
      actsEl.innerHTML = '<button class="es-act" data-a="reset">↺ もう一度挑戦</button>';
    } else {
      helpEl.textContent = '赤い空欄の答えを思い出してからタップ。答えが見えたら「○ 覚えていた」か「× 間違えた」を選びます。';
      actsEl.innerHTML = '<button class="es-act" data-a="batsu">×だけもう一度</button><button class="es-act" data-a="reset">全部隠す</button><button class="es-act" data-a="open">全部見る</button>';
    }
    [].forEach.call(actsEl.querySelectorAll('.es-act'), function(x){ x.onclick = function(){ act(x.getAttribute('data-a')); }; });
    update();
  }
  function act(a){
    closePop();
    if(a==='reset') return setMode(mode);
    if(a==='open') blanks.forEach(function(b){ if(!b._mark) b.classList.add('es-peek'); });
    if(a==='batsu') blanks.forEach(function(b){ if(b._mark==='x'){ b._mark=''; b.classList.remove('es-batsu','es-peek'); } });
    update();
  }

  function update(){
    var v = visible(), n = v.length;
    if(mode==='q'){
      var ok = v.filter(function(b){ return b._done; }).length;
      var first = v.filter(function(b){ return b._done && !b._miss; }).length;
      scoreEl.innerHTML = '正解 <b>'+ok+'</b> / '+n+'　（1回目で正解 '+first+'）';
      if(n && ok===n){ doneEl.textContent = '🎉 全問正解！ 1回目で正解は '+first+' / '+n+' 問でした。'; doneEl.classList.add('show'); if(!bar._fired){ bar._fired=1; party(); } }
      else { doneEl.classList.remove('show'); bar._fired=0; }
    } else {
      var maru = v.filter(function(b){ return b._mark==='o'; }).length, batsu = v.filter(function(b){ return b._mark==='x'; }).length;
      scoreEl.innerHTML = '○ <b>'+maru+'</b> / '+n+'　× '+batsu;
      if(n && maru===n){ doneEl.textContent = '🎉 全部覚えました！ 次は「4択で解く」で確かめましょう。'; doneEl.classList.add('show'); }
      else doneEl.classList.remove('show');
    }
  }

  function party(){ try{ if(typeof startCnf==='function') startCnf(); else if(typeof launchConfetti==='function') launchConfetti(); }catch(e){} }

  function closePop(){ if(pop){ pop.remove(); pop=null; } if(popFor){ popFor.classList.remove('es-open'); popFor=null; } }
  function openPop(b, html, cls){
    closePop();
    pop = document.createElement('div'); pop.className = 'es-pop ' + (cls||''); pop.innerHTML = html;
    document.body.appendChild(pop); popFor = b; b.classList.add('es-open');
    var r = b.getBoundingClientRect(), w = pop.offsetWidth;
    var left = Math.max(6, Math.min(r.left + window.scrollX + r.width/2 - w/2, window.scrollX + document.documentElement.clientWidth - w - 6));
    var top = r.bottom + window.scrollY + 6;
    if(r.bottom + pop.offsetHeight + 10 > window.innerHeight && r.top > pop.offsetHeight + 10) top = r.top + window.scrollY - pop.offsetHeight - 6;
    pop.style.left = left+'px'; pop.style.top = top+'px';
    return pop;
  }
  function esc(s){ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;'); }

  function tapQ(b){
    if(b._done) return;
    var cs = choicesFor(b);
    var p = openPop(b, '<div class="es-ttl">正しいものをタップ</div>' + cs.map(function(c){ return '<button class="es-c">'+esc(c)+'</button>'; }).join(''));
    [].forEach.call(p.querySelectorAll('.es-c'), function(btn, i){
      btn.onclick = function(ev){
        ev.stopPropagation();
        if(btn.classList.contains('ng')) return;
        if(cs[i] === b.getAttribute('data-ans')){
          b._done = true; b.textContent = cs[i]; b.classList.remove('es-q'); b.classList.add('es-ok'); closePop(); update();
        } else {
          b._miss++; btn.classList.add('ng');
          b.classList.remove('es-ng'); void b.offsetWidth; b.classList.add('es-ng');
        }
      };
    });
  }
  function tapRS(b){
    b.classList.add('es-peek');
    var p = openPop(b, '<div class="es-ttl">答え：'+esc(b.getAttribute('data-ans'))+'</div><button class="es-c maru">○ 覚えていた</button><button class="es-c batsu">× 間違えた</button>', 'r');
    var bs = p.querySelectorAll('.es-c');
    bs[0].onclick = function(ev){ ev.stopPropagation(); b._mark='o'; b.classList.remove('es-batsu','es-peek'); b.classList.add('es-maru'); closePop(); update(); };
    bs[1].onclick = function(ev){ ev.stopPropagation(); b._mark='x'; b.classList.remove('es-maru','es-peek'); b.classList.add('es-batsu'); closePop(); update(); };
  }

  document.addEventListener('click', function(ev){
    var b = ev.target.closest && ev.target.closest('.es-b');
    if(b && blanks.indexOf(b) >= 0){
      ev.stopPropagation(); ev.preventDefault();
      bar.classList.add('es-used');
      if(popFor === b){ closePop(); return; }
      if(mode==='q') tapQ(b); else tapRS(b);
      return;
    }
    if(pop && !pop.contains(ev.target)) closePop();
  }, true);
  window.addEventListener('resize', closePop);
  /* タブ切りかえなどで見える空欄が変わったら数え直す */
  document.addEventListener('click', function(){ setTimeout(update, 50); });

  setMode(mode);
})();
