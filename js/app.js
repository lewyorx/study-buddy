(function(){
  var $ = function(s){ return document.querySelector(s); };
  var $$ = function(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function toast(msg){ var t=$('#toast'); t.textContent=msg; t.classList.add('show'); setTimeout(function(){t.classList.remove('show')},2600); }
  function todayStr(d){ d=d||new Date(); var y=d.getFullYear(), m=String(d.getMonth()+1).padStart(2,'0'), da=String(d.getDate()).padStart(2,'0'); return y+'-'+m+'-'+da; }
  function addDays(n){ var d=new Date(); d.setDate(d.getDate()+n); return todayStr(d); }
  function fmtDate(str){
    var parts=str.split('-'); var d=new Date(+parts[0], +parts[1]-1, +parts[2]);
    var today=todayStr(), tom=addDays(1);
    if(str===today) return 'Due today';
    if(str===tom) return 'Due tomorrow';
    return 'Due ' + d.toLocaleDateString(undefined,{weekday:'short', day:'numeric', month:'short'});
  }
  function bucket(str){
    var today=todayStr(), tom=addDays(1);
    if(str < today) return 'overdue';
    if(str===today) return 'today';
    if(str===tom) return 'tomorrow';
    return 'upcoming';
  }

  /* ---------- PLANNER ---------- */
  var tasks=[]; var idCounter=1;
  var SAVE_KEY='study-buddy-homework-v1';
  function saveTasks(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(tasks)); }catch(e){} }
  try{
    var saved=JSON.parse(localStorage.getItem(SAVE_KEY)||'[]');
    if(Array.isArray(saved)){
      tasks=saved.filter(function(t){ return t && typeof t.title==='string' && typeof t.due==='string'; });
      tasks.forEach(function(t){ if(typeof t.id==='number' && t.id>=idCounter) idCounter=t.id+1; });
    }
  }catch(e){ tasks=[]; }
  var selectedSubject='Maths'; var selectedWhen='today';

  $$('#subjectChips .chip').forEach(function(ch){
    ch.addEventListener('click', function(){
      $$('#subjectChips .chip').forEach(function(c){c.setAttribute('aria-pressed','false')});
      ch.setAttribute('aria-pressed','true'); selectedSubject=ch.getAttribute('data-subject');
    });
  });
  $$('#quickDue button').forEach(function(b){
    b.addEventListener('click', function(){
      $$('#quickDue button').forEach(function(x){x.classList.remove('active')});
      b.classList.add('active'); selectedWhen=b.getAttribute('data-when');
      $('#dateWrap').style.display = selectedWhen==='pick' ? 'block' : 'none';
      if(selectedWhen==='pick' && !$('#taskDate').value) $('#taskDate').value = addDays(2);
    });
  });

  function render(){
    saveTasks();
    var list=$('#taskList'); list.innerHTML='';
    var todo=tasks.filter(function(t){return !t.done}).length;
    var done=tasks.filter(function(t){return t.done}).length;
    $('#statTodo').textContent=todo; $('#statDone').textContent=done;
    var total=tasks.length;
    var pct = total? Math.round(done/total*100):0;
    $('#progressBar').style.width=pct+'%';
    $('#progressText').textContent = total===0 ? 'Add your first piece of homework to get started.' : (done===total ? 'All done — brilliant work! 🎉' : done+' of '+total+' finished ('+pct+'%). Keep going!');
    if(total===0){
      list.innerHTML='<div class="empty" style="margin-top:18px"><b>Nothing here yet</b>Add homework above and it will appear here, sorted by due date.</div>';
      return;
    }
    var groups=[
      {key:'overdue', label:'⚠️ Overdue', cls:'overdue'},
      {key:'today', label:'Due today', cls:''},
      {key:'tomorrow', label:'Due tomorrow', cls:''},
      {key:'upcoming', label:'Coming up', cls:''},
      {key:'done', label:'Finished ✓', cls:''}
    ];
    groups.forEach(function(g){
      var items = g.key==='done' ? tasks.filter(function(t){return t.done}) : tasks.filter(function(t){return !t.done && bucket(t.due)===g.key});
      items.sort(function(a,b){return a.due<b.due?-1:1});
      if(!items.length) return;
      var wrap=document.createElement('div'); wrap.className='group '+g.cls;
      wrap.innerHTML='<div class="group-head"><h3>'+g.label+'</h3><span class="count">'+items.length+'</span></div>';
      items.forEach(function(t){
        var row=document.createElement('div'); row.className='task'+(t.done?' done':'');
        var subjClass=t.subject.toLowerCase();
        row.innerHTML='<button class="check '+(t.done?'checked':'')+'" aria-label="Mark done">'+(t.done?'✓':'')+'</button>'+
          '<div class="task-main"><div class="task-title"></div><div class="meta"><span class="pill '+subjClass+'">'+t.subject+'</span><span class="pill due">'+fmtDate(t.due)+'</span></div></div>'+
          '<button class="del" aria-label="Delete homework">×</button>';
        row.querySelector('.task-title').textContent=t.title;
        row.querySelector('.check').addEventListener('click', function(){ t.done=!t.done; render(); if(t.done) toast('Nice work — one finished! 🎉'); });
        row.querySelector('.del').addEventListener('click', function(){ tasks=tasks.filter(function(x){return x.id!==t.id}); render(); });
        wrap.appendChild(row);
      });
      list.appendChild(wrap);
    });
  }

  $('#addForm').addEventListener('submit', function(e){
    e.preventDefault();
    var title=$('#taskTitle').value.trim();
    if(!title){ toast('Type what the homework is first'); return; }
    var due = selectedWhen==='today'? todayStr() : selectedWhen==='tomorrow'? addDays(1) : ($('#taskDate').value||todayStr());
    tasks.push({id:idCounter++, title:title, subject:selectedSubject, due:due, done:false});
    $('#taskTitle').value=''; render(); toast('Added — you’ve got this!');
    document.getElementById('taskList').scrollIntoView({behavior:'smooth', block:'nearest'});
  });
  render();

  /* ---------- TIMER ---------- */
  var totalSeconds=25*60, remaining=totalSeconds, timerId=null, running=false, studiedMinutes=0;
  try{ studiedMinutes=parseInt(localStorage.getItem('study-buddy-minutes-v1'),10)||0; }catch(e){}
  $('#statMinutes').textContent=studiedMinutes+' min';
  var CIRC=527.8;
  function drawTimer(){
    var m=Math.floor(remaining/60), s=remaining%60;
    $('#timeText').textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
    $('#ringFg').style.strokeDashoffset = String(CIRC * (1 - (totalSeconds? remaining/totalSeconds : 0)));
    $('#timeLabel').textContent = running ? 'Focusing…' : (remaining===totalSeconds ? 'Ready' : (remaining===0?'Done!':'Paused'));
    $('#timerToggle').textContent = running ? '⏸ Pause' : (remaining===0 ? '▶ Start again' : '▶ Start focusing');
  }
  function stopTimer(){ if(timerId){clearInterval(timerId); timerId=null;} running=false; }
  $('#timerToggle').addEventListener('click', function(){
    if(running){ stopTimer(); drawTimer(); return; }
    if(remaining===0){ remaining=totalSeconds; }
    running=true; drawTimer();
    timerId=setInterval(function(){
      remaining--;
      if(remaining<=0){ remaining=0; stopTimer(); var mins=Math.round(totalSeconds/60); studiedMinutes+=mins; try{ localStorage.setItem('study-buddy-minutes-v1', String(studiedMinutes)); }catch(e){} $('#statMinutes').textContent=studiedMinutes+' min'; toast('Time’s up — great focusing! You studied '+mins+' minutes ⏱️'); }
      drawTimer();
    },1000);
  });
  $('#timerReset').addEventListener('click', function(){ stopTimer(); remaining=totalSeconds; drawTimer(); });
  $$('#presets button').forEach(function(b){
    b.addEventListener('click', function(){
      $$('#presets button').forEach(function(x){x.classList.remove('active')}); b.classList.add('active');
      stopTimer(); totalSeconds=+b.getAttribute('data-mins')*60; remaining=totalSeconds; drawTimer();
    });
  });
  drawTimer();

  /* ---------- HELPER TABS ---------- */
  $$('#helperTabs button').forEach(function(b){
    b.addEventListener('click', function(){
      $$('#helperTabs button').forEach(function(x){x.classList.remove('active')}); b.classList.add('active');
      var tab=b.getAttribute('data-tab');
      $$('[data-panel]').forEach(function(p){ p.hidden = p.getAttribute('data-panel')!==tab; });
    });
  });

  /* ---------- MATHS HELPER ---------- */
  var mathState={a:null,b:null,op:null,answer:null,hintIdx:0,stepIdx:0,tried:false};
  function parseMath(raw){
    var s=(raw||'').replace(/,/g,'').trim().replace(/×/g,'x').replace(/÷/g,'/').replace(/−/g,'-');
    var m=s.match(/^(-?\d+(?:\.\d+)?)\s*([+\-x*\/])\s*(-?\d+(?:\.\d+)?)$/);
    if(!m) return null;
    var a=parseFloat(m[1]), op=m[2], b=parseFloat(m[3]);
    if(op==='*') op='x';
    var ans = op==='+'? a+b : op==='-'? a-b : op==='x'? a*b : (b!==0? a/b : null);
    if(ans===null) return null;
    return {a:a,b:b,op:op,answer:ans};
  }
  function mathHints(p){
    if(p.op==='+') return [
      'Line the numbers up by place value — ones under ones, tens under tens. Start adding from the ones column.',
      'Add the ones first: what is '+(p.a%10)+' + '+(p.b%10)+'? If it is 10 or more, you will need to carry a ten.',
      'Now add the tens (and hundreds if there are any) — and don’t forget anything you carried.'
    ];
    if(p.op==='-') return [
      'Start with the ones column. Is the top ones digit big enough to take away the bottom one?',
      'If the top number is too small, borrow a ten from the tens column — that makes the ones digit 10 bigger.',
      'Work left column by column, and check at the end by adding your answer to '+p.b+' — you should get back to '+p.a+'.'
    ];
    if(p.op==='x') return [
      'Break the bigger number apart. Try '+p.a+' × '+p.b+' as ('+Math.floor(p.a/10)*10+' × '+p.b+') + ('+(p.a%10)+' × '+p.b+') — or swap the numbers if that looks easier.',
      'Times tables help here: say the '+p.b+' times table out loud until you get close.',
      'Multiplication is repeated addition — '+p.a+' × '+p.b+' is '+p.b+' added to itself '+p.a+' times (for small numbers, draw groups or dots to see it).'
    ];
    return [
      'Division is the opposite of multiplication. Ask: “'+p.b+' times what makes '+p.a+'?”',
      'Say the '+p.b+' times table: '+p.b+', '+(p.b*2)+', '+(p.b*3)+', '+(p.b*4)+'… until you reach (or pass) '+p.a+'.',
      'You can also think of it as sharing: share '+p.a+' things equally into '+p.b+' groups — how many land in each group?'
    ];
  }
  function mathSteps(p){
    if(p.op==='x'){
      var tens=Math.floor(p.a/10)*10, ones=p.a%10;
      if(tens>0 && ones>0) return ['Step 1: '+tens+' × '+p.b+' = '+(tens*p.b), 'Step 2: '+ones+' × '+p.b+' = '+(ones*p.b), 'Step 3: Add them: '+(tens*p.b)+' + '+(ones*p.b)+' = '+p.answer];
      return ['Use the times table: count in '+p.b+'s, '+p.a+' times, and you land on '+p.answer+'.'];
    }
    if(p.op==='/') return ['We need '+p.b+' × ? = '+p.a+'.', 'Count in '+p.b+'s: keep going until you hit '+p.a+'.', 'You land on '+p.a+' after '+p.answer+' jumps — so '+p.a+' ÷ '+p.b+' = '+p.answer+'.'];
    if(p.op==='+') return ['Add the ones: '+(p.a%10)+' + '+(p.b%10)+' (carry if it passes 9).','Add the tens and hundreds in the same way, including anything carried.','Put it together: '+p.a+' + '+p.b+' = '+p.answer+'.'];
    return ['Take away the ones first (borrow a ten if you need to).','Then take away the tens and hundreds.','So '+p.a+' − '+p.b+' = '+p.answer+'. Check: '+p.answer+' + '+p.b+' = '+p.a+' ✓'];
  }
  function fmtNum(n){ return Math.round(n*100)/100; }
  $('#mathHintBtn').addEventListener('click', function(){
    var p=parseMath($('#mathInput').value);
    if(!p){ toast('Try a problem like 48 ÷ 6 or 17 × 4'); $('#mathHintBox').classList.add('show'); $('#mathHintText').textContent='Type it like this: a number, then + − × or ÷, then another number. Example: 136 + 289'; return; }
    mathState={a:p.a,b:p.b,op:p.op,answer:p.answer,hintIdx:0,stepIdx:0,tried:false};
    $('#mathHintText').textContent=mathHints(p)[0];
    $('#mathHintBox').classList.add('show'); $('#mathStepBox').classList.remove('show'); $('#mathResultBox').classList.remove('show');
    $('#mathStepBtn').disabled=false; $('#mathReveal').disabled=true; $('#mathTryWrap').style.display='none';
  });
  $('#mathStepBtn').addEventListener('click', function(){
    if(mathState.answer===null) return;
    var hints=mathHints(mathState), steps=mathSteps(mathState);
    if(mathState.hintIdx < hints.length-1){
      mathState.hintIdx++; $('#mathHintText').textContent=hints[mathState.hintIdx]; $('#mathHintBox').classList.add('show');
      if(mathState.hintIdx===hints.length-1){ $('#mathTryWrap').style.display='block'; }
      return;
    }
    if(mathState.stepIdx < steps.length){
      $('#mathStepText').textContent=steps.slice(0, mathState.stepIdx+1).join('  •  ');
      $('#mathStepBox').classList.add('show'); mathState.stepIdx++;
      $('#mathTryWrap').style.display='block';
      if(mathState.stepIdx>=steps.length) $('#mathStepBtn').textContent='That’s all the steps — now try it';
    }
  });
  $('#mathCheck').addEventListener('click', function(){
    if(mathState.answer===null){ toast('Get a hint for your problem first'); return; }
    var val=parseFloat(($('#mathTry').value||'').replace(',','.'));
    mathState.tried=true; $('#mathReveal').disabled=false;
    $('#mathResultBox').classList.add('show');
    if(!isNaN(val) && Math.abs(val-mathState.answer)<0.001){
      $('#mathResultText').innerHTML='<strong>🎉 You got it!</strong> '+mathState.a+' '+(mathState.op==='x'?'×':mathState.op==='/'?'÷':mathState.op)+' '+mathState.b+' = '+fmtNum(mathState.answer)+'. You worked that out yourself — that’s real learning.';
    } else if(isNaN(val)){
      $('#mathResultText').textContent='Type a number as your answer, then press Check again.';
    } else {
      $('#mathResultText').textContent='Not quite — and that’s okay, mistakes are how we learn. Look back at the steps above, try once more, and check again. You’re close.';
    }
  });
  $('#mathReveal').addEventListener('click', function(){
    if(!mathState.tried){ toast('Have a try first — then you can see the full answer'); return; }
    $('#mathResultBox').classList.add('show');
    $('#mathResultText').innerHTML='<strong>Full worked answer:</strong> '+mathSteps(mathState).join(' ')+' <strong>Answer: '+fmtNum(mathState.answer)+'</strong>. Now cover it up and try a similar one on your own.';
  });

  /* ---------- READING HELPER ---------- */
  var readingStep=0;
  var readingHints=[
    'Don’t look for the answer straight away. Read the text twice — first just to enjoy it, then slowly, looking for clue words that match the question.',
    'Find the important words in the question (names, feelings, places) and hunt for those same ideas in the text. The answer is usually hiding right next to them.',
    'Use this sentence starter: “I think… because in the text it says…” — pointing to words in the text makes your answer strong.'
  ];
  var readingSteps=[
    'Step 1: Underline (in your head) 2 or 3 words in the text that you think matter most.',
    'Step 2: Ask yourself — is this mostly about a person, a place, a problem, or a feeling? Pick one.',
    'Step 3: Put it in one short sentence in your own words below. Don’t copy the text — say it your way.'
  ];
  $('#readingHintBtn').addEventListener('click', function(){
    if(!$('#readingInput').value.trim()){ toast('Paste a sentence or paragraph first'); return; }
    readingStep=0; $('#readingHintText').textContent=readingHints[0]; $('#readingHintBox').classList.add('show'); $('#readingStepBtn').disabled=false; $('#readingResultBox').classList.remove('show');
  });
  $('#readingStepBtn').addEventListener('click', function(){
    if(readingStep < readingHints.length-1 && !$('#readingStepBox').classList.contains('show')){ /* move through hints first */ }
    if(readingStep < readingSteps.length){
      $('#readingStepText').childNodes[0].textContent=readingSteps.slice(0, readingStep+1).join(' ');
      // simpler: set first text node via innerHTML rebuild keeps controls; use a span approach:
      $('#readingStepBox').classList.add('show'); readingStep++;
    }
  });
  // Fix reading step text handling: prepend a dedicated paragraph
  (function(){ var box=$('#readingStepBox'); var p=document.createElement('p'); p.id='readingStepPara'; box.insertBefore(p, box.children[1]); })();
  $('#readingStepBtn').addEventListener('click', function(){ $('#readingStepPara').textContent=readingSteps.slice(0, Math.max(1,readingStep)).join(' '); });
  $('#readingCheck').addEventListener('click', function(){
    var v=$('#readingTry').value.trim();
    $('#readingResultBox').classList.add('show');
    if(v.length<12){ $('#readingResultText').textContent='Try a little more — write a full sentence. Start with “I think…” and add “because…” with a clue from the text.'; return; }
    var hasBecause=/because|it says|the text/i.test(v);
    $('#readingResultText').innerHTML= hasBecause ? '<strong>Strong work!</strong> You gave your idea <em>and</em> backed it up with the text — that’s exactly what good readers do. Read it once more and check it answers the whole question.' : '<strong>Good start!</strong> Now make it even stronger: add “because in the text it says…” and copy or point to the clue words that prove it.';
  });

  /* ---------- LANGUAGE HELPER ---------- */
  var langStep=0;
  var langHints=[
    'Say it out loud, slowly. Your ears catch a lot of mistakes your eyes miss — if it sounds clunky, it probably needs fixing.',
    'For a spelling: clap the sounds or chunks (like “be-cause”, “to-mor-row”). Write one chunk at a time instead of the whole word at once.',
    'Check the basics in this order: capital letter at the start, full stop / question mark at the end, and does every word earn its place?'
  ];
  var langSteps=[
    'Step 1: Read it backwards, word by word — this makes spelling mistakes jump out.',
    'Step 2: Circle (in your head) any word you’re not sure about and try a different spelling next to it. Which one looks right?',
    'Step 3: Rewrite the whole thing neatly below, with your fixes in.'
  ];
  $('#langHintBtn').addEventListener('click', function(){
    if(!$('#langInput').value.trim()){ toast('Type a word or sentence first'); return; }
    langStep=0; $('#langHintText').textContent=langHints[0]; $('#langHintBox').classList.add('show'); $('#langStepBtn').disabled=false; $('#langResultBox').classList.remove('show');
    var box=$('#langStepBox'); if(!document.getElementById('langStepPara')){ var p=document.createElement('p'); p.id='langStepPara'; box.insertBefore(p, box.children[1]); }
  });
  $('#langStepBtn').addEventListener('click', function(){
    if(langStep < langHints.length && langStep>0){ $('#langHintText').textContent=langHints[Math.min(langStep, langHints.length-1)]; }
    langStep++;
    $('#langStepBox').classList.add('show');
    var para=document.getElementById('langStepPara'); if(para) para.textContent=langSteps.slice(0, Math.min(langStep, langSteps.length)).join(' ');
  });
  $('#langCheck').addEventListener('click', function(){
    var v=$('#langTry').value.trim(); $('#langResultBox').classList.add('show');
    if(v.length<3){ $('#langResultText').textContent='Write your improved version above first, then check it.'; return; }
    var startsCap=/^[A-Z“"]/.test(v); var endsPunct=/[.!?]$/.test(v);
    var msg='<strong>Nice effort rewriting it yourself!</strong> ';
    msg+= startsCap ? '✓ Starts with a capital. ' : 'Check: does it start with a capital letter? ';
    msg+= endsPunct ? '✓ Ends with punctuation. ' : 'Check: does it end with a full stop, ? or ! ? ';
    msg+='Read your version out loud once more — if it sounds right and looks right, you’re done.';
    $('#langResultText').innerHTML=msg;
  });

  /* ---------- OTHER HELPER ---------- */
  var otherStep=0;
  var otherHints=[
    'Break the big confusing thing into tiny pieces. You don’t have to understand all of it at once — just the first little piece.',
    'Ask: “What do I already know that is a bit like this?” Linking new learning to something familiar makes it stick.',
    'Draw it! A quick sketch, diagram or mind-map often explains what words can’t.'
  ];
  var otherSteps=[
    'Step 1: Write down the one word or idea that confuses you most.',
    'Step 2: Find just that piece in your book or notes and read only that bit, slowly, twice.',
    'Step 3: Explain it out loud as if you were teaching a friend — if you can teach it, you know it. Try writing it below.'
  ];
  $('#otherHintBtn').addEventListener('click', function(){
    if(!$('#otherInput').value.trim()){ toast('Tell me what you’re stuck on first'); return; }
    otherStep=0; $('#otherHintText').textContent=otherHints[0]; $('#otherHintBox').classList.add('show'); $('#otherStepBtn').disabled=false; $('#otherResultBox').classList.remove('show');
    var box=$('#otherStepBox'); if(!document.getElementById('otherStepPara')){ var p=document.createElement('p'); p.id='otherStepPara'; box.insertBefore(p, box.children[1]); }
  });
  $('#otherStepBtn').addEventListener('click', function(){
    otherStep++;
    if(otherStep<=otherHints.length){ $('#otherHintText').textContent=otherHints[Math.min(otherStep-1, otherHints.length-1)]; }
    $('#otherStepBox').classList.add('show');
    var para=document.getElementById('otherStepPara'); if(para) para.textContent=otherSteps.slice(0, Math.min(otherStep, otherSteps.length)).join(' ');
  });
  $('#otherCheck').addEventListener('click', function(){
    var v=$('#otherTry').value.trim(); $('#otherResultBox').classList.add('show');
    if(v.length<15){ $('#otherResultText').textContent='Give it a bigger try — write 1–2 sentences in your own words. Teaching it in your own words is the best test.'; return; }
    $('#otherResultText').innerHTML='<strong>That’s the way!</strong> Putting it in your own words is real understanding, not copying. If any part still feels fuzzy, go back to that one piece and repeat the steps — you’ve got this.';
  });
})();

