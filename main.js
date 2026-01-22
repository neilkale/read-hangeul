// State
let sentences = []; // Array of { korean: string, english: string, words: string[] }
let currentSentenceIndex = 0;
let currentWordIndex = 0;
let showRomanization = true;

// DOM Elements
const inputView = document.getElementById('input-view');
const playView = document.getElementById('play-view');
const loadingView = document.getElementById('loading-view');
const textInput = document.getElementById('text-input');
const startBtn = document.getElementById('start-btn');
const koreanWord = document.getElementById('korean-word');
const romanization = document.getElementById('romanization');
const englishWord = document.getElementById('english-word');
const wordCount = document.getElementById('word-count');

// Korean Romanization (Revised Romanization of Korean)
const INITIALS = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const MEDIALS = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const FINALS = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'l', 'l', 'l', 'l', 'l', 'l', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];

// More accurate final consonant romanization for standalone
const FINALS_FULL = ['', 'g', 'kk', 'gs', 'n', 'nj', 'nh', 'd', 'l', 'lg', 'lm', 'lb', 'ls', 'lt', 'lp', 'lh', 'm', 'b', 'bs', 's', 'ss', 'ng', 'j', 'ch', 'k', 't', 'p', 'h'];

function romanize(text) {
  let result = '';
  
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    
    // Check if it's a Hangeul syllable (AC00-D7A3)
    if (code >= 0xAC00 && code <= 0xD7A3) {
      const syllableIndex = code - 0xAC00;
      const initialIndex = Math.floor(syllableIndex / 588);
      const medialIndex = Math.floor((syllableIndex % 588) / 28);
      const finalIndex = syllableIndex % 28;
      
      let initial = INITIALS[initialIndex];
      const medial = MEDIALS[medialIndex];
      const final = FINALS[finalIndex];
      
      // Handle initial 'ㄹ' -> 'r' at start, 'l' after vowel
      if (initialIndex === 5) { // ㄹ
        if (result.length === 0 || /[^aeiou]$/.test(result)) {
          initial = 'r';
        } else {
          initial = 'l';
        }
      }
      
      // Handle 'ㄴ' becoming 'n' 
      // Handle 'ㅇ' being silent at start
      
      result += initial + medial + final;
    } 
    // Check if it's a Hangeul Jamo (individual letters)
    else if (code >= 0x3131 && code <= 0x3163) {
      // Just pass through for now
      result += text[i];
    }
    // Non-Korean characters pass through
    else {
      result += text[i];
    }
  }
  
  return result;
}

// View Management
function showView(view) {
  inputView.classList.add('hidden');
  playView.classList.add('hidden');
  loadingView.classList.add('hidden');
  view.classList.remove('hidden');
}

// Parse text into sentences
function parseSentences(text) {
  // Split by line breaks and common sentence endings (. ! ? and Korean equivalents)
  return text
    .split(/(?<=[.!?。！？])\s*|\n+/)
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

// Parse sentence into words
function parseWords(sentence) {
  return sentence
    .split(/\s+/)
    .filter(word => word.length > 0);
}

// Translate sentences via API
async function translateSentences(sentenceList) {
  const response = await fetch('/api/translate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ words: sentenceList }),
  });

  if (!response.ok) {
    throw new Error('Translation failed');
  }

  const data = await response.json();
  return data.translations;
}

// Render the current sentence with highlighted word
function renderSentence() {
  const sentence = sentences[currentSentenceIndex];
  const words = sentence.words;
  const currentWord = words[currentWordIndex];
  
  // Build HTML with highlighted current word and romanization underneath
  const html = words.map((word, index) => {
    if (index === currentWordIndex) {
      const roman = showRomanization ? `<span class="romanization-inline">${romanize(word)}</span>` : '';
      return `<span class="word-container"><span class="highlight">${word}</span>${roman}</span>`;
    }
    return `<span class="word-container"><span>${word}</span></span>`;
  }).join(' ');
  
  koreanWord.innerHTML = html;
  koreanWord.classList.toggle('romanization-hidden', !showRomanization);
  romanization.style.display = 'none'; // Hide the old romanization element
  englishWord.textContent = sentence.english;
  
  // Update progress: sentence X of Y, word A of B
  const totalWords = sentences.reduce((sum, s) => sum + s.words.length, 0);
  const wordsCompleted = sentences.slice(0, currentSentenceIndex).reduce((sum, s) => sum + s.words.length, 0) + currentWordIndex + 1;
  wordCount.textContent = `${wordsCompleted} / ${totalWords}`;
}

