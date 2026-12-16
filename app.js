// 부글부글 가오픈 페이지. 맛보기 대화는 미리 써 둔 대본이고 AI를 부르지 않는다.
(() => {
  // 신청은 <html data-api="https://…">의 주소(Cloudflare Worker)로 보낸다. data-api가 없으면 예약 버튼을
  // '곧 열려요'로 두고 아무것도 보내지 않는다. 내 컴퓨터(localhost)에서는 운영 대신 같은 서버로 보낸다.
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const base = local ? '' : document.documentElement.dataset.api;
  const LIVE = !!base || local;
  const API = (base || '') + '/api/v1/public';
  const $ = (id) => document.getElementById(id);

  // ── 방문·맛보기 숫자: 브라우저마다 하루 한 번만 센다 ──
  function count(event) {
    if (!LIVE) return;
    const key = 'bg_' + event, today = new Date().toISOString().slice(0, 10);
    try {
      if (localStorage.getItem(key) === today) return;
      localStorage.setItem(key, today);
    } catch { /* 사생활 보호 모드면 그냥 센다 */ }
    fetch(API + '/site-events', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event }), keepalive: true,
    }).catch(() => {});
  }
  count('visit');
  // 인스타 프로필 링크(?from=ig)로 온 방문은 따로 센다. 누가 왔는지는 남기지 않는다.
  if (new URLSearchParams(location.search).get('from') === 'ig') count('visit_ig');

  // ── 공감 벽: 다른 사람들이 끓었던 날 ──
  // [분류, 썰, 나도 그래 수, 부글이 상태, 부글이 한마디]
  const NOTES = [
    ['회사', '점심 메뉴 고르라길래 골랐더니 "아 그건 좀…" 그럴 거면 왜 물어보세요', 212, 'simmer', '아ㅋㅋ 그럼 같이 고르자고 하지… 그래서 결국 뭐 먹었어?'],
    ['연애', '장문으로 보냈는데 3시간 뒤에 "ㅇㅇ" 옴', 488, 'angry', '헐 세 시간 기다렸는데 ㅇㅇ…? 그건 서운하지ㅠ'],
    ['친구', '축의금 10 했는데 걔는 내 집들이에 빈손으로 옴', 351, 'uneasy', '아이고, 서운할 만한데? 이런 건 어디 말하기도 애매하잖아.'],
    ['가족', '명절에 "그래서 결혼은?" 세 번 들음. 세 명한테.', 527, 'rage', '세 번이나?! 듣는 내가 다 체할 것 같아. 밥은 좀 먹었어?'],
    ['돈', '월급 들어온 지 하루 됐는데 4만원 남음', 619, 'uneasy', '하루 만에…? 에휴, 카드값 나갔구나. 다음 월급날까지 같이 버티자.'],
    ['취준', '최종 면접까지 갔는데 2주째 연락 없음. 불합격 문자라도 줘요 제발', 264, 'pat', '2주면 폰 울릴 때마다 깜짝깜짝 놀라겠다. 고생이 많아.'],
    ['회사', '동기는 칼퇴하고 나는 걔 일까지 함. 팀장은 "역시 믿을 사람은 너밖에 없다"래', 301, 'angry', '아니 잠깐만, 그걸 혼자 다 했어? 오늘은 집에 좀 일찍 갔으면 좋겠다.'],
    ['친구', '단톡에서 나만 빼고 잡은 약속, 인스타 스토리 보고 알았음', 446, 'simmer', '헐… 그걸 스토리로 봤어? 나 같아도 하루 종일 생각났을 거야.'],
    ['결혼 준비', '예랑이한테 뭐 물어보면 다 "아무거나". 근데 내가 고르면 별로래', 233, 'simmer', '아니 아무거나라며ㅋㅋ 혼자 알아보느라 고생했겠다.'],
    ['몸', '다이어트 중이라고 했는데 "한 입만 먹어~" 다섯 번 들음', 178, 'nod', '다섯 번ㅋㅋ 그걸 다 거절했어? 나는 두 번째에 먹었어.'],
    ['일상', '윗집이 새벽 2시에 세탁기 돌림. 나 내일 7시에 일어나야 되는데', 157, 'rage', '2시에?! 아이고, 그럼 몇 시간 못 잤겠네. 오늘 많이 피곤했지.'],
    ['가족', '힘들다고 했더니 엄마가 "다들 그렇게 살아"', 392, 'pat', '에휴. 그냥 "그랬어?" 한마디면 됐는데. 그치.'],
    ['연애', '헤어진 지 한 달인데 아직 걔가 좋아하던 노래 나오면 못 넘김', 274, 'pat', '한 달이면 아직 얼마 안 됐잖아ㅠ 오늘은 그냥 끝까지 들어도 돼.'],
    ['회사', '연차 쓴 날 단톡에 "급한 거 아니에요~ 확인만요" 5개 옴', 359, 'angry', '다섯 개나? 아이고, 하나도 못 쉬었겠다. 그거 다 답장했어?'],
  ];
  const SHOW = 6;
  const notes = $('notes'), more = $('more-notes');
  NOTES.forEach(([cat, text, n, mood, reply], i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'memo' + (i >= SHOW ? ' later' : '');
    el.style.setProperty('--tilt', [-1.4, 1, -0.6, 1.5, -1, 0.7][i % 6] + 'deg');
    el.setAttribute('aria-pressed', 'false');
    el.innerHTML = `<span class="memo-cat"></span><span class="memo-text"></span>
      <span class="memo-foot"><img src="assets/ladle.webp" alt="" width="18" height="18">나도 그래 <b></b></span>
      <span class="memo-reply" hidden><img alt="" width="40" height="40"><span></span></span>`;
    el.querySelector('.memo-cat').textContent = cat;
    el.querySelector('.memo-text').textContent = text;
    el.querySelector('.memo-foot b').textContent = n;
    el.querySelector('.memo-reply img').src = `assets/${mood}.webp`;
    el.querySelector('.memo-reply span').textContent = reply;
    el.onclick = () => {
      const on = el.getAttribute('aria-pressed') !== 'true';
      el.setAttribute('aria-pressed', String(on));
      el.querySelector('.memo-foot b').textContent = n + (on ? 1 : 0);
      el.querySelector('.memo-reply').hidden = !on;
    };
    notes.appendChild(el);
  });
  more.onclick = () => {
    notes.classList.add('open');
    more.hidden = true;
  };

  // ── 맛보기 대본 ──
  // 각 단계는 고를 말 두 개, 고르면 부글이 상태(그림)와 한마디.
  const END = [
    ['말하고 나니까 좀 낫다', 'happy', '다행이다ㅎㅎ 오늘은 푹 자.'],
    ['아직 좀 남았어', 'calm', '응, 문 열면 이어서 하자. 기다리고 있을게.'],
  ];
  // 두 번째·세 번째 말은 앞에서 어느 쪽을 골랐어도 이어지게 쓴다.
  const SCRIPTS = {
    '회사 때문에 열받음': {
      steps: [
        [['퇴근 10분 전에 팀장이 "이거 간단한 건데" 하면서 일 줬어', 'angry', '아니 10분 전에? 집에 갈 준비 다 했을 텐데.'],
         ['내 기획안을 팀장이 자기 거처럼 발표했어', 'rage', '헐 잠깐만! 그거 네가 며칠 동안 쓴 거잖아.']],
        [['근데 거기서 웃으면서 "넵" 했어. 그게 더 열받아', 'simmer', '아이고… 자리 와서 한숨 쉬었지. 안 봐도 알겠다.'],
         ['말하려다가 분위기 싸해질까 봐 참았어', 'listen', '응응, 그 자리에서 바로 말하기 어렵지. 나였어도 못 했을 것 같아.']],
        [['집 와서 씻는데도 계속 생각나', 'nod', '에휴, 꼭 씻을 때 다시 생각나더라. 오늘 고생했어.'],
         ['내가 너무 예민한가 싶기도 하고', 'pat', '아니야, 하나도 안 예민해. 나는 듣기만 했는데도 뚜껑 들썩였어.']],
      ],
      card: ['회사', '퇴근 10분 전에 온 "간단한 일"',
        '퇴근 직전에 상사가 간단한 거라며 일을 주셨어요. 웃으면서 넵 했는데 집에 와서 씻으면서도 계속 생각나요. 간단하다던 일은 결국 두 시간 걸렸고요.', 128],
    },
    '연애 때문에 서운함': {
      steps: [
        [['애인이 하루 종일 연락이 없어. 근데 스토리는 올림', 'uneasy', '헐, 스토리는 올라왔어? 그거 보고 기분 이상했겠다.'],
         ['기념일 또 까먹었어', 'angry', '또? 아이고, 이번엔 기억해 주길 기다렸을 텐데.']],
        [['물어보니까 바빴대', 'simmer', '음… 바빴어도 미안하다고 먼저 해 줬으면 좋았겠다.'],
         ['내가 너무 바라는 건가 싶어', 'pat', '아니야, 그 정도는 바랄 수 있지. 큰 거 해 달란 것도 아닌데.']],
        [['괜히 나만 서운한 사람 된 것 같아', 'nod', '에휴, 서운하다고 말 꺼내는 것도 눈치 보이지. 여기선 실컷 해도 돼.'],
         ['다음엔 제대로 말해 보려고', 'happy', '오 좋다. 떨리면 여기서 먼저 연습하고 가ㅎㅎ']],
      ],
      card: ['연애', '스토리는 올리면서 답장은 없는 하루',
        '애인이 하루 종일 연락이 없다가 바빴다고만 해요. 근데 그날 스토리는 올라와 있었어요. 제가 너무 바라는 건가 싶다가도 서운한 건 어쩔 수가 없네요.', 342],
    },
    '친구한테 서운함': {
      steps: [
        [['필요할 때만 연락하는 친구가 있어', 'listen', '아… "잘 지내?" 하고 바로 부탁하는 거? 반가웠다가 김샜겠다.'],
         ['단톡에서 나만 빼고 약속 잡은 걸 스토리 보고 알았어', 'angry', '헐, 그걸 스토리로 알았어? 많이 놀랐겠다.']],
        [['이번이 처음도 아니야', 'simmer', '처음이 아니야? 그동안 계속 혼자 넘긴 거네ㅠ'],
         ['내가 뭐 잘못했나 계속 생각하게 돼', 'pat', '에휴, 자꾸 그 생각부터 들지. 혼자 많이 되짚어 봤겠다.']],
        [['근데 막상 말은 못 하겠어', 'nod', '응응, 친한 사이라 더 말하기 어렵지. 나한테 먼저 해.'],
         ['그냥 조용히 거리 두려고', 'calm', '그래, 당분간 좀 쉬어도 되지. 그동안 애썼다.']],
      ],
      card: ['친구·관계', '나만 빼고 잡힌 약속',
        '단톡방에서 저만 빼고 약속이 잡혔다는 걸 다른 사람 스토리 보고 알았어요. 뭘 잘못했나 계속 되짚게 되는데, 막상 물어볼 용기는 안 나요.', 214],
    },
    '가족이 속 긁음': {
      steps: [
        [['엄마가 또 사촌이랑 비교했어', 'angry', '아이고, 또? 그 얘기는 들을 때마다 속상하지.'],
         ['명절에 "결혼은?" 세 번 들었어. 세 명한테', 'rage', '세 번이나?! 밥이 안 넘어갔겠는데.']],
        [['뭐라 하면 싸울 것 같아서 웃고 말았어', 'simmer', '에휴, 웃고 있느라 힘들었겠다.'],
         ['나 잘되라고 하는 말인 건 아는데', 'pat', '응, 아는데도 속상하잖아. 둘 다 그럴 수 있어.']],
        [['방에 들어와서 혼자 울었어', 'pat', '아이고ㅠ 혼자 울었어? 이리 와, 옆에 있을게.'],
         ['그냥 빨리 독립하고 싶다', 'nod', '그치ㅋㅋ 집들이하면 나도 불러 줘. 냄비 하나는 있어야지.']],
      ],
      card: ['가족', '명절에 세 번 들은 "결혼은?"',
        '명절 내내 친척 세 분한테 결혼 얘기를 들었어요. 웃고 넘겼는데 방에 들어와서 괜히 눈물이 났어요. 잘되라고 하는 말인 건 아는데 그래서 더 서러워요.', 276],
    },
    '결혼 준비 중': {
      steps: [
        [['예랑이가 뭐 물어보면 다 "아무거나"래', 'simmer', '아이고, 그럼 알아보는 건 다 네 몫이네.'],
         ['시댁에서 식장 고른 거 은근 한마디 하셨어', 'uneasy', '아… 열심히 골랐을 텐데 그 말 들으면 속상하지.']],
        [['내가 고른 건 꼭 다들 한마디씩 해', 'angry', '아니 그러면 고르는 사람은 얼마나 힘들어.'],
         ['예랑이는 신경 쓰지 말래', 'simmer', '음, 그 말 듣는다고 신경이 안 쓰이면 좋겠는데 그게 안 되잖아ㅠ']],
        [['준비하다가 결혼이 싫어질 것 같아', 'pat', '에휴, 많이 지쳤구나. 오늘은 식장 얘기 좀 쉬자.'],
         ['그래도 같이 얘기해 보려고', 'happy', '오 좋다. 얘기하고 와서 어땠는지 나도 알려 줘.']],
      ],
      card: ['결혼', '"아무거나"라더니 고르면 별로래요',
        '결혼 준비하면서 예비 신랑한테 뭘 물어보면 다 아무거나래요. 막상 제가 고르면 꼭 한마디 하고요. 알아보는 건 늘 저라서 요즘 좀 지쳐요.', 189],
    },
    '돈 때문에 답답함': {
      steps: [
        [['월급 들어온 지 하루 됐는데 4만원 남았어', 'uneasy', '하루 만에? 아이고, 이번 달 나갈 게 많았구나.'],
         ['친구가 빌려 간 돈 얘기만 하면 말 돌려', 'angry', '어? 그러면 안 되지. 말 꺼내기도 쉽지 않았을 텐데.']],
        [['이번 달만 이런 것도 아니야', 'simmer', '에휴, 계속 이랬으면 신경 많이 쓰였겠다.'],
         ['돈 얘기는 어디 말하기도 그래', 'listen', '응응, 친한 사람한테도 좀 그렇지. 여기선 해도 돼.']],
        [['나만 이렇게 아등바등하나 싶어', 'pat', '아니야, 다들 말을 안 해서 그렇지 비슷하더라.'],
         ['이번 달은 그냥 버티는 걸로', 'calm', '그래, 며칠 안 남았다. 밥은 꼭 챙겨 먹고.']],
      ],
      card: ['돈', '월급날 다음 날 통장 잔고',
        '월급이 들어왔는데 카드값이 빠지고 나니 남는 게 거의 없어요. 크게 쓴 것도 없는데 지난달이랑 똑같네요. 통장 볼 때마다 한숨부터 나와요.', 405],
    },
    '취준·이직 지침': {
      steps: [
        [['최종 면접 보고 2주째 연락이 없어', 'uneasy', '2주나? 아이고, 메일함 계속 열어 봤겠다.'],
         ['서류 또 떨어졌어. 서른 번은 넘었을걸', 'pat', '서른 번… 그걸 다 쓰느라 얼마나 고생했어ㅠ']],
        [['되든 안 되든 빨리 알려 주면 좋겠어', 'angry', '그니까! 기다리는 사람은 하루가 얼마나 긴데.'],
         ['주변은 다 자리 잡은 것 같아', 'listen', '에휴, 친구들 취업 소식 들리면 축하하면서도 마음이 좀 그렇지.']],
        [['자꾸 내가 부족한가 싶어', 'pat', '아니야. 여기까지 준비해 온 거 내가 다 들었는데.'],
         ['그래도 다음 주에 또 넣어 보려고', 'happy', '오 응원할게! 그래도 오늘 저녁은 좀 쉬자.']],
      ],
      card: ['취업·이직', '최종 면접 후 2주째 무소식',
        '최종 면접을 보고 2주째 연락이 없어요. 불합격이면 문자라도 주면 좋겠는데, 하루에도 몇 번씩 메일함만 들여다보고 있어요.', 231],
    },
    '그냥 오늘 다 별로': {
      steps: [
        [['윗집이 새벽 2시에 세탁기 돌려', 'rage', '2시에?! 아이고, 잠 다 깼겠다.'],
         ['지하철에서 누가 발 밟고 그냥 갔어', 'angry', '아야… 미안하단 말도 없이? 발은 괜찮아?']],
        [['아침부터 그러니까 하루 종일 피곤해', 'simmer', '에휴, 시작부터 그러면 하루가 길지.'],
         ['별거 아닌데 계속 기분이 별로야', 'listen', '응응, 그런 날 있지. 별거 아니어도 얘기해도 돼.']],
        [['이런 걸로 짜증 내는 내가 좀 웃겨', 'happy', 'ㅋㅋ 나는 냄비라 더 작은 일에도 끓어. 괜찮아.'],
         ['오늘은 그냥 일찍 잘래', 'calm', '좋다. 폰 멀리 두고 푹 자. 잘 자.']],
      ],
      card: ['일상', '새벽 2시의 탈수 소리',
        '윗집이 새벽마다 세탁기를 돌려요. 잠이 깨면 다시 잠들기가 어려워서 요즘은 하루 종일 피곤하고 기분이 별로예요.', 97],
    },
  };
  const HOT = new Set(['angry', 'rage']);

  const pot = $('pot'), steam = document.querySelector('.steam');
  const log = $('log'), choices = $('choices'), reset = $('reset');
  let busy = false;

  // 그림은 쓰기 조금 전에 받아 둔다(바뀔 때 깜빡이지 않게, 첫 화면이 느려지지 않게).
  const preload = (names) => names.forEach((s) => { new Image().src = `assets/${s}.webp`; });
  function near(el, fn) {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: '600px' });
    io.observe(el);
  }
  near($('chat'), () => preload(['listen', 'angry', 'rage', 'simmer', 'nod', 'pat', 'happy', 'calm', 'uneasy']));

  function setPot(state) {
    pot.src = `assets/${state}.webp`;
    pot.classList.remove('shake', 'hop');
    void pot.offsetWidth; // 같은 연출을 다시 틀기 위해
    if (HOT.has(state)) pot.classList.add('shake');
    else if (state === 'happy') pot.classList.add('hop');
    steam.classList.toggle('on', HOT.has(state) || state === 'simmer');
  }

  function say(text, who) {
    const el = document.createElement('div');
    el.className = 'msg ' + who;
    el.textContent = text;
    log.appendChild(el);
    log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' });
    return el;
  }

  function offer(list) {
    choices.replaceChildren();
    list.forEach(([label, onPick, cta], i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice' + (cta ? ' cta' : '');
      b.textContent = label;
      b.style.animationDelay = i * 60 + 'ms';
      b.onclick = () => { if (!busy) onPick(); };
      choices.appendChild(b);
    });
  }

  // 고른 말 → 듣는 중 → 반응. 긴 답일수록 조금 더 '치는' 척한다.
  function answer(line, then) {
    const [mine, state, reply] = line;
    busy = true;
    choices.replaceChildren();
    say(mine, 'me');
    setPot('listen');
    const typing = say('', 'bot typing');
    setTimeout(() => {
      typing.remove();
      setPot(state);
      say(reply, 'bot');
      busy = false;
      then();
    }, 600 + Math.min(reply.length * 12, 700));
  }

  function step(script, i) {
    const lines = i < script.steps.length ? script.steps[i] : END;
    offer(lines.map((line) => [line[0], () => answer(line, () =>
      i < script.steps.length ? step(script, i + 1) : serve(script))]));
  }

  // 마지막엔 이 얘기가 어떻게 '사연 한 그릇'이 되는지 보여 준다.
  function serve(script) {
    const [cat, title, body, n] = script.card;
    setTimeout(() => {
      say('이런 얘기를 앱에선 순한맛 한 그릇으로 끓여 줘. 이름이랑 회사 같은 건 싹 빼고.', 'bot');
      const card = document.createElement('div');
      card.className = 'bowl-card';
      card.innerHTML = `<div class="meta"><img src="assets/bowl.webp" alt="">${cat} · 익명의 손님</div>
        <b></b><p></p><button type="button" class="metoo"><img src="assets/ladle.webp" alt="">나도 그래 <span></span></button>`;
      card.querySelector('b').textContent = title;
      card.querySelector('p').textContent = body;
      const btn = card.querySelector('.metoo'), num = card.querySelector('span');
      num.textContent = n;
      btn.onclick = () => {
        const on = btn.classList.toggle('on');
        num.textContent = n + (on ? 1 : 0);
      };
      log.appendChild(card);
      log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' });
      offer([
        ['첫 손님으로 예약하기', () => $('reserve').scrollIntoView({ behavior: 'smooth' }), true],
        ['다른 얘기도 해 볼래', start],
      ]);
    }, 700);
  }

  // 들어온 시간에 따라 첫마디가 다르다.
  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return '아직 못 잤어? 무슨 일 있었구나.';
    if (h < 11) return '일찍 왔네? 아침에 무슨 일 있었어?';
    if (h < 18) return '어 왔어? 오늘은 무슨 일 있었어?';
    return '오늘 하루 어땠어? 저녁은 먹었고?';
  }

  function start() {
    log.replaceChildren();
    setPot('idle');
    reset.hidden = true;
    say(greeting(), 'bot');
    offer(Object.keys(SCRIPTS).map((topic) => [topic, () => {
      count('demo');
      reset.hidden = false;
      choices.replaceChildren();
      say(topic, 'me');
      setPot('nod');
      setTimeout(() => { say('응응, 생각나는 대로 말해도 돼. 무슨 일이었어?', 'bot'); step(SCRIPTS[topic], 0); }, 600);
    }]));
  }
  reset.onclick = start;
  start();

  // ── 불: data-fire 자리에 그리고, 크기는 --heat(0~1)로 조절한다 ──
  document.querySelectorAll('[data-fire]').forEach((el) => {
    const layer = (color, s) => {
      let d = '';
      for (let i = 0; i < 7; i++) {
        const x = 50 + (i - 3) * 13, half = 8.5 * (0.55 + 0.45 * s), top = 100 - (72 + Math.abs(i - 3) * 9) * s;
        d += `M${x - half} 100Q${x - half} ${(100 + top) / 2} ${x} ${top}Q${x + half} ${(100 + top) / 2} ${x + half} 100Z`;
      }
      return `<g><path fill="${color}" d="${d}"/></g>`;
    };
    el.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${layer('#FC4116', 1)}${layer('#FF9A2E', 0.66)}${layer('#FFF0A8', 0.34)}</svg>`;
  });

  // ── 첫 화면: 마구 눌러 냄비를 터뜨리면 영수증이 나온다. 무엇을 골랐는지는 어디에도 보내지 않는다 ──
  // [고르는 말, 고르면 부글이가 하는 말, 영수증 품목 세 줄, 부글이 한마디]
  const TOPICS = [
    ['회사', '헐, 회사에서 무슨 일 있었어?', [['퇴근 직전 "간단한 일"', '2건'], ['웃으면서 한 "넵"', '7번'], ['속으로 삼킨 말', '한 사발']], '오늘도 출근한 게 어디야. 고생했어.'],
    ['연애', '에휴, 또 서운하게 했구나.', [['3시간 만에 온 "ㅇㅇ"', '1개'], ['썼다 지운 장문', '4통'], ['괜찮은 척', '두 접시']], '서운한 건 서운한 거지. 네가 예민한 거 아니야.'],
    ['친구', '친구 일이 은근 오래 가지ㅠ', [['나만 몰랐던 약속', '1건'], ['읽고 넘긴 단톡', '38개'], ['"난 괜찮아"', '곱빼기']], '말 못 하고 있었지? 여기선 해도 돼.'],
    ['가족', '아이고, 집에서 무슨 일이야.', [['사촌이랑 비교', '1회'], ['"결혼은?"', '3번'], ['방문 닫고 쉰 한숨', '두 냄비']], '가족이라 더 속상한 거야. 오늘은 편히 쉬어.'],
    ['돈', '통장 봤구나… 이리 와.', [['하루 만에 나간 월급', '1달 치'], ['뭘 샀는지 모르는 결제', '6건'], ['다시 본 잔고', '5번']], '다음 월급날까지 같이 버티자.'],
    ['취준', '기다리는 게 제일 힘들지ㅠ', [['새로고침한 메일함', '26번'], ['"아쉽게도"로 시작한 메일', '1통'], ['다시 고친 자소서', '9번째']], '여기까지 온 것도 대단한 거야. 밥 먹자.'],
    ['그냥 다', 'ㅋㅋ 그런 날 있지. 그냥 질러.', [['이유 없는 짜증', '한 솥'], ['눈앞에서 놓친 버스', '1대'], ['하… 소리', '셀 수 없음']], '별거 아니어도 열받을 수 있지. 잘 왔어.'],
  ];
  // 터질 때까지 걸린 시간(초)으로 정하는 냄비 종류. 재미로만 본다.
  const POTS = [
    [3.2, '압력솥', '꾹 참다가 한 번에 터지는 편'],
    [5.5, '양은냄비', '빨리 끓고 빨리 식는 편'],
    [10, '뚝배기', '천천히 끓는데 오래 뜨거운 편'],
    [Infinity, '가마솥', '웬만하면 안 끓는데 오늘은 끓은 날'],
  ];
  const YELLS = ['아!!', '아니!!', '진짜!!', '왜!!', '으아악', '하…', '아아악!!'];
  const hero = document.querySelector('.hero'), game = $('game'), burner = $('burner'), gauge = $('gauge');
  const heroImg = $('hero-img'), bubble = $('hero-bubble'), hint = $('game-hint'), yells = $('yells');
  let topic = null, heat = 0, taps = 0, firstTap = 0, cooler = 0, boomed = false, myPot = null;

  function face(state) {
    if (heroImg.dataset.s === state) return;
    heroImg.dataset.s = state;
    heroImg.src = `assets/${state}.webp`;
  }
  function drawHeat() {
    game.style.setProperty('--heat', heat / 100);
    gauge.setAttribute('aria-valuenow', Math.round(heat));
    face(boomed ? 'rage' : heat < 20 ? 'idle' : heat < 45 ? 'uneasy' : heat < 75 ? 'simmer' : 'angry');
  }
  function pick(t) {
    topic = t;
    $('topics').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(TOPICS[i] === t)));
  }
  TOPICS.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t[0];
    b.setAttribute('aria-pressed', 'false');
    b.onclick = () => { pick(t); bubble.textContent = t[1]; };
    $('topics').appendChild(b);
  });

  function shout() {
    if (boomed) return;
    if (!taps++) {
      firstTap = performance.now();
      count('boil');
      preload(['uneasy', 'simmer', 'angry', 'rage', 'shout']);
      document.fonts?.load('40px "Black Han Sans"', '하소연영수증').catch(() => {});
      cooler = setInterval(() => { heat = Math.max(0, heat - 0.5); drawHeat(); }, 250);
    }
    heat = Math.min(100, heat + 6);
    navigator.vibrate?.(12);
    const y = document.createElement('span');
    y.textContent = YELLS[Math.floor(Math.random() * YELLS.length)];
    y.style.cssText = `left:${Math.random() * 80 - 5}%;top:${15 + Math.random() * 40}%;font-size:${20 + heat / 5}px;--r:${Math.random() * 30 - 15}deg`;
    y.onanimationend = () => y.remove();
    setTimeout(() => y.remove(), 1000); // 동작 줄이기를 켜면 animationend가 오지 않는다
    yells.appendChild(y);
    burner.classList.add('hit');
    setTimeout(() => burner.classList.remove('hit'), 90);
    hint.textContent = heat < 45 ? '더 세게!' : heat < 75 ? '오, 끓는다 끓어' : '조금만 더!!';
    if (heat >= 100) boom();
    else drawHeat();
  }

  function boom() {
    boomed = true;
    clearInterval(cooler);
    const sec = Math.max(0.1, (performance.now() - firstTap) / 1000);
    myPot = POTS.find(([max]) => sec < max);
    drawHeat();
    bubble.textContent = '뻥!!! 뚜껑 날아간다!';
    hint.textContent = '영수증 뽑는 중…';
    navigator.vibrate?.([60, 40, 120]);
    hero.classList.add('boom');
    burner.classList.add('boom');
    setTimeout(async () => {
      try { await printReceipt(topic || TOPICS[TOPICS.length - 1], sec); } catch { /* 그림을 못 그려도 놀이는 이어진다 */ }
      hero.classList.remove('boom');
      burner.classList.remove('boom');
      face('happy');
      bubble.textContent = '아, 시원하다ㅎㅎ';
      hint.textContent = `너는 ${myPot[1]}! ${myPot[2]}`;
    }, 1300);
  }
  function again() {
    heat = taps = 0;
    boomed = false;
    drawHeat();
    bubble.textContent = '또 있어? 다 말해.';
    hint.textContent = '마구 눌러서 뚜껑을 날려 봐';
  }
  $('yell').onclick = () => (boomed ? dialog.open || !receiptBlob || dialog.showModal() : shout());
  burner.onclick = shout;

  // ── 영수증 그림. 화면에 보이는 것과 저장·공유하는 것이 같은 그림이다 ──
  const dialog = $('receipt');
  let receiptBlob = null, receiptUrl = '';
  const loadImage = (src) => new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = no;
    im.src = src;
  });
  async function printReceipt([name, , items, word], sec) {
    const W = 720, H = 1080, cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = W; cv.height = H;
    const SIGN = '"Black Han Sans", sans-serif', BODY = '"Pretendard Variable", Pretendard, sans-serif', PEN = '"Nanum Pen Script", cursive';
    const texts = items.flat().join('') + word + myPot[1] + myPot[2] + name;
    const fonts = [`40px ${SIGN}`, `700 28px ${BODY}`, `500 28px ${BODY}`, `44px ${PEN}`].map((f) => document.fonts.load(f, texts + '부글부글냄비집하소연영수증0123456789초만에뚜껑열림내잘못없음너는'));
    await Promise.race([Promise.allSettled(fonts), new Promise((r) => setTimeout(r, 1500))]);
    const face = await loadImage('assets/shout.webp');

    // 위아래가 톱니인 종이
    g.fillStyle = '#FFFDF7';
    g.beginPath();
    g.moveTo(0, 16);
    for (let x = 0; x < W; x += 30) { g.lineTo(x + 15, 0); g.lineTo(x + 30, 16); }
    for (let x = W; x > 0; x -= 30) { g.lineTo(x, H - 16); g.lineTo(x - 15, H); }
    g.lineTo(0, H - 16);
    g.fill();

    const put = (s, x, y, font, color = '#2B2622', align = 'left') => {
      g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y, W - 100);
    };
    const line = (y) => { g.strokeStyle = '#B9AFA3'; g.lineWidth = 3; g.setLineDash([10, 9]); g.beginPath(); g.moveTo(50, y); g.lineTo(W - 50, y); g.stroke(); };
    const now = new Date(), two = (n) => String(n).padStart(2, '0');
    put('하소연 영수증', W / 2, 100, `62px ${SIGN}`, '#2B2622', 'center');
    put(`부글부글 냄비집  ·  ${now.getFullYear()}.${two(now.getMonth() + 1)}.${two(now.getDate())} ${two(now.getHours())}:${two(now.getMinutes())}`, W / 2, 146, `500 25px ${BODY}`, '#6F665C', 'center');
    line(180);
    put(`주문: ${name === '그냥 다' ? '그냥 다 짜증' : name}`, 50, 232, `700 30px ${BODY}`);
    items.forEach(([what, n], i) => {
      put(what, 50, 290 + i * 52, `500 30px ${BODY}`);
      put(n, W - 50, 290 + i * 52, `700 30px ${BODY}`, '#2B2622', 'right');
    });
    put('내 잘못', 50, 446, `700 30px ${BODY}`, '#B4300F');
    put('없음', W - 50, 446, `700 30px ${BODY}`, '#B4300F', 'right');
    line(482);
    g.drawImage(face, W / 2 - 130, 494, 260, 260 * face.height / face.width);
    put(`${sec.toFixed(1)}초 만에 뚜껑 열림`, W / 2, 800, `700 32px ${BODY}`, '#6F665C', 'center');
    put(`너는 ${myPot[1]}`, W / 2, 872, `70px ${SIGN}`, '#D9330C', 'center');
    put(myPot[2], W / 2, 918, `700 28px ${BODY}`, '#2B2622', 'center');
    line(950);
    put(word, W / 2, 1000, `40px ${PEN}`, '#2B2622', 'center');
    put('bugeul.com', W / 2, 1042, `700 24px ${BODY}`, '#6F665C', 'center');

    receiptBlob = await new Promise((r) => cv.toBlob(r, 'image/png'));
    if (receiptUrl) URL.revokeObjectURL(receiptUrl);
    receiptUrl = URL.createObjectURL(receiptBlob);
    const img = $('receipt-img');
    img.src = receiptUrl;
    img.alt = `하소연 영수증. ${items.map((x) => x.join(' ')).join(', ')}, 내 잘못 없음. ${sec.toFixed(1)}초 만에 뚜껑 열림. 너는 ${myPot[1]}, ${myPot[2]}. ${word}`;
    $('receipt-share').textContent = '영수증 보내기';
    dialog.showModal();
  }
  $('receipt-go').onclick = () => {
    dialog.close();
    $('reserve').scrollIntoView({ behavior: 'smooth' });
  };
  $('receipt-again').onclick = () => { dialog.close(); again(); };
  dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
  $('receipt-share').onclick = async () => {
    const file = new File([receiptBlob], '하소연영수증.png', { type: 'image/png' });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `나는 ${myPot[1]}래ㅋㅋ 너는 무슨 냄비야? https://bugeul.com/` });
      } else {
        const a = document.createElement('a');
        a.href = receiptUrl;
        a.download = file.name;
        a.click();
        $('receipt-share').textContent = '저장했어요';
      }
    } catch { /* 공유 창을 닫은 경우 */ }
  };

  // ── 양은냄비 영상: 보일 때만 튼다. 동작 줄이기를 켰거나 직접 멈췄으면 저절로 틀지 않는다 ──
  const film = $('film-video'), filmBtn = $('film-toggle');
  let filmOff = matchMedia('(prefers-reduced-motion: reduce)').matches;
  film.onplay = () => { filmBtn.textContent = '영상 멈춤'; };
  film.onpause = () => { filmBtn.textContent = '영상 재생'; };
  filmBtn.onclick = () => {
    filmOff = !film.paused;
    if (filmOff) film.pause(); else film.play().catch(() => {});
  };
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) film.pause();
    else if (!filmOff) film.play().catch(() => {}); // 저전력 모드면 첫 장면 사진이 그대로 보인다
  }, { threshold: 0.2 }).observe(film);

  // ── 광장 그림 ──
  const square = $('square'), bigImg = square.querySelector('.big > img');
  // [왼쪽 %, 발 높이 %, 표정]. 아래에 있을수록 앞에 그린다.
  const guests = [[22, 24, 'calm'], [50, 19, 'listen'], [80, 27, 'nod'], [10, 52, 'simmer'], [91, 55, 'uneasy'], [20, 80, 'pat'], [42, 90, 'idle'], [63, 84, 'angry'], [84, 86, 'happy']]
    .map(([x, y, mood]) => {
      const el = document.createElement('div');
      el.className = 'guest';
      el.style.cssText = `left:${x}%;top:${y}%;z-index:${y}`;
      el.innerHTML = `<span>아아악!!</span><img src="assets/${mood}.webp" alt="" width="280" height="280" loading="lazy">`;
      square.appendChild(el);
      return [el.querySelector('img'), mood];
    });
  square.style.setProperty('--heat', 0.4);
  near(square, () => preload(['shout', 'rage']));
  let plazaBusy = false;
  $('plaza-go').onclick = () => {
    if (plazaBusy) return;
    plazaBusy = true;
    square.style.setProperty('--heat', 1);
    bigImg.src = 'assets/angry.webp';
    setTimeout(() => {
      square.classList.add('boom');
      bigImg.src = 'assets/rage.webp';
      guests.forEach(([im]) => { im.src = 'assets/shout.webp'; });
    }, 700);
    setTimeout(() => {
      square.classList.remove('boom');
      square.style.setProperty('--heat', 0.1);
      bigImg.src = 'assets/calm.webp';
      guests.forEach(([im, mood]) => { im.src = `assets/${mood}.webp`; });
      plazaBusy = false;
    }, 2600);
  };

  // ── 바닥 예약 버튼: 첫 화면·예약 칸이 보이면 숨긴다 ──
  const dock = $('dock'), seen = new Set();
  new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
    dock.classList.toggle('on', seen.size === 0);
  }).observe(document.querySelector('.hero'));
  new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
    dock.classList.toggle('on', seen.size === 0);
  }).observe($('reserve'));

  // ── 사전예약 ──
  const form = $('form'), error = $('error'), submit = $('submit'), all = $('all');
  const boxes = ['age14', 'privacy', 'beta', 'marketing'].map((n) => form.elements[n]);

  all.onchange = () => boxes.forEach((b) => { b.checked = all.checked; });
  boxes.forEach((b) => { b.onchange = () => { all.checked = boxes.every((x) => x.checked); }; });
  document.querySelectorAll('[data-toggle]').forEach((b) => {
    b.onclick = (e) => {
      e.preventDefault();
      const box = $(b.dataset.toggle);
      box.hidden = !box.hidden;
      b.textContent = box.hidden ? '내용 보기' : '접기';
      b.setAttribute('aria-expanded', String(!box.hidden));
    };
  });

  // 무엇이 빠졌는지 알려 주고 그 칸으로 데려간다.
  function fail(msg, field) {
    error.textContent = msg;
    error.hidden = false;
    form.elements.email.setAttribute('aria-invalid', String(field === form.elements.email));
    if (!field) return submit.before(error);
    field.closest('.field, .check-row, .check').after(error);
    field.focus({ preventScroll: true });
    field.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  if (!LIVE) {
    submit.disabled = true;
    submit.textContent = '사전예약은 곧 열려요';
    $('dock').textContent = '사전예약 곧 열려요 · 미리 보기';
  }

  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!LIVE) return;
    error.hidden = true;
    const f = form.elements;
    const email = f.email.value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return fail('이메일 주소를 다시 확인해 주세요.', f.email);
    if (!f.platform.value) return fail('쓰는 폰을 골라 주세요.', f.platform[0]);
    if (!f.age14.checked) return fail('만 14세 이상인지 확인해 주세요.', f.age14);
    if (!f.privacy.checked) return fail('개인정보 수집·이용에 동의해 주세요.', f.privacy);

    submit.disabled = true;
    submit.textContent = '예약하는 중…';
    try {
      const res = await fetch(API + '/waitlist', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email, platform: f.platform.value, age14: true, privacy: true,
          beta: f.beta.checked, marketing: f.marketing.checked,
        }),
        signal: AbortSignal.timeout?.(15000),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        return fail(body.message || '잠깐 문제가 생겼어요. 조금 뒤에 다시 해 주세요.');
      }
      form.hidden = true;
      if (myPot) $('done-title').textContent = `${myPot[1]} 손님, 자리 맡아 뒀어!`;
      $('done').hidden = false;
      $('done').focus({ preventScroll: true });
      dock.remove(); // 이미 예약했으니 바닥 버튼은 치운다
      $('done').scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch {
      // 연결 실패 문구는 브라우저마다 달라서(사파리는 "Load failed") 그대로 보여 주지 않는다.
      fail('연결이 잠깐 끊겼어요. 다시 해 주세요.');
    } finally {
      submit.disabled = false;
      submit.textContent = '첫 손님으로 예약하기';
    }
  };

  $('share').onclick = async () => {
    const data = { title: '부글부글', text: '아니 근데 이거 나만 열받아? 참지 말고 부글이한테 터뜨려.', url: new URL('./', location.href).href };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(data.url);
        $('share').textContent = '링크 복사했어요. 붙여넣기만 하면 돼요';
      }
    } catch { /* 공유 창을 닫은 경우 */ }
  };
})();