/* Page view / visitor counter. Free Abacus counter, no account or backend.
   Page views count every load. Visitors count once per browser.
   Numbers are a fun stat, not accurate analytics. */
(function(){
  var el = document.getElementById('counter');
  if(!el) return;
  var NS = 'lewyorx-github-io-study-buddy';
  /* Reset 2026-12-31: raw counter was 10 browsers, displayed as 2 people.
     New browsers still add +1; existing browsers do not recount. */
  var VISITOR_OFFSET = -8;
  var API = 'https://abacus.jasoncameron.dev';
  function hit(key){ return fetch(API + '/hit/' + NS + '/' + key, {cache:'no-store'}).then(function(r){ return r.json(); }); }
  function get(key){ return fetch(API + '/get/' + NS + '/' + key, {cache:'no-store'}).then(function(r){ return r.json(); }); }
  var isNewVisitor = false;
  try {
    isNewVisitor = !localStorage.getItem('study-buddy-visited-v1');
    if(isNewVisitor) localStorage.setItem('study-buddy-visited-v1', '1');
  } catch(e) {}
  Promise.all([
    hit('pageviews'),
    isNewVisitor ? hit('visitors') : get('visitors')
  ]).then(function(results){
    var views = results[0] && results[0].value;
    var visitors = results[1] && typeof results[1].value === 'number' ? Math.max(0, results[1].value + VISITOR_OFFSET) : null;
    if(typeof views !== 'number' || typeof visitors !== 'number') return;
    el.textContent = views + (views === 1 ? ' page view' : ' page views') +
      ' by ' + visitors + (visitors === 1 ? ' visitor' : ' visitors');
  }).catch(function(){});
})();