// Toggle romanization visibility
function toggleRomanization() {
  showRomanization = !showRomanization;
  renderSentence();
}

// Display current state
function displayCurrentWord() {
  if (currentSentenceIndex >= sentences.length) {
    // End of all sentences - go back to input (keep text for re-practice)
    showView(inputView);
    textInput.focus();
    return;
  }

  renderSentence();
}

// Advance to next word
function nextWord() {
  const currentSentence = sentences[currentSentenceIndex];
  
  if (currentWordIndex < currentSentence.words.length - 1) {
    // Move to next word in current sentence
    currentWordIndex++;
  } else {
    // Move to next sentence
    currentSentenceIndex++;
    currentWordIndex = 0;
  }
  
  displayCurrentWord();
}

// Go back to previous word
function prevWord() {
  if (currentWordIndex > 0) {
    // Move to previous word in current sentence
    currentWordIndex--;
  } else if (currentSentenceIndex > 0) {
    // Move to last word of previous sentence
    currentSentenceIndex--;
    currentWordIndex = sentences[currentSentenceIndex].words.length - 1;
  }
  
  displayCurrentWord();
}

// Pronounce current word using Google Translate TTS (via proxy)
function pronounceWord() {
  if (currentSentenceIndex >= sentences.length) return;

  const word = sentences[currentSentenceIndex].words[currentWordIndex];
  const url = `/api/tts?text=${encodeURIComponent(word)}`;
  
  const audio = new Audio(url);
  audio.play().catch(err => {
    // Fallback to Web Speech API if proxy TTS fails
    console.log('Proxy TTS failed, using fallback:', err);
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'ko-KR';
    utterance.rate = 0.8;
    speechSynthesis.speak(utterance);
  });
}

// Start practice session
async function startPractice() {
  const text = textInput.value.trim();
  if (!text) {
    textInput.focus();
    return;
  }

  const sentenceList = parseSentences(text);
  if (sentenceList.length === 0) {
    textInput.focus();
    return;
  }

  showView(loadingView);

  try {
    // Translate all sentences
    const translations = await translateSentences(sentenceList);
    
    // Build sentence objects with words
    sentences = translations.map(t => ({
      korean: t.korean,
      english: t.english,
      words: parseWords(t.korean)
    }));
    
    currentSentenceIndex = 0;
    currentWordIndex = 0;
    showView(playView);
    displayCurrentWord();
  } catch (error) {
    console.error('Error:', error);
    alert('Failed to translate text. Please try again.');
    showView(inputView);
  }
}

// Keyboard event handler
function handleKeydown(event) {
  // Ignore if in input view and typing
  if (!playView.classList.contains('hidden')) {
    if (event.code === 'ArrowRight') {
      event.preventDefault();
      nextWord();
    } else if (event.code === 'ArrowLeft') {
      event.preventDefault();
      prevWord();
    } else if (event.code === 'Space') {
      event.preventDefault();
      pronounceWord();
    } else if (event.code === 'KeyR') {
      event.preventDefault();
      toggleRomanization();
    } else if (event.code === 'Escape') {
      event.preventDefault();
      showView(inputView);
      textInput.focus();
    }
  }
}

// Event Listeners
startBtn.addEventListener('click', startPractice);

textInput.addEventListener('keydown', (event) => {
  // Allow Cmd/Ctrl + Enter to start
  if (event.code === 'Enter' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    startPractice();
  }
});

document.addEventListener('keydown', handleKeydown);

// Mobile button controls
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const speakBtn = document.getElementById('speak-btn');
const romanBtn = document.getElementById('roman-btn');
const backBtn = document.getElementById('back-btn');

prevBtn.addEventListener('click', prevWord);
nextBtn.addEventListener('click', nextWord);
speakBtn.addEventListener('click', pronounceWord);
romanBtn.addEventListener('click', toggleRomanization);
backBtn.addEventListener('click', () => {
  showView(inputView);
  textInput.focus();
});

// Swipe gesture support
let touchStartX = 0;
let touchEndX = 0;

function handleSwipe() {
  const swipeThreshold = 50;
  const diff = touchEndX - touchStartX;
  
  if (Math.abs(diff) > swipeThreshold) {
    if (diff > 0) {
      prevWord(); // Swipe right = previous
    } else {
      nextWord(); // Swipe left = next
    }
  }
}

playView.addEventListener('touchstart', (e) => {
  touchStartX = e.changedTouches[0].screenX;
}, { passive: true });

playView.addEventListener('touchend', (e) => {
  touchEndX = e.changedTouches[0].screenX;
  handleSwipe();
}, { passive: true });

// Focus input on load
textInput.focus();
