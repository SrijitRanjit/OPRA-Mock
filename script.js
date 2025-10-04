
// async function loadData(){
//   const res = await fetch('data.json');
//   const data = await res.json();
//   return data;
// }

async function loadData(){

  const response = await fetch('https://docs.google.com/spreadsheets/d/e/2PACX-1vTC6efP1HY5MjRaLtaX3i1E_ZknEO6n56IE42EOamWokOpxQ7aWsOHXnyyN3KnKZMQZ186mDOrQIoC3/pub?output=csv'); // Replace this with your sheet's URL
  const text = await response.text();

  const rows = text.trim().split('\n').map(row => row.split(','));
  const headers = rows[0].map(h => h.trim());
  const data = rows.slice(1).map(row => {
    const obj = {};
    headers.forEach((header, i) => {
      obj[header] = row[i]?.trim();
    });
    return obj;
  });

  return data;
}

let data = [];
let current = 0;
let answers = []; // store selected option letters or null
let total = 0;
let timerInterval = null;
let timeLeft = 150 * 60; // 150 minutes in seconds
let timerStarted = false;

function $(id){return document.getElementById(id)}

function formatTime(seconds){
  const h = String(Math.floor(seconds/3600)).padStart(2,'0');
  const m = String(Math.floor((seconds%3600)/60)).padStart(2,'0');
  const s = String(seconds%60).padStart(2,'0');
  return `${h}:${m}:${s}`;
}

function startTimer(){
  if(timerStarted) return;
  timerStarted = true;
  $('timer').classList.remove('hidden');
  $('time').textContent = formatTime(timeLeft);
  timerInterval = setInterval(()=>{
    timeLeft--;
    if(timeLeft <= 0){
      clearInterval(timerInterval);
      $('time').textContent = formatTime(0);
      // Auto-submit and show results
      showResults(true);
    } else {
      $('time').textContent = formatTime(timeLeft);
    }
  }, 1000);
}

function renderQuestion(idx){
  const q = data[idx];
  $('qnum').textContent = idx+1;
  $('questionText').textContent = q.Question;
  const optionsDiv = $('options');
  optionsDiv.innerHTML = '';
  ['A','B','C','D', 'E'].forEach(letter=>{
    const btn = document.createElement('button');
    btn.textContent = letter + '. ' + q['Option ' + letter];
    btn.dataset.letter = letter;
    btn.addEventListener('click', ()=>{
      // set selection
      answers[idx] = letter;
      // visual selection
      Array.from(optionsDiv.children).forEach(c=>c.classList.remove('selected'));
      btn.classList.add('selected');
    });
    optionsDiv.appendChild(btn);
  });
  // restore previous selection
  if(answers[idx]){
    const btns = Array.from(optionsDiv.children);
    const sel = btns.find(b=>b.dataset.letter === answers[idx]);
    if(sel) sel.classList.add('selected');
  }
  // buttons enable/disable
  $('prevBtn').disabled = idx === 0;
  $('finishBtn').classList.toggle('hidden', idx !== total-1);
  $('nextBtn').classList.toggle('hidden', idx === total-1);
}

function showResults(auto=false){
  if(timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  let correct = 0;
  for(let i=0;i<data.length;i++){
    if(answers[i] && answers[i].toUpperCase() === data[i].Answer.toUpperCase()) correct++;
  }
  $('score').innerHTML = `<p>${auto? '<strong>Time expired —</strong> ' : ''}Your score: <strong>${correct} / ${data.length}</strong> (${Math.round(correct/data.length*100)}%)</p>`;
  $('results').classList.remove('hidden');
  $('quiz').classList.add('hidden');
  if(auto){
    // disable review button until data shown
    // nothing extra required; review still available
  }
}

function buildReview() {
  const container = $('reviewList');
  container.innerHTML = '';
  data.forEach((q, idx) => {
    const div = document.createElement('div');
    div.className = 'item';

    const userLetter = answers[idx]; // e.g. "B"
    const correctLetter = q.Answer;  // e.g. "C"

    // get answer text from data
    const userText = userLetter ? q["Option " + userLetter] : "No answer";
    const correctText = q["Option " + correctLetter];

    const ok = userLetter && userLetter.toUpperCase() === correctLetter.toUpperCase();

    div.innerHTML = `
      <div><strong>Q${idx + 1}.</strong> ${q.Question}</div>
      <div>
        <small>
          Your answer: ${userLetter || "None"} — ${userText} 
          &nbsp; | &nbsp; 
          Correct: ${correctLetter} — ${correctText} 
          &nbsp; ${ok ? "✅" : "❌"}
        </small>
      </div>`;
    
    container.appendChild(div);
  });
}

document.addEventListener('DOMContentLoaded', async ()=>{
  data = await loadData();
  total = data.length;
  $('total').textContent = total;
  answers = new Array(total).fill(null);

  $('startBtn').addEventListener('click', ()=>{
    // start timer
    startTimer();
    $('intro').classList.add('hidden');
    $('quiz').classList.remove('hidden');
    renderQuestion(0);
  });

  $('prevBtn').addEventListener('click', ()=>{
    if(current>0){ current--; renderQuestion(current); }
  });
  $('nextBtn').addEventListener('click', ()=>{
    if(current < total-1){ current++; renderQuestion(current); }
  });
  $('finishBtn').addEventListener('click', ()=>{
    showResults();
  });
  $('restartBtn').addEventListener('click', ()=>{
    // reset
    if(timerInterval){ clearInterval(timerInterval); timerInterval = null; }
    timeLeft = 150 * 60;
    timerStarted = false;
    answers = new Array(total).fill(null);
    current = 0;
    $('results').classList.add('hidden');
    $('intro').classList.remove('hidden');
    $('timer').classList.add('hidden');
    $('time').textContent = formatTime(timeLeft);
  });
  $('reviewBtn').addEventListener('click', ()=>{
    buildReview();
    $('results').classList.add('hidden');
    $('review').classList.remove('hidden');
  });
  $('closeReviewBtn').addEventListener('click', ()=>{
    $('review').classList.add('hidden');
    $('results').classList.remove('hidden');
  });
});
