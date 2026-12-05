// ============================================================
// OPTIONAL SPEAKING PRACTICE — shared across the Numbers Foundation
// Existing audio supplies the current model; all controls are authored in HTML.
// ============================================================
let nfAudioPanel = null;
let nfActiveRecognition = null;
let nfActivePanel = null;
const nfModels = new WeakMap();

function nfCaptureModel(utterance) {
    if (nfAudioPanel && utterance && /^ru/i.test(utterance.lang || '') && /[а-яё]/i.test(utterance.text)) {
        nfModels.set(nfAudioPanel, utterance.text);
    }
}

function nfNumberWords(value) {
    const units = ['ноль', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
    const tens = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
    const hundreds = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];
    if (value < 20) return units[value];
    const parts = [];
    if (value >= 100) parts.push(hundreds[Math.floor(value / 100)]);
    const rest = value % 100;
    if (rest >= 20) {
        parts.push(tens[Math.floor(rest / 10)]);
        if (rest % 10) parts.push(units[rest % 10]);
    } else if (rest) {
        parts.push(units[rest]);
    }
    return parts.join(' ');
}

function nfNormalize(text) {
    return String(text).toLowerCase().normalize('NFD').replace(/\u0301/g, '').normalize('NFC')
        .replace(/ё/g, 'е').replace(/\b\d{1,3}\b/g, digit => nfNumberWords(Number(digit)))
        .replace(/[^а-яa-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function nfMatches(expected, heard) {
    const a = nfNormalize(expected);
    const b = nfNormalize(heard);
    if (a === b) return true;
    if (/^\d{1,3}$/.test(String(heard).trim())) {
        const cardinal = a.split(' ').map(word => ({одна: 'один', одно: 'один', две: 'два'}[word] || word)).join(' ');
        if (cardinal === b) return true;
    }
    // The existential verb is optional in the Noun Exchange possession pattern.
    if (/^у (меня|тебя|него|нее|нас|вас|них) /.test(a)) {
        return a.replace(/ есть /g, ' ') === b.replace(/ есть /g, ' ');
    }
    return false;
}

function nfFeedback(panel, message, status = '') {
    panel.querySelector('.nf-result').textContent = message;
    panel.dataset.nfStatus = status;
}

function nfStop() {
    if (!nfActiveRecognition) return;
    const recognition = nfActiveRecognition;
    const panel = nfActivePanel;
    nfActiveRecognition = null;
    nfActivePanel = null;
    panel.querySelector('.nf-say').textContent = '🎙 Say It';
    panel.querySelector('.nf-say').disabled = false;
    nfFeedback(panel, 'Speaking practice stopped. Try again whenever you wish.');
    try { recognition.abort(); } catch (error) { /* Already ended. */ }
}

// Read the live model, never a hidden answer or a previous challenge.
function nfResolveTarget(panel) {
    if (panel.dataset.nfTarget) {
        return panel.dataset.nfTarget;
    }
    const audio = panel.previousElementSibling;
    if (audio && (audio.hidden || audio.disabled)) {
        return '';
    }
    const source = panel.dataset.nfSource;
    if (source) {
        return document.querySelector(source)?.textContent.trim() || '';
    }
    if (audio?.dataset.say && /[а-яё]/i.test(audio.dataset.say)) {
        return audio.dataset.say;
    }
    const visibleRussian = element => element && element.getClientRects().length &&
        getComputedStyle(element).visibility !== 'hidden' &&
        /[а-яё]/i.test(element.textContent);
    const inside = audio ? [...audio.querySelectorAll('[lang="ru"]')].filter(visibleRussian) : [];
    if (inside.length === 1) {
        return inside[0].textContent.trim();
    }
    return nfModels.get(panel) || '';
}

function nfCloseFeedback(panel) {
    if (nfActivePanel === panel) {
        nfStop();
    }
    panel.querySelector('.nf-heard').hidden = true;
    panel.querySelector('.nf-say').focus();
}

function nfStart(panel) {
    panel.querySelector('.nf-heard').hidden = false;
    if (nfActivePanel === panel) {
        nfFeedback(panel, 'Processing your speech…');
        panel.querySelector('.nf-say').disabled = true;
        try {
            nfActiveRecognition.stop();
        } catch (error) {
            nfStop();
        }
        return;
    }
    nfStop();
    const audio = panel.previousElementSibling;
    if (panel.hasAttribute('data-nf-model') && audio && (audio.hidden || audio.disabled)) {
        nfFeedback(panel, 'Complete the current challenge first.');
        return;
    }
    const transcript = panel.querySelector('.nf-transcript');
    transcript.textContent = '—';
    let expected = nfResolveTarget(panel);
    if (panel.hasAttribute('data-nf-noun')) {
        const number = document.getElementById('noun-exchange-number-result').textContent.trim();
        const noun = document.getElementById('noun-exchange-form-result').textContent.trim();
        const person = document.getElementById('noun-exchange-person-result').textContent.trim();
        expected = number !== '—' && noun ? `У ${person} есть ${number} ${noun}` : '';
    }
    // Recognition is useful even when an exercise has no exposed model.
    // In that case report the transcript without grading it.
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
        nfFeedback(panel, 'Speech recognition is unavailable in this browser. You can still practice aloud and continue.');
        return;
    }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    const recognition = new Recognition();
    recognition.lang = 'ru-RU';
    // Match the standalone diagnostic: continuous capture and explicit finish.
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    nfActiveRecognition = recognition;
    nfActivePanel = panel;
    const button = panel.querySelector('.nf-say');
    button.textContent = 'Starting…';
    button.disabled = true;
    nfFeedback(panel, 'Starting microphone… wait for Listening.');
    let finalText = '';
    let interimText = '';
    let errorText = '';
    recognition.onstart = () => {
        if (nfActiveRecognition !== recognition) return;
        button.textContent = '■ Finish Speaking';
        button.disabled = false;
        nfFeedback(panel, 'Listening… speak now, then select Finish Speaking.');
    };
    recognition.onresult = event => {
        if (nfActiveRecognition !== recognition) return;
        interimText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i];
            const text = result[0].transcript;
            if (result.isFinal) {
                finalText += text + ' ';
            } else {
                interimText += text + ' ';
            }
        }
        transcript.textContent = (finalText + interimText).trim() || '—';
        nfFeedback(panel, button.disabled ? 'Processing your speech…' : 'Listening… select Finish Speaking when done.');
    };
    recognition.onerror = event => {
        if (nfActiveRecognition !== recognition) return;
        const messages = {
            'not-allowed': 'Microphone permission was denied.',
            'audio-capture': 'No microphone was detected.',
            'no-speech': 'No speech was detected.',
            'network': 'Speech recognition service is unavailable.'
        };
        errorText = messages[event.error] || `Speech recognition error: ${event.error}`;
        nfFeedback(panel, errorText);
    };
    recognition.onend = () => {
        if (nfActiveRecognition !== recognition) return;
        nfActiveRecognition = null;
        nfActivePanel = null;
        button.textContent = '🎙 Say It';
        button.disabled = false;
        const heard = finalText.trim();
        if (!heard) {
            nfFeedback(panel, errorText || (interimText.trim() ? 'Only a provisional transcription was received. Try again.' : 'No final recognition result was received. Try again.'));
            return;
        }
        transcript.textContent = heard;
        if (errorText) {
            nfFeedback(panel, errorText + ' Partial result shown; not graded.');
        } else if (!expected) {
            nfFeedback(panel, 'Speech recognized. Compare with the Russian model.');
        } else {
            const match = nfMatches(expected, heard);
            nfFeedback(panel, match ? 'Recognized correctly!' : 'The recognition differs from the model. Try again.', match ? 'good' : 'retry');
        }
    };
    try {
        recognition.start();
    } catch (error) {
        nfActiveRecognition = null;
        nfActivePanel = null;
        button.textContent = '🎙 Say It';
        button.disabled = false;
        nfFeedback(panel, 'The microphone could not start. Try again or continue without speaking.');
    }
}

// Capture the model only from the original audio control clicked by the learner.
// Clear stale dynamic models on other interactions; never reveal a quiz answer.
document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.matches('.nf-close')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        nfCloseFeedback(button.closest('.nf-speaking'));
        return;
    }
    if (button.matches('.nf-say')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        nfStart(button.closest('.nf-speaking'));
        return;
    }
    nfStop();
    document.querySelectorAll('[data-nf-model]').forEach(panel => nfModels.delete(panel));
    const sibling = button.nextElementSibling;
    nfAudioPanel = sibling && sibling.matches('[data-nf-model]') ? sibling : null;
    if (nfAudioPanel) {
        const panel = nfAudioPanel;
        panel.querySelector('.nf-transcript').textContent = '—';
        nfFeedback(panel, 'Select Say It whenever you are ready.');
    }
    queueMicrotask(() => { nfAudioPanel = null; });
}, true);
document.addEventListener('change', event => {
    if (!event.target.closest('.nf-speaking')) {
        nfStop();
        document.querySelectorAll('[data-nf-model]').forEach(panel => nfModels.delete(panel));
    }
}, true);
window.addEventListener('pagehide', nfStop);

// Main reactor: use the exact same completion signals as the operator nodules.
function updateQuantumReactorIllumination() {
    const scene = document.getElementById("reactor-landing");
    if (!scene) {
        return;
    }

    const operators = ["multiply", "divide", "fractions", "percent"];
    let completed = 0;
    for (const operator of operators) {
        const nodule = scene.querySelector(`.reactor-nodule--${operator}`);
        const energized = nodule.classList.contains("is-energized");
        scene.classList.toggle(`has-${operator}`, energized);
        if (energized) {
            completed += 1;
        }
    }

    scene.classList.toggle("is-fully-energized", completed === 4);
    scene.querySelector(".reactor-activation-status").textContent = completed === 4
        ? "Quantum Math Reactor fully energized!"
        : `${completed} of 4 reactor segments energized.`;
}

// ==================================================
// NUMBERS FOUNDATION — FR-STYLE SHELL NAVIGATION
// This shell does not yet contain completed lesson activities.
// ==================================================

const numbersSections = [...document.querySelectorAll(".learning-stage")];
const numbersTabs = [...document.querySelectorAll(".stage-tab")];
const numbersRailSections = [...document.querySelectorAll(".journey-rail__section[data-stage]")];
const numbersProgressKey = "michaels-foundations-numbers-shell-progress-v1";

function readNumbersProgress() {
    try {
        return JSON.parse(localStorage.getItem(numbersProgressKey) || "{}");
    } catch (error) {
        return {};
    }
}

function saveNumbersProgress(progress) {
    try {
        localStorage.setItem(numbersProgressKey, JSON.stringify(progress));
    } catch (error) {
        console.warn("Numbers progress could not be saved.", error);
    }
}

function updateNumbersProgress() {
    const counts = {
        learn: { complete: 0, total: 4, id: "lesson-progress-count" },
        build: { complete: 0, total: 2, id: "exercise-progress-count" },
        practice: { complete: 0, total: 6, id: "practice-progress-count" },
        use: { complete: 0, total: 1, id: "use-progress-count" }
    };

    document.querySelectorAll("[data-progress-item]").forEach((section) => {
        const phase = section.dataset.progressItem;
        const checkbox = section.querySelector(".mark-complete");
        if (checkbox && checkbox.checked && counts[phase]) {
            counts[phase].complete++;
        }

        const railLink = document.querySelector(`.journey-rail a[href="#${section.id}"]`);
        const check = railLink?.querySelector(".journey-check");
        if (check) {
            check.textContent = checkbox?.checked ? "✓" : "";
        }
    });

    Object.values(counts).forEach((count) => {
        const element = document.getElementById(count.id);
        if (element) {
            element.textContent = `${count.complete}/${count.total}`;
        }
    });
}

function setNumbersActiveStage(stage) {
    numbersTabs.forEach((tab) => {
        const active = tab.dataset.stage === stage;
        tab.classList.toggle("stage-tab--active", active);
        tab.setAttribute("aria-pressed", String(active));
    });

    numbersRailSections.forEach((section) => {
        section.classList.toggle("journey-rail__section--current", section.dataset.stage === stage);
    });
}

numbersTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
        const stage = tab.dataset.stage;
        document.getElementById(`${stage}-phase`)?.scrollIntoView({ behavior: "smooth" });
        setNumbersActiveStage(stage);
    });
});

const savedNumbersProgress = readNumbersProgress();
document.querySelectorAll(".mark-complete").forEach((checkbox) => {
    checkbox.checked = savedNumbersProgress[checkbox.dataset.completion] === true;
    checkbox.addEventListener("change", () => {
        savedNumbersProgress[checkbox.dataset.completion] = checkbox.checked;
        saveNumbersProgress(savedNumbersProgress);
        updateNumbersProgress();
    });
});

updateNumbersProgress();

// Keep the right-side tabs and Journey Rail synchronized while scrolling.
if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length) {
            visible.sort((a, b) => b.intersectionRatio - a.intersectionRatio);
            setNumbersActiveStage(visible[0].target.dataset.stage);
        }
    }, { rootMargin: "-10% 0px -40% 0px", threshold: [0, 0.1, 0.3] });
    numbersSections.forEach((section) => observer.observe(section));
}

// Existing shell's listen/speak controls are retained as optional hooks for
// future content, but are not fabricated in the empty lesson sections.
document.querySelectorAll(".listen-button[data-audio]").forEach((button) => {
    button.addEventListener("click", () => {
        const audio = new Audio(button.dataset.audio);
        audio.play().catch((error) => console.warn("Audio playback unavailable:", error));
    });
});

document.querySelectorAll(".speak-button[data-target]").forEach((button) => {
    button.addEventListener("click", () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const component = button.closest(".speaking-component");
        if (!SpeechRecognition || !component) {
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = "ru-RU";
        recognition.interimResults = false;
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            const heardBox = component.querySelector(".heard-text");
            const resultBox = component.querySelector(".result-text");
            if (heardBox) {
                heardBox.textContent = `I heard: ${transcript}`;
            }
            if (resultBox) {
                const correct = transcript.toLowerCase().includes(button.dataset.target.toLowerCase());
                resultBox.textContent = correct ? "You said it correctly" : "Almost! Try again";
                resultBox.style.color = correct ? "green" : "red";
            }
        };
        recognition.start();
    });
});


// ============================================================
// LESSON 1 — LISTENING AND NUMBER MATCHING
// All controls and matching choices are authored in HTML.
// ============================================================

const lessonOneSpeech = window.speechSynthesis || null;
const lessonOneAudioStatus = document.getElementById("numbers-audio-status");
const lessonOneNumbers = [
    "ноль",
    "один",
    "два",
    "три",
    "четыре",
    "пять",
    "шесть",
    "семь",
    "восемь",
    "девять",
    "десять"
];

let lessonOnePlayAllActive = false;

function stopLessonOneAudio() {
    lessonOnePlayAllActive = false;

    if (lessonOneSpeech) {
        lessonOneSpeech.cancel();
    }

    if (lessonOneAudioStatus) {
        lessonOneAudioStatus.textContent = "Playback stopped.";
    }
}

function speakLessonOneNumber(word, onFinished) {
    if (!lessonOneSpeech || !window.SpeechSynthesisUtterance) {
        lessonOneAudioStatus.textContent = "Speech playback is not available in this browser.";
        return;
    }

    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "ru-RU";
    utterance.rate = 0.85;

    const russianVoice = lessonOneSpeech.getVoices().find((voice) => {
        return voice.lang.toLowerCase().startsWith("ru");
    });

    if (russianVoice) {
        utterance.voice = russianVoice;
    }

    utterance.onend = () => {
        if (typeof onFinished === "function") {
            onFinished();
        }
    };

    utterance.onerror = () => {
        lessonOnePlayAllActive = false;
        lessonOneAudioStatus.textContent = "Speech playback was interrupted or unavailable.";
    };

    lessonOneAudioStatus.textContent = `Listening: ${word}`;
    nfCaptureModel(utterance);
        lessonOneSpeech.speak(utterance);
}

function playLessonOneSequence(index) {
    if (!lessonOnePlayAllActive) {
        return;
    }

    if (index >= lessonOneNumbers.length) {
        lessonOnePlayAllActive = false;
        lessonOneAudioStatus.textContent = "Finished playing numbers 0–10.";
        return;
    }

    speakLessonOneNumber(lessonOneNumbers[index], () => {
        playLessonOneSequence(index + 1);
    });
}

document.querySelectorAll(".number-listen").forEach((button) => {
    button.addEventListener("click", () => {
        stopLessonOneAudio();
        speakLessonOneNumber(button.dataset.say);
    });
});

document.getElementById("numbers-play-all")?.addEventListener("click", () => {
    stopLessonOneAudio();
    lessonOnePlayAllActive = true;
    playLessonOneSequence(0);
});

document.getElementById("numbers-stop-audio")?.addEventListener("click", () => {
    stopLessonOneAudio();
});

const lessonOneMatchColumns = {
    russian: document.getElementById("numbers-russian-choices"),
    english: document.getElementById("numbers-english-choices")
};

const lessonOneMatchFeedback = document.getElementById("numbers-match-feedback");
let lessonOneMatchSelections = {
    russian: null,
    english: null
};
let lessonOneMatchedCount = 0;

function updateLessonOneMatchFeedback(message) {
    lessonOneMatchFeedback.textContent = message;
}

function clearLessonOneSelection() {
    Object.values(lessonOneMatchSelections).forEach((button) => {
        if (button) {
            button.classList.remove("is-selected");
            button.setAttribute("aria-pressed", "false");
        }
    });

    lessonOneMatchSelections = {
        russian: null,
        english: null
    };
}

function checkLessonOneMatch() {
    const russian = lessonOneMatchSelections.russian;
    const english = lessonOneMatchSelections.english;

    if (!russian || !english) {
        return;
    }

    if (russian.dataset.matchValue === english.dataset.matchValue) {
        russian.classList.add("is-matched");
        english.classList.add("is-matched");
        russian.disabled = true;
        english.disabled = true;
        lessonOneMatchedCount += 1;

        clearLessonOneSelection();

        if (lessonOneMatchedCount === 11) {
            updateLessonOneMatchFeedback("Excellent! You matched all 11 numbers. You can reset and replay.");
        } else {
            updateLessonOneMatchFeedback(`Correct! Matched: ${lessonOneMatchedCount} of 11 pairs.`);
        }
    } else {
        clearLessonOneSelection();
        updateLessonOneMatchFeedback(`Not quite. Try another pair. Matched: ${lessonOneMatchedCount} of 11.`);
    }
}


/**
 * Pronounce the selected matching tile in its own language.
 * English tiles use an English voice; Russian tiles use a Russian voice.
 */
function speakLessonOneMatchTile(button) {
    if (!lessonOneSpeech || !window.SpeechSynthesisUtterance) {
        updateLessonOneMatchFeedback("Speech playback is not supported by this browser.");
        return;
    }

    // Stop any earlier utterance or Play All sequence before speaking the tile.
    stopLessonOneAudio();

    const language = button.dataset.matchSide === "russian" ? "ru-RU" : "en-US";
    const word = button.textContent.trim();
    const utterance = new SpeechSynthesisUtterance(word);

    utterance.lang = language;
    utterance.rate = 0.85;

    const matchingVoice = lessonOneSpeech.getVoices().find((voice) => {
        return voice.lang.toLowerCase().startsWith(language.slice(0, 2).toLowerCase());
    });

    if (matchingVoice) {
        utterance.voice = matchingVoice;
    }

    nfCaptureModel(utterance);
        lessonOneSpeech.speak(utterance);
}

document.querySelectorAll(".match-choice").forEach((button) => {
    button.setAttribute("aria-pressed", "false");

    button.addEventListener("click", () => {
        const side = button.dataset.matchSide;

        // Speak every tile as soon as it is selected, even if the pair is incorrect.
        // All tile buttons are defined in HTML; JavaScript only attaches behavior.
        speakLessonOneMatchTile(button);

        const previous = lessonOneMatchSelections[side];

        if (previous) {
            previous.classList.remove("is-selected");
            previous.setAttribute("aria-pressed", "false");
        }

        lessonOneMatchSelections[side] = button;
        button.classList.add("is-selected");
        button.setAttribute("aria-pressed", "true");
        checkLessonOneMatch();
    });
});

function shuffleLessonOneButtons(container) {
    const buttons = Array.from(container.querySelectorAll(".match-choice"));

    for (let index = buttons.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [buttons[index], buttons[randomIndex]] = [buttons[randomIndex], buttons[index]];
    }

    buttons.forEach((button) => {
        container.appendChild(button);
    });
}

document.getElementById("numbers-match-reset")?.addEventListener("click", () => {
    clearLessonOneSelection();
    lessonOneMatchedCount = 0;

    document.querySelectorAll(".match-choice").forEach((button) => {
        button.disabled = false;
        button.classList.remove("is-matched");
        button.setAttribute("aria-pressed", "false");
    });

    shuffleLessonOneButtons(lessonOneMatchColumns.russian);
    shuffleLessonOneButtons(lessonOneMatchColumns.english);
    updateLessonOneMatchFeedback("New round! Matched: 0 of 11 pairs.");
});


// ============================================================
// LESSON 2 — NUMBERS 11–19: AUDIO AND NUMBER BUILDER
// The nine stem buttons and three ending buttons are in HTML.
// JavaScript only changes their order, state, and behavior.
// ============================================================

const lessonTwoWords = [
    { number: 11, word: "одиннадцать", stem: "один" },
    { number: 12, word: "двенадцать", stem: "две" },
    { number: 13, word: "тринадцать", stem: "три" },
    { number: 14, word: "четырнадцать", stem: "четыр" },
    { number: 15, word: "пятнадцать", stem: "пят" },
    { number: 16, word: "шестнадцать", stem: "шест" },
    { number: 17, word: "семнадцать", stem: "сем" },
    { number: 18, word: "восемнадцать", stem: "восем" },
    { number: 19, word: "девятнадцать", stem: "девят" }
];

const lessonTwoSpeech = window.speechSynthesis || null;
const lessonTwoAudioStatus = document.getElementById("numbers-two-audio-status");
const lessonTwoFeedback = document.getElementById("numbers-two-feedback");
const lessonTwoProgress = document.getElementById("numbers-two-progress");
const lessonTwoTarget = document.getElementById("numbers-two-target");
const lessonTwoStemDisplay = document.getElementById("numbers-two-selected-stem");
const lessonTwoEndingDisplay = document.getElementById("numbers-two-selected-ending");
const lessonTwoStemBank = document.getElementById("numbers-two-stem-bank");
const lessonTwoCheckButton = document.getElementById("numbers-two-check");
const lessonTwoNextButton = document.getElementById("numbers-two-next");

let lessonTwoSpeechSequence = false;
let lessonTwoRound = [];
let lessonTwoRoundIndex = 0;
let lessonTwoSelectedStem = "";
let lessonTwoSelectedEnding = "";
let lessonTwoAnswerCorrect = false;
let lessonTwoRoundComplete = false;

function stopLessonTwoSpeech() {
    lessonTwoSpeechSequence = false;

    if (lessonTwoSpeech) {
        lessonTwoSpeech.cancel();
    }
}

function speakLessonTwo(word, onFinished) {
    if (!lessonTwoSpeech || !window.SpeechSynthesisUtterance) {
        if (lessonTwoAudioStatus) {
            lessonTwoAudioStatus.textContent =
                "Russian speech playback is unavailable in this browser.";
        }

        return;
    }

    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "ru-RU";
    utterance.rate = 0.85;

    const russianVoice = lessonTwoSpeech.getVoices().find((voice) => {
        return voice.lang.toLowerCase().startsWith("ru");
    });

    if (russianVoice) {
        utterance.voice = russianVoice;
    }

    utterance.onend = () => {
        if (typeof onFinished === "function") {
            onFinished();
        }
    };

    utterance.onerror = () => {
        lessonTwoSpeechSequence = false;

        if (lessonTwoAudioStatus) {
            lessonTwoAudioStatus.textContent =
                "Speech playback was interrupted or unavailable.";
        }
    };

    if (lessonTwoAudioStatus) {
        lessonTwoAudioStatus.textContent = `Listening: ${word}`;
    }

    nfCaptureModel(utterance);
        lessonTwoSpeech.speak(utterance);
}

function playLessonTwoSequence(index) {
    if (!lessonTwoSpeechSequence) {
        return;
    }

    if (index >= lessonTwoWords.length) {
        lessonTwoSpeechSequence = false;
        lessonTwoAudioStatus.textContent = "Finished playing numbers 11–19.";
        return;
    }

    speakLessonTwo(lessonTwoWords[index].word, () => {
        playLessonTwoSequence(index + 1);
    });
}

document.querySelectorAll(".numbers-two-listen").forEach((button) => {
    button.addEventListener("click", () => {
        stopLessonTwoSpeech();
        speakLessonTwo(button.dataset.say);
    });
});

document.getElementById("numbers-two-play-all")?.addEventListener("click", () => {
    stopLessonTwoSpeech();
    lessonTwoSpeechSequence = true;
    playLessonTwoSequence(0);
});

document.getElementById("numbers-two-stop")?.addEventListener("click", () => {
    stopLessonTwoSpeech();
    lessonTwoAudioStatus.textContent = "Playback stopped.";
});

function shuffleLessonTwoItems(items) {
    const shuffled = [...items];

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));

        [shuffled[index], shuffled[randomIndex]] = [
            shuffled[randomIndex],
            shuffled[index]
        ];
    }

    return shuffled;
}

function selectNewLessonTwoRound() {
    const previousNumbers = lessonTwoRound
        .map((item) => item.number)
        .sort((first, second) => first - second)
        .join(",");

    let candidates = [];
    let candidateNumbers = "";

    do {
        candidates = shuffleLessonTwoItems(lessonTwoWords).slice(0, 3);

        candidateNumbers = candidates
            .map((item) => item.number)
            .sort((first, second) => first - second)
            .join(",");
    } while (candidateNumbers === previousNumbers);

    lessonTwoRound = candidates;
    lessonTwoRoundIndex = 0;
    lessonTwoRoundComplete = false;
}

function shuffleLessonTwoStemButtons() {
    if (!lessonTwoStemBank) {
        return;
    }

    const buttons = shuffleLessonTwoItems(
        Array.from(lessonTwoStemBank.querySelectorAll(".numbers-two-stem"))
    );

    buttons.forEach((button) => {
        lessonTwoStemBank.appendChild(button);
    });
}

function updateLessonTwoSelection() {
    lessonTwoStemDisplay.textContent = lessonTwoSelectedStem || "?";
    lessonTwoEndingDisplay.textContent = lessonTwoSelectedEnding || "?";

    document.querySelectorAll(".numbers-two-stem").forEach((button) => {
        button.setAttribute(
            "aria-pressed",
            String(button.dataset.stem === lessonTwoSelectedStem)
        );
    });

    document.querySelectorAll(".numbers-two-ending").forEach((button) => {
        button.setAttribute(
            "aria-pressed",
            String(button.dataset.ending === lessonTwoSelectedEnding)
        );
    });
}

function showLessonTwoQuestion() {
    const question = lessonTwoRound[lessonTwoRoundIndex];

    lessonTwoSelectedStem = "";
    lessonTwoSelectedEnding = "";
    lessonTwoAnswerCorrect = false;

    lessonTwoTarget.textContent = question.number;
    lessonTwoProgress.textContent = `Number ${lessonTwoRoundIndex + 1} of 3`;
    lessonTwoFeedback.textContent = "Choose two pieces to begin.";
    lessonTwoCheckButton.disabled = false;
    lessonTwoNextButton.disabled = true;
    lessonTwoNextButton.textContent =
        lessonTwoRoundIndex === 2 ? "Finish Round ✓" : "Next Number →";

    shuffleLessonTwoStemButtons();
    updateLessonTwoSelection();
}

function selectLessonTwoPiece(button, type) {
    if (lessonTwoAnswerCorrect || lessonTwoRoundComplete) {
        return;
    }

    if (type === "stem") {
        lessonTwoSelectedStem = button.dataset.stem;
    } else {
        lessonTwoSelectedEnding = button.dataset.ending;
    }

    lessonTwoFeedback.textContent = "Ready to check your answer?";
    updateLessonTwoSelection();
}

document.querySelectorAll(".numbers-two-stem").forEach((button) => {
    button.addEventListener("click", () => {
        selectLessonTwoPiece(button, "stem");
    });
});

document.querySelectorAll(".numbers-two-ending").forEach((button) => {
    button.addEventListener("click", () => {
        selectLessonTwoPiece(button, "ending");
    });
});

lessonTwoCheckButton?.addEventListener("click", () => {
    if (!lessonTwoSelectedStem || !lessonTwoSelectedEnding) {
        lessonTwoFeedback.textContent =
            "Choose both a first piece and an ending.";
        return;
    }

    const question = lessonTwoRound[lessonTwoRoundIndex];
    const constructed = lessonTwoSelectedStem + lessonTwoSelectedEnding;

    if (constructed === question.word) {
        lessonTwoAnswerCorrect = true;
        lessonTwoFeedback.textContent =
            `Correct! ${question.word} means ${question.number}.`;
        lessonTwoCheckButton.disabled = true;
        lessonTwoNextButton.disabled = false;

        stopLessonTwoSpeech();
        speakLessonTwo(question.word);
    } else {
        lessonTwoFeedback.textContent =
            "Not quite. Look closely at the first piece and try again.";
    }
});

lessonTwoNextButton?.addEventListener("click", () => {
    if (!lessonTwoAnswerCorrect) {
        return;
    }

    if (lessonTwoRoundIndex === 2) {
        lessonTwoRoundComplete = true;
        lessonTwoProgress.textContent = "Round complete — 3 of 3!";
        lessonTwoFeedback.textContent =
            "Excellent! You built all three numbers. " +
            "Select Reset & New Numbers for another set.";
        lessonTwoNextButton.disabled = true;
        return;
    }

    lessonTwoRoundIndex += 1;
    showLessonTwoQuestion();
});

document.getElementById("numbers-two-reset")?.addEventListener("click", () => {
    stopLessonTwoSpeech();
    selectNewLessonTwoRound();
    showLessonTwoQuestion();
    lessonTwoFeedback.textContent =
        "New numbers, new challenge! Choose two pieces.";
});

if (lessonTwoTarget) {
    selectNewLessonTwoRound();
    showLessonTwoQuestion();
}


// ============================================================
// LESSON 3 — THE TENS DETECTIVE
// Three unique numbers per round, with a different set on reset.
// Answer buttons are authored in HTML; no controls are created.
// ============================================================

const lessonThreeNumbers = [
    {
        number: 20,
        word: "двадцать",
        distractors: ["двенадцать", "двести"],
        hint: "Twenty is двадцать. Compare it with twelve: двенадцать."
    },
    {
        number: 30,
        word: "тридцать",
        distractors: ["тринадцать", "триста"],
        hint: "Thirty ends in -дцать, not the teen ending -надцать."
    },
    {
        number: 40,
        word: "сорок",
        distractors: ["четырнадцать", "четыредесят"],
        hint: "Forty is a special form: сорок. It does not use -десят."
    },
    {
        number: 50,
        word: "пятьдесят",
        distractors: ["пятнадцать", "пятьсот"],
        hint: "Fifty uses the -десят pattern: пятьдесят."
    },
    {
        number: 60,
        word: "шестьдесят",
        distractors: ["шестнадцать", "шестьсот"],
        hint: "Sixty uses -десят: шестьдесят."
    },
    {
        number: 70,
        word: "семьдесят",
        distractors: ["семнадцать", "семьсот"],
        hint: "Seventy is семьдесят. Listen for stress on the first part."
    },
    {
        number: 80,
        word: "восемьдесят",
        distractors: ["восемнадцать", "восемьсот"],
        hint: "Eighty uses -десят: восемьдесят."
    },
    {
        number: 90,
        word: "девяносто",
        distractors: ["девятьдесят", "девятнадцать"],
        hint: "Ninety is another special form: девяносто."
    }
];

const lessonThreeSpeech = window.speechSynthesis || null;
const lessonThreeAudioStatus = document.getElementById("numbers-three-audio-status");
const lessonThreeProgress = document.getElementById("numbers-three-progress");
const lessonThreeTarget = document.getElementById("numbers-three-target");
const lessonThreeFeedback = document.getElementById("numbers-three-feedback");
const lessonThreeChoiceBank = document.getElementById("numbers-three-choice-bank");
const lessonThreeChoiceButtons = Array.from(
    document.querySelectorAll(".numbers-three-choice")
);
const lessonThreeCheckButton = document.getElementById("numbers-three-check");
const lessonThreeNextButton = document.getElementById("numbers-three-next");

const lessonThreeSpokenWords = [
    "десять",
    "двадцать",
    "тридцать",
    "сорок",
    "пятьдесят",
    "шестьдесят",
    "семьдесят",
    "восемьдесят",
    "девяносто"
];

let lessonThreePlayAllActive = false;
let lessonThreeRound = [];
let lessonThreeRoundIndex = 0;
let lessonThreeSelectedButton = null;
let lessonThreeAnswerCorrect = false;
let lessonThreeRoundComplete = false;

function stopLessonThreeSpeech() {
    lessonThreePlayAllActive = false;

    if (lessonThreeSpeech) {
        lessonThreeSpeech.cancel();
    }
}

function speakLessonThreeNumber(word, onFinished) {
    if (!lessonThreeSpeech || !window.SpeechSynthesisUtterance) {
        if (lessonThreeAudioStatus) {
            lessonThreeAudioStatus.textContent =
                "Russian speech playback is unavailable in this browser.";
        }

        return;
    }

    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "ru-RU";
    utterance.rate = 0.85;

    const russianVoice = lessonThreeSpeech.getVoices().find((voice) => {
        return voice.lang.toLowerCase().startsWith("ru");
    });

    if (russianVoice) {
        utterance.voice = russianVoice;
    }

    utterance.onend = () => {
        if (typeof onFinished === "function") {
            onFinished();
        }
    };

    utterance.onerror = () => {
        lessonThreePlayAllActive = false;

        if (lessonThreeAudioStatus) {
            lessonThreeAudioStatus.textContent =
                "Speech playback was interrupted or unavailable.";
        }
    };

    if (lessonThreeAudioStatus) {
        lessonThreeAudioStatus.textContent = `Listening: ${word}`;
    }

    nfCaptureModel(utterance);
        lessonThreeSpeech.speak(utterance);
}

function playLessonThreeSequence(index) {
    if (!lessonThreePlayAllActive) {
        return;
    }

    if (index >= lessonThreeSpokenWords.length) {
        lessonThreePlayAllActive = false;
        lessonThreeAudioStatus.textContent =
            "Finished playing the tens from 10 to 90.";
        return;
    }

    speakLessonThreeNumber(lessonThreeSpokenWords[index], () => {
        playLessonThreeSequence(index + 1);
    });
}

document.querySelectorAll(".numbers-three-listen").forEach((button) => {
    button.addEventListener("click", () => {
        stopLessonThreeSpeech();
        speakLessonThreeNumber(button.dataset.say);
    });
});

document.getElementById("numbers-three-play-all")?.addEventListener("click", () => {
    stopLessonThreeSpeech();
    lessonThreePlayAllActive = true;
    playLessonThreeSequence(0);
});

document.getElementById("numbers-three-stop")?.addEventListener("click", () => {
    stopLessonThreeSpeech();
    lessonThreeAudioStatus.textContent = "Playback stopped.";
});

function shuffleLessonThreeItems(items) {
    const shuffled = [...items];

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));

        [shuffled[index], shuffled[randomIndex]] = [
            shuffled[randomIndex],
            shuffled[index]
        ];
    }

    return shuffled;
}

function selectNewLessonThreeRound() {
    const previousNumbers = lessonThreeRound.map((item) => item.number);
    const previousKey = [...previousNumbers].sort((a, b) => a - b).join(",");

    let newRound = [];
    let newKey = "";

    do {
        newRound = shuffleLessonThreeItems(lessonThreeNumbers).slice(0, 3);
        newKey = newRound
            .map((item) => item.number)
            .sort((a, b) => a - b)
            .join(",");
    } while (newKey === previousKey);

    lessonThreeRound = newRound;
    lessonThreeRoundIndex = 0;
    lessonThreeRoundComplete = false;
}

function clearLessonThreeSelection() {
    lessonThreeSelectedButton = null;

    lessonThreeChoiceButtons.forEach((button) => {
        button.setAttribute("aria-pressed", "false");
    });
}

function showLessonThreeQuestion() {
    const question = lessonThreeRound[lessonThreeRoundIndex];
    const options = shuffleLessonThreeItems([
        question.word,
        ...question.distractors
    ]);

    clearLessonThreeSelection();
    lessonThreeAnswerCorrect = false;

    lessonThreeTarget.textContent = question.number;
    lessonThreeProgress.textContent = `Number ${lessonThreeRoundIndex + 1} of 3`;
    lessonThreeFeedback.textContent = "Select an answer to begin.";
    lessonThreeCheckButton.disabled = false;
    lessonThreeNextButton.disabled = true;
    lessonThreeNextButton.textContent =
        lessonThreeRoundIndex === 2 ? "Finish Round ✓" : "Next Number →";

    lessonThreeChoiceButtons.forEach((button, index) => {
        button.textContent = options[index];
        button.dataset.answer = options[index];
        button.disabled = false;
    });

    // Rearrange existing HTML-authored buttons rather than creating new ones.
    shuffleLessonThreeItems(lessonThreeChoiceButtons).forEach((button) => {
        lessonThreeChoiceBank.appendChild(button);
    });
}

lessonThreeChoiceButtons.forEach((button) => {
    button.addEventListener("click", () => {
        if (lessonThreeAnswerCorrect || lessonThreeRoundComplete) {
            return;
        }

        clearLessonThreeSelection();
        lessonThreeSelectedButton = button;
        button.setAttribute("aria-pressed", "true");
        lessonThreeFeedback.textContent = "Ready to check your answer?";
    });
});

lessonThreeCheckButton?.addEventListener("click", () => {
    if (!lessonThreeSelectedButton) {
        lessonThreeFeedback.textContent = "Choose one of the three answers.";
        return;
    }

    const question = lessonThreeRound[lessonThreeRoundIndex];

    if (lessonThreeSelectedButton.dataset.answer === question.word) {
        lessonThreeAnswerCorrect = true;
        lessonThreeFeedback.textContent =
            `Correct! ${question.word} means ${question.number}. ${question.hint}`;
        lessonThreeCheckButton.disabled = true;
        lessonThreeNextButton.disabled = false;

        stopLessonThreeSpeech();
        speakLessonThreeNumber(question.word);
    } else {
        lessonThreeFeedback.textContent =
            `Not quite. ${question.hint} Try another answer.`;
    }
});

lessonThreeNextButton?.addEventListener("click", () => {
    if (!lessonThreeAnswerCorrect) {
        return;
    }

    if (lessonThreeRoundIndex === 2) {
        lessonThreeRoundComplete = true;
        lessonThreeProgress.textContent = "Round complete — 3 of 3!";
        lessonThreeFeedback.textContent =
            "Excellent detective work! You solved all three numbers. " +
            "Select Reset & New Numbers for another set.";
        lessonThreeNextButton.disabled = true;
        return;
    }

    lessonThreeRoundIndex += 1;
    showLessonThreeQuestion();
});

document.getElementById("numbers-three-reset")?.addEventListener("click", () => {
    stopLessonThreeSpeech();
    selectNewLessonThreeRound();
    showLessonThreeQuestion();
    lessonThreeFeedback.textContent =
        "A new set of three numbers is ready. Find the first answer!";
});

if (lessonThreeTarget && lessonThreeChoiceButtons.length === 3) {
    selectNewLessonThreeRound();
    showLessonThreeQuestion();
}

// ============================================================
// LESSON 4 — HUNDREDS WORKSHOP
// Three different numbers per round. Reset changes the set.
// All answer buttons already exist in the HTML.
// ============================================================

const lessonFourNumbers = [
    { number: 100, word: "сто", distractors: ["сто́т", "десять"], hint: "One hundred is simply сто." },
    { number: 200, word: "двести", distractors: ["двасот", "двадцать"], hint: "Two hundred has a special form: двести." },
    { number: 300, word: "триста", distractors: ["тридцать", "тринадцать"], hint: "Three hundred is триста, with -ста." },
    { number: 400, word: "четыреста", distractors: ["четыресот", "сорок"], hint: "Four hundred is четыреста, with -ста." },
    { number: 500, word: "пятьсот", distractors: ["пятьдесят", "пятнадцать"], hint: "Five hundred uses -сот: пятьсот." },
    { number: 600, word: "шестьсот", distractors: ["шестьдесят", "шестнадцать"], hint: "Six hundred uses -сот: шестьсот." },
    { number: 700, word: "семьсот", distractors: ["семьдесят", "семнадцать"], hint: "Seven hundred uses -сот: семьсот." },
    { number: 800, word: "восемьсот", distractors: ["восемьдесят", "восемнадцать"], hint: "Eight hundred uses -сот: восемьсот." },
    { number: 900, word: "девятьсот", distractors: ["девяносто", "девятнадцать"], hint: "Nine hundred uses -сот: девятьсот." }
];

const lessonFourSpeech = window.speechSynthesis || null;
const lessonFourAudioStatus = document.getElementById("numbers-four-audio-status");
const lessonFourProgress = document.getElementById("numbers-four-progress");
const lessonFourTarget = document.getElementById("numbers-four-target");
const lessonFourFeedback = document.getElementById("numbers-four-feedback");
const lessonFourChoiceBank = document.getElementById("numbers-four-choice-bank");
const lessonFourChoiceButtons = Array.from(document.querySelectorAll(".numbers-four-choice"));
const lessonFourCheck = document.getElementById("numbers-four-check");
const lessonFourNext = document.getElementById("numbers-four-next");

let lessonFourPlayAll = false;
let lessonFourRound = [];
let lessonFourIndex = 0;
let lessonFourSelection = null;
let lessonFourCorrect = false;
let lessonFourComplete = false;

function stopLessonFourSpeech() {
    lessonFourPlayAll = false;

    if (lessonFourSpeech) {
        lessonFourSpeech.cancel();
    }
}

function speakLessonFourNumber(word, finished) {
    if (!lessonFourSpeech || !window.SpeechSynthesisUtterance) {
        lessonFourAudioStatus.textContent = "Speech playback is unavailable in this browser.";
        return;
    }

    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "ru-RU";
    utterance.rate = 0.85;

    const voice = lessonFourSpeech.getVoices().find((item) => {
        return item.lang.toLowerCase().startsWith("ru");
    });

    if (voice) {
        utterance.voice = voice;
    }

    utterance.onend = () => {
        if (typeof finished === "function") {
            finished();
        }
    };

    utterance.onerror = () => {
        lessonFourPlayAll = false;
        lessonFourAudioStatus.textContent = "Speech playback was interrupted or unavailable.";
    };

    lessonFourAudioStatus.textContent = `Listening: ${word}`;
    nfCaptureModel(utterance);
        lessonFourSpeech.speak(utterance);
}

function playLessonFourSequence(index) {
    if (!lessonFourPlayAll) {
        return;
    }

    if (index >= lessonFourNumbers.length) {
        lessonFourPlayAll = false;
        lessonFourAudioStatus.textContent = "Finished playing hundreds 100–900.";
        return;
    }

    speakLessonFourNumber(lessonFourNumbers[index].word, () => {
        playLessonFourSequence(index + 1);
    });
}

document.querySelectorAll(".numbers-four-listen").forEach((button) => {
    button.addEventListener("click", () => {
        stopLessonFourSpeech();
        speakLessonFourNumber(button.dataset.say);
    });
});

document.getElementById("numbers-four-play-all")?.addEventListener("click", () => {
    stopLessonFourSpeech();
    lessonFourPlayAll = true;
    playLessonFourSequence(0);
});

document.getElementById("numbers-four-stop")?.addEventListener("click", () => {
    stopLessonFourSpeech();
    lessonFourAudioStatus.textContent = "Playback stopped.";
});

function shuffleLessonFour(items) {
    const result = [...items];

    for (let index = result.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
    }

    return result;
}

function newLessonFourRound() {
    const previousKey = lessonFourRound
        .map((item) => item.number)
        .sort((a, b) => a - b)
        .join(",");

    let candidate = [];
    let candidateKey = "";

    do {
        candidate = shuffleLessonFour(lessonFourNumbers).slice(0, 3);
        candidateKey = candidate
            .map((item) => item.number)
            .sort((a, b) => a - b)
            .join(",");
    } while (candidateKey === previousKey);

    lessonFourRound = candidate;
    lessonFourIndex = 0;
    lessonFourComplete = false;
}

function clearLessonFourSelection() {
    lessonFourSelection = null;

    lessonFourChoiceButtons.forEach((button) => {
        button.setAttribute("aria-pressed", "false");
    });
}

function showLessonFourQuestion() {
    const question = lessonFourRound[lessonFourIndex];
    const choices = shuffleLessonFour([question.word, ...question.distractors]);

    clearLessonFourSelection();
    lessonFourCorrect = false;
    lessonFourTarget.textContent = question.number;
    lessonFourProgress.textContent = `Number ${lessonFourIndex + 1} of 3`;
    lessonFourFeedback.textContent = "Select an answer to begin.";
    lessonFourCheck.disabled = false;
    lessonFourNext.disabled = true;
    lessonFourNext.textContent = lessonFourIndex === 2 ? "Finish Round ✓" : "Next Number →";

    lessonFourChoiceButtons.forEach((button, index) => {
        button.textContent = choices[index];
        button.dataset.answer = choices[index];
    });

    shuffleLessonFour(lessonFourChoiceButtons).forEach((button) => {
        lessonFourChoiceBank.appendChild(button);
    });
}

lessonFourChoiceButtons.forEach((button) => {
    button.addEventListener("click", () => {
        if (lessonFourCorrect || lessonFourComplete) {
            return;
        }

        clearLessonFourSelection();
        lessonFourSelection = button;
        button.setAttribute("aria-pressed", "true");
        lessonFourFeedback.textContent = "Ready to check your answer?";
    });
});

lessonFourCheck?.addEventListener("click", () => {
    if (!lessonFourSelection) {
        lessonFourFeedback.textContent = "Choose one of the three answers.";
        return;
    }

    const question = lessonFourRound[lessonFourIndex];

    if (lessonFourSelection.dataset.answer === question.word) {
        lessonFourCorrect = true;
        lessonFourFeedback.textContent = `Correct! ${question.word} means ${question.number}. ${question.hint}`;
        lessonFourCheck.disabled = true;
        lessonFourNext.disabled = false;
        stopLessonFourSpeech();
        speakLessonFourNumber(question.word);
    } else {
        lessonFourFeedback.textContent = `Not quite. ${question.hint} Try another answer.`;
    }
});

lessonFourNext?.addEventListener("click", () => {
    if (!lessonFourCorrect) {
        return;
    }

    if (lessonFourIndex === 2) {
        lessonFourComplete = true;
        lessonFourProgress.textContent = "Round complete — 3 of 3!";
        lessonFourFeedback.textContent =
            "Excellent! You solved all three hundreds. Select Reset & New Numbers for another set.";
        lessonFourNext.disabled = true;
        return;
    }

    lessonFourIndex += 1;
    showLessonFourQuestion();
});

document.getElementById("numbers-four-reset")?.addEventListener("click", () => {
    stopLessonFourSpeech();
    newLessonFourRound();
    showLessonFourQuestion();
    lessonFourFeedback.textContent = "A different set of three hundreds is ready!";
});

if (lessonFourTarget && lessonFourChoiceButtons.length === 3) {
    newLessonFourRound();
    showLessonFourQuestion();
}

// =============================================================
// BUILD EXERCISE 1 — 21–99: interactive workshops
// All interactive controls and word-bank tiles are authored in HTML.
// =============================================================
(() => {
    const root = document.getElementById("exercise-1");
    if (!root) return;

    const tensWords = ["двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
    const unitWords = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"];
    const $ = (id) => document.getElementById(id);
    const teens = { 11: "одиннадцать", 12: "двенадцать", 13: "тринадцать", 14: "четырнадцать", 15: "пятнадцать", 16: "шестнадцать", 17: "семнадцать", 18: "восемнадцать", 19: "девятнадцать" };
    const smallWords = ["ноль", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять", "десять"];
    const word = (number) => {
        if (number <= 10) return smallWords[number];
        if (teens[number]) return teens[number];
        const tens = Math.floor(number / 10);
        const units = number % 10;
        return `${tensWords[tens - 2]}${units ? " " + unitWords[units] : ""}`;
    };
    const say = (text) => {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return false;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "ru-RU";
        utterance.rate = 0.83;
        const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) utterance.voice = voice;
        nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
        return true;
    };
    const randomNumber = (except = []) => {
        const available = [];
        for (let number = 21; number <= 99; number += 1) {
            if (number % 10 !== 0 && !except.includes(number)) available.push(number);
        }
        return available[Math.floor(Math.random() * available.length)];
    };

    const rules = Array.from(root.querySelectorAll(".build-one-rule"));
    $("build-one-expand").addEventListener("click", () => rules.forEach((rule) => rule.open = true));
    $("build-one-collapse").addEventListener("click", () => rules.forEach((rule) => rule.open = false));

    $("build-one-demo-tens").value = "30";
    $("build-one-demo-units").value = "7";
    const updateDemo = () => {
        const number = Number($("build-one-demo-tens").value) + Number($("build-one-demo-units").value);
        $("build-one-demo-number").textContent = String(number);
        $("build-one-demo-russian").textContent = word(number);
        $("build-one-demo-note").textContent = `${Math.floor(number / 10) * 10} + ${number % 10} = ${number}. In Russian: ${word(number)}.`;
    };
    $("build-one-demo-tens").addEventListener("change", updateDemo);
    $("build-one-demo-units").addEventListener("change", updateDemo);
    $("build-one-demo-hear").addEventListener("click", () => say($("build-one-demo-russian").textContent));
    updateDemo();

    let guidedTarget = 47;
    const nextGuided = () => {
        guidedTarget = randomNumber([guidedTarget]);
        $("build-one-guided-target").textContent = String(guidedTarget);
        $("build-one-guided-tens").value = "";
        $("build-one-guided-units").value = "";
        $("build-one-guided-feedback").textContent = "New number! Select its tens and units.";
    };
    $("build-one-guided-check").addEventListener("click", () => {
        const t = Number($("build-one-guided-tens").value);
        const u = Number($("build-one-guided-units").value);
        if (!t || !u) {
            $("build-one-guided-feedback").textContent = "Choose both parts before checking.";
        } else if (t + u === guidedTarget) {
            $("build-one-guided-feedback").textContent = `Correct! ${guidedTarget} = ${t} + ${u}: ${word(guidedTarget)}.`;
            say(word(guidedTarget));
        } else {
            $("build-one-guided-feedback").textContent = `Not quite. Break ${guidedTarget} into ${Math.floor(guidedTarget / 10) * 10} and ${guidedTarget % 10}, then try again.`;
        }
    });
    $("build-one-guided-hint").addEventListener("click", () => {
        $("build-one-guided-feedback").textContent = `Hint: ${guidedTarget} = ${Math.floor(guidedTarget / 10) * 10} + ${guidedTarget % 10}. Which Russian words match those parts?`;
    });
    $("build-one-guided-next").addEventListener("click", nextGuided);
    $("build-one-guided-hear").addEventListener("click", () => say(word(guidedTarget)));

    let listenTarget = randomNumber();
    const nextListening = () => {
        listenTarget = randomNumber([listenTarget]);
        $("build-one-listen-tens").value = "";
        $("build-one-listen-units").value = "";
        $("build-one-listen-prompt").textContent = "?";
        $("build-one-listen-feedback").textContent = "Press Play Russian Number, then choose the two parts you hear.";
    };
    $("build-one-listen-play").addEventListener("click", () => {
        if (!say(word(listenTarget))) $("build-one-listen-feedback").textContent = "Speech is not supported here. Select Show Written Hint.";
    });
    $("build-one-listen-hint").addEventListener("click", () => {
        $("build-one-listen-prompt").textContent = word(listenTarget);
        $("build-one-listen-feedback").textContent = "Look at the two Russian words and match their tens and units.";
    });
    $("build-one-listen-check").addEventListener("click", () => {
        const t = Number($("build-one-listen-tens").value);
        const u = Number($("build-one-listen-units").value);
        if (!t || !u) $("build-one-listen-feedback").textContent = "Choose both parts first.";
        else if (t + u === listenTarget) {
            $("build-one-listen-feedback").textContent = `Correct! You heard ${word(listenTarget)} (${listenTarget}).`;
            $("build-one-listen-prompt").textContent = word(listenTarget);
        } else $("build-one-listen-feedback").textContent = `Not quite. Replay the number. Listen for the tens word first, then the units word.`;
    });
    $("build-one-listen-next").addEventListener("click", nextListening);

    // Independent four-number challenge: fixed HTML rows, shuffled targets.
    const rows = Array.from(root.querySelectorAll(".build-one-answer-row"));
    const tiles = Array.from(root.querySelectorAll(".build-one-word"));
    let independentNumbers = [37, 54, 68, 91];
    let independentAnswers = Array.from({ length: 4 }, () => ({ tens: null, units: null }));
    let activeRow = 0;
    const drawIndependent = () => {
        rows.forEach((row, index) => {
            row.classList.toggle("is-active", index === activeRow);
            row.querySelector(".build-one-target").textContent = independentNumbers[index];
            const answer = independentAnswers[index];
            row.querySelector('[data-piece="tens"]').textContent = answer.tens ? tensWords[answer.tens / 10 - 2] : "Choose tens";
            row.querySelector('[data-piece="units"]').textContent = answer.units ? unitWords[answer.units] : "Choose units";
        });
        tiles.forEach((tile) => {
            tile.classList.toggle("is-selected", independentAnswers[activeRow][tile.dataset.part] === Number(tile.dataset.value));
            tile.setAttribute("aria-pressed", String(tile.classList.contains("is-selected")));
        });
    };
    rows.forEach((row, index) => {
        row.addEventListener("click", () => { activeRow = index; drawIndependent(); });
        row.querySelector(".build-one-row-clear").addEventListener("click", (event) => {
            event.stopPropagation();
            independentAnswers[index] = { tens: null, units: null };
            row.querySelector(".build-one-row-feedback").textContent = "";
            drawIndependent();
        });
    });
    tiles.forEach((tile) => tile.addEventListener("click", () => {
        independentAnswers[activeRow][tile.dataset.part] = Number(tile.dataset.value);
        rows[activeRow].querySelector(".build-one-row-feedback").textContent = "";
        drawIndependent();
    }));
    $("build-one-independent-check").addEventListener("click", () => {
        let correct = 0;
        rows.forEach((row, index) => {
            const answer = independentAnswers[index];
            const target = independentNumbers[index];
            const complete = answer.tens !== null && answer.units !== null;
            const success = complete && answer.tens + answer.units === target;
            if (success) correct += 1;
            row.querySelector(".build-one-row-feedback").textContent = success
                ? `✓ Correct! ${word(target)}.`
                : complete
                    ? `Try again: ${target} = ${Math.floor(target / 10) * 10} + ${target % 10}.`
                    : "Choose a tens word and a units word.";
        });
        $("build-one-independent-feedback").textContent = `${correct} of 4 correct. ${correct === 4 ? "Excellent! Reset for four new numbers." : "Review the hints and try again."}`;
        if (correct === 4) say(word(independentNumbers[activeRow]));
    });
    $("build-one-independent-reset").addEventListener("click", () => {
        const oldSet = [...independentNumbers].sort((a, b) => a - b).join(",");
        let nextSet;
        do {
            nextSet = [];
            for (let i = 0; i < 4; i += 1) nextSet.push(randomNumber(nextSet));
        } while ([...nextSet].sort((a, b) => a - b).join(",") === oldSet);
        independentNumbers = nextSet;
        independentAnswers = Array.from({ length: 4 }, () => ({ tens: null, units: null }));
        activeRow = 0;
        rows.forEach((row) => row.querySelector(".build-one-row-feedback").textContent = "");
        $("build-one-independent-feedback").textContent = "Four new numbers are ready. Select a row to begin.";
        drawIndependent();
    });
    drawIndependent();

    const situations = [{"title": "Apples", "en": "I have {a} apples, and you have {b}.", "ru": "У меня {a} {an}, а у тебя {b} {bn}.", "forms": ["яблоко", "яблока", "яблок"], "a": 2, "b": 32}, {"title": "Pencils", "en": "I have {a} pencils, and you have {b}.", "ru": "У меня {a} {an}, а у тебя {b} {bn}.", "forms": ["карандаш", "карандаша", "карандашей"], "a": 24, "b": 36}, {"title": "Books", "en": "There are {a} books on my shelf, and {b} on yours.", "ru": "На моей полке {a} {an}, а на твоей — {b} {bn}.", "forms": ["книга", "книги", "книг"], "a": 47, "b": 29}, {"title": "Chairs", "en": "We have {a} chairs, and they have {b}.", "ru": "У нас {a} {an}, а у них — {b} {bn}.", "forms": ["стул", "стула", "стульев"], "a": 53, "b": 64}, {"title": "Photographs", "en": "I have {a} photographs, and you have {b}.", "ru": "У меня {a} {an}, а у тебя {b} {bn}.", "forms": ["фотография", "фотографии", "фотографий"], "a": 68, "b": 21}, {"title": "Students", "en": "Our school has {a} students, and theirs has {b}.", "ru": "В нашей школе {a} {an}, а в их школе — {b} {bn}.", "forms": ["ученик", "ученика", "учеников"], "a": 91, "b": 75}, {"title": "Trees", "en": "Our park has {a} trees, and their park has {b}.", "ru": "В нашем парке {a} {an}, а в их парке — {b} {bn}.", "forms": ["дерево", "дерева", "деревьев"], "a": 75, "b": 47}, {"title": "Flowers", "en": "I have {a} flowers, and you have {b}.", "ru": "У меня {a} {an}, а у тебя {b} {bn}.", "forms": ["цветок", "цветка", "цветов"], "a": 29, "b": 54}, {"title": "Windows", "en": "Our building has {a} windows, and theirs has {b}.", "ru": "В нашем здании {a} {an}, а в их здании — {b} {bn}.", "forms": ["окно", "окна", "окон"], "a": 82, "b": 36}, {"title": "Cars", "en": "There are {a} cars in our parking lot, and {b} in theirs.", "ru": "На нашей парковке {a} {an}, а на их парковке — {b} {bn}.", "forms": ["машина", "машины", "машин"], "a": 64, "b": 32}];
    // In nominative quantity expressions, 1 and 2 agree with the noun's gender.
    // These 10 nouns are masculine, feminine, or neuter as appropriate.
    const genders = ["n", "m", "f", "m", "f", "m", "n", "m", "n", "f"];
    const oneWords = { m: "один", f: "одна", n: "одно" };
    const twoWords = { m: "два", f: "две", n: "два" };
    const quantityWord = (number, gender) => {
        const unit = number % 10;
        const base = word(number);
        if (unit === 1) return base.replace(/один$/, oneWords[gender]);
        if (unit === 2) return base.replace(/два$/, twoWords[gender]);
        return base;
    };
    const nounForm = (number, forms) => {
        const lastTwo = number % 100;
        const last = number % 10;
        if (lastTwo >= 11 && lastTwo <= 14) return forms[2];
        if (last === 1) return forms[0];
        if (last >= 2 && last <= 4) return forms[1];
        return forms[2];
    };
    let situationIndex = 0;
    let revealed = false;
    const quantities = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 17, 19, 21, 22, 23, 24, 25, 29, 31, 32, 34, 35, 36, 37, 41, 42, 44, 47, 51, 53, 54, 55, 59, 61, 64, 68, 71, 75, 79, 81, 82, 84, 89, 91, 92, 94, 99];
    [$("build-one-living-a"), $("build-one-living-b")].forEach((select) => {
        quantities.forEach((number) => {
            const option = document.createElement("option");
            option.value = String(number);
            option.textContent = String(number);
            select.appendChild(option);
        });
    });
    const renderLiving = () => {
        const s = situations[situationIndex];
        const a = Number($("build-one-living-a").value);
        const b = Number($("build-one-living-b").value);
        const gender = genders[situationIndex];
        $("build-one-situation-progress").textContent = `Situation ${situationIndex + 1} of 10`;
        $("build-one-situation-title").textContent = s.title;
        $("build-one-living-english").textContent = s.en.replace("{a}", a).replace("{b}", b)
            .replace(/\b1 apples\b/g, "1 apple")
            .replace(/\b1 pencils\b/g, "1 pencil")
            .replace(/\b1 books\b/g, "1 book")
            .replace(/\b1 chairs\b/g, "1 chair")
            .replace(/\b1 photographs\b/g, "1 photograph")
            .replace(/\b1 students\b/g, "1 student")
            .replace(/\b1 trees\b/g, "1 tree")
            .replace(/\b1 flowers\b/g, "1 flower")
            .replace(/\b1 windows\b/g, "1 window")
            .replace(/\b1 cars\b/g, "1 car");
        const russian = $("build-one-living-russian");
        russian.replaceChildren();
        if (!revealed) {
            russian.textContent = "Select Reveal Russian to see the sentence.";
            return;
        }
        const parts = s.ru.split(/(\{a\}|\{b\}|\{an\}|\{bn\})/g);
        parts.forEach((part) => {
            if (part === "{a}" || part === "{b}") {
                const bold = document.createElement("strong");
                bold.textContent = quantityWord(part === "{a}" ? a : b, gender);
                russian.appendChild(bold);
            } else if (part === "{an}" || part === "{bn}") {
                russian.appendChild(document.createTextNode(nounForm(part === "{an}" ? a : b, s.forms)));
            } else {
                russian.appendChild(document.createTextNode(part));
            }
        });
    };
    const setSituation = (index) => {
        situationIndex = (index + situations.length) % situations.length;
        const s = situations[situationIndex];
        $("build-one-situation").value = String(situationIndex);
        $("build-one-living-a").value = String(s.a);
        $("build-one-living-b").value = String(s.b);
        revealed = false;
        renderLiving();
    };
    $("build-one-situation").addEventListener("change", (event) => setSituation(Number(event.target.value)));
    [$("build-one-living-a"), $("build-one-living-b")].forEach((select) => select.addEventListener("change", () => {
        revealed = false;
        renderLiving();
    }));
    $("build-one-switch").addEventListener("click", () => {
        const a = $("build-one-living-a").value;
        $("build-one-living-a").value = $("build-one-living-b").value;
        $("build-one-living-b").value = a;
        revealed = false;
        renderLiving();
    });
    $("build-one-reveal").addEventListener("click", () => { revealed = true; renderLiving(); });
    $("build-one-living-hear").addEventListener("click", () => {
        if (!revealed) { revealed = true; renderLiving(); }
        say($("build-one-living-russian").textContent);
    });
    $("build-one-living-reset").addEventListener("click", () => setSituation(situationIndex));
    $("build-one-previous").addEventListener("click", () => setSituation(situationIndex - 1));
    $("build-one-next").addEventListener("click", () => setSituation(situationIndex + 1));
    setSituation(0);
})();

// =============================================================
// BUILD EXERCISE 2 — HUNDREDS + TENS + UNITS (100–999)
// =============================================================
(() => {
    const root = document.getElementById("exercise-2");
    if (!root) return;
    const $ = (id) => document.getElementById(id);
    const hundreds = {100:"сто",200:"двести",300:"триста",400:"четыреста",500:"пятьсот",600:"шестьсот",700:"семьсот",800:"восемьсот",900:"девятьсот"};
    const tens = {0:"",10:"десять",20:"двадцать",30:"тридцать",40:"сорок",50:"пятьдесят",60:"шестьдесят",70:"семьдесят",80:"восемьдесят",90:"девяносто"};
    const units = {0:"",1:"один",2:"два",3:"три",4:"четыре",5:"пять",6:"шесть",7:"семь",8:"восемь",9:"девять"};
    const teens = {11:"одиннадцать",12:"двенадцать",13:"тринадцать",14:"четырнадцать",15:"пятнадцать",16:"шестнадцать",17:"семнадцать",18:"восемнадцать",19:"девятнадцать"};
    const word = (number) => {
        const h = Math.floor(number / 100) * 100;
        const remainder = number % 100;
        const t = Math.floor(remainder / 10) * 10;
        const u = remainder % 10;
        const pieces = [hundreds[h]];
        if (remainder >= 11 && remainder <= 19) pieces.push(teens[remainder]);
        else {
            if (t) pieces.push(tens[t]);
            if (u) pieces.push(units[u]);
        }
        return pieces.filter(Boolean).join(" ");
    };
    const parts = (number) => ({h: Math.floor(number / 100) * 100, t: Math.floor(number % 100 / 10) * 10, u: number % 10});
    const say = (russian, onEnd) => {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(russian);
        utterance.lang = "ru-RU";
        utterance.rate = .82;
        const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("ru"));
        if (voice) utterance.voice = voice;
        if (onEnd) utterance.onend = onEnd;
        nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
    };
    const fillSelect = (id, values, label) => {
        const select = $(id);
        select.innerHTML = "";
        for (const [value, text] of Object.entries(values)) {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = `${value} — ${text || "(none)"}`;
            select.appendChild(option);
        }
        select.setAttribute("aria-label", label);
    };
    const selectValues = {h: hundreds, t: tens, u: units};
    ["demo", "guided", "listen"].forEach((name) => {
        fillSelect(`build-two-${name}-hundreds`, hundreds, "Hundreds");
        fillSelect(`build-two-${name}-tens`, tens, "Tens");
        fillSelect(`build-two-${name}-units`, units, "Units");
    });
    const getSelection = (name) => {
        const h = Number($(`build-two-${name}-hundreds`).value);
        const t = Number($(`build-two-${name}-tens`).value);
        const u = Number($(`build-two-${name}-units`).value);
        return {h,t,u,number:h+t+u};
    };
    const setSelection = (name, number) => {
        const {h,t,u} = parts(number);
        $(`build-two-${name}-hundreds`).value = String(h);
        $(`build-two-${name}-tens`).value = String(t);
        $(`build-two-${name}-units`).value = String(u);
    };
    const showFeedback = (id, message, correct) => {
        const element = $(id);
        element.textContent = message;
        element.style.color = correct ? "#24743b" : "#a04a17";
    };
    const explainError = (selection, target) => {
        const expected = parts(target);
        const errors = [];
        if (selection.h !== expected.h) errors.push("hundreds");
        if (selection.t !== expected.t) errors.push("tens");
        if (selection.u !== expected.u) errors.push("units");
        return `Not quite. Check your ${errors.join(" and ")} selection${errors.length > 1 ? "s" : ""}. Remember: 11–19 are spoken as one teen word.`;
    };
    const shuffle = (items) => {
        const result = [...items];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    };
    const allNumbers = Array.from({length:900}, (_, i) => i + 100);
    const newSet = (count, old = []) => {
        const oldKey = [...old].sort((a,b) => a-b).join(",");
        let result;
        do {
            result = shuffle(allNumbers).slice(0, count);
        } while ([...result].sort((a,b) => a-b).join(",") === oldKey);
        return result;
    };

    // Explanation cards and the optional historical callout.
    const explanations = [...root.querySelectorAll("#build-two-explain .build-two-rule")];
    $("build-two-expand").addEventListener("click", () => explanations.forEach((card) => card.open = true));
    $("build-two-collapse").addEventListener("click", () => explanations.forEach((card) => card.open = false));
    const historyHearButton = $("build-two-history-hear");
    const historyStopButton = $("build-two-history-stop");
    let historyUtterance = null;

    function stopHistoryAudio() {
        if (historyUtterance && window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }

        historyUtterance = null;
        historyStopButton.disabled = true;
    }

    $("build-two-history-toggle").addEventListener("click", () => {
        const body = $("build-two-history-body");
        const closing = !body.hidden;

        if (closing) {
            stopHistoryAudio();
        }

        body.hidden = closing;
        $("build-two-history-toggle").setAttribute("aria-expanded", String(!closing));
    });

    historyHearButton.addEventListener("click", () => {
        stopHistoryAudio();

        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            return;
        }

        // Speak the nine hundreds as one sequence so the learner can interrupt it.
        const utterance = new SpeechSynthesisUtterance(Object.values(hundreds).join(". "));
        utterance.lang = "ru-RU";
        utterance.rate = 0.82;

        const russianVoice = window.speechSynthesis.getVoices().find((voice) => {
            return voice.lang.toLowerCase().startsWith("ru");
        });

        if (russianVoice) {
            utterance.voice = russianVoice;
        }

        historyUtterance = utterance;
        historyStopButton.disabled = false;

        const finish = () => {
            if (historyUtterance === utterance) {
                historyUtterance = null;
                historyStopButton.disabled = true;
            }
        };

        utterance.onend = finish;
        utterance.onerror = finish;
        window.speechSynthesis.cancel();
        nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
    });

    historyStopButton.addEventListener("click", stopHistoryAudio);

    // Discovery laboratory.
    setSelection("demo", 343);
    const updateDemo = () => {
        const {h,t,u,number} = getSelection("demo");
        $("build-two-demo-number").textContent = number;
        $("build-two-demo-russian").textContent = word(number);
        const values = [h,t,u].filter(Boolean);
        $("build-two-demo-note").textContent = `${values.join(" + ")} = ${number}. In Russian: ${word(number)}.`;
    };
    ["hundreds","tens","units"].forEach((part) => {
        $(`build-two-demo-${part}`).addEventListener("change", updateDemo);
    });
    $("build-two-demo-hear").addEventListener("click", () => say(word(getSelection("demo").number)));
    updateDemo();

    // Guided construction: the initial sequence intentionally spans all patterns.
    const examples = [101,121,232,343,454,565,676,787,888,999];
    let guidedRound = [...examples];
    let guidedIndex = 0;
    let guidedCorrect = false;
    const guidedShow = () => {
        const target = guidedRound[guidedIndex];
        setSelection("guided", 100);
        guidedCorrect = false;
        $("build-two-guided-target").textContent = target;
        $("build-two-guided-progress").textContent = `Number ${guidedIndex + 1} of ${guidedRound.length}`;
        $("build-two-guided-answer").textContent = "Choose the pieces";
        $("build-two-guided-feedback").textContent = "";
        $("build-two-guided-next").disabled = true;
    };
    ["hundreds","tens","units"].forEach((part) => {
        $(`build-two-guided-${part}`).addEventListener("change", () => {
            guidedCorrect = false;
            $("build-two-guided-next").disabled = true;
            $("build-two-guided-answer").textContent = word(getSelection("guided").number);
            $("build-two-guided-feedback").textContent = "";
        });
    });
    $("build-two-guided-check").addEventListener("click", () => {
        const selection = getSelection("guided");
        const target = guidedRound[guidedIndex];
        guidedCorrect = selection.number === target;
        $("build-two-guided-next").disabled = !guidedCorrect;
        showFeedback("build-two-guided-feedback", guidedCorrect ? `Exactly! ${target} is ${word(target)}. You put the pieces together!` : explainError(selection,target), guidedCorrect);
    });
    $("build-two-guided-hear").addEventListener("click", () => say(word(getSelection("guided").number)));
    $("build-two-guided-next").addEventListener("click", () => {
        if (!guidedCorrect) return;
        if (guidedIndex === guidedRound.length - 1) {
            guidedRound = newSet(10, guidedRound);
            guidedIndex = 0;
        } else guidedIndex++;
        guidedShow();
    });
    $("build-two-guided-reset").addEventListener("click", () => {
        guidedRound = newSet(10, guidedRound);
        guidedIndex = 0;
        guidedShow();
    });
    guidedShow();

    // Listening reconstruction: target stays hidden until checked.
    let listenTarget = 0;
    let previousListen = 0;
    let listenCount = 0;
    const nextListening = () => {
        do { listenTarget = 100 + Math.floor(Math.random() * 900); } while (listenTarget === previousListen);
        previousListen = listenTarget;
        listenCount++;
        setSelection("listen", 100);
        $("build-two-listen-progress").textContent = `Listening challenge ${listenCount}`;
        $("build-two-listen-feedback").textContent = "Press Play Russian Number to begin.";
    };
    $("build-two-listen-play").addEventListener("click", () => say(word(listenTarget)));
    $("build-two-listen-replay").addEventListener("click", () => say(word(listenTarget)));
    $("build-two-listen-check").addEventListener("click", () => {
        const selection = getSelection("listen");
        const correct = selection.number === listenTarget;
        showFeedback("build-two-listen-feedback", correct ? `Correct! You heard ${listenTarget} — ${word(listenTarget)}.` : `${explainError(selection,listenTarget)} Listen again, then try again.`, correct);
    });
    $("build-two-listen-next").addEventListener("click", nextListening);
    nextListening();

    // Independent challenge: word bank consists of HTML-authored buttons at runtime
    // for non-hotspot word choices. Learner answers are held per row.
    const bank = $("build-two-word-bank");
    const bankItems = [
        ...Object.entries(hundreds).map(([value,label]) => ({part:"h",value:Number(value),label})),
        ...Object.entries(tens).filter(([value]) => Number(value) >= 20).map(([value,label]) => ({part:"t",value:Number(value),label})),
        ...Object.entries(teens).map(([value,label]) => ({part:"teen",value:Number(value),label})),
        ...Object.entries(units).filter(([value]) => Number(value) > 0).map(([value,label]) => ({part:"u",value:Number(value),label}))
    ];
    bankItems.forEach((item) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = item.label;
        button.lang = "ru";
        button.dataset.part = item.part;
        button.dataset.value = String(item.value);
        button.setAttribute("aria-pressed", "false");
        bank.appendChild(button);
    });
    const rows = [...root.querySelectorAll(".build-two-answer-row")];
    let activeRow = 0;
    let independentTargets = [232,343,454,565];
    let independentAnswers = [];
    const answerWord = (answer) => {
        const result = [hundreds[answer.h]];
        if (answer.teen) result.push(teens[answer.teen]);
        else {
            if (answer.t) result.push(tens[answer.t]);
            if (answer.u) result.push(units[answer.u]);
        }
        return result.filter(Boolean).join(" ");
    };
    const renderRows = () => {
        rows.forEach((row,index) => {
            const answer = independentAnswers[index];
            row.classList.toggle("is-active", index === activeRow);
            row.querySelector(".build-two-target").textContent = independentTargets[index];
            row.querySelector(".build-two-answer").textContent = answerWord(answer) || "Choose words above";
        });
        bank.querySelectorAll("button").forEach((button) => {
            const answer = independentAnswers[activeRow];
            const part = button.dataset.part;
            button.setAttribute("aria-pressed", String(answer[part] === Number(button.dataset.value)));
        });
    };
    const clearRowFeedback = () => rows.forEach((row) => row.querySelector(".build-two-row-feedback").textContent = "");
    const resetIndependent = (newNumbers) => {
        if (newNumbers) independentTargets = newSet(4, independentTargets);
        independentAnswers = Array.from({length:4}, () => ({h:0,t:0,u:0,teen:0}));
        activeRow = 0;
        clearRowFeedback();
        $("build-two-independent-feedback").textContent = "Select a row and begin building.";
        renderRows();
    };
    rows.forEach((row,index) => {
        row.addEventListener("click", (event) => {
            if (event.target.closest(".build-two-row-clear")) return;
            activeRow = index;
            renderRows();
        });
        row.querySelector(".build-two-row-clear").addEventListener("click", () => {
            independentAnswers[index] = {h:0,t:0,u:0,teen:0};
            row.querySelector(".build-two-row-feedback").textContent = "";
            activeRow = index;
            renderRows();
        });
    });
    bank.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-part]");
        if (!button) return;
        const answer = independentAnswers[activeRow];
        const part = button.dataset.part;
        const value = Number(button.dataset.value);
        const already = answer[part] === value;
        answer[part] = already ? 0 : value;
        if (part === "teen" && !already) {answer.t = 0; answer.u = 0;}
        if ((part === "t" || part === "u") && !already) answer.teen = 0;
        rows[activeRow].querySelector(".build-two-row-feedback").textContent = "";
        renderRows();
    });
    $("build-two-independent-check").addEventListener("click", () => {
        let correct = 0;
        rows.forEach((row,index) => {
            const answer = independentAnswers[index];
            const target = independentTargets[index];
            const assembled = answer.h + (answer.teen || answer.t + answer.u);
            const isCorrect = assembled === target && answerWord(answer) === word(target);
            if (isCorrect) correct++;
            row.querySelector(".build-two-row-feedback").textContent = isCorrect ? "✓ Correct!" : "Try again: check the hundreds and the final one or two pieces.";
            row.querySelector(".build-two-row-feedback").style.color = isCorrect ? "#24743b" : "#a04a17";
        });
        showFeedback("build-two-independent-feedback", correct === 4 ? "Excellent! All four are correct. Reset for four new numbers." : `${correct} of 4 correct. Review the highlighted rows and try again.`, correct === 4);
    });
    $("build-two-independent-reset").addEventListener("click", () => resetIndependent(true));
    resetIndependent(false);

    // Everyday-life noun agreement is intentionally limited to nominative
    // quantity statements, so the focus remains on number construction.
    const situations = [
        {title:"Books on the shelf",en:"There are {n} books on the shelf.",ruBefore:"На полке ",ruAfter:"",noun:["книга","книги","книг"],gender:"f"},
        {title:"Pencils in a box",en:"There are {n} pencils in the box.",ruBefore:"В коробке ",ruAfter:"",noun:["карандаш","карандаша","карандашей"],gender:"m"},
        {title:"Chairs in the hall",en:"There are {n} chairs in the hall.",ruBefore:"В зале ",ruAfter:"",noun:["стул","стула","стульев"],gender:"m"},
        {title:"Photographs",en:"There are {n} photographs in the album.",ruBefore:"В альбоме ",ruAfter:"",noun:["фотография","фотографии","фотографий"],gender:"f"},
        {title:"Students at school",en:"There are {n} students at the school.",ruBefore:"В школе ",ruAfter:"",noun:["ученик","ученика","учеников"],gender:"m"},
        {title:"Trees in the park",en:"There are {n} trees in the park.",ruBefore:"В парке ",ruAfter:"",noun:["дерево","дерева","деревьев"],gender:"n"},
        {title:"Flowers in the garden",en:"There are {n} flowers in the garden.",ruBefore:"В саду ",ruAfter:"",noun:["цветок","цветка","цветов"],gender:"m"},
        {title:"Windows in a building",en:"There are {n} windows in the building.",ruBefore:"В здании ",ruAfter:"",noun:["окно","окна","окон"],gender:"n"},
        {title:"Cars in the parking lot",en:"There are {n} cars in the parking lot.",ruBefore:"На парковке ",ruAfter:"",noun:["машина","машины","машин"],gender:"f"},
        {title:"Apples in a basket",en:"There are {n} apples in the basket.",ruBefore:"В корзине ",ruAfter:"",noun:["яблоко","яблока","яблок"],gender:"n"}
    ];
    const quantities = [101,111,121,132,143,154,165,176,187,198,200,201,202,211,221,232,243,254,265,276,287,298,321,343,454,565,676,787,888,999];
    const nounForm = (number, forms) => {
        const lastTwo = number % 100;
        const last = number % 10;
        if (lastTwo >= 11 && lastTwo <= 14) return forms[2];
        if (last === 1) return forms[0];
        if (last >= 2 && last <= 4) return forms[1];
        return forms[2];
    };
    const contextualNumber = (number, gender) => {
        let result = word(number);
        if (number % 100 < 11 || number % 100 > 14) {
            if (number % 10 === 1) result = result.replace(/один$/, gender === "f" ? "одна" : gender === "n" ? "одно" : "один");
            if (number % 10 === 2 && gender === "f") result = result.replace(/два$/, "две");
        }
        return result;
    };
    let situationIndex = 0;
    let revealed = false;
    situations.forEach((s,index) => {
        const option = document.createElement("option");
        option.value = String(index);
        option.textContent = `${index + 1} · ${s.title}`;
        $("build-two-situation").appendChild(option);
    });
    quantities.forEach((number) => {
        const option = document.createElement("option");
        option.value = String(number);
        option.textContent = String(number);
        $("build-two-quantity").appendChild(option);
    });
    const renderLiving = () => {
        const s = situations[situationIndex];
        const n = Number($("build-two-quantity").value);
        $("build-two-situation-title").textContent = s.title;
        $("build-two-situation-progress").textContent = `Situation ${situationIndex + 1} of ${situations.length}`;
        $("build-two-english").textContent = s.en.replace("{n}", String(n));
        const russian = $("build-two-russian");
        russian.replaceChildren();
        if (!revealed) {
            russian.textContent = "Select Reveal Russian to see the sentence.";
            return;
        }
        russian.append(document.createTextNode(s.ruBefore));
        const boldNumber = document.createElement("strong");
        boldNumber.textContent = contextualNumber(n,s.gender);
        russian.append(boldNumber);
        russian.append(document.createTextNode(` ${nounForm(n,s.noun)}${s.ruAfter}.`));
    };
    const setSituation = (index) => {
        situationIndex = (index + situations.length) % situations.length;
        $("build-two-situation").value = String(situationIndex);
        $("build-two-quantity").value = String(quantities[(situationIndex * 3 + 2) % quantities.length]);
        revealed = false;
        renderLiving();
    };
    $("build-two-situation").addEventListener("change", (event) => setSituation(Number(event.target.value)));
    $("build-two-quantity").addEventListener("change", () => {revealed = false; renderLiving();});
    $("build-two-reveal").addEventListener("click", () => {revealed = true; renderLiving();});
    $("build-two-living-hear").addEventListener("click", () => {revealed = true; renderLiving(); say($("build-two-russian").textContent);});
    $("build-two-living-reset").addEventListener("click", () => setSituation(situationIndex));
    $("build-two-previous").addEventListener("click", () => setSituation(situationIndex - 1));
    $("build-two-next").addEventListener("click", () => setSituation(situationIndex + 1));
    setSituation(0);
})();


// ============================================================
// NUMBERS LISTENING ROOM — FIFTEEN-EXPERIENCE NAVIGATION
// Navigation only: content and completion logic come later.
// All navigation buttons are explicitly authored in HTML.
// ============================================================
(() => {
    const room = document.querySelector(".listening-room");
    const landing = document.getElementById("landingScreen");
    const experience = document.getElementById("experienceScreen");
    const completion = document.getElementById("completionScreen");
    const enterButton = document.getElementById("enterButton");
    const restartButton = document.getElementById("restartButton");
    const buttons = Array.from(document.querySelectorAll(".encounter-nav-button"));
    const label = document.getElementById("moveLabel");
    const prompt = document.getElementById("movePrompt");
    const title = document.getElementById("encounterTitle");
    const hotel = document.getElementById("lr-hotel");
    const numberExperiences = Array.from(document.querySelectorAll(".lr-number"));
    const placeholder = document.getElementById("lr-placeholder");
    const cafe = document.getElementById("lr-cafe");
    const station = document.getElementById("lr-station");
    const remainingConversations = ["market", "pharmacy", "bus", "tools", "airport"].map((slug) => document.getElementById(`lr-${slug}`));

    const experienceNames = [
        "Hotel Room Number",
        "Train Number",
        "Team Score",
        "High Card",
        "Locker Number",
        "Seat Ticket Number",
        "Book Number",
        "Favorite Runner Number",
        "At the Café",
        "At the Train Station",
        "At the Market",
        "At the Pharmacy",
        "Taking the Bus",
        "At the Tool Shop",
        "At the Airport"
    ];

    function selectExperience(index) {
        if (!Number.isInteger(index) || index < 0 || index >= experienceNames.length) {
            return;
        }

        window.speechSynthesis?.cancel();
        label.textContent = `EXPERIENCE ${index + 1}`;
        prompt.textContent = experienceNames[index];
        title.textContent = "Listening For Meaning";
        hotel.hidden = index !== 0;
        numberExperiences.forEach((section) => {
            section.hidden = section.id !== `lr-number-${index + 1}`;
        });
        cafe.hidden = index !== 8;
        station.hidden = index !== 9;
        remainingConversations.forEach((section, offset) => {
            section.hidden = index !== offset + 10;
        });
        placeholder.hidden = true;

        buttons.forEach((button) => {
            const selected = Number(button.dataset.encounterIndex) === index;
            button.classList.toggle("encounter-nav-button--current", selected);
            button.setAttribute("aria-pressed", String(selected));
            const state = button.querySelector(".encounter-nav-button__state");
            if (state) {
                state.textContent = selected ? "You are here" : "Open";
            }
        });
    }

    buttons.forEach((button) => {
        button.addEventListener("click", () => {
            selectExperience(Number(button.dataset.encounterIndex));
        });
    });

    enterButton?.addEventListener("click", () => {
        landing.hidden = true;
        completion.hidden = true;
        experience.hidden = false;
        selectExperience(0);
        room?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    restartButton?.addEventListener("click", () => {
        completion.hidden = true;
        experience.hidden = true;
        landing.hidden = false;
        room?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
})();
// END THE LISTENING ROOM

// ============================================================
// LISTENING ROOM — EXPERIENCE 1: HOTEL ROOM NUMBER
// All answer hotspots and vocabulary buttons are in the HTML.
// ============================================================
(() => {
    const hotel = document.getElementById("lr-hotel");
    if (!hotel) return;

    const listen = document.getElementById("lr-hotel-listen");
    const reveal = document.getElementById("lr-hotel-reveal");
    const reset = document.getElementById("lr-hotel-reset");
    const transcript = document.getElementById("lr-hotel-transcript");
    const status = document.getElementById("lr-hotel-status");
    const feedback = document.getElementById("lr-hotel-feedback");
    const meaning = document.getElementById("lr-hotel-meaning");
    const choices = Array.from(hotel.querySelectorAll(".lr-hotel__hotspot"));

    listen.addEventListener("click", () => {
        if (!("speechSynthesis" in window)) {
            status.textContent = "Russian speech is not available in this browser.";
            return;
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance("Ваш номер — четыреста семнадцать.");
        utterance.lang = "ru-RU";
        utterance.rate = 0.85;
        const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) utterance.voice = voice;
        utterance.onstart = () => { status.textContent = "Listen carefully, then choose a room."; };
        utterance.onerror = () => { status.textContent = "Audio could not be played. Try Listen again."; };
        nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
    });

    choices.forEach((button) => {
        button.addEventListener("click", () => {
            choices.forEach((choice) => {
                choice.classList.remove("lr-hotel__hotspot--correct", "lr-hotel__hotspot--incorrect");
                choice.setAttribute("aria-pressed", String(choice === button));
            });
            const correct = button.dataset.room === "417";
            button.classList.add(correct ? "lr-hotel__hotspot--correct" : "lr-hotel__hotspot--incorrect");
            feedback.textContent = correct ? "Correct! Your room number is 417. Отлично!" : `Not quite. You chose ${button.dataset.room}. Listen again and try another room.`;
            feedback.classList.toggle("lr-hotel__feedback--correct", correct);
        });
    });

    reveal.addEventListener("click", () => {
        transcript.hidden = !transcript.hidden;
        reveal.textContent = transcript.hidden ? "Reveal the Text" : "Hide the Text";
        reveal.setAttribute("aria-expanded", String(!transcript.hidden));
    });

    hotel.querySelectorAll(".lr-hotel__word").forEach((button) => {
        button.addEventListener("click", () => { meaning.textContent = button.dataset.meaning; });
    });

    reset.addEventListener("click", () => {
        window.speechSynthesis?.cancel();
        choices.forEach((choice) => {
            choice.classList.remove("lr-hotel__hotspot--correct", "lr-hotel__hotspot--incorrect");
            choice.setAttribute("aria-pressed", "false");
        });
        transcript.hidden = true;
        reveal.textContent = "Reveal the Text";
        reveal.setAttribute("aria-expanded", "false");
        feedback.textContent = "";
        feedback.classList.remove("lr-hotel__feedback--correct");
        meaning.textContent = "Select an underlined Russian word for its meaning.";
        status.textContent = "Press Listen to hear your room number.";
    });
})();





// ============================================================
// LISTENING ROOM — EXPERIENCES 2–8
// All answer hotspots and vocabulary buttons are authored in HTML.
// ============================================================
(() => {
    document.querySelectorAll(".lr-number").forEach((section) => {
        const listen = section.querySelector(".lr-number__listen");
        const reveal = section.querySelector(".lr-number__reveal");
        const reset = section.querySelector(".lr-number__reset");
        const transcript = section.querySelector(".lr-number__transcript");
        const status = section.querySelector(".lr-number__status");
        const feedback = section.querySelector(".lr-number__feedback");
        const meaning = section.querySelector(".lr-number__meaning");
        const choices = Array.from(section.querySelectorAll(".lr-number__hotspot"));

        listen.addEventListener("click", () => {
            if (!("speechSynthesis" in window)) {
                status.textContent = "Russian speech is not available in this browser.";
                return;
            }

            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(section.dataset.spoken);
            utterance.lang = "ru-RU";
            utterance.rate = 0.85;
            const voice = window.speechSynthesis.getVoices().find((item) => {
                return item.lang.toLowerCase().startsWith("ru");
            });
            if (voice) {
                utterance.voice = voice;
            }
            utterance.onstart = () => {
                status.textContent = "Listen carefully, then choose an answer.";
            };
            utterance.onerror = () => {
                status.textContent = "Audio could not be played. Try again.";
            };
            nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
        });

        choices.forEach((button) => {
            button.addEventListener("click", () => {
                choices.forEach((choice) => {
                    choice.classList.remove("lr-number__hotspot--correct", "lr-number__hotspot--incorrect");
                    choice.setAttribute("aria-pressed", String(choice === button));
                });

                const correct = button.dataset.answer === section.dataset.correct;
                button.classList.add(correct ? "lr-number__hotspot--correct" : "lr-number__hotspot--incorrect");
                feedback.textContent = correct
                    ? `Correct! ${button.dataset.answer}. Отлично!`
                    : `Not quite. You chose ${button.dataset.answer}. Listen again and try another answer.`;
                feedback.classList.toggle("lr-hotel__feedback--correct", correct);
            });
        });

        reveal.addEventListener("click", () => {
            transcript.hidden = !transcript.hidden;
            reveal.textContent = transcript.hidden ? "Reveal the Text" : "Hide the Text";
            reveal.setAttribute("aria-expanded", String(!transcript.hidden));
        });

        section.querySelectorAll(".lr-hotel__word").forEach((button) => {
            button.addEventListener("click", () => {
                meaning.textContent = button.dataset.meaning;
            });
        });

        reset.addEventListener("click", () => {
            window.speechSynthesis?.cancel();
            choices.forEach((choice) => {
                choice.classList.remove("lr-number__hotspot--correct", "lr-number__hotspot--incorrect");
                choice.setAttribute("aria-pressed", "false");
            });
            transcript.hidden = true;
            reveal.textContent = "Reveal the Text";
            reveal.setAttribute("aria-expanded", "false");
            feedback.textContent = "";
            feedback.classList.remove("lr-hotel__feedback--correct");
            meaning.textContent = "Select an underlined Russian word for its meaning.";
            status.textContent = "Press Listen, then choose your answer.";
        });
    });
})();

// ============================================================
// PRACTICE ACTIVITY 1 — RED COMBINATION LOCK
// All interaction elements are explicitly authored in HTML.
// Edit instructional wording in HTML and feedback strings here.
// ============================================================
(function initializeRedNumberLock() {
    const root = document.getElementById("practice-1");

    if (!root) {
        return;
    }

    const elements = {
        dial: document.getElementById("number-lock-dial"),
        centerNumber: document.getElementById("number-lock-center-number"),
        drag: document.getElementById("number-lock-drag"),
        selected: document.getElementById("number-lock-selected"),
        progress: document.getElementById("number-lock-progress"),
        word: document.getElementById("number-lock-word"),
        hear: document.getElementById("number-lock-hear"),
        left: document.getElementById("number-lock-left"),
        right: document.getElementById("number-lock-right"),
        check: document.getElementById("number-lock-check"),
        next: document.getElementById("number-lock-next"),
        reset: document.getElementById("number-lock-reset"),
        feedback: document.getElementById("number-lock-feedback"),
        answer: document.getElementById("number-lock-answer"),
        success: document.getElementById("number-lock-success")
    };

    const words = [
        "ноль", "один", "два", "три", "четыре", "пять",
        "шесть", "семь", "восемь", "девять", "десять"
    ];

    // The dial PNG contains tick marks only. It rotates as a rigid image.
    // The center number is an independent, stationary HTML text element.
    const degreesPerSpin = 45;
    let currentDialRotation = 0;
    let selectedNumber = 0;
    let round = [];
    let roundIndex = 0;
    let answerAccepted = false;
    let dragStartAngle = null;
    let dragPreviousAngle = null;
    let dragAccumulatedDegrees = 0;

    function shuffledNumbers() {
        const values = words.map((word, number) => number);

        for (let index = values.length - 1; index > 0; index -= 1) {
            const randomIndex = Math.floor(Math.random() * (index + 1));
            [values[index], values[randomIndex]] = [values[randomIndex], values[index]];
        }

        return values;
    }

    function displaySelectedNumber(number) {
        selectedNumber = number;
        elements.centerNumber.textContent = String(number);
        elements.selected.textContent = `Selected: ${number}`;
        // Keep the Russian word synchronized with the center number.
        elements.word.textContent = words[number];
        elements.drag.setAttribute("aria-label", `Spin the dial. Selected number ${number}. Use arrow keys.`);
    }

    function chooseDifferentRandomNumber() {
        // Eleven possibilities (0–10), excluding the currently displayed value.
        const offset = 1 + Math.floor(Math.random() * 10);
        return (selectedNumber + offset) % 11;
    }

    function spinDial(direction) {
        if (answerAccepted) {
            return;
        }

        currentDialRotation += direction * degreesPerSpin;
        elements.dial.style.transform =
            `translate(-50%, -50%) rotate(${currentDialRotation}deg)`;
        displaySelectedNumber(chooseDifferentRandomNumber());
    }

    function setFeedback(message, status) {
        elements.feedback.textContent = message;
        elements.feedback.classList.toggle("is-correct", status === "correct");
        elements.feedback.classList.toggle("is-incorrect", status === "incorrect");
    }

    function showChallenge() {
        answerAccepted = false;
        elements.progress.textContent = `Challenge ${roundIndex + 1} of ${round.length}`;
        elements.check.disabled = false;
        elements.next.disabled = true;
        elements.next.textContent = roundIndex === round.length - 1
            ? "Open the Lock →"
            : "Next Challenge →";
        elements.answer.hidden = true;
        elements.success.hidden = true;
        displaySelectedNumber(round[roundIndex]);
        setFeedback("Turn the dial to discover a number and its Russian word.");
    }

    function checkAnswer() {
        if (answerAccepted) {
            return;
        }

        // Synchronized discovery: the word always matches the selected number.
        // Checking reveals the English meaning and advances the activity.
        answerAccepted = true;
        elements.check.disabled = true;
        elements.next.disabled = false;
        elements.answer.textContent = `${words[selectedNumber]} = ${selectedNumber}`;
        elements.answer.hidden = false;
        setFeedback("Correct! You revealed the Russian number and its meaning.", "correct");
    }

    function advanceChallenge() {
        if (!answerAccepted) {
            return;
        }

        if (roundIndex === round.length - 1) {
            elements.success.hidden = false;
            elements.next.disabled = true;
            elements.check.disabled = true;
            setFeedback("All eleven discovery rounds completed!", "correct");
            return;
        }

        roundIndex += 1;
        showChallenge();
    }

    function resetChallenge() {
        round = shuffledNumbers();
        roundIndex = 0;
        showChallenge();
    }

    function speakChallenge() {
        if (!("speechSynthesis" in window) || !window.SpeechSynthesisUtterance) {
            setFeedback("Speech playback is unavailable in this browser.", "incorrect");
            return;
        }

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(words[selectedNumber]);
        utterance.lang = "ru-RU";
        utterance.rate = 0.85;
        const russianVoice = window.speechSynthesis.getVoices().find((voice) => {
            return voice.lang.toLowerCase().startsWith("ru");
        });

        if (russianVoice) {
            utterance.voice = russianVoice;
        }

        nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
    }

    function pointerAngle(event) {
        const rectangle = elements.drag.getBoundingClientRect();
        const centerX = rectangle.left + rectangle.width / 2;
        const centerY = rectangle.top + rectangle.height / 2;
        return Math.atan2(event.clientY - centerY, event.clientX - centerX);
    }

    elements.drag.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) {
            return;
        }

        dragStartAngle = pointerAngle(event);
        dragPreviousAngle = dragStartAngle;
        dragAccumulatedDegrees = 0;
        elements.drag.setPointerCapture(event.pointerId);
    });

    elements.drag.addEventListener("pointermove", (event) => {
        if (dragStartAngle === null) {
            return;
        }

        const currentAngle = pointerAngle(event);
        let angleDifference = currentAngle - dragPreviousAngle;
        angleDifference = Math.atan2(Math.sin(angleDifference), Math.cos(angleDifference));
        dragAccumulatedDegrees += angleDifference * 180 / Math.PI;
        dragPreviousAngle = currentAngle;

        // Each complete gesture step spins the dial and reveals a new value.
        if (Math.abs(dragAccumulatedDegrees) >= degreesPerSpin) {
            spinDial(dragAccumulatedDegrees > 0 ? 1 : -1);
            dragAccumulatedDegrees = 0;
        }
    });

    function finishDragging() {
        dragStartAngle = null;
        dragPreviousAngle = null;
        dragAccumulatedDegrees = 0;
    }

    elements.drag.addEventListener("pointerup", finishDragging);
    elements.drag.addEventListener("pointercancel", finishDragging);
    elements.drag.addEventListener("lostpointercapture", finishDragging);

    elements.drag.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            spinDial(event.key === "ArrowRight" ? 1 : -1);
        }
    });

    elements.left.addEventListener("click", () => spinDial(-1));
    elements.right.addEventListener("click", () => spinDial(1));
    elements.check.addEventListener("click", checkAnswer);
    elements.next.addEventListener("click", advanceChallenge);
    elements.reset.addEventListener("click", resetChallenge);
    elements.hear.addEventListener("click", speakChallenge);

    resetChallenge();
})();


// ============================================================
// PRACTICE ACTIVITY 2 — GOLDEN NUMBER LOCK (11–19)
// The left digit stays at 1; the right digit moves from 1 to 9.
// All controls and display elements are authored in HTML.
// ============================================================
(function initializeGoldenNumberLock() {
    const root = document.getElementById("practice-2");

    if (!root) {
        return;
    }

    const elements = {
        ones: document.getElementById("gold-lock-ones"),
        selected: document.getElementById("gold-lock-selected"),
        progress: document.getElementById("gold-lock-progress"),
        word: document.getElementById("gold-lock-word"),
        up: document.getElementById("gold-lock-up"),
        down: document.getElementById("gold-lock-down"),
        hear: document.getElementById("gold-lock-hear"),
        reveal: document.getElementById("gold-lock-reveal"),
        reset: document.getElementById("gold-lock-reset"),
        feedback: document.getElementById("gold-lock-feedback"),
        answer: document.getElementById("gold-lock-answer"),
        success: document.getElementById("gold-lock-success")
    };

    const russianTeens = [
        "одиннадцать",
        "двенадцать",
        "тринадцать",
        "четырнадцать",
        "пятнадцать",
        "шестнадцать",
        "семнадцать",
        "восемнадцать",
        "девятнадцать"
    ];

    let onesDigit = 1;
    const discovered = new Set();

    function updateDisplay() {
        const number = 10 + onesDigit;
        elements.ones.textContent = String(onesDigit);
        elements.selected.textContent = `Selected: ${number}`;
        elements.word.textContent = russianTeens[onesDigit - 1];
        elements.progress.textContent = `Discovered ${discovered.size} of 9 numbers`;
        elements.answer.hidden = true;
        elements.answer.textContent = "";
        elements.feedback.textContent = "Say the Russian word, then reveal its meaning.";
        elements.success.hidden = discovered.size !== 9;
    }

    function turnWheel(direction) {
        onesDigit = ((onesDigit - 1 + direction + 9) % 9) + 1;
        elements.ones.classList.remove("is-turning");
        void elements.ones.offsetWidth;
        elements.ones.classList.add("is-turning");
        updateDisplay();
    }

    function revealMeaning() {
        const number = 10 + onesDigit;
        discovered.add(number);
        elements.answer.textContent = `${russianTeens[onesDigit - 1]} = ${number} (${number} in English)`;
        elements.answer.hidden = false;
        elements.progress.textContent = `Discovered ${discovered.size} of 9 numbers`;
        elements.feedback.textContent = discovered.size === 9
            ? "All nine numbers discovered! The golden lock is open."
            : "Excellent! Turn the right wheel to discover another number.";
        elements.success.hidden = discovered.size !== 9;
    }

    function hearNumber() {
        if (!( "speechSynthesis" in window) || !window.SpeechSynthesisUtterance) {
            elements.feedback.textContent = "Russian speech playback is unavailable in this browser.";
            return;
        }

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(russianTeens[onesDigit - 1]);
        utterance.lang = "ru-RU";
        utterance.rate = 0.85;
        const voice = window.speechSynthesis.getVoices().find((candidate) => {
            return candidate.lang.toLowerCase().startsWith("ru");
        });

        if (voice) {
            utterance.voice = voice;
        }

        nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
    }

    function resetActivity() {
        discovered.clear();
        onesDigit = 1;
        elements.ones.classList.remove("is-turning");
        updateDisplay();
        elements.feedback.textContent = "Turn the right wheel to explore numbers 11–19.";
    }

    elements.up.addEventListener("click", () => turnWheel(1));
    elements.down.addEventListener("click", () => turnWheel(-1));
    elements.hear.addEventListener("click", hearNumber);
    elements.reveal.addEventListener("click", revealMeaning);
    elements.reset.addEventListener("click", resetActivity);

    resetActivity();
})();


// ============================================================
// PRACTICE ACTIVITY 3 — THE TENS (10–90)
// The tens wheel is interactive; the ones wheel stays at zero.
// The four arrow buttons and all number displays exist in HTML.
// ============================================================
(function initializeTensBagActivity() {
    const root = document.getElementById("practice-3");

    if (!root) {
        return;
    }

    const elements = {
        wheel: root.querySelector(".tens-bag-activity__wheel--tens"),
        previous: document.getElementById("tens-bag-tens-prev"),
        current: document.getElementById("tens-bag-tens-current"),
        next: document.getElementById("tens-bag-tens-next"),
        up: document.getElementById("tens-bag-tens-up"),
        down: document.getElementById("tens-bag-tens-down"),
        selected: document.getElementById("tens-bag-selected"),
        progress: document.getElementById("tens-bag-progress"),
        word: document.getElementById("tens-bag-word"),
        hear: document.getElementById("tens-bag-hear"),
        check: document.getElementById("tens-bag-check"),
        nextChallenge: document.getElementById("tens-bag-next"),
        reset: document.getElementById("tens-bag-reset"),
        feedback: document.getElementById("tens-bag-feedback"),
        success: document.getElementById("tens-bag-success")
    };

    const russianTens = {
        1: "десять",
        2: "двадцать",
        3: "тридцать",
        4: "сорок",
        5: "пятьдесят",
        6: "шестьдесят",
        7: "семьдесят",
        8: "восемьдесят",
        9: "девяносто"
    };

    let tensDigit = 1;
    let challengeIndex = 0;
    let challenges = [];
    let answered = false;

    function shuffleChallenges() {
        const values = [1, 2, 3, 4, 5, 6, 7, 8, 9];

        for (let index = values.length - 1; index > 0; index -= 1) {
            const randomIndex = Math.floor(Math.random() * (index + 1));
            [values[index], values[randomIndex]] = [values[randomIndex], values[index]];
        }

        return values;
    }

    function wrapDigit(value) {
        return ((value - 1 + 9) % 9) + 1;
    }

    function updateWheel() {
        elements.previous.textContent = String(wrapDigit(tensDigit - 1));
        elements.current.textContent = String(tensDigit);
        elements.next.textContent = String(wrapDigit(tensDigit + 1));
        elements.selected.textContent = `Selected: ${tensDigit * 10}`;

        // The Russian word always describes the number visible on the bag.
        elements.word.textContent = russianTens[tensDigit];
    }

    function turnWheel(direction) {
        tensDigit = wrapDigit(tensDigit + direction);
        answered = false;
        elements.wheel.classList.remove("is-rolling-up", "is-rolling-down");
        void elements.wheel.offsetWidth;
        elements.wheel.classList.add(direction > 0 ? "is-rolling-up" : "is-rolling-down");
        elements.check.disabled = false;
        elements.nextChallenge.disabled = true;
        elements.success.hidden = true;
        updateWheel();
        elements.feedback.textContent = "Read and say the Russian word, then check its meaning.";
    }

    function showChallenge() {
        answered = false;
        elements.progress.textContent = `Discovery ${challengeIndex + 1} of 9`;
        elements.feedback.textContent = "Turn the tens wheel to discover its Russian word.";
        elements.check.disabled = false;
        elements.nextChallenge.disabled = true;
        elements.up.disabled = false;
        elements.down.disabled = false;
        elements.success.hidden = true;
        updateWheel();
    }

    function checkAnswer() {
        if (answered) {
            return;
        }

        answered = true;
        elements.check.disabled = true;
        elements.nextChallenge.disabled = challengeIndex >= 8;
        elements.feedback.textContent = `${russianTens[tensDigit]} means ${tensDigit * 10} in English. Well done!`;

        if (challengeIndex === 8) {
            elements.success.hidden = false;
            elements.feedback.textContent += " You have completed all nine discoveries!";
        }
    }

    function hearNumber() {
        if (!( "speechSynthesis" in window) || !window.SpeechSynthesisUtterance) {
            elements.feedback.textContent = "Russian audio is unavailable in this browser.";
            return;
        }

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(russianTens[tensDigit]);
        utterance.lang = "ru-RU";
        utterance.rate = 0.85;
        const voice = window.speechSynthesis.getVoices().find((candidate) => {
            return candidate.lang.toLowerCase().startsWith("ru");
        });

        if (voice) {
            utterance.voice = voice;
        }

        nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
    }

    function resetActivity() {
        challengeIndex = 0;
        tensDigit = 1;
        elements.wheel.classList.remove("is-rolling-up", "is-rolling-down");
        showChallenge();
    }

    elements.up.addEventListener("click", () => turnWheel(1));
    elements.down.addEventListener("click", () => turnWheel(-1));
    elements.hear.addEventListener("click", hearNumber);
    elements.check.addEventListener("click", checkAnswer);
    elements.nextChallenge.addEventListener("click", () => {
        if (!answered || challengeIndex >= 8) {
            return;
        }

        challengeIndex += 1;
        tensDigit = wrapDigit(tensDigit + 1);
        showChallenge();
    });
    elements.reset.addEventListener("click", resetActivity);

    resetActivity();
})();


// ============================================================
// PRACTICE ACTIVITY 4 — THE BRONZE CODEBREAKER (21–99)
// All controls and wheel displays are authored directly in HTML.
// ============================================================

(() => {
    const root = document.getElementById("practice-4");

    if (!root) {
        return;
    }

    const byId = (id) => document.getElementById(id);
    const elements = {
        tensPrevious: byId("bronze-tens-previous"),
        tensCurrent: byId("bronze-tens-current"),
        tensNext: byId("bronze-tens-next"),
        onesPrevious: byId("bronze-ones-previous"),
        onesCurrent: byId("bronze-ones-current"),
        onesNext: byId("bronze-ones-next"),
        tensUp: byId("bronze-tens-up"),
        tensDown: byId("bronze-tens-down"),
        onesUp: byId("bronze-ones-up"),
        onesDown: byId("bronze-ones-down"),
        readout: byId("bronze-dial-readout"),
        hear: byId("bronze-hear"),
        slower: byId("bronze-slower"),
        unlock: byId("bronze-unlock"),
        hint: byId("bronze-hint"),
        hintText: byId("bronze-hint-text"),
        next: byId("bronze-next"),
        reset: byId("bronze-reset"),
        feedback: byId("bronze-feedback"),
        progress: byId("bronze-progress-label"),
        dots: [...root.querySelectorAll(".bronze-codebreaker__progress-dots span")],
        locked: byId("bronze-discovery-locked"),
        unlocked: byId("bronze-discovery-unlocked"),
        number: byId("bronze-discovery-number"),
        russian: byId("bronze-discovery-russian"),
        breakdown: byId("bronze-discovery-breakdown")
    };

    const tensWords = {
        2: "двадцать",
        3: "тридцать",
        4: "сорок",
        5: "пятьдесят",
        6: "шестьдесят",
        7: "семьдесят",
        8: "восемьдесят",
        9: "девяносто"
    };

    const onesWords = {
        0: "",
        1: "один",
        2: "два",
        3: "три",
        4: "четыре",
        5: "пять",
        6: "шесть",
        7: "семь",
        8: "восемь",
        9: "девять"
    };

    let tens = 2;
    let ones = 0;
    let targets = [];
    let challengeIndex = 0;
    let solved = false;
    let hintLevel = 0;

    function russianNumber(number) {
        const tensPart = Math.floor(number / 10);
        const onesPart = number % 10;
        return `${tensWords[tensPart]} ${onesWords[onesPart]}`.trim();
    }

    function wrap(value, minimum, maximum) {
        const length = maximum - minimum + 1;
        return ((value - minimum + length) % length) + minimum;
    }

    function updateWheels() {
        elements.tensPrevious.textContent = wrap(tens - 1, 2, 9);
        elements.tensCurrent.textContent = tens;
        elements.tensNext.textContent = wrap(tens + 1, 2, 9);
        elements.onesPrevious.textContent = wrap(ones - 1, 0, 9);
        elements.onesCurrent.textContent = ones;
        elements.onesNext.textContent = wrap(ones + 1, 0, 9);
        elements.readout.textContent = `Your combination: ${tens * 10 + ones}`;
    }

    function speakClue(rate) {
        if (!( "speechSynthesis" in window) || !window.SpeechSynthesisUtterance) {
            elements.feedback.textContent = "Russian speech playback is unavailable in this browser.";
            return;
        }

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(russianNumber(targets[challengeIndex]));
        utterance.lang = "ru-RU";
        utterance.rate = rate;

        const voice = window.speechSynthesis.getVoices().find((candidate) => {
            return candidate.lang.toLowerCase().startsWith("ru");
        });

        if (voice) {
            utterance.voice = voice;
        }

        nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
    }

    function updateProgress() {
        elements.progress.textContent = `Challenge ${challengeIndex + 1} of 5`;
        elements.dots.forEach((dot, index) => {
            dot.classList.toggle("is-complete", index < challengeIndex || (index === challengeIndex && solved));
            dot.classList.toggle("is-current", index === challengeIndex);
        });
    }

    function startChallenge() {
        solved = false;
        hintLevel = 0;
        elements.locked.hidden = false;
        elements.unlocked.hidden = true;
        elements.hintText.hidden = true;
        elements.hintText.textContent = "";
        elements.unlock.disabled = false;
        elements.next.disabled = true;
        elements.next.textContent = challengeIndex === 4 ? "Finish Round ✓" : "Next Challenge →";
        elements.feedback.textContent = "Listen to the Russian clue, then dial your answer.";
        updateProgress();
        updateWheels();
    }

    function turnWheel(place, direction) {
        if (solved) {
            return;
        }

        if (place === "tens") {
            tens = wrap(tens + direction, 2, 9);
        } else {
            ones = wrap(ones + direction, 0, 9);
        }

        updateWheels();
    }

    function checkCombination() {
        if (solved) {
            return;
        }

        const selected = tens * 10 + ones;
        const target = targets[challengeIndex];

        if (selected !== target) {
            elements.feedback.textContent = "Not quite! Listen again, adjust your number wheels, and press Unlock to try once more.";
            return;
        }

        solved = true;
        elements.unlock.disabled = true;
        elements.locked.hidden = true;
        elements.unlocked.hidden = false;
        elements.number.textContent = target;
        elements.russian.textContent = russianNumber(target);
        elements.breakdown.textContent = `${tensWords[tens]} (${tens * 10}) + ${onesWords[ones]} (${ones})`;
        elements.feedback.textContent = challengeIndex === 4
            ? "All five combinations unlocked! Select Reset & Shuffle to play again."
            : "You cracked the code! Отлично! Select Next Challenge to continue.";
        elements.next.disabled = challengeIndex === 4;
        updateProgress();
    }

    function showHint() {
        if (solved) {
            elements.feedback.textContent = "You've already unlocked this combination!";
            return;
        }

        hintLevel = Math.min(hintLevel + 1, 3);
        const target = targets[challengeIndex];
        const targetTens = Math.floor(target / 10);
        const targetOnes = target % 10;

        if (hintLevel === 1) {
            elements.hintText.textContent = `The tens word is «${tensWords[targetTens]}».`;
        } else if (hintLevel === 2) {
            elements.hintText.textContent = `The ones word is «${onesWords[targetOnes]}».`;
        } else {
            elements.hintText.textContent = `The full clue is «${russianNumber(target)}». Try dialing it now!`;
        }

        elements.hintText.hidden = false;
    }

    function resetRound() {
        const previous = targets.join(",");
        let nextTargets;

        do {
            const pool = [];

            for (let number = 21; number <= 99; number += 1) {
                if (number % 10 !== 0) {
                    pool.push(number);
                }
            }

            for (let index = pool.length - 1; index > 0; index -= 1) {
                const randomIndex = Math.floor(Math.random() * (index + 1));
                [pool[index], pool[randomIndex]] = [pool[randomIndex], pool[index]];
            }

            nextTargets = pool.slice(0, 5);
        } while (nextTargets.join(",") === previous);

        targets = nextTargets;
        challengeIndex = 0;
        tens = 2;
        ones = 0;
        startChallenge();
    }

    elements.tensUp.addEventListener("click", () => turnWheel("tens", 1));
    elements.tensDown.addEventListener("click", () => turnWheel("tens", -1));
    elements.onesUp.addEventListener("click", () => turnWheel("ones", 1));
    elements.onesDown.addEventListener("click", () => turnWheel("ones", -1));
    elements.hear.addEventListener("click", () => speakClue(0.85));
    elements.slower.addEventListener("click", () => speakClue(0.65));
    elements.unlock.addEventListener("click", checkCombination);
    elements.hint.addEventListener("click", showHint);
    elements.next.addEventListener("click", () => {
        if (!solved || challengeIndex >= 4) {
            return;
        }

        challengeIndex += 1;
        startChallenge();
    });
    elements.reset.addEventListener("click", resetRound);

    resetRound();
})();


// ============================================================
// PRACTICE ACTIVITY 5 — THE HUNDREDS COMBINATION LOCK
// Six arrow hotspots and three digit windows exist in HTML.
// JavaScript attaches behavior without creating any hotspots.
// ============================================================
(function initializeHundredsLockActivity() {
    const root = document.getElementById("practice-5");

    if (!root) {
        return;
    }

    const hundredsWords = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];
    const tensWords = ["", "десять", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
    const teenWords = ["десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
    const onesWords = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"];

    const displays = [
        document.getElementById("hundreds-lock-h"),
        document.getElementById("hundreds-lock-t"),
        document.getElementById("hundreds-lock-u")
    ];
    const progress = document.getElementById("hundreds-lock-progress");
    const progressDots = Array.from(document.querySelectorAll("#hundreds-lock-progress-dots span"));
    const clue = document.getElementById("hundreds-lock-clue");
    const feedback = document.getElementById("hundreds-lock-feedback");
    const result = document.getElementById("hundreds-lock-result");
    const resultIcon = document.getElementById("hundreds-lock-result-icon");
    const resultTitle = document.getElementById("hundreds-lock-result-title");
    const resultAnswer = document.getElementById("hundreds-lock-result-answer");
    const resultMessage = document.getElementById("hundreds-lock-result-message");
    const check = document.getElementById("hundreds-lock-check");
    const next = document.getElementById("hundreds-lock-next");
    const digits = [1, 0, 0];

    let challenges = [];
    let index = 0;
    let solved = false;

    function hideResult() {
        result.hidden = true;
        result.classList.remove("is-success", "is-retry");
        resultTitle.textContent = "";
        resultAnswer.textContent = "";
        resultMessage.textContent = "";
    }

    function showResult(type, title, answer, message) {
        result.classList.remove("is-success", "is-retry");
        result.classList.add(type === "success" ? "is-success" : "is-retry");
        resultIcon.textContent = type === "success" ? "🔓" : "🔒";
        resultTitle.textContent = title;
        resultAnswer.textContent = answer;
        resultAnswer.hidden = !answer;
        resultMessage.textContent = message;
        result.hidden = false;
    }

    function russianNumber(value) {
        const hundreds = Math.floor(value / 100);
        const remainder = value % 100;
        const tens = Math.floor(remainder / 10);
        const ones = remainder % 10;
        const parts = [hundredsWords[hundreds]];

        if (remainder >= 10 && remainder <= 19) {
            parts.push(teenWords[remainder - 10]);
        } else {
            if (tens > 0) {
                parts.push(tensWords[tens]);
            }
            if (ones > 0) {
                parts.push(onesWords[ones]);
            }
        }

        return parts.join(" ");
    }

    function selectedNumber() {
        return digits[0] * 100 + digits[1] * 10 + digits[2];
    }

    function updateDigits() {
        displays.forEach((display, position) => {
            display.textContent = String(digits[position]);
        });
    }

    function turnDigit(position, direction) {
        const minimum = position === 0 ? 1 : 0;
        const range = position === 0 ? 9 : 10;
        digits[position] = minimum + ((digits[position] - minimum + direction + range) % range);
        solved = false;
        check.disabled = false;
        next.disabled = true;
        hideResult();
        feedback.textContent = "Combination: " + selectedNumber() + ". Listen to the clue and try to unlock.";
        updateDigits();
    }

    function speakClue(slow) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            feedback.textContent = "Speech playback is unavailable in this browser.";
            return;
        }

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(russianNumber(challenges[index]));
        utterance.lang = "ru-RU";
        utterance.rate = slow ? 0.6 : 0.85;
        const russianVoice = window.speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith("ru"));

        if (russianVoice) {
            utterance.voice = russianVoice;
        }

        nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
    }

    function showChallenge() {
        digits[0] = 1;
        digits[1] = 0;
        digits[2] = 0;
        solved = false;
        progress.textContent = "Challenge " + (index + 1) + " of " + challenges.length;
        progressDots.forEach((dot, dotIndex) => {
            dot.classList.toggle("is-current", dotIndex === index);
            dot.classList.toggle("is-complete", dotIndex < index);
        });
        clue.textContent = russianNumber(challenges[index]);
        hideResult();
        feedback.textContent = "Listen, turn the wheels, and unlock the number.";
        check.disabled = false;
        next.disabled = true;
        next.textContent = index === challenges.length - 1 ? "Finish Round ✓" : "Next Challenge →";
        updateDigits();
    }

    function shuffleChallenges() {
        const values = [105, 218, 326, 409, 537, 641, 754, 862, 993];

        for (let position = values.length - 1; position > 0; position -= 1) {
            const randomIndex = Math.floor(Math.random() * (position + 1));
            [values[position], values[randomIndex]] = [values[randomIndex], values[position]];
        }

        challenges = values;
        index = 0;
        showChallenge();
    }

    ["h", "t", "u"].forEach((part, position) => {
        document.getElementById("hundreds-lock-" + part + "-up").addEventListener("click", () => turnDigit(position, 1));
        document.getElementById("hundreds-lock-" + part + "-down").addEventListener("click", () => turnDigit(position, -1));
    });

    document.getElementById("hundreds-lock-hear").addEventListener("click", () => speakClue(false));
    document.getElementById("hundreds-lock-slow").addEventListener("click", () => speakClue(true));

    check.addEventListener("click", () => {
        if (selectedNumber() === challenges[index]) {
            solved = true;
            check.disabled = true;
            next.disabled = false;
            feedback.textContent = "";
            showResult(
                "success",
                "COMBINATION UNLOCKED!",
                challenges[index] + " — " + russianNumber(challenges[index]),
                "Excellent! You've cracked the Russian number."
            );
        } else {
            feedback.textContent = "";
            showResult(
                "retry",
                "NOT QUITE — STILL LOCKED!",
                "",
                "Listen again, read the Russian number, and adjust the wheels."
            );
        }
    });

    next.addEventListener("click", () => {
        if (!solved) {
            return;
        }

        if (index === challenges.length - 1) {
            feedback.textContent = "";
            showResult(
                "success",
                "ALL NINE COMBINATIONS UNLOCKED!",
                "",
                "Excellent work! Select Reset & Shuffle to play again."
            );
            next.disabled = true;
            return;
        }

        index += 1;
        showChallenge();
    });

    document.getElementById("hundreds-lock-reset").addEventListener("click", () => {
        if (window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }
        shuffleChallenges();
    });

    shuffleChallenges();
})();


// ============================================================
// ACTIVITY 6 — THE GRAND NUMBERS CHALLENGE
// Three independent experiences; controls are authored in HTML.
// ============================================================
(() => {
    const root = document.getElementById("practice-6");
    if (!root) {
        return;
    }

    const hundreds = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];
    const teens = ["десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
    const tens = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
    const ones = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"];
    const roundSize = 8;

    function partsFor(number) {
        if (number === 0) {
            return { hundreds: "", tens: "", ones: "ноль" };
        }
        const remainder = number % 100;
        return {
            hundreds: hundreds[Math.floor(number / 100)],
            tens: remainder >= 10 && remainder <= 19 ? teens[remainder - 10] : tens[Math.floor(remainder / 10)],
            ones: remainder >= 10 && remainder <= 19 ? "" : ones[remainder % 10]
        };
    }

    function russianNumber(number) {
        return Object.values(partsFor(number)).filter(Boolean).join(" ");
    }

    function shuffled(items) {
        const result = [...items];
        for (let index = result.length - 1; index > 0; index -= 1) {
            const other = Math.floor(Math.random() * (index + 1));
            [result[index], result[other]] = [result[other], result[index]];
        }
        return result;
    }

    function speak(number, rate = 0.85) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            return false;
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(russianNumber(number));
        utterance.lang = "ru-RU";
        utterance.rate = rate;
        const russianVoice = window.speechSynthesis.getVoices().find((voice) => {
            return voice.lang.toLowerCase().startsWith("ru");
        });
        if (russianVoice) {
            utterance.voice = russianVoice;
        }
        nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
        return true;
    }

    function feedback(id, message, type = "") {
        const element = document.getElementById(id);
        element.textContent = message;
        element.classList.remove("is-success", "is-retry");
        if (type) {
            element.classList.add(`is-${type}`);
        }
    }

    // Tabs: retain independent progress when changing experiences.
    const tabs = [...root.querySelectorAll("[data-grand-tab]")];
    function activateTab(name) {
        tabs.forEach((tab) => {
            const active = tab.dataset.grandTab === name;
            tab.classList.toggle("is-active", active);
            tab.setAttribute("aria-selected", String(active));
            tab.tabIndex = active ? 0 : -1;
            document.getElementById(`grand-panel-${tab.dataset.grandTab}`).hidden = !active;
        });
        window.speechSynthesis?.cancel();
    }
    tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => activateTab(tab.dataset.grandTab));
        tab.addEventListener("keydown", (event) => {
            if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) {
                return;
            }
            event.preventDefault();
            const target = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 :
                (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
            activateTab(tabs[target].dataset.grandTab);
            tabs[target].focus();
        });
    });

    // TAB 1 — Listen without a written clue.
    const listenPool = [407, 470, 704, 18, 81, 108, 309, 930, 56, 65, 215, 512, 900, 90, 19, 119, 606, 660, 77, 707];
    let listenRound = [];
    let listenIndex = 0;
    let listenSolved = false;
    const listenButtons = [...root.querySelectorAll("[data-listen-choice]")];

    function updateListenDots() {
        const dots = root.querySelectorAll(".grand-six__listen-dots span");
        dots.forEach((dot, index) => {
            dot.classList.toggle("is-complete", index < listenIndex);
            dot.classList.toggle("is-current", index === listenIndex);
        });
    }

    function showListen() {
        const target = listenRound[listenIndex];
        listenSolved = false;
        const distractors = shuffled(listenPool.filter((value) => value !== target &&
            String(value).length === String(target).length &&
            value !== target)).slice(0, 2);
        const choices = shuffled([target, ...distractors]);
        listenButtons.forEach((button, index) => {
            button.textContent = choices[index];
            button.dataset.value = String(choices[index]);
            button.disabled = false;
            button.classList.remove("is-picked");
        });
        document.getElementById("grand-listen-next").disabled = true;
        document.getElementById("grand-listen-progress").textContent = `Challenge ${listenIndex + 1} of ${roundSize}`;
        updateListenDots();
        feedback("grand-listen-feedback", "");
    }

    function resetListen() {
        listenRound = shuffled(listenPool).slice(0, roundSize);
        listenIndex = 0;
        window.speechSynthesis?.cancel();
        showListen();
    }

    listenButtons.forEach((button) => {
        button.addEventListener("click", () => {
            if (listenSolved) {
                return;
            }
            const correct = Number(button.dataset.value) === listenRound[listenIndex];
            listenButtons.forEach((choice) => choice.classList.remove("is-picked"));
            button.classList.add("is-picked");
            if (correct) {
                listenSolved = true;
                listenButtons.forEach((choice) => { choice.disabled = true; });
                document.getElementById("grand-listen-next").disabled = false;
                feedback("grand-listen-feedback", "✓ Correct! You identified the spoken number. " +
                    (listenIndex === roundSize - 1 ? "All eight listening challenges solved!" : "Continue to the next challenge."), "success");
            } else {
                feedback("grand-listen-feedback", "Not quite — listen again and try another number.", "retry");
            }
        });
    });
    document.getElementById("grand-listen-hear").addEventListener("click", () => {
        if (!speak(listenRound[listenIndex])) {
            feedback("grand-listen-feedback", "Russian speech playback is unavailable in this browser.", "retry");
        }
    });
    document.getElementById("grand-listen-slow").addEventListener("click", () => {
        if (!speak(listenRound[listenIndex], 0.65)) {
            feedback("grand-listen-feedback", "Russian speech playback is unavailable in this browser.", "retry");
        }
    });
    document.getElementById("grand-listen-next").addEventListener("click", () => {
        if (!listenSolved) { return; }
        if (listenIndex === roundSize - 1) {
            feedback("grand-listen-feedback", "🏆 Listening round complete! Select Reset & Shuffle to play again.", "success");
            document.getElementById("grand-listen-next").disabled = true;
            return;
        }
        listenIndex += 1;
        showListen();
    });
    document.getElementById("grand-listen-reset").addEventListener("click", resetListen);

    // TAB 2 — Construct the Russian expression using HTML-authored word tiles.
    const buildPool = [526, 318, 745, 219, 94, 17, 600, 408, 901, 570, 82, 11, 999, 150, 260, 705];
    let buildRound = [];
    let buildIndex = 0;
    let buildSolved = false;
    let chosen = { hundreds: null, tens: null, ones: null };
    const wordButtons = [...root.querySelectorAll(".grand-six__word")];

    function updateAssembled() {
        const words = ["hundreds", "tens", "ones"]
            .map((part) => chosen[part]?.dataset.word)
            .filter(Boolean);
        document.getElementById("grand-build-assembled").textContent = words.join(" ") || "Select a word from each column to build your answer";
    }

    function updateGrandHeaderDots(panelId, currentIndex) {
        const panel = document.getElementById(panelId);
        if (!panel) {
            return;
        }
        panel.querySelectorAll(".grand-six__listen-dots span").forEach((dot, index) => {
            dot.classList.toggle("is-current", index === currentIndex);
            dot.classList.toggle("is-complete", index < currentIndex);
        });
    }

    function showBuild() {
        buildSolved = false;
        chosen = { hundreds: null, tens: null, ones: null };
        wordButtons.forEach((button) => {
            button.disabled = false;
            button.classList.remove("is-picked");
            button.setAttribute("aria-pressed", "false");
        });
        document.getElementById("grand-build-target").textContent = buildRound[buildIndex];
        document.getElementById("grand-build-next").disabled = true;
        document.getElementById("grand-build-check").disabled = false;
        document.getElementById("grand-build-progress").textContent = `Challenge ${buildIndex + 1} of ${roundSize}`;
        updateGrandHeaderDots("grand-panel-build", buildIndex);
        feedback("grand-build-feedback", "");
        updateAssembled();
    }

    wordButtons.forEach((button) => {
        button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", () => {
            if (buildSolved) { return; }
            const part = button.dataset.part;
            root.querySelectorAll(`.grand-six__word[data-part="${part}"]`).forEach((tile) => {
                tile.classList.remove("is-picked");
                tile.setAttribute("aria-pressed", "false");
            });
            chosen[part] = button;
            button.classList.add("is-picked");
            button.setAttribute("aria-pressed", "true");
            updateAssembled();
            feedback("grand-build-feedback", "Ready? Select Check My Russian to test your construction.");
        });
    });
    document.getElementById("grand-build-check").addEventListener("click", () => {
        if (Object.values(chosen).some((value) => value === null)) {
            feedback("grand-build-feedback", "Choose one option in each column, including (none) where appropriate.", "retry");
            return;
        }
        const expected = partsFor(buildRound[buildIndex]);
        const correct = Object.keys(expected).every((part) => chosen[part].dataset.word === expected[part]);
        if (correct) {
            buildSolved = true;
            wordButtons.forEach((button) => { button.disabled = true; });
            document.getElementById("grand-build-next").disabled = false;
            document.getElementById("grand-build-check").disabled = true;
            feedback("grand-build-feedback", `✓ Excellent! ${buildRound[buildIndex]} — ${russianNumber(buildRound[buildIndex])}`, "success");
        } else {
            feedback("grand-build-feedback", "Not quite. Recheck the hundreds, tens, and ones. Try again!", "retry");
        }
    });
    document.getElementById("grand-build-hear").addEventListener("click", () => {
        if (!buildSolved) {
            feedback("grand-build-feedback", "Build and check your answer first; then hear the correct pronunciation.");
            return;
        }
        speak(buildRound[buildIndex]);
    });
    document.getElementById("grand-build-next").addEventListener("click", () => {
        if (!buildSolved) { return; }
        if (buildIndex === roundSize - 1) {
            feedback("grand-build-feedback", "🏆 Russian construction round complete! Reset & Shuffle to play again.", "success");
            document.getElementById("grand-build-next").disabled = true;
            return;
        }
        buildIndex += 1;
        showBuild();
    });
    document.getElementById("grand-build-reset").addEventListener("click", () => {
        buildRound = shuffled(buildPool).slice(0, roundSize);
        buildIndex = 0;
        showBuild();
    });

    // TAB 3 — Zeros, including omitted tens or ones and round hundreds.
    const zeroPool = [708, 305, 901, 670, 400, 509, 802, 190, 60, 204, 700, 103, 980, 406, 90, 101];
    let zeroRound = [];
    let zeroIndex = 0;
    let zeroSolved = false;
    const zeroButtons = [...root.querySelectorAll("[data-zero-choice]")];

    function showZero() {
        zeroSolved = false;
        const target = zeroRound[zeroIndex];
        const alternatives = shuffled(zeroPool.filter((value) => value !== target && russianNumber(value) !== russianNumber(target))).slice(0, 2);
        const choices = shuffled([target, ...alternatives]);
        zeroButtons.forEach((button, index) => {
            button.textContent = russianNumber(choices[index]);
            button.dataset.value = String(choices[index]);
            button.disabled = false;
            button.classList.remove("is-picked");
        });
        document.getElementById("grand-zero-target").textContent = target;
        document.getElementById("grand-zero-progress").textContent = `Challenge ${zeroIndex + 1} of ${roundSize}`;
        updateGrandHeaderDots("grand-panel-zero", zeroIndex);
        document.getElementById("grand-zero-next").disabled = true;
        feedback("grand-zero-feedback", "Choose the expression that matches the digits.");
    }

    zeroButtons.forEach((button) => {
        button.addEventListener("click", () => {
            if (zeroSolved) { return; }
            const correct = Number(button.dataset.value) === zeroRound[zeroIndex];
            zeroButtons.forEach((choice) => choice.classList.remove("is-picked"));
            button.classList.add("is-picked");
            if (correct) {
                zeroSolved = true;
                zeroButtons.forEach((choice) => { choice.disabled = true; });
                document.getElementById("grand-zero-next").disabled = false;
                feedback("grand-zero-feedback", "✓ Correct! A zero place does not require the word ноль inside a compound number.", "success");
            } else {
                feedback("grand-zero-feedback", "Not quite — look for the missing place value and try again.", "retry");
            }
        });
    });
    document.getElementById("grand-zero-hear").addEventListener("click", () => {
        if (!speak(zeroRound[zeroIndex])) {
            feedback("grand-zero-feedback", "Russian speech playback is unavailable in this browser.", "retry");
        }
    });
    document.getElementById("grand-zero-next").addEventListener("click", () => {
        if (!zeroSolved) { return; }
        if (zeroIndex === roundSize - 1) {
            feedback("grand-zero-feedback", "🏆 Zero Challenge complete! Reset & Shuffle to play again.", "success");
            document.getElementById("grand-zero-next").disabled = true;
            return;
        }
        zeroIndex += 1;
        showZero();
    });
    document.getElementById("grand-zero-reset").addEventListener("click", () => {
        zeroRound = shuffled(zeroPool).slice(0, roundSize);
        zeroIndex = 0;
        showZero();
    });

    resetListen();
    document.getElementById("grand-build-reset").click();
    document.getElementById("grand-zero-reset").click();
})();

// ============================================================
// USE ACTIVITY 1 — THE NOUN EXCHANGE
// Hotspot SVG paths are explicitly authored in HTML.
// JavaScript attaches interactions to the existing elements.
// ============================================================

const nounExchangeObjects = {
    chair: {
        name: "Chair",
        russian: "стул",
        gender: "Masculine · nominative singular"
    },
    book: {
        name: "Book",
        russian: "книга",
        gender: "Feminine · nominative singular"
    },
    apple: {
        name: "Apple",
        russian: "яблоко",
        gender: "Neuter · nominative singular"
    }
};

const nounExchangeLanding = document.getElementById("noun-exchange-landing");
const nounExchangeDestination = document.getElementById("noun-exchange-destination");
const nounExchangePlaque = document.getElementById("noun-exchange-plaque");

function showNounExchangePlaque(nounKey) {
    const noun = nounExchangeObjects[nounKey];

    if (!noun || !nounExchangePlaque) {
        return;
    }

    document.getElementById("noun-exchange-plaque-name").textContent = noun.name;
    document.getElementById("noun-exchange-plaque-russian").textContent = noun.russian;
    document.getElementById("noun-exchange-plaque-gender").textContent = noun.gender;
    nounExchangePlaque.hidden = false;
}

function hideNounExchangePlaque() {
    if (nounExchangePlaque) {
        nounExchangePlaque.hidden = true;
    }
}

function openNounExchangeObject(nounKey) {
    const noun = nounExchangeObjects[nounKey];

    if (!noun || !nounExchangeLanding || !nounExchangeDestination) {
        return;
    }

    hideNounExchangePlaque();
    nounExchangeLanding.hidden = true;
    nounExchangeDestination.hidden = false;

    document.getElementById("noun-exchange-destination-title").innerHTML =
        `<span class="noun-exchange__title-english">${noun.name}</span>` +
        `<span class="noun-exchange__title-russian" lang="ru">${noun.russian}</span>`;
    document.getElementById("noun-exchange-destination-description").innerHTML =
        `${noun.gender}.<br>Change the number to see its Russian form.`;
    nounExchangeCurrentObject = nounKey;
    updateNounExchangeSentence();
}

document.querySelectorAll(".noun-exchange__hotspot").forEach((hotspot) => {
    hotspot.addEventListener("mouseenter", () => {
        showNounExchangePlaque(hotspot.dataset.noun);
    });

    hotspot.addEventListener("mouseleave", hideNounExchangePlaque);
    hotspot.addEventListener("focus", () => {
        showNounExchangePlaque(hotspot.dataset.noun);
    });

    hotspot.addEventListener("blur", hideNounExchangePlaque);
    hotspot.addEventListener("click", (event) => {
        event.preventDefault();
        openNounExchangeObject(hotspot.dataset.noun);
    });
});

document.getElementById("noun-exchange-back")?.addEventListener("click", () => {
    nounExchangeDestination.hidden = true;
    nounExchangeLanding.hidden = false;
    hideNounExchangePlaque();
});


// ============================================================
// THE NOUN EXCHANGE — LIVE NUMBER AND NOUN AGREEMENT
// The controls and discovery buttons are defined in HTML.
// ============================================================

let nounExchangeCurrentObject = "chair";

const nounExchangeForms = {
    chair: ["стул", "стула", "стульев"],
    book: ["книга", "книги", "книг"],
    apple: ["яблоко", "яблока", "яблок"]
};

const nounExchangeEnglish = {
    chair: ["chair", "chairs"],
    book: ["book", "books"],
    apple: ["apple", "apples"]
};

const nounExchangePersonEnglish = {
    "меня": "I have",
    "тебя": "You have",
    "него": "He has",
    "неё": "She has",
    "нас": "We have",
    "вас": "You have",
    "них": "They have"
};

function nounExchangeNumberWords(number, gender) {
    const units = ["ноль", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"];
    const teens = ["десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
    const tens = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
    const hundreds = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];

    function underThousand(value, formGender) {
        const words = [];
        if (value >= 100) {
            words.push(hundreds[Math.floor(value / 100)]);
            value %= 100;
        }
        if (value >= 10 && value < 20) {
            words.push(teens[value - 10]);
        } else {
            if (value >= 20) {
                words.push(tens[Math.floor(value / 10)]);
                value %= 10;
            }
            if (value > 0) {
                if (value === 1 && formGender === "feminine") {
                    words.push("одна");
                } else if (value === 1 && formGender === "neuter") {
                    words.push("одно");
                } else if (value === 2 && formGender === "feminine") {
                    words.push("две");
                } else {
                    words.push(units[value]);
                }
            }
        }
        return words.join(" ");
    }

    if (number === 0) {
        return units[0];
    }
    const thousands = Math.floor(number / 1000);
    const remainder = number % 1000;
    const parts = [];
    if (thousands > 0) {
        const thousandForm = thousands === 1 ? "тысяча" : thousands >= 2 && thousands <= 4 ? "тысячи" : "тысяч";
        parts.push(`${underThousand(thousands, "feminine")} ${thousandForm}`);
    }
    if (remainder > 0) {
        parts.push(underThousand(remainder, gender));
    }
    return parts.join(" ");
}

function nounExchangeFormIndex(number) {
    const lastTwo = number % 100;
    const lastOne = number % 10;
    if (lastTwo >= 11 && lastTwo <= 14) {
        return 2;
    }
    if (lastOne === 1) {
        return 0;
    }
    if (lastOne >= 2 && lastOne <= 4) {
        return 1;
    }
    return 2;
}

function updateNounExchangeSentence() {
    const input = document.getElementById("noun-exchange-number");
    const person = document.getElementById("noun-exchange-person").value;
    const raw = input.value.trim();
    const number = Number(raw);
    const numberOutput = document.getElementById("noun-exchange-number-result");
    const nounOutput = document.getElementById("noun-exchange-form-result");

    document.getElementById("noun-exchange-person-result").textContent = person;
    if (raw === "" || !Number.isInteger(number) || number < 0 || number > 999) {
        numberOutput.textContent = "—";
        nounOutput.textContent = "";
        return;
    }

    const noun = nounExchangeObjects[nounExchangeCurrentObject];
    const gender = noun.gender.split(" ")[0].toLowerCase();
    const index = nounExchangeFormIndex(number);
    const form = nounExchangeForms[nounExchangeCurrentObject][index];
    numberOutput.textContent = nounExchangeNumberWords(number, gender);
    nounOutput.textContent = form;
}

document.getElementById("noun-exchange-number")?.addEventListener("input", updateNounExchangeSentence);
document.getElementById("noun-exchange-person")?.addEventListener("change", updateNounExchangeSentence);

[
    ["noun-exchange-why-est", "noun-exchange-est-note"],
    ["noun-exchange-why-teens", "noun-exchange-teens-note"]
].forEach(([buttonId, noteId]) => {
    document.getElementById(buttonId)?.addEventListener("click", () => {
        const button = document.getElementById(buttonId);
        const note = document.getElementById(noteId);
        note.hidden = !note.hidden;
        button.setAttribute("aria-expanded", String(!note.hidden));
    });
});

// ==========================================================
// UNCLE MISHA — NUMBER CYCLE INTRODUCTORY LEARNING SCREEN
// ==========================================================
const mishaCycleScreen = document.getElementById("misha-cycle");
const mishaCycleVideo = document.getElementById("misha-cycle-video");
const openMishaCycleButton = document.getElementById("open-misha-cycle");
const closeMishaCycleButton = document.getElementById("close-misha-cycle");

if (mishaCycleScreen && openMishaCycleButton && closeMishaCycleButton) {
    openMishaCycleButton.addEventListener("click", () => {
        mishaCycleScreen.hidden = false;
        document.body.style.overflow = "hidden";
        closeMishaCycleButton.focus();
    });

    closeMishaCycleButton.addEventListener("click", () => {
        if (mishaCycleVideo) {
            mishaCycleVideo.pause();
        }

        mishaCycleScreen.hidden = true;
        document.body.style.overflow = "";
        openMishaCycleButton.focus();
    });
}


// ============================================================
// FOUR DOORS — LANDING PAGE NAVIGATION
// Hotspots and return buttons are explicitly defined in HTML.
// ============================================================

const numbersFourDoorsHub = document.getElementById("numbers-four-doors");
const numbersDoorLandings = document.querySelectorAll(".numbers-door-landing");

document.querySelectorAll("[data-door-open]").forEach((button) => {
    button.addEventListener("click", () => {
        const destination = document.getElementById(
            `numbers-door-${button.dataset.doorOpen}-landing`
        );

        if (!destination || !numbersFourDoorsHub) {
            return;
        }

        document.getElementById("numbers-rover-landing").hidden = true;
        numbersFourDoorsHub.hidden = true;

        numbersDoorLandings.forEach((landing) => {
            landing.hidden = landing !== destination;
        });

        destination.scrollIntoView({ behavior: "smooth", block: "start" });
    });
});

document.querySelectorAll("[data-door-back]").forEach((button) => {
    button.addEventListener("click", () => {
        numbersDoorLandings.forEach((landing) => {
            landing.hidden = true;
        });

        if (numbersFourDoorsHub) {
            numbersFourDoorsHub.hidden = false;
            numbersFourDoorsHub.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    });
});

// ============================================================
// LISTENING ROOM — EXPERIENCE 9: AT THE CAFÉ
// All choices and vocabulary buttons are authored in HTML.
// ============================================================
(() => {
    const root = document.getElementById("lr-cafe");
    if (!root) {
        return;
    }

    const lines = [
        { speaker: "customer", text: "Сколько стоит чай?" },
        { speaker: "server", text: "Сто рублей." },
        { speaker: "customer", text: "А кофе?" },
        { speaker: "server", text: "Сто пятьдесят рублей." },
        { speaker: "customer", text: "Спасибо!" }
    ];
    const questions = [
        { question: "How much does the tea cost?", correct: "100" },
        { question: "Which drink costs more?", correct: "coffee" },
        { question: "How much do both drinks cost together?", correct: "250" }
    ];

    const status = document.getElementById("lr-cafe-status");
    const step = document.getElementById("lr-cafe-step");
    const question = document.getElementById("lr-cafe-question");
    const feedback = document.getElementById("lr-cafe-feedback");
    const next = document.getElementById("lr-cafe-next");
    const reveal = document.getElementById("lr-cafe-reveal");
    const transcript = document.getElementById("lr-cafe-transcript");
    const meaning = document.getElementById("lr-cafe-meaning");
    const customerIndicator = document.getElementById("lr-cafe-customer");
    const serverIndicator = document.getElementById("lr-cafe-server");
    const answerGroups = [1, 2, 3].map((number) => {
        return document.getElementById(`lr-cafe-answers-${number}`);
    });

    let questionIndex = 0;
    let playbackToken = 0;
    let answered = false;

    function clearSpeaker() {
        customerIndicator.classList.remove("lr-cafe__speaker--speaking");
        serverIndicator.classList.remove("lr-cafe__speaker--speaking");
    }

    function stopPlayback() {
        playbackToken += 1;
        window.speechSynthesis?.cancel();
        clearSpeaker();
    }

    function playLines(selectedLines) {
        stopPlayback();
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            status.textContent = "Russian speech is not available in this browser.";
            return;
        }

        const token = playbackToken;
        let position = 0;
        status.textContent = "Listening to Russian conversation…";

        function playNext() {
            if (token !== playbackToken) {
                return;
            }
            if (position >= selectedLines.length) {
                clearSpeaker();
                status.textContent = "Finished listening. Choose your answer, or replay the dialogue.";
                return;
            }

            const line = selectedLines[position];
            position += 1;
            const utterance = new SpeechSynthesisUtterance(line.text);
            utterance.lang = "ru-RU";
            utterance.rate = 0.85;
            const russianVoice = window.speechSynthesis.getVoices().find((voice) => {
                return voice.lang.toLowerCase().startsWith("ru");
            });
            if (russianVoice) {
                utterance.voice = russianVoice;
            }
            utterance.onstart = () => {
                if (token !== playbackToken) {
                    return;
                }
                clearSpeaker();
                const indicator = line.speaker === "customer" ? customerIndicator : serverIndicator;
                indicator.classList.add("lr-cafe__speaker--speaking");
            };
            utterance.onend = () => {
                if (token === playbackToken) {
                    playNext();
                }
            };
            utterance.onerror = () => {
                if (token === playbackToken) {
                    clearSpeaker();
                    status.textContent = "Speech playback was interrupted. Try Listen again.";
                }
            };
            nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
        }

        playNext();
    }

    function showQuestion() {
        answered = false;
        step.textContent = `Question ${questionIndex + 1} of ${questions.length}`;
        question.textContent = questions[questionIndex].question;
        feedback.textContent = "";
        feedback.classList.remove("lr-cafe__feedback--correct");
        next.hidden = true;
        answerGroups.forEach((group, index) => {
            group.hidden = index !== questionIndex;
            group.querySelectorAll(".lr-cafe__answer").forEach((button) => {
                button.disabled = false;
                button.classList.remove("lr-cafe__answer--correct", "lr-cafe__answer--incorrect");
            });
        });
    }

    root.querySelectorAll(".lr-cafe__answer").forEach((button) => {
        button.addEventListener("click", () => {
            if (answered) {
                return;
            }
            const correct = button.dataset.cafeAnswer === questions[questionIndex].correct;
            button.classList.add(correct ? "lr-cafe__answer--correct" : "lr-cafe__answer--incorrect");
            feedback.textContent = correct
                ? "Correct! Отлично!"
                : "Not quite. Listen again and choose another answer.";
            feedback.classList.toggle("lr-cafe__feedback--correct", correct);
            if (correct) {
                answered = true;
                answerGroups[questionIndex].querySelectorAll(".lr-cafe__answer").forEach((choice) => {
                    choice.disabled = true;
                });
                next.textContent = questionIndex === 2 ? "Finish Experience" : "Next Question";
                next.hidden = false;
            }
        });
    });

    next.addEventListener("click", () => {
        if (questionIndex === questions.length - 1) {
            feedback.textContent = "All three questions complete! Отлично! You can replay or reset anytime.";
            next.hidden = true;
            return;
        }
        questionIndex += 1;
        showQuestion();
    });

    document.getElementById("lr-cafe-listen").addEventListener("click", () => playLines(lines));
    document.getElementById("lr-cafe-replay-customer").addEventListener("click", () => {
        playLines(lines.filter((line) => line.speaker === "customer"));
    });
    document.getElementById("lr-cafe-replay-server").addEventListener("click", () => {
        playLines(lines.filter((line) => line.speaker === "server"));
    });

    reveal.addEventListener("click", () => {
        transcript.hidden = !transcript.hidden;
        reveal.textContent = transcript.hidden ? "Reveal the Text" : "Hide the Text";
        reveal.setAttribute("aria-expanded", String(!transcript.hidden));
    });

    root.querySelectorAll(".lr-cafe__word").forEach((button) => {
        button.addEventListener("click", () => {
            meaning.textContent = `${button.textContent.trim()}: ${button.dataset.meaning}`;
        });
    });

    document.getElementById("lr-cafe-reset").addEventListener("click", () => {
        stopPlayback();
        questionIndex = 0;
        showQuestion();
        transcript.hidden = true;
        reveal.textContent = "Reveal the Text";
        reveal.setAttribute("aria-expanded", "false");
        meaning.textContent = "Select an underlined Russian word for its meaning.";
        status.textContent = "Listen to the whole conversation first.";
    });

    document.querySelectorAll(".encounter-nav-button").forEach((button) => {
        button.addEventListener("click", stopPlayback);
    });

    showQuestion();
})();


// ============================================================
// LISTENING ROOM — EXPERIENCE 10: AT THE TRAIN STATION
// All choices and vocabulary buttons are authored in HTML.
// ============================================================
(() => {
    const root = document.getElementById("lr-station");
    if (!root) {
        return;
    }

    const lines = [
        { speaker: "passenger", text: "Скажите, пожалуйста, какая платформа?" },
        { speaker: "attendant", text: "Платформа номер семь." },
        { speaker: "passenger", text: "Во сколько отправление?" },
        { speaker: "attendant", text: "В четырнадцать тридцать." },
        { speaker: "passenger", text: "А когда прибытие?" },
        { speaker: "attendant", text: "В шестнадцать сорок пять." },
        { speaker: "passenger", text: "Спасибо!" }
    ];
    const questions = [
        { question: "Which platform?", correct: "7" },
        { question: "What time does the train depart?", correct: "14:30" },
        { question: "What time does the train arrive?", correct: "16:45" }
    ];

    const status = document.getElementById("lr-station-status");
    const step = document.getElementById("lr-station-step");
    const question = document.getElementById("lr-station-question");
    const feedback = document.getElementById("lr-station-feedback");
    const next = document.getElementById("lr-station-next");
    const reveal = document.getElementById("lr-station-reveal");
    const transcript = document.getElementById("lr-station-transcript");
    const meaning = document.getElementById("lr-station-meaning");
    const passengerIndicator = document.getElementById("lr-station-passenger");
    const attendantIndicator = document.getElementById("lr-station-attendant");
    const answerGroups = [1, 2, 3].map((number) => {
        return document.getElementById(`lr-station-answers-${number}`);
    });

    let questionIndex = 0;
    let playbackToken = 0;
    let answered = false;

    function clearSpeaker() {
        passengerIndicator.classList.remove("lr-cafe__speaker--speaking");
        attendantIndicator.classList.remove("lr-cafe__speaker--speaking");
    }

    function stopPlayback() {
        playbackToken += 1;
        window.speechSynthesis?.cancel();
        clearSpeaker();
    }

    function playLines(selectedLines) {
        stopPlayback();
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            status.textContent = "Russian speech is not available in this browser.";
            return;
        }

        const token = playbackToken;
        let position = 0;
        status.textContent = "Listening to Russian conversation…";

        function playNext() {
            if (token !== playbackToken) {
                return;
            }
            if (position >= selectedLines.length) {
                clearSpeaker();
                status.textContent = "Finished listening. Choose your answer, or replay the dialogue.";
                return;
            }

            const line = selectedLines[position];
            position += 1;
            const utterance = new SpeechSynthesisUtterance(line.text);
            utterance.lang = "ru-RU";
            utterance.rate = 0.85;
            const russianVoice = window.speechSynthesis.getVoices().find((voice) => {
                return voice.lang.toLowerCase().startsWith("ru");
            });
            if (russianVoice) {
                utterance.voice = russianVoice;
            }
            utterance.onstart = () => {
                if (token !== playbackToken) {
                    return;
                }
                clearSpeaker();
                const indicator = line.speaker === "passenger" ? passengerIndicator : attendantIndicator;
                indicator.classList.add("lr-cafe__speaker--speaking");
            };
            utterance.onend = () => {
                if (token === playbackToken) {
                    playNext();
                }
            };
            utterance.onerror = () => {
                if (token === playbackToken) {
                    clearSpeaker();
                    status.textContent = "Speech playback was interrupted. Try Listen again.";
                }
            };
            nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
        }

        playNext();
    }

    function showQuestion() {
        answered = false;
        step.textContent = `Question ${questionIndex + 1} of ${questions.length}`;
        question.textContent = questions[questionIndex].question;
        feedback.textContent = "";
        feedback.classList.remove("lr-cafe__feedback--correct");
        next.hidden = true;
        answerGroups.forEach((group, index) => {
            group.hidden = index !== questionIndex;
            group.querySelectorAll(".lr-cafe__answer").forEach((button) => {
                button.disabled = false;
                button.classList.remove("lr-cafe__answer--correct", "lr-cafe__answer--incorrect");
            });
        });
    }

    root.querySelectorAll(".lr-cafe__answer").forEach((button) => {
        button.addEventListener("click", () => {
            if (answered) {
                return;
            }
            const correct = button.dataset.stationAnswer === questions[questionIndex].correct;
            button.classList.add(correct ? "lr-cafe__answer--correct" : "lr-cafe__answer--incorrect");
            feedback.textContent = correct
                ? "Correct! Отлично!"
                : "Not quite. Listen again and choose another answer.";
            feedback.classList.toggle("lr-cafe__feedback--correct", correct);
            if (correct) {
                answered = true;
                answerGroups[questionIndex].querySelectorAll(".lr-cafe__answer").forEach((choice) => {
                    choice.disabled = true;
                });
                next.textContent = questionIndex === 2 ? "Finish Experience" : "Next Question";
                next.hidden = false;
            }
        });
    });

    next.addEventListener("click", () => {
        if (questionIndex === questions.length - 1) {
            feedback.textContent = "All three questions complete! Отлично! You can replay or reset anytime.";
            next.hidden = true;
            return;
        }
        questionIndex += 1;
        showQuestion();
    });

    document.getElementById("lr-station-listen").addEventListener("click", () => playLines(lines));
    document.getElementById("lr-station-replay-passenger").addEventListener("click", () => {
        playLines(lines.filter((line) => line.speaker === "passenger"));
    });
    document.getElementById("lr-station-replay-attendant").addEventListener("click", () => {
        playLines(lines.filter((line) => line.speaker === "attendant"));
    });

    reveal.addEventListener("click", () => {
        transcript.hidden = !transcript.hidden;
        reveal.textContent = transcript.hidden ? "Reveal the Text" : "Hide the Text";
        reveal.setAttribute("aria-expanded", String(!transcript.hidden));
    });

    root.querySelectorAll(".lr-cafe__word").forEach((button) => {
        button.addEventListener("click", () => {
            meaning.textContent = `${button.textContent.trim()}: ${button.dataset.meaning}`;
        });
    });

    document.getElementById("lr-station-reset").addEventListener("click", () => {
        stopPlayback();
        questionIndex = 0;
        showQuestion();
        transcript.hidden = true;
        reveal.textContent = "Reveal the Text";
        reveal.setAttribute("aria-expanded", "false");
        meaning.textContent = "Select an underlined Russian word for its meaning.";
        status.textContent = "Listen to the whole conversation first.";
    });

    document.querySelectorAll(".encounter-nav-button").forEach((button) => {
        button.addEventListener("click", stopPlayback);
    });

    showQuestion();
})();


// ============================================================
// LISTENING ROOM — EXPERIENCES 11–15: CONVERSATION ENGINE
// All answer choices and vocabulary hotspots are authored in HTML.
// ============================================================
initializeNumbersConversation("market", [
    {
        "speaker": 0,
        "text": "Здравствуйте! Сколько стоят два яблока?"
    },
    {
        "speaker": 1,
        "text": "Два яблока стоят восемьдесят рублей."
    },
    {
        "speaker": 0,
        "text": "А три груши?"
    },
    {
        "speaker": 1,
        "text": "Три груши стоят сто двадцать рублей."
    },
    {
        "speaker": 0,
        "text": "Сколько всего?"
    },
    {
        "speaker": 1,
        "text": "Всего двести рублей."
    }
], [
    {
        "question": "How many apples does the customer want?",
        "correct": "2"
    },
    {
        "question": "How much do three pears cost?",
        "correct": "120 ₽"
    },
    {
        "question": "What is the total price?",
        "correct": "200 ₽"
    }
]);

initializeNumbersConversation("pharmacy", [
    {
        "speaker": 0,
        "text": "Здравствуйте! Сколько стоит эта упаковка?"
    },
    {
        "speaker": 1,
        "text": "Сто восемьдесят рублей."
    },
    {
        "speaker": 0,
        "text": "Сколько таблеток в упаковке?"
    },
    {
        "speaker": 1,
        "text": "Десять таблеток."
    },
    {
        "speaker": 0,
        "text": "Мне нужны две упаковки."
    },
    {
        "speaker": 1,
        "text": "Тогда триста шестьдесят рублей."
    }
], [
    {
        "question": "How much is one package?",
        "correct": "180 ₽"
    },
    {
        "question": "How many tablets are in one package?",
        "correct": "10"
    },
    {
        "question": "How much do two packages cost?",
        "correct": "360 ₽"
    }
]);

initializeNumbersConversation("bus", [
    {
        "speaker": 0,
        "text": "Здравствуйте! Это автобус номер двадцать четыре?"
    },
    {
        "speaker": 1,
        "text": "Да, номер двадцать четыре."
    },
    {
        "speaker": 0,
        "text": "Во сколько мы приедем?"
    },
    {
        "speaker": 1,
        "text": "В девять сорок."
    },
    {
        "speaker": 0,
        "text": "Сколько стоит билет?"
    },
    {
        "speaker": 1,
        "text": "Пятьдесят рублей."
    }
], [
    {
        "question": "Which bus route is this?",
        "correct": "24"
    },
    {
        "question": "What time will they arrive?",
        "correct": "9:40"
    },
    {
        "question": "How much is the fare?",
        "correct": "50 ₽"
    }
]);

initializeNumbersConversation("tools", [
    {
        "speaker": 0,
        "text": "Здравствуйте! Где молоток?"
    },
    {
        "speaker": 1,
        "text": "Проход семь, секция двенадцать."
    },
    {
        "speaker": 0,
        "text": "А где отвёртки?"
    },
    {
        "speaker": 1,
        "text": "Проход восемь, секция пять."
    },
    {
        "speaker": 0,
        "text": "Спасибо!"
    }
], [
    {
        "question": "Which aisle has the hammer?",
        "correct": "7"
    },
    {
        "question": "Which section has the hammer?",
        "correct": "12"
    },
    {
        "question": "Where are the screwdrivers?",
        "correct": "Aisle 8, section 5"
    }
]);

initializeNumbersConversation("airport", [
    {
        "speaker": 0,
        "text": "Здравствуйте! Какой номер рейса?"
    },
    {
        "speaker": 1,
        "text": "Рейс двести сорок шесть."
    },
    {
        "speaker": 0,
        "text": "Какой выход?"
    },
    {
        "speaker": 1,
        "text": "Выход двенадцать."
    },
    {
        "speaker": 0,
        "text": "Во сколько посадка?"
    },
    {
        "speaker": 1,
        "text": "В шестнадцать двадцать."
    },
    {
        "speaker": 0,
        "text": "Спасибо!"
    }
], [
    {
        "question": "What is the flight number?",
        "correct": "246"
    },
    {
        "question": "Which departure gate?",
        "correct": "12"
    },
    {
        "question": "What time does boarding begin?",
        "correct": "16:20"
    }
]);

function initializeNumbersConversation(slug, lines, questions) {
    const id = `lr-${slug}`;
    const root = document.getElementById(id);
    if (!root) {
        return;
    }

    const speech = window.speechSynthesis;
    const status = document.getElementById(`${id}-status`);
    const step = document.getElementById(`${id}-step`);
    const question = document.getElementById(`${id}-question`);
    const feedback = document.getElementById(`${id}-feedback`);
    const next = document.getElementById(`${id}-next`);
    const reveal = document.getElementById(`${id}-reveal`);
    const transcript = document.getElementById(`${id}-transcript`);
    const meaning = document.getElementById(`${id}-meaning`);
    const speakers = [0, 1].map((index) => document.getElementById(`${id}-speaker-${index}`));
    const answerGroups = [1, 2, 3].map((number) => document.getElementById(`${id}-answers-${number}`));

    let questionIndex = 0;
    let playbackToken = 0;
    let answered = false;

    function clearSpeakers() {
        speakers.forEach((speaker) => speaker.classList.remove("lr-cafe__speaker--speaking"));
    }

    function stopPlayback() {
        playbackToken += 1;
        speech?.cancel();
        clearSpeakers();
    }

    function playLines(selectedLines) {
        stopPlayback();
        if (!speech || !window.SpeechSynthesisUtterance) {
            status.textContent = "Russian speech is not available in this browser.";
            return;
        }

        const token = playbackToken;
        let position = 0;
        status.textContent = "Listening to Russian conversation…";

        function playNext() {
            if (token !== playbackToken) {
                return;
            }
            if (position >= selectedLines.length) {
                clearSpeakers();
                status.textContent = "Finished listening. Choose an answer, or replay the conversation.";
                return;
            }

            const line = selectedLines[position];
            position += 1;
            const utterance = new SpeechSynthesisUtterance(line.text);
            utterance.lang = "ru-RU";
            utterance.rate = 0.85;
            const russianVoice = speech.getVoices().find((voice) => voice.lang.toLowerCase().startsWith("ru"));
            if (russianVoice) {
                utterance.voice = russianVoice;
            }

            utterance.onstart = () => {
                if (token !== playbackToken) {
                    return;
                }
                clearSpeakers();
                speakers[line.speaker].classList.add("lr-cafe__speaker--speaking");
            };
            utterance.onend = () => {
                if (token === playbackToken) {
                    playNext();
                }
            };
            utterance.onerror = () => {
                if (token === playbackToken) {
                    clearSpeakers();
                    status.textContent = "Speech was interrupted. Try listening again.";
                }
            };
            nfCaptureModel(utterance);
        speech.speak(utterance);
        }

        playNext();
    }

    function showQuestion() {
        answered = false;
        step.textContent = `Question ${questionIndex + 1} of ${questions.length}`;
        question.textContent = questions[questionIndex].question;
        feedback.textContent = "";
        feedback.classList.remove("lr-cafe__feedback--correct");
        next.hidden = true;

        answerGroups.forEach((group, index) => {
            group.hidden = index !== questionIndex;
            group.querySelectorAll(".lr-cafe__answer").forEach((button) => {
                button.disabled = false;
                button.classList.remove("lr-cafe__answer--correct", "lr-cafe__answer--incorrect");
            });
        });
    }

    root.querySelectorAll(".lr-cafe__answer").forEach((button) => {
        button.addEventListener("click", () => {
            if (answered) {
                return;
            }
            const correct = button.dataset.conversationAnswer === questions[questionIndex].correct;
            button.classList.add(correct ? "lr-cafe__answer--correct" : "lr-cafe__answer--incorrect");
            feedback.textContent = correct
                ? "Correct! Отлично!"
                : "Not quite. Listen again and choose another answer.";
            feedback.classList.toggle("lr-cafe__feedback--correct", correct);

            if (correct) {
                answered = true;
                answerGroups[questionIndex].querySelectorAll(".lr-cafe__answer").forEach((choice) => {
                    choice.disabled = true;
                });
                next.textContent = questionIndex === questions.length - 1 ? "Finish Experience" : "Next Question";
                next.hidden = false;
            }
        });
    });

    next.addEventListener("click", () => {
        if (questionIndex === questions.length - 1) {
            feedback.textContent = "All three questions complete! Отлично! You can replay or reset anytime.";
            next.hidden = true;
            return;
        }
        questionIndex += 1;
        showQuestion();
    });

    document.getElementById(`${id}-listen`).addEventListener("click", () => playLines(lines));
    [0, 1].forEach((index) => {
        document.getElementById(`${id}-replay-${index}`).addEventListener("click", () => {
            playLines(lines.filter((line) => line.speaker === index));
        });
    });

    reveal.addEventListener("click", () => {
        transcript.hidden = !transcript.hidden;
        reveal.textContent = transcript.hidden ? "Reveal the Text" : "Hide the Text";
        reveal.setAttribute("aria-expanded", String(!transcript.hidden));
    });

    root.querySelectorAll(".lr-cafe__word").forEach((button) => {
        button.addEventListener("click", () => {
            meaning.textContent = `${button.textContent.trim()}: ${button.dataset.meaning}`;
        });
    });

    document.getElementById(`${id}-reset`).addEventListener("click", () => {
        stopPlayback();
        questionIndex = 0;
        showQuestion();
        transcript.hidden = true;
        reveal.textContent = "Reveal the Text";
        reveal.setAttribute("aria-expanded", "false");
        meaning.textContent = "Select an underlined Russian word for its meaning.";
        status.textContent = "Listen to the whole conversation first.";
    });

    document.querySelectorAll(".encounter-nav-button").forEach((button) => {
        button.addEventListener("click", stopPlayback);
    });

    showQuestion();
}

// PLANETARY EXPLORATION — HTML-authored waypoints and navigation
(() => {
    const words = [
        {
                "ordinal": "пе́рвый",
                "cardinal": "оди́н",
                "english": "first",
                "phonetic": "PYER-vy",
                "note": "A new word: first is not formed from один."
        },
        {
                "ordinal": "второ́й",
                "cardinal": "два",
                "english": "second",
                "phonetic": "fta-ROY",
                "note": "Second has a different stem from два."
        },
        {
                "ordinal": "тре́тий",
                "cardinal": "три",
                "english": "third",
                "phonetic": "TRYE-tee",
                "note": "Third has the distinctive ending -ий."
        },
        {
                "ordinal": "четвёртый",
                "cardinal": "четы́ре",
                "english": "fourth",
                "phonetic": "che-TVYOR-ty",
                "note": "Notice ё: it carries the stress."
        },
        {
                "ordinal": "пя́тый",
                "cardinal": "пять",
                "english": "fifth",
                "phonetic": "PYA-ty",
                "note": "The final soft sign in пять disappears."
        },
        {
                "ordinal": "шесто́й",
                "cardinal": "шесть",
                "english": "sixth",
                "phonetic": "shes-TOY",
                "note": "Compare шесть with шесто́й: stress moves to the ending."
        },
        {
                "ordinal": "седьмо́й",
                "cardinal": "семь",
                "english": "seventh",
                "phonetic": "seed-MOY",
                "note": "Notice the spelling седь- and the stressed ending -ой."
        },
        {
                "ordinal": "восьмо́й",
                "cardinal": "во́семь",
                "english": "eighth",
                "phonetic": "vas-MOY",
                "note": "Compare во́семь with восьмо́й: the stem and stress change."
        },
        {
                "ordinal": "девя́тый",
                "cardinal": "де́вять",
                "english": "ninth",
                "phonetic": "dye-VYA-ty",
                "note": "Notice the stress on я."
        },
        {
                "ordinal": "деся́тый",
                "cardinal": "де́сять",
                "english": "tenth",
                "phonetic": "dye-SYA-ty",
                "note": "Notice the stress on я, unlike де́сять."
        }
];
    const root = document.getElementById("numbers-rover-landing");
    const door = document.getElementById("numbers-door-one-landing");
    const hub = document.getElementById("numbers-four-doors");
    const get = (id) => document.getElementById(id);
    const beacons = Array.from(root.querySelectorAll("[data-rover-waypoint]"));
    const visited = new Set();
    let selected = 0;
    let round = [];
    let step = 0;
    let mode = "discover";
    let answered = false;

    function speak(word) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            get("rover-insight").textContent = "Russian audio is unavailable in this browser.";
            return;
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(word.replace(/\u0301/g, ""));
        utterance.lang = "ru-RU";
        utterance.rate = 0.85;
        const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }

    function briefing(heading, status, instruction, insight) {
        get("rover-heading").textContent = heading;
        get("rover-status").textContent = status;
        get("rover-instruction").textContent = instruction;
        get("rover-insight").textContent = insight;
    }

    function showExamples(index) {
        get("rover-examples").hidden = index === null;
        root.querySelectorAll("[data-rover-examples]").forEach((group) => {
            group.hidden = Number(group.dataset.roverExamples) !== index;
        });
    }

    function discover(index) {
        selected = index;
        showExamples(index);
        const word = words[index];
        visited.add(index);
        beacons.forEach((button, i) => {
            button.classList.toggle("is-visited", visited.has(i));
            button.setAttribute("aria-pressed", String(i === index));
        });
        get("rover-cardinal").disabled = false;
        get("rover-ordinal").disabled = false;
        get("rover-cardinal").textContent = word.cardinal;
        get("rover-ordinal").textContent = word.ordinal;
        get("rover-pronunciation").textContent = `${word.english} · ${word.phonetic}`;
        get("rover-discovery").firstElementChild.textContent = "How many? → Which position?";
        get("rover-progress").textContent = `Waypoints discovered: ${visited.size} / 10`;
        get("rover-start").disabled = visited.size !== 10;
        briefing("Language Discovery", `WAYPOINT ${String(index + 1).padStart(2, "0")}`, `This beacon is ${word.english} in our route. Listen and repeat. Select either Russian word to hear it.`, word.note);
        speak(word.ordinal);
    }

    function question() {
        showExamples(null);
        answered = false;
        get("rover-next").hidden = true;
        get("rover-listen").disabled = false;
        get("rover-question").textContent = `Signal ${step + 1} of 5`;
        beacons.forEach((button) => button.setAttribute("aria-pressed", "false"));
        briefing("Mission Instructions", "LISTENING CHECK", "Listen to the Russian ordinal and select its numbered flag.", "Replay the signal as often as needed.");
    }

    function reset() {
        showExamples(null);
        mode = "discover";
        visited.clear();
        get("rover-discovery").hidden = false;
        get("rover-quiz").hidden = true;
        get("rover-start").hidden = false;
        get("rover-start").disabled = true;
        get("rover-cardinal").disabled = true;
        get("rover-ordinal").disabled = true;
        get("rover-cardinal").textContent = "—";
        get("rover-ordinal").textContent = "—";
        get("rover-pronunciation").textContent = "";
        get("rover-discovery").firstElementChild.textContent = "Select your first waypoint.";
        get("rover-progress").textContent = "Waypoints discovered: 0 / 10";
        beacons.forEach((button) => {
            button.classList.remove("is-visited");
            button.setAttribute("aria-pressed", "false");
        });
        briefing("Mission Briefing", "BASE CAMP // DISCOVERY", "Cardinal numbers tell us how many. Ordinal numbers tell us position or order. Select a waypoint to discover its Russian ordinal.", "Listen to each word and repeat it aloud. Explore all ten beacons before your listening mission.");
    }

    beacons.forEach((button) => {
        button.addEventListener("click", () => {
            const index = Number(button.dataset.roverWaypoint);
            if (mode === "discover") {
                discover(index);
            } else if (mode === "complete") {
                showExamples(index);
                beacons.forEach((beacon, i) => {
                    beacon.setAttribute("aria-pressed", String(i === index));
                });
                speak(words[index].ordinal);
            } else if (mode === "quiz" && !answered) {
                if (index === round[step]) {
                    answered = true;
                    button.setAttribute("aria-pressed", "true");
                    briefing("Mission Feedback", "SIGNAL CONFIRMED", "Correct! Отлично!", `${words[index].ordinal} means ${words[index].english}.`);
                    get("rover-next").textContent = step === 4 ? "Finish Mission" : "Next Signal";
                    get("rover-next").hidden = false;
                } else {
                    get("rover-insight").textContent = "Not quite. Replay the signal and try another flag.";
                }
            }
        });
    });
    get("rover-cardinal").addEventListener("click", () => speak(words[selected].cardinal));
    get("rover-ordinal").addEventListener("click", () => speak(words[selected].ordinal));
    get("rover-start").addEventListener("click", () => {
        round = Array.from({ length: 10 }, (_, i) => i);
        for (let i = round.length - 1; i > 0; i--) {
            const k = Math.floor(Math.random() * (i + 1));
            [round[i], round[k]] = [round[k], round[i]];
        }
        round = round.slice(0, 5);
        step = 0;
        mode = "quiz";
        get("rover-start").hidden = true;
        get("rover-discovery").hidden = true;
        get("rover-quiz").hidden = false;
        question();
    });
    get("rover-listen").addEventListener("click", () => speak(words[round[step]].ordinal));
    get("rover-next").addEventListener("click", () => {
        if (step === 4) {
            mode = "complete";
            showExamples(round[step]);
            get("rover-next").hidden = true;
            get("rover-listen").disabled = true;
            get("rover-question").textContent = "Mission accomplished — 5 of 5 signals confirmed!";
            briefing("Mission Accomplished", "EXPLORATION COMPLETE", "You discovered ten ordinals and identified five Russian signals.", "Explore a bonus hatch or reset the mission to practice again.");
        } else {
            step++;
            question();
        }
    });
    get("rover-reset").addEventListener("click", reset);
    // Bonus Hatch 2 — all question and answer controls are authored in HTML.
    const trap = get("rover-hatch-two");
    const trapState = {};
    const trapBriefs = [
        ["Under the Microscope", "COMPARE THE SIGNALS", "Select the Russian words to hear the cardinal and ordinal forms.", "Gold letters draw attention to spelling changes. Notice how the stem and stress can change."],
        ["Stress Detective", "LISTEN AND IDENTIFY", "Listen to the ordinal, then select its stressed vowel.", "Replay the audio as often as needed. The letter ё always carries stress in these words."],
        ["Repair the Signal", "SPELLING CHALLENGE", "Choose the correctly spelled Russian ordinal for the English clue.", "Pay attention to stems, soft signs and endings. Incorrect choices can be retried."]
    ];

    function trapReset(mode) {
        const order = Array.from({ length: 10 }, (_, index) => index);
        for (let index = order.length - 1; index > 0; index--) {
            const other = Math.floor(Math.random() * (index + 1));
            [order[index], order[other]] = [order[other], order[index]];
        }
        trapState[mode] = { order, step: 0, answered: false };
        trapQuestion(mode);
    }

    function trapQuestion(mode) {
        const state = trapState[mode];
        state.answered = false;
        trap.querySelectorAll(`[data-trap-question^="${mode}-"]`).forEach((question) => {
            question.hidden = question.dataset.trapQuestion !== `${mode}-${state.order[state.step]}`;
            question.querySelectorAll("[data-trap-answer]").forEach((button) => {
                button.disabled = false;
                button.removeAttribute("aria-pressed");
            });
        });
        get(`trap-progress-${mode}`).textContent = `Signal ${state.step + 1} / 10`;
        get(`trap-feedback-${mode}`).textContent = "";
        trap.querySelector(`[data-trap-next="${mode}"]`).hidden = true;
    }

    function trapTab(mode) {
        trap.querySelectorAll("[data-trap-tab]").forEach((button) => {
            button.setAttribute("aria-pressed", String(Number(button.dataset.trapTab) === mode));
        });
        trap.querySelectorAll("[data-trap-panel]").forEach((panel) => {
            panel.hidden = Number(panel.dataset.trapPanel) !== mode;
        });
        briefing(...trapBriefs[mode]);
        if (mode && !trapState[mode]) {
            trapReset(mode);
        }
    }

    trap.querySelectorAll("[data-trap-tab]").forEach((button) => {
        button.addEventListener("click", () => trapTab(Number(button.dataset.trapTab)));
    });
    trap.querySelectorAll("[data-trap-answer]").forEach((button) => {
        button.addEventListener("click", () => {
            const mode = Number(button.closest("[data-trap-panel]").dataset.trapPanel);
            const state = trapState[mode];
            if (state.answered) {
                return;
            }
            const word = words[state.order[state.step]];
            const feedback = get(`trap-feedback-${mode}`);
            if (button.dataset.trapAnswer === "true") {
                state.answered = true;
                button.setAttribute("aria-pressed", "true");
                feedback.textContent = `Correct! ${word.ordinal}`;
                get("rover-insight").textContent = word.note;
                speak(word.ordinal);
                const next = trap.querySelector(`[data-trap-next="${mode}"]`);
                next.textContent = state.step === 9 ? "Finish Challenge" : "Next Signal";
                next.hidden = false;
            } else {
                feedback.textContent = mode === 1 ? "Not quite. Listen again and try another vowel." : "Signal corrupted. Check the spelling and try again.";
            }
        });
    });
    trap.querySelectorAll("[data-trap-next]").forEach((button) => {
        button.addEventListener("click", () => {
            const mode = Number(button.dataset.trapNext);
            const state = trapState[mode];
            if (state.step === 9) {
                trap.querySelectorAll(`[data-trap-question^="${mode}-"]`).forEach((question) => {
                    question.hidden = true;
                });
                get(`trap-feedback-${mode}`).textContent = "Mission accomplished! All ten signals confirmed.";
                button.hidden = true;
                briefing("Mission Accomplished", "10 / 10 SIGNALS CONFIRMED", "Excellent work! You completed the challenge.", "Replay the challenge or explore another experience.");
            } else {
                state.step++;
                trapQuestion(mode);
                briefing(...trapBriefs[mode]);
            }
        });
    });
    trap.querySelectorAll("[data-trap-reset]").forEach((button) => {
        button.addEventListener("click", () => {
            const mode = Number(button.dataset.trapReset);
            trapReset(mode);
            briefing(...trapBriefs[mode]);
        });
    });
    // BONUS HATCH 1 — adjective agreement discovery.
    const secret = get("rover-hatch-one");
    const secretForms = [
        ["пе́рв", "ый", "ая", "ое", "ые"],
        ["втор", "о́й", "а́я", "о́е", "ы́е"],
        ["тре́т", "ий", "ья", "ье", "ьи"],
        ["четвёрт", "ый", "ая", "ое", "ые"],
        ["пя́т", "ый", "ая", "ое", "ые"],
        ["шест", "о́й", "а́я", "о́е", "ы́е"],
        ["седьм", "о́й", "а́я", "о́е", "ы́е"],
        ["восьм", "о́й", "а́я", "о́е", "ы́е"],
        ["девя́т", "ый", "ая", "ое", "ые"],
        ["деся́т", "ый", "ая", "ое", "ые"]
    ];
    const secretNouns = [
        [["автомоби́ль", "car"], ["кни́га", "book"], ["ме́сто", "place"], ["кни́ги", "books"]],
        [["дом", "house"], ["ко́мната", "room"], ["окно́", "window"], ["ко́мнаты", "rooms"]],
        [["уро́к", "lesson"], ["неде́ля", "week"], ["зада́ние", "assignment"], ["зада́ния", "assignments"]]
    ];
    const secretGenders = ["masculine", "feminine", "neuter", "plural"];
    let secretNumber = 0;
    let secretGender = 0;
    let secretMode = 0;
    let secretRound = [];
    let secretStep = 0;
    let secretSolved = false;

    function secretNoun(number, gender) {
        return secretNouns[number < 3 ? 0 : number < 6 ? 1 : 2][gender];
    }

    function secretWord(number, gender) {
        return secretForms[number][0] + secretForms[number][gender + 1];
    }

    function secretRender() {
        const form = secretForms[secretNumber];
        secret.querySelectorAll("[data-secret-number]").forEach((button) => {
            button.setAttribute("aria-pressed", String(Number(button.dataset.secretNumber) === secretNumber));
        });
        secret.querySelectorAll("[data-secret-form]").forEach((button) => {
            const gender = Number(button.dataset.secretForm);
            button.children[0].textContent = form[0];
            button.children[1].textContent = form[gender + 1];
        });
        secret.querySelectorAll("[data-secret-example]").forEach((button) => {
            const gender = Number(button.dataset.secretExample);
            button.children[0].textContent = form[0];
            button.children[1].textContent = form[gender + 1];
            button.children[2].textContent = " " + secretNoun(secretNumber, gender)[0];
        });
        secret.querySelectorAll("[data-secret-noun]").forEach((button) => {
            const gender = Number(button.dataset.secretNoun);
            const noun = secretNoun(secretNumber, gender);
            button.textContent = noun.join(" — ");
            button.setAttribute("aria-pressed", String(gender === secretGender));
        });
        const phrase = get("secret-phrase");
        phrase.children[0].textContent = form[0];
        phrase.children[1].textContent = form[secretGender + 1];
        phrase.children[2].textContent = " " + secretNoun(secretNumber, secretGender)[0];
        get("secret-translation").textContent = words[secretNumber].english + " " + secretNoun(secretNumber, secretGender)[1];
        if (secretMode === 1) {
            get("rover-insight").textContent = `The noun is ${secretGenders[secretGender]}. The ordinal takes the ending -${form[secretGender + 1]} to agree with it.`;
        }
    }

    function secretQuestion() {
        const { number, gender } = secretRound[secretStep];
        secretSolved = false;
        get("secret-progress").textContent = `Challenge ${secretStep + 1} of 10`;
        get("secret-prompt").textContent = "? " + secretNoun(number, gender)[0];
        get("secret-english").textContent = words[number].english + " " + secretNoun(number, gender)[1];
        get("secret-feedback").textContent = "";
        get("secret-next").hidden = true;
        const choices = [0, 1, 2, 3];
        for (let i = 3; i > 0; i--) {
            const k = Math.floor(Math.random() * (i + 1));
            [choices[i], choices[k]] = [choices[k], choices[i]];
        }
        secret.querySelectorAll("[data-secret-answer]").forEach((button, i) => {
            button.dataset.gender = choices[i];
            button.textContent = secretWord(number, choices[i]);
            button.disabled = false;
            button.setAttribute("aria-pressed", "false");
        });
    }

    function secretReset() {
        secretRound = secretForms.map((form, number) => ({ number, gender: number % 4 }));
        for (let i = 9; i > 0; i--) {
            const k = Math.floor(Math.random() * (i + 1));
            [secretRound[i], secretRound[k]] = [secretRound[k], secretRound[i]];
        }
        secretStep = 0;
        secretQuestion();
    }

    function secretTab(tab) {
        secretMode = tab;
        secret.querySelectorAll("[data-secret-tab]").forEach((button) => {
            button.setAttribute("aria-pressed", String(Number(button.dataset.secretTab) === tab));
        });
        secret.querySelectorAll("[data-secret-panel]").forEach((panel) => {
            panel.hidden = Number(panel.dataset.secretPanel) !== tab;
        });
        get("secret-picker").hidden = tab === 2;
        const briefs = [
            ["Discover the Secret", "LANGUAGE DISCOVERY", "Choose an ordinal and listen to its four forms. Compare the gold endings.", "Russian ordinals behave like adjectives. They agree with nouns in gender and number."],
            ["The Perfect Partnership", "WATCH THE TRANSFORMATION", "Choose an ordinal, then select a familiar noun. Listen to the resulting phrase.", ""],
            ["Find the Perfect Match", "AGREEMENT CHALLENGE", "Choose the correct ordinal for the noun. Complete ten challenges.", "Look at the noun and decide which form agrees with it."]
        ];
        briefing(...briefs[tab]);
        secretRender();
        if (tab === 2 && !secretRound.length) {
            secretReset();
        }
    }

    secret.querySelectorAll("[data-secret-tab]").forEach((button) => {
        button.addEventListener("click", () => secretTab(Number(button.dataset.secretTab)));
    });
    secret.querySelectorAll("[data-secret-number]").forEach((button) => {
        button.addEventListener("click", () => {
            secretNumber = Number(button.dataset.secretNumber);
            secretRender();
        });
    });
    secret.querySelectorAll("[data-secret-form], [data-secret-example]").forEach((button) => {
        button.addEventListener("click", () => speak(button.textContent.trim()));
    });
    secret.querySelectorAll("[data-secret-noun]").forEach((button) => {
        button.addEventListener("click", () => {
            secretGender = Number(button.dataset.secretNoun);
            secretRender();
            speak(get("secret-phrase").textContent.trim());
        });
    });
    get("secret-phrase").addEventListener("click", () => speak(get("secret-phrase").textContent.trim()));
    secret.querySelectorAll("[data-secret-answer]").forEach((button) => {
        button.addEventListener("click", () => {
            if (secretSolved) {
                return;
            }
            const { number, gender } = secretRound[secretStep];
            if (Number(button.dataset.gender) !== gender) {
                get("secret-feedback").textContent = `Try again. The noun is ${secretGenders[gender]}.`;
                return;
            }
            secretSolved = true;
            button.setAttribute("aria-pressed", "true");
            const phrase = secretWord(number, gender) + " " + secretNoun(number, gender)[0];
            get("secret-feedback").textContent = "Correct! " + phrase;
            get("rover-insight").textContent = `Both forms agree: ${secretGenders[gender]}.`;
            speak(phrase);
            get("secret-next").textContent = secretStep === 9 ? "Finish Challenge" : "Next Challenge";
            get("secret-next").hidden = false;
        });
    });
    get("secret-next").addEventListener("click", () => {
        if (secretStep === 9) {
            get("secret-progress").textContent = "10 / 10 complete";
            get("secret-feedback").textContent = "Mission accomplished!";
            get("secret-next").hidden = true;
            briefing("Mission Accomplished", "10 / 10 COMPLETE", "You matched all ten ordinals correctly.", "Explore the full agreement system at the Energy Core.");
        } else {
            secretStep++;
            secretQuestion();
        }
    });
    get("secret-reset").addEventListener("click", () => {
        secretReset();
        secretTab(2);
    });
    let savedBriefing = null;
    root.querySelectorAll("[data-rover-hatch]").forEach((button) => {
        button.addEventListener("click", () => {
            const target = button.dataset.roverHatch;
            if (!get("rover-main").hidden) {
                savedBriefing = ["rover-heading", "rover-status", "rover-instruction", "rover-insight"].map((id) => get(id).textContent);
            }
            get("rover-main").hidden = target !== "main";
            get("rover-hatch-one").hidden = target !== "one";
            get("rover-hatch-two").hidden = target !== "two";
            if (target === "main" && savedBriefing) {
                briefing(...savedBriefing);
            } else if (target === "one") {
                secretTab(0);
            } else if (target === "two") {
                trapTab(0);
            } else if (target !== "main") {
                briefing("Bonus Exploration", "OPTIONAL DISCOVERY", "Investigate the language clues in this hatch.", "Select a Russian word to hear it, then return to your mission.");
            }
        });
    });
    root.querySelectorAll("[data-rover-say]").forEach((button) => {
        button.addEventListener("click", () => speak(button.dataset.roverSay));
    });
    door.querySelector(".numbers-rover-open").addEventListener("click", () => {
        door.hidden = true;
        root.hidden = false;
        root.scrollIntoView({ block: "start" });
    });
    root.querySelectorAll("[data-rover-back]").forEach((button) => {
        button.addEventListener("click", () => {
            window.speechSynthesis?.cancel();
            root.hidden = true;
            const destination = button.dataset.roverBack === "door" ? door : hub;
            destination.hidden = false;
            destination.scrollIntoView({ block: "start" });
        });
    });
})();

// Ultimate Rover Challenge — all interactive controls are authored in HTML.
(() => {
    const get = (id) => document.getElementById(id);
    const root = get("ultimate-rover");
    const rover = get("numbers-rover-landing");
    const words = ["пе́рвый", "второ́й", "тре́тий", "четвёртый", "пя́тый", "шесто́й", "седьмо́й", "восьмо́й", "девя́тый", "деся́тый"];
    const english = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth"];
    const titles = ["Recall the Signal", "Reconstruct the Signal", "Decode the Signal"];
    const instructions = ["Click Speak It and say the Russian ordinal aloud.", "Type the Russian ordinal from memory.", "Listen to the Russian ordinal and type what you hear."];
    let phase = 0;
    let step = 0;
    let order = [];
    let scores = [0, 0, 0];
    let locked = false;
    const input = get("ultimate-answer");

    function normalize(word) {
        return word.toLowerCase().normalize("NFC").replace(/\u0301/g, "").trim();
    }

    function speak() {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            get("ultimate-feedback").textContent = "Russian audio is unavailable in this browser.";
            return;
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(normalize(words[order[step]]));
        utterance.lang = "ru-RU";
        utterance.rate = 0.85;
        const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
    }

    function shuffle() {
        order = Array.from({ length: 10 }, (_, index) => index);
        for (let index = 9; index > 0; index -= 1) {
            const other = Math.floor(Math.random() * (index + 1));
            [order[index], order[other]] = [order[other], order[index]];
        }
    }

    function showQuestion() {
        locked = false;
        input.value = "";
        input.disabled = false;
        get("ultimate-check").disabled = false;
        get("ultimate-title").textContent = titles[phase];
        get("ultimate-progress").textContent = `Challenge ${phase + 1} of 3 · Signal ${step + 1} of 10`;
        get("ultimate-instruction").textContent = instructions[phase];
        get("ultimate-prompt").textContent = phase === 2 ? "Incoming Russian signal" : english[order[step]];
        get("ultimate-writing").hidden = phase === 0;
        get("ultimate-listen").hidden = phase !== 2;
        stopRecognition();
        get("ultimate-speech").hidden = phase !== 0;
        get("ultimate-speak").disabled = false;
        get("ultimate-heard").textContent = "I heard: —";
        get("ultimate-next").hidden = true;
        get("ultimate-feedback").textContent = "";
    }

    function start() {
        phase = 0;
        step = 0;
        scores = [0, 0, 0];
        get("ultimate-center").querySelectorAll("button, input").forEach((button) => {
            button.disabled = false;
        });
        resetSequence();
        resetAgreement();
        selectInput(agreementInput);
        shuffle();
        get("ultimate-brief").hidden = true;
        get("ultimate-results").hidden = true;
        get("ultimate-task").hidden = false;
        showQuestion();
    }

    function finishAnswer(correct) {
        if (locked) {
            return;
        }
        locked = true;
        scores[phase] += Number(correct);
        input.disabled = true;
        get("ultimate-check").disabled = true;
        get("ultimate-speak").disabled = true;
        get("ultimate-feedback").textContent = `${correct ? "Correct!" : "Keep practicing."} ${words[order[step]]}`;
        get("ultimate-next").hidden = false;
        get("ultimate-next").textContent = step === 9 ? (phase === 2 ? "View Results" : "Next Challenge") : "Next Signal";
    }

    get("ultimate-open").addEventListener("click", () => {
        window.speechSynthesis?.cancel();
        rover.hidden = true;
        root.hidden = false;
        get("ultimate-brief").hidden = false;
        get("ultimate-task").hidden = true;
        get("ultimate-results").hidden = true;
        root.scrollIntoView({ block: "start" });
    });
    get("ultimate-back").addEventListener("click", () => {
        stopRecognition();
        window.speechSynthesis?.cancel();
        root.hidden = true;
        rover.hidden = false;
        rover.scrollIntoView({ block: "start" });
    });
    get("ultimate-accept").addEventListener("click", start);
    get("ultimate-restart").addEventListener("click", start);
    get("ultimate-listen").addEventListener("click", speak);
    let recognition = null;

    function stopRecognition() {
        if (recognition) {
            const previous = recognition;
            recognition = null;
            previous.abort();
        }
    }

    get("ultimate-speak").addEventListener("click", () => {
        if (locked || phase !== 0 || recognition) {
            return;
        }
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const heard = get("ultimate-heard");
        const button = get("ultimate-speak");
        if (!SpeechRecognition) {
            heard.textContent = "Speech recognition is unavailable in this browser.";
            return;
        }
        window.speechSynthesis?.cancel();
        const session = new SpeechRecognition();
        recognition = session;
        session.lang = "ru-RU";
        session.interimResults = false;
        session.continuous = false;
        button.disabled = true;
        heard.textContent = "I heard: Listening…";
        get("ultimate-feedback").textContent = "";
        let received = false;
        session.onresult = (event) => {
            if (recognition !== session || locked || phase !== 0) {
                return;
            }
            received = true;
            const transcript = event.results[0][0].transcript;
            heard.textContent = `I heard: ${transcript}`;
            const speechForm = (value) => normalize(value).replace(/[.!?,…]/g, "").replace(/ё/g, "е").trim();
            if (speechForm(transcript) === speechForm(words[order[step]])) {
                finishAnswer(true);
            } else {
                get("ultimate-feedback").textContent = "Not quite. Click Speak It to try again.";
            }
        };
        session.onerror = (event) => {
            if (recognition !== session) {
                return;
            }
            received = true;
            heard.textContent = `Speech recognition unavailable (${event.error}). Please retry.`;
        };
        session.onend = () => {
            if (recognition !== session) {
                return;
            }
            recognition = null;
            button.disabled = locked;
            if (!received) {
                heard.textContent = "I heard: No speech detected. Try again.";
            }
        };
        try {
            session.start();
        } catch (error) {
            recognition = null;
            button.disabled = false;
            heard.textContent = "Could not start microphone. Please retry.";
        }
    });
    const agreementInput = get("agreement-answer");
    let activeInput = null;
    function selectInput(field) {
        activeInput = field;
        [input, agreementInput].forEach((item) => {
            item.classList.toggle("ultimate-active-input", item === field);
        });
        get("keyboard-target").textContent = field === input ? "Keyboard → Signal Operations" : "Keyboard → Agreement Challenge";
    }
    [input, agreementInput].forEach((field) => {
        field.addEventListener("focus", () => selectInput(field));
    });
    function editKey(key) {
        if (!activeInput || activeInput.disabled || activeInput.closest("[hidden]")) {
            return;
        }
        const field = activeInput;
        const start = field.selectionStart;
        const end = field.selectionEnd;
        if (key === "clear") {
            field.value = "";
        } else if (key === "delete") {
            field.setRangeText("", start === end ? Math.max(0, start - 1) : start, end, "end");
        } else {
            field.setRangeText(key, start, end, "end");
        }
        field.focus();
    }
    root.querySelectorAll("[data-ultimate-key]").forEach((button) => {
        button.addEventListener("click", () => editKey(button.dataset.ultimateKey));
    });
    get("ultimate-delete").addEventListener("click", () => editKey("delete"));
    get("ultimate-clear").addEventListener("click", () => editKey("clear"));
    get("ultimate-space").addEventListener("click", () => editKey(" "));
    const sequence = get("ultimate-sequence");
    const sequenceTiles = () => Array.from(sequence.querySelectorAll("button[data-sequence]"));
    function placeTiles(tiles) {
        Array.from(sequence.children).forEach((slot, index) => {
            slot.appendChild(tiles[index]);
        });
    }
    let selected = null;
    function swap(first, second) {
        if (first && second && first !== second) {
            const tiles = sequenceTiles();
            const a = tiles.indexOf(first);
            const b = tiles.indexOf(second);
            [tiles[a], tiles[b]] = [tiles[b], tiles[a]];
            placeTiles(tiles);
        }
        selected?.classList.remove("selected");
        selected = null;
        get("sequence-feedback").textContent = "";
    }
    sequenceTiles().forEach((tile) => {
        tile.addEventListener("dragstart", (event) => {
            event.dataTransfer.setData("text/plain", tile.dataset.sequence);
        });
        tile.addEventListener("dragover", (event) => event.preventDefault());
        tile.addEventListener("drop", (event) => {
            event.preventDefault();
            swap(sequenceTiles().find((item) => item.dataset.sequence === event.dataTransfer.getData("text/plain")), tile);
        });
        tile.addEventListener("click", () => {
            if (selected) {
                swap(selected, tile);
            } else {
                selected = tile;
                tile.classList.add("selected");
            }
        });
    });
    function resetSequence() {
        const tiles = sequenceTiles();
        for (let i = tiles.length - 1; i > 0; i -= 1) {
            const k = Math.floor(Math.random() * (i + 1));
            [tiles[i], tiles[k]] = [tiles[k], tiles[i]];
        }
        placeTiles(tiles);
        selected?.classList.remove("selected");
        selected = null;
        get("sequence-feedback").textContent = "";
    }
    get("sequence-reset").addEventListener("click", resetSequence);
    get("sequence-check").addEventListener("click", () => {
        const count = sequenceTiles().filter((tile, index) => Number(tile.dataset.sequence) === index).length;
        get("sequence-feedback").textContent = count === 10 ? "★ Sequence complete!" : `${count}/10 in position. Try again.`;
    });
    const agreement = [
        ["First car", "автомоби́ль", "пе́рвый"],
        ["Second book", "кни́га", "втора́я"],
        ["Third place", "ме́сто", "тре́тье"],
        ["Fourth room", "ко́мната", "четвёртая"],
        ["Fifth house", "дом", "пя́тый"],
        ["Sixth window", "окно́", "шесто́е"],
        ["Seventh lessons", "уро́ки", "седьмы́е"],
        ["Eighth week", "неде́ля", "восьма́я"],
        ["Ninth assignment", "зада́ние", "девя́тое"],
        ["Tenth assignments", "зада́ния", "деся́тые"]
    ];
    let agreementOrder = [];
    let agreementStep = 0;
    let agreementScore = 0;
    function showAgreement() {
        const item = agreementOrder[agreementStep];
        get("agreement-progress").textContent = `Signal ${agreementStep + 1}/10`;
        get("agreement-prompt").textContent = item[0];
        get("agreement-noun").textContent = item[1];
        agreementInput.value = "";
        agreementInput.disabled = false;
        get("agreement-check").disabled = false;
        get("agreement-next").hidden = true;
        get("agreement-feedback").textContent = "";
    }
    function resetAgreement() {
        agreementOrder = [...agreement];
        for (let i = 9; i > 0; i -= 1) {
            const k = Math.floor(Math.random() * (i + 1));
            [agreementOrder[i], agreementOrder[k]] = [agreementOrder[k], agreementOrder[i]];
        }
        agreementStep = 0;
        agreementScore = 0;
        showAgreement();
    }
    function checkAgreement() {
        if (agreementInput.disabled || !agreementInput.value.trim()) {
            return;
        }
        const answer = agreementOrder[agreementStep][2];
        const correct = normalize(agreementInput.value) === normalize(answer);
        agreementScore += Number(correct);
        get("agreement-feedback").textContent = `${correct ? "Correct!" : "Correct form:"} ${answer}`;
        agreementInput.disabled = true;
        get("agreement-check").disabled = true;
        get("agreement-next").hidden = false;
    }
    get("agreement-check").addEventListener("click", checkAgreement);
    agreementInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            checkAgreement();
        }
    });
    get("agreement-next").addEventListener("click", () => {
        agreementStep += 1;
        if (agreementStep === 10) {
            get("agreement-progress").textContent = `★ Complete: ${agreementScore}/10`;
            get("agreement-next").hidden = true;
        } else {
            showAgreement();
        }
    });
    function check() {
        if (!locked && input.value.trim()) {
            finishAnswer(normalize(input.value) === normalize(words[order[step]]));
        }
    }
    get("ultimate-check").addEventListener("click", check);
    input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            check();
        }
    });
    get("ultimate-next").addEventListener("click", () => {
        window.speechSynthesis?.cancel();
        step += 1;
        if (step === 10) {
            phase += 1;
            step = 0;
            if (phase === 3) {
                get("ultimate-center").querySelectorAll("button, input").forEach((button) => { button.disabled = true; });
                get("ultimate-title").textContent = "Signal Operations Complete ★";
                get("ultimate-next").hidden = true;
                get("ultimate-feedback").textContent = `Speaking: ${scores[0]}/10 · Spelling: ${scores[1]}/10 · Listening: ${scores[2]}/10`;
                return;
            }
            shuffle();
        }
        showQuestion();
    });
})();

// DOOR TWO — integrated teaching and activation.
(() => {
    const get = (id) => document.getElementById(id);
    const door = get("numbers-door-two-landing");
    const lab = get("math-android-landing");
    const challenge = get("math-challenge-landing");
    const tasks = [
        { prompt: "Listen. Which equation did you hear?", audio: "семь плюс три равно десять", choices: ["7 − 3 = 4", "7 + 3 = 10", "3 + 4 = 7"], correct: 1, answer: "семь плюс три равно десять" },
        { prompt: "Listen. Identify the subtraction.", audio: "девять минус два будет семь", choices: ["9 − 2 = 7", "9 + 2 = 11", "7 − 2 = 5"], correct: 0, answer: "девять минус два будет семь" },
        { prompt: "Construct 4 + 2 = 6. Choose the Russian expression.", audio: "четыре плюс два равно шесть", choices: ["четыре минус два равно два", "два плюс три равно пять", "четыре плюс два равно шесть"], correct: 2, answer: "четыре плюс два равно шесть" },
        { prompt: "Listen to the question. Which question is it?", audio: "Сколько будет восемь минус три?", choices: ["How much is 8 + 3?", "How much is 8 − 3?", "How much is 3 + 5?"], correct: 1, answer: "Сколько будет восемь минус три?" },
        { prompt: "Listen, choose the Russian answer, then say it aloud.", audio: "Сколько будет шесть плюс два?", choices: ["Будет восемь.", "Будет четыре.", "Будет девять."], correct: 0, answer: "Будет восемь." }
    ];
    let step = 0;
    let locked = false;
    const choices = Array.from(lab.querySelectorAll("[data-math-choice]"));
    function show(destination) {
        window.speechSynthesis?.cancel();
        numbersDoorLandings.forEach((landing) => {
            landing.hidden = landing !== destination;
        });
        destination.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    function speak(word) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            get("math-feedback").textContent = "Audio unavailable. Use Show Russian text.";
            return;
        }
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(word);
        utterance.lang = "ru-RU";
        utterance.rate = 0.85;
        const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    function render() {
        locked = false;
        const task = tasks[step];
        get("math-task-count").textContent = `Activation task ${step + 1} of 5`;
        get("math-task-prompt").textContent = task.prompt;
        get("math-transcript").textContent = task.audio;
        get("math-transcript").hidden = true;
        get("math-feedback").textContent = "";
        get("math-next").hidden = true;
        choices.forEach((button, index) => {
            button.textContent = task.choices[index];
            button.disabled = false;
        });
    }
    function power(value) {
        get("math-portrait").dataset.power = value;
        get("math-power").value = value;
        get("math-power-label").textContent = `${value * 20}% · ${value === 5 ? "Fully online" : value === 0 ? "Offline" : "Activating"}`;
    }
    choices.forEach((button, index) => {
        button.addEventListener("click", () => {
            if (locked) {
                return;
            }
            const task = tasks[step];
            if (index !== task.correct) {
                get("math-feedback").textContent = "Try again. Listen for the operator and numbers.";
                return;
            }
            locked = true;
            power(step + 1);
            choices.forEach((choice) => { choice.disabled = true; });
            get("math-feedback").textContent = `Correct! ${task.answer} ${step === 4 ? "— Android fully activated!" : "— Repeat aloud."}`;
            speak(task.answer);
            get("math-next").hidden = step === 4;
        });
    });
    get("math-next").addEventListener("click", () => {
        step += 1;
        render();
    });
    get("math-reset").addEventListener("click", () => {
        step = 0;
        power(0);
        render();
    });
    get("math-listen").addEventListener("click", () => speak(tasks[step].audio));
    get("math-reveal").addEventListener("click", () => {
        get("math-transcript").hidden = !get("math-transcript").hidden;
    });
    lab.querySelectorAll("[data-math-say]").forEach((button) => {
        button.addEventListener("click", () => speak(button.dataset.mathSay));
    });
    get("math-android-open").addEventListener("click", () => show(lab));
    get("math-door-two").addEventListener("click", () => show(door));
    get("math-challenge-open").addEventListener("click", () => show(challenge));
    get("math-challenge-back").addEventListener("click", () => show(lab));
    render();
})();

// Door Two — full-body activation, independent of the head challenge.
(() => {
    const get = (id) => document.getElementById(id);
    const tasks = [
        ["Listen. Identify the equation.", "двенадцать плюс семь равно девятнадцать", ["12 + 7 = 19", "12 − 7 = 5", "12 + 6 = 18"], 0],
        ["Listen. Identify the equation.", "двадцать минус восемь равно двенадцать", ["20 + 8 = 28", "20 − 8 = 12", "20 − 9 = 11"], 1],
        ["Choose the Russian expression for 15 + 6 = 21.", "пятнадцать плюс шесть равно двадцать один", ["пятнадцать минус шесть равно девять", "пятнадцать плюс пять равно двадцать", "пятнадцать плюс шесть равно двадцать один"], 2],
        ["Listen and answer in Russian.", "Сколько будет тридцать минус семь?", ["Будет двадцать три.", "Будет двадцать семь.", "Будет тридцать семь."], 0],
        ["Listen. Which question did you hear?", "Сколько будет сорок плюс девять?", ["How much is 40 − 9?", "How much is 40 + 9?", "How much is 14 + 9?"], 1],
        ["Listen and answer in Russian.", "Сколько будет пятьдесят плюс двадцать?", ["Будет тридцать.", "Будет шестьдесят.", "Будет семьдесят."], 2],
        ["Choose the Russian expression for 80 − 30 = 50.", "восемьдесят минус тридцать равно пятьдесят", ["восемьдесят минус тридцать равно пятьдесят", "восемьдесят плюс тридцать равно сто десять", "восемьдесят минус двадцать равно шестьдесят"], 0],
        ["Listen. Identify the equation.", "сто плюс двадцать пять равно сто двадцать пять", ["100 − 25 = 75", "100 + 25 = 125", "100 + 15 = 115"], 1],
        ["Listen and answer in Russian.", "Сколько будет двести минус пятьдесят?", ["Будет двести пятьдесят.", "Будет сто пять.", "Будет сто пятьдесят."], 2],
        ["Final activation: listen, answer and repeat aloud.", "Сколько будет триста плюс двести?", ["Будет пятьсот.", "Будет сто.", "Будет шестьсот."], 0]
    ];
    const choices = Array.from(document.querySelectorAll("[data-full-choice]"));
    const lights = Array.from(document.querySelectorAll("[data-full-light]"));
    let step = 0;
    let locked = false;
    function speak(word) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            get("math-full-feedback").textContent = "Audio unavailable. Use Show Russian text.";
            return;
        }
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(word);
        utterance.lang = "ru-RU";
        utterance.rate = 0.85;
        const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    const portrait = get("math-full-portrait");
    const turn = get("math-full-turn");
    const rewardTimers = [];
    let rewardRun = 0;
    function stopReward() {
        rewardRun += 1;
        rewardTimers.forEach(clearTimeout);
        rewardTimers.length = 0;
        portrait.classList.remove("is-surging", "is-turning", "is-final-pulse");
        turn.hidden = true;
        turn.removeAttribute("src");
    }
    function completionReward() {
        stopReward();
        const run = rewardRun;
        const later = (callback, delay) => {
            rewardTimers.push(setTimeout(() => {
                if (run === rewardRun && !get("math-full-core").hidden && !portrait.closest("[hidden]")) {
                    callback();
                }
            }, delay));
        };
        const finish = () => {
            portrait.classList.remove("is-turning", "is-surging");
            turn.hidden = true;
            portrait.classList.add("is-final-pulse");
            get("math-full-label").textContent = "100% · Fully operational";
            speak("Системы активированы. Я готов к работе!");
        };
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            later(finish, 1400);
            return;
        }
        lights.forEach((light) => {
            const top = parseFloat(light.style.top);
            light.style.setProperty("--surge-delay", `${Math.round((65 - top) * 12)}ms`);
        });
        portrait.classList.add("is-surging");
        later(() => {
            portrait.classList.remove("is-surging");
            turn.onload = () => {
                if (run !== rewardRun || get("math-full-core").hidden || portrait.closest("[hidden]")) {
                    return;
                }
                turn.hidden = false;
                portrait.classList.add("is-turning");
                later(finish, 2240);
            };
            turn.onerror = finish;
            turn.src = "../../Images/numbers/door-2-android-turn.gif?run=" + run;
        }, 1500);
    }
    function power(value) {
        lights.forEach((light) => {
            light.classList.toggle("is-online", Number(light.dataset.fullLight) <= value);
        });
        get("math-full-power").value = value;
        get("math-full-label").textContent = `${value * 10}% · ${value === 10 ? "Fully online" : value === 0 ? "Offline" : "Activating"}`;
    }
    function render() {
        locked = false;
        const task = tasks[step];
        get("math-full-count").textContent = `Activation task ${step + 1} of 10`;
        get("math-full-prompt").textContent = task[0];
        get("math-full-transcript").textContent = task[1];
        get("math-full-transcript").hidden = true;
        get("math-full-feedback").textContent = "";
        get("math-full-next").hidden = true;
        choices.forEach((button, index) => {
            button.textContent = task[2][index];
            button.disabled = false;
        });
    }
    choices.forEach((button, index) => {
        button.addEventListener("click", () => {
            if (locked) {
                return;
            }
            const task = tasks[step];
            if (index !== task[3]) {
                get("math-full-feedback").textContent = "Try again. Listen for the numbers and operator.";
                return;
            }
            locked = true;
            power(step + 1);
            choices.forEach((choice) => {
                choice.disabled = true;
            });
            get("math-full-feedback").textContent = step === 9 ? "Correct! Full android activation complete!" : "Correct! Repeat aloud.";
            speak(/^[А-Яа-яЁё]/.test(task[2][index]) ? task[2][index] : task[1]);
            get("math-full-next").hidden = step === 9;
            if (step === 9) {
                completionReward();
            }
        });
    });
    get("math-full-next").addEventListener("click", () => {
        step += 1;
        render();
    });
    get("math-full-reset").addEventListener("click", () => {
        stopReward();
        window.speechSynthesis?.cancel();
        step = 0;
        power(0);
        render();
    });
    get("math-full-listen").addEventListener("click", () => speak(tasks[step][1]));
    get("math-full-reveal").addEventListener("click", () => {
        get("math-full-transcript").hidden = !get("math-full-transcript").hidden;
    });
    get("math-full-open").addEventListener("click", () => {
        window.speechSynthesis?.cancel();
        get("math-head-core").hidden = true;
        get("math-full-core").hidden = false;
    });
    get("math-full-back").addEventListener("click", () => {
        stopReward();
        window.speechSynthesis?.cancel();
        get("math-full-core").hidden = true;
        get("math-head-core").hidden = false;
    });
    render();
})();

// Door Two — Conversational Math. All interactive controls are authored in HTML.
(() => {
    const get = (id) => document.getElementById(id);
    const hatch = get("math-conversation-hatch");
    const tasks = Array.from(hatch.querySelectorAll(".cm-task"));
    let index = 0;
    let selected = [];
    let locked = false;
    function speak(text, rate = 0.85) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            get("cm-meaning").textContent = "Russian audio is unavailable in this browser.";
            return;
        }
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.replace(/\u0301/g, ""));
        utterance.lang = "ru-RU";
        utterance.rate = rate;
        const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    function show(destination) {
        window.speechSynthesis?.cancel();
        numbersDoorLandings.forEach((landing) => {
            landing.hidden = landing !== destination;
        });
        destination.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    get("cm-open").addEventListener("click", () => show(hatch));
    get("cm-back").addEventListener("click", () => show(get("math-android-landing")));
    hatch.querySelectorAll(".cm-word").forEach((button) => {
        button.addEventListener("click", () => {
            hatch.querySelectorAll(".cm-word").forEach((word) => word.setAttribute("aria-pressed", String(word === button)));
            get("cm-meaning").textContent = `${button.textContent} — ${button.dataset.meaning}`;
            speak(button.textContent);
        });
    });
    hatch.querySelectorAll("[data-cm-audio]").forEach((button) => {
        button.addEventListener("click", () => speak(button.dataset.cmAudio, button.hasAttribute("data-cm-slow") ? 0.6 : 0.85));
    });
    function check(task, value) {
        if (locked) {
            return;
        }
        const feedback = task.querySelector(".cm-feedback");
        if (value !== task.dataset.key) {
            feedback.textContent = "Not quite. Try again. For a sentence builder, clear your selection first.";
            return;
        }
        locked = true;
        feedback.textContent = "Correct! — Правильно!";
        task.querySelector(".cm-explanation").hidden = false;
        speak(task.dataset.answer.split(" — ")[0]);
        task.querySelectorAll("[data-cm-choice], [data-cm-check], [data-cm-clear]").forEach((button) => {
            button.disabled = true;
        });
        get("cm-progress").value = index + 1;
        get("cm-next").hidden = index === tasks.length - 1;
        get("cm-done").hidden = index !== tasks.length - 1;
    }
    function clear(task) {
        selected = [];
        task.querySelectorAll("[data-cm-choice]").forEach((button) => {
            button.disabled = false;
        });
        const built = task.querySelector(".cm-built");
        if (built) {
            built.textContent = "";
        }
    }
    tasks.forEach((task) => {
        task.querySelectorAll("[data-cm-choice]").forEach((button) => {
            button.addEventListener("click", () => {
                if (locked) {
                    return;
                }
                if (task.dataset.key.includes(",")) {
                    selected.push(button.dataset.cmChoice);
                    button.disabled = true;
                    task.querySelector(".cm-built").textContent += `${button.textContent} `;
                } else {
                    check(task, button.dataset.cmChoice);
                }
            });
        });
        task.querySelector("[data-cm-clear]")?.addEventListener("click", () => clear(task));
        task.querySelector("[data-cm-check]")?.addEventListener("click", () => check(task, selected.join(",")));
    });
    function render() {
        locked = false;
        selected = [];
        tasks.forEach((task, position) => {
            task.hidden = position !== index;
            clear(task);
            task.querySelector(".cm-feedback").textContent = "";
            task.querySelector(".cm-explanation").hidden = true;
            task.querySelectorAll("details").forEach((detail) => {
                detail.open = false;
            });
            task.querySelectorAll("[data-cm-check], [data-cm-clear]").forEach((button) => {
                button.disabled = false;
            });
        });
        get("cm-count").textContent = `Exercise ${index + 1} of ${tasks.length}`;
        get("cm-next").hidden = true;
        get("cm-done").hidden = true;
    }
    get("cm-next").addEventListener("click", () => {
        if (locked && index < tasks.length - 1) {
            index += 1;
            render();
        }
    });
    get("cm-reset").addEventListener("click", () => {
        window.speechSynthesis?.cancel();
        index = 0;
        get("cm-progress").value = 0;
        render();
    });
})();

// Door Two — Above & Below Zero. Controls are authored in HTML.
(() => {
    const get = (id) => document.getElementById(id);
    const root = get("zero-lab");
    const units = [["по", "ло", "жи́", "тель", "ное"], ["от", "ри", "ца́", "тель", "ное"]];
    const numbers = ["ноль", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять", "десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать", "двадцать"];
    const tasks = [5, -5, 0, 10, -10, 20, -20, 30, -15, 25];
    let number = 0;
    let word = 0;
    let stage = 0;
    let task = 0;
    let solved = false;
    function russian(value) {
        const magnitude = Math.abs(value);
        const name = magnitude <= 20 ? numbers[magnitude] : magnitude === 30 ? "тридцать" : "двадцать " + numbers[magnitude - 20];
        return value === 0 ? name : (value < 0 ? "минус " : "плюс ") + name;
    }
    function signed(value) {
        return value > 0 ? `+${value}` : String(value);
    }
    function speak(text, rate = 0.85) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            get("zero-meaning").textContent = "Russian audio is unavailable in this browser.";
            return;
        }
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.replace(/\u0301/g, ""));
        utterance.lang = "ru-RU";
        utterance.rate = rate;
        const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    function show(destination) {
        window.speechSynthesis?.cancel();
        numbersDoorLandings.forEach((landing) => {
            landing.hidden = landing !== destination;
        });
        destination.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    function renderNumber(value, audio = true) {
        number = Math.max(-5, Math.min(5, value));
        get("zero-value").textContent = signed(number);
        get("zero-value").style.color = number < 0 ? "#91caff" : number > 0 ? "#ff9e81" : "white";
        get("zero-russian").textContent = russian(number);
        get("zero-definition").textContent = number < 0 ? "Negative: less than zero." : number > 0 ? "Positive: greater than zero." : "Zero is neither positive nor negative.";
        root.querySelectorAll("[data-zero-number]").forEach((button) => {
            button.setAttribute("aria-pressed", String(Number(button.dataset.zeroNumber) === number));
        });
        get("zero-left").disabled = number === -5;
        get("zero-right").disabled = number === 5;
        if (audio) {
            speak(russian(number));
        }
    }
    function chain() {
        return units[word].slice(4 - stage).join("");
    }
    function renderGuide(audio = true) {
        get("zero-stage").textContent = `Stage ${stage + 1} of 5`;
        get("zero-full-word").querySelectorAll("span").forEach((span, index) => {
            span.textContent = units[word][index];
            span.classList.toggle("active-unit", index >= 4 - stage);
        });
        root.querySelectorAll(".zero-units span").forEach((span, index) => {
            span.textContent = index >= 4 - stage ? units[word][index] : "··";
            span.classList.toggle("new-unit", index >= 4 - stage);
        });
        root.querySelectorAll("[data-zero-guide]").forEach((button) => {
            button.setAttribute("aria-pressed", String(Number(button.dataset.zeroGuide) === word));
        });
        get("zero-prev").disabled = stage === 0;
        get("zero-add").disabled = stage === 4;
        get("zero-phrase").hidden = stage !== 4;
        get("zero-phrase").textContent = `${chain()} число́ — ${word === 0 ? "positive" : "negative"} number. Now say the full expression.`;
        if (audio) {
            speak(chain(), 1);
        }
    }
    function renderTemperature() {
        const value = Number(get("zero-temp").value);
        get("zero-temp-value").textContent = `${signed(value)}°C`;
        get("zero-temp-value").style.color = value < 0 ? "#91caff" : value > 0 ? "#ff9e81" : "white";
        get("zero-marker").style.top = `${(30 - value) * 2}%`;
    }
    function renderTask() {
        solved = false;
        get("zero-progress").textContent = `Exercise ${task + 1} of ${tasks.length}`;
        get("zero-clue").textContent = `${russian(tasks[task])} — ${signed(tasks[task])}°C`;
        get("zero-hint").open = false;
        get("zero-temp").value = 0;
        get("zero-temp").disabled = false;
        get("zero-check").disabled = false;
        get("zero-next").hidden = true;
        get("zero-feedback").textContent = "Set the temperature, then check your answer.";
        renderTemperature();
    }
    get("zero-open").addEventListener("click", () => show(root));
    get("zero-back").addEventListener("click", () => show(get("math-android-landing")));
    root.querySelectorAll("[data-zero-number]").forEach((button) => {
        button.addEventListener("click", () => renderNumber(Number(button.dataset.zeroNumber)));
    });
    get("zero-left").addEventListener("click", () => renderNumber(number - 1));
    get("zero-right").addEventListener("click", () => renderNumber(number + 1));
    get("zero-reset").addEventListener("click", () => renderNumber(0));
    get("zero-listen").addEventListener("click", () => speak(russian(number)));
    get("zero-slow").addEventListener("click", () => speak(russian(number), 0.6));
    root.querySelectorAll("[data-zero-word]").forEach((button) => {
        button.addEventListener("click", () => {
            get("zero-meaning").textContent = `${button.textContent} — ${button.dataset.meaning}`;
            speak(button.dataset.zeroWord);
        });
    });
    get("zero-pronounce").addEventListener("click", () => {
        get("zero-teach").hidden = true;
        get("zero-guide").hidden = false;
        renderGuide();
    });
    get("zero-guide-back").addEventListener("click", () => {
        window.speechSynthesis?.cancel();
        get("zero-guide").hidden = true;
        get("zero-teach").hidden = false;
    });
    root.querySelectorAll("[data-zero-guide]").forEach((button) => {
        button.addEventListener("click", () => {
            word = Number(button.dataset.zeroGuide);
            stage = 0;
            renderGuide();
        });
    });
    root.querySelectorAll("[data-zero-rate]").forEach((button) => {
        button.addEventListener("click", () => speak(chain(), Number(button.dataset.zeroRate)));
    });
    get("zero-prev").addEventListener("click", () => {
        stage = Math.max(0, stage - 1);
        renderGuide();
    });
    get("zero-add").addEventListener("click", () => {
        stage = Math.min(4, stage + 1);
        renderGuide();
    });
    get("zero-temp").addEventListener("input", renderTemperature);
    get("zero-question").addEventListener("click", () => speak("Какая сегодня температура?"));
    get("zero-task-listen").addEventListener("click", () => speak(russian(tasks[task])));
    get("zero-task-slow").addEventListener("click", () => speak(russian(tasks[task]), 0.6));
    get("zero-check").addEventListener("click", () => {
        if (solved) {
            return;
        }
        if (Number(get("zero-temp").value) !== tasks[task]) {
            get("zero-feedback").textContent = "Not quite. Listen again and adjust the thermometer.";
            return;
        }
        solved = true;
        get("zero-check").disabled = true;
        get("zero-temp").disabled = true;
        get("zero-feedback").textContent = task === tasks.length - 1 ? "Отлично! All ten exercises complete!" : "Верно! Correct. Say the temperature aloud.";
        get("zero-next").hidden = task === tasks.length - 1;
        speak(russian(tasks[task]));
    });
    get("zero-next").addEventListener("click", () => {
        if (solved && task < tasks.length - 1) {
            task += 1;
            renderTask();
        }
    });
    get("zero-practice-reset").addEventListener("click", () => {
        task = 0;
        renderTask();
    });
    renderNumber(0, false);
    renderGuide(false);
    renderTask();
})();

// Quantum Math Reactor — navigation only. All controls are authored in HTML.
(() => {
    const hub = document.getElementById("reactor-landing");
    const door = document.getElementById("numbers-door-two-landing");

    function show(destination) {
        if (!destination) {
            return;
        }
        numbersDoorLandings.forEach((landing) => {
            landing.hidden = landing !== destination;
        });
        if (destination === hub) {
            updateQuantumReactorIllumination();
        }
        destination.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    document.getElementById("reactor-open").addEventListener("click", () => show(hub));
    document.getElementById("reactor-door-back").addEventListener("click", () => show(door));
    hub.querySelectorAll("[data-reactor-target]").forEach((button) => {
        button.addEventListener("click", () => {
            show(document.getElementById(`reactor-${button.dataset.reactorTarget}`));
        });
    });
    document.querySelectorAll(".reactor-return").forEach((button) => {
        button.addEventListener("click", () => show(hub));
    });
})();

// Multiplication — persistent two-stage energy activation.
(() => {
    const questions = [
        {
            "instruction": "Identify the Russian expression for multiplication.",
            "prompt": "Which expression means “multiply by”?",
            "audio": "умножить на",
            "meaning": "The preposition на introduces the multiplier.",
            "choices": [
                "плюс",
                "умножить на",
                "минус"
            ],
            "correct": 1,
            "model": "умножить на"
        },
        {
            "instruction": "Complete the expression with the correct preposition.",
            "prompt": "Три умножить ___ четыре.",
            "audio": "три умножить на четыре",
            "meaning": "Three multiplied by four.",
            "choices": [
                "в",
                "с",
                "на"
            ],
            "correct": 2,
            "model": "три умножить на четыре"
        },
        {
            "instruction": "Match the Russian expression to its notation.",
            "prompt": "Пять умножить на два.",
            "audio": "пять умножить на два",
            "meaning": "Five multiplied by two.",
            "choices": [
                "5 × 2",
                "5 + 2",
                "5 − 2"
            ],
            "correct": 0,
            "model": "пять умножить на два равно десять"
        },
        {
            "instruction": "Listen first, then choose the expression you heard.",
            "prompt": "🎧 Listen to the expression.",
            "audio": "семь умножить на три",
            "meaning": "Seven multiplied by three.",
            "choices": [
                "3 × 7",
                "7 × 3",
                "7 + 3"
            ],
            "correct": 1,
            "model": "семь умножить на три равно двадцать один"
        },
        {
            "instruction": "Choose the Russian reading of the equation.",
            "prompt": "4 × 6",
            "audio": "четыре умножить на шесть",
            "meaning": "Four multiplied by six.",
            "choices": [
                "шесть плюс четыре",
                "четыре минус шесть",
                "четыре умножить на шесть"
            ],
            "correct": 2,
            "model": "четыре умножить на шесть равно двадцать четыре"
        },
        {
            "instruction": "Identify the multiplier (the number after на).",
            "prompt": "Восемь умножить на пять.",
            "audio": "восемь умножить на пять",
            "meaning": "Eight multiplied by five.",
            "choices": [
                "пять",
                "восемь",
                "сорок"
            ],
            "correct": 0,
            "model": "восемь умножить на пять равно сорок"
        },
        {
            "instruction": "Complete the equation in Russian.",
            "prompt": "Девять умножить на два равно ___.",
            "audio": "девять умножить на два равно",
            "meaning": "Nine multiplied by two equals…",
            "choices": [
                "девятнадцать",
                "восемнадцать",
                "одиннадцать"
            ],
            "correct": 1,
            "model": "девять умножить на два равно восемнадцать"
        },
        {
            "instruction": "Recognize a conversational question.",
            "prompt": "Сколько будет шесть умножить на три?",
            "audio": "сколько будет шесть умножить на три",
            "meaning": "How much is six times three?",
            "choices": [
                "Будет девять.",
                "Будет шестнадцать.",
                "Будет восемнадцать."
            ],
            "correct": 2,
            "model": "будет восемнадцать"
        },
        {
            "instruction": "Listen and identify the complete equation.",
            "prompt": "🎧 Listen to the complete equation.",
            "audio": "десять умножить на четыре равно сорок",
            "meaning": "Ten times four equals forty.",
            "choices": [
                "10 × 4 = 40",
                "10 + 4 = 14",
                "4 × 4 = 16"
            ],
            "correct": 0,
            "model": "десять умножить на четыре равно сорок"
        },
        {
            "instruction": "Choose the correct Russian instruction for 12 × 3.",
            "prompt": "12 × 3",
            "audio": "двенадцать умножить на три",
            "meaning": "Multiply twelve by three.",
            "choices": [
                "три плюс двенадцать",
                "двенадцать умножить на три",
                "двенадцать умножить три"
            ],
            "correct": 1,
            "model": "двенадцать умножить на три равно тридцать шесть"
        },
        {
            "instruction": "Interpret the groups and select the equation.",
            "prompt": "В каждой коробке четыре яблока. Всего три коробки.",
            "audio": "в каждой коробке четыре яблока. всего три коробки",
            "meaning": "Four apples in each box; three boxes altogether.",
            "choices": [
                "4 + 3",
                "4 − 3",
                "4 × 3"
            ],
            "correct": 2,
            "model": "четыре умножить на три равно двенадцать"
        },
        {
            "instruction": "Calculate the total cost and choose a Russian answer.",
            "prompt": "Один билет стоит двадцать рублей. Нужно пять билетов. Сколько всего?",
            "audio": "один билет стоит двадцать рублей. нужно пять билетов. сколько всего",
            "meaning": "One ticket costs 20 rubles; five tickets are needed.",
            "choices": [
                "Сто рублей.",
                "Двадцать пять рублей.",
                "Пятьдесят рублей."
            ],
            "correct": 0,
            "model": "двадцать умножить на пять равно сто. сто рублей"
        },
        {
            "instruction": "Listen to the order and identify the total.",
            "prompt": "🎧 Listen to the order.",
            "audio": "три пакета, в каждом по шесть яблок. сколько всего яблок",
            "meaning": "Three bags, six apples in each.",
            "choices": [
                "девять яблок",
                "восемнадцать яблок",
                "шестнадцать яблок"
            ],
            "correct": 1,
            "model": "восемнадцать яблок"
        },
        {
            "instruction": "Interpret the repeated daily quantity.",
            "prompt": "Каждый день я читаю десять страниц. Сколько страниц за семь дней?",
            "audio": "каждый день я читаю десять страниц. сколько страниц за семь дней",
            "meaning": "I read ten pages each day. How many in seven days?",
            "choices": [
                "семнадцать страниц",
                "шестьдесят страниц",
                "семьдесят страниц"
            ],
            "correct": 2,
            "model": "десять умножить на семь равно семьдесят"
        },
        {
            "instruction": "Choose the instruction that doubles the quantity.",
            "prompt": "Увеличьте число восемь в два раза.",
            "audio": "увеличьте число восемь в два раза",
            "meaning": "Increase eight twofold (double it).",
            "choices": [
                "Восемь умножить на два.",
                "Восемь плюс два.",
                "Восемь минус два."
            ],
            "correct": 0,
            "model": "восемь умножить на два равно шестнадцать"
        },
        {
            "instruction": "Find the total number of seats.",
            "prompt": "В зале шесть рядов, в каждом ряду по десять мест.",
            "audio": "в зале шесть рядов, в каждом ряду по десять мест",
            "meaning": "Six rows, ten seats in each row.",
            "choices": [
                "шестнадцать мест",
                "шестьдесят мест",
                "семьдесят мест"
            ],
            "correct": 1,
            "model": "шестьдесят мест"
        },
        {
            "instruction": "Interpret the price question.",
            "prompt": "Две книги стоят по сто рублей. Сколько стоят обе книги?",
            "audio": "две книги стоят по сто рублей. сколько стоят обе книги",
            "meaning": "Two books cost 100 rubles each. How much for both?",
            "choices": [
                "сто два рубля",
                "сто рублей",
                "двести рублей"
            ],
            "correct": 2,
            "model": "сто умножить на два равно двести"
        },
        {
            "instruction": "Listen to the work schedule and choose the total.",
            "prompt": "🎧 Listen to the schedule.",
            "audio": "он работает по восемь часов в день, пять дней в неделю. сколько часов в неделю",
            "meaning": "He works eight hours a day, five days a week.",
            "choices": [
                "сорок часов",
                "тринадцать часов",
                "пятьдесят часов"
            ],
            "correct": 0,
            "model": "сорок часов"
        },
        {
            "instruction": "Choose the correct response to a quantity question.",
            "prompt": "В каждой упаковке по двенадцать бутылок. Сколько бутылок в четырёх упаковках?",
            "audio": "в каждой упаковке по двенадцать бутылок. сколько бутылок в четырёх упаковках",
            "meaning": "Twelve bottles per pack; how many in four packs?",
            "choices": [
                "шестнадцать бутылок",
                "сорок восемь бутылок",
                "сорок бутылок"
            ],
            "correct": 1,
            "model": "двенадцать умножить на четыре равно сорок восемь"
        },
        {
            "instruction": "Final reactor challenge: interpret the delivery.",
            "prompt": "Привезли девять ящиков, в каждом по двадцать деталей. Сколько всего деталей?",
            "audio": "привезли девять ящиков, в каждом по двадцать деталей. сколько всего деталей",
            "meaning": "Nine crates arrived, each containing twenty parts.",
            "choices": [
                "двадцать девять деталей",
                "девяносто деталей",
                "сто восемьдесят деталей"
            ],
            "correct": 2,
            "model": "девять умножить на двадцать равно сто восемьдесят"
        }
    ];
    const get = (id) => document.getElementById(id);
    const root = get("reactor-multiplication");
    const key = "numbers-reactor-multiplication-v1";
    let counts = [0, 0];
    try {
        const stored = JSON.parse(localStorage.getItem(key) || "0");
        counts = Array.isArray(stored) ? [0, 1].map(i => Math.max(0, Math.min(10, Math.floor(Number(stored[i]) || 0)))) : [Math.min(10, Math.max(0, Number(stored) || 0)), Math.min(10, Math.max(0, (Number(stored) || 0) - 10))];
    } catch (error) {
        console.warn("Multiplication progress unavailable", error);
    }
    let activeSet = 0;
    let index = Math.min(counts[0], 9);
    let solved = counts[0] === 10;
    let stage = 0;
    const units = ["у", "мно́", "жить", " на"];
    function speak(text, rate = 1) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            get("mul-feedback").textContent = "Russian audio is unavailable. Use Help to continue.";
            return;
        }
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.replace(/\u0301/g, ""));
        utterance.lang = "ru-RU";
        utterance.rate = rate;
        const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(counts));
        } catch (error) {
            console.warn("Multiplication progress could not be saved", error);
        }
    }
    function energy() {
        root.querySelectorAll("[data-mul-wheel]").forEach((wheel) => {
            const set = Number(wheel.dataset.mulWheel) - 1;
            wheel.hidden = set !== activeSet;
            wheel.classList.toggle("is-complete", counts[set] === 10);
            wheel.querySelectorAll("[data-mul-cell]").forEach((cell) => {
                cell.classList.toggle("is-lit", Number(cell.dataset.mulCell) <= counts[set]);
            });
        });
        const complete = counts.every(count => count === 10);
        document.querySelector(".reactor-nodule--multiply").classList.toggle("is-energized", complete);
        updateQuantumReactorIllumination();
        document.querySelector(".reactor-multiply").setAttribute("aria-label", complete ? "Multiplication — fully energized" : "Multiplication");
    }
    function renderVocabulary() {
        const step = index % 10 + 1;
        const panel = root.querySelector(".mul-vocab-scroll");
        let newest = null;
        panel.querySelectorAll("[data-vocab-set]").forEach((entry) => {
            const sameSet = Number(entry.dataset.vocabSet) === activeSet + 1;
            const introduced = Number(entry.dataset.vocabStep);
            const visible = sameSet && introduced <= step;
            entry.hidden = !visible;
            entry.classList.toggle("is-new", visible && introduced === step);
            if (visible && introduced === step && !newest) {
                newest = entry;
            }
        });
        requestAnimationFrame(() => {
            if (newest && panel.clientHeight) {
                panel.scrollTop = newest.offsetTop;
            } else if (panel.clientHeight) {
                panel.scrollTop = panel.scrollHeight;
            }
        });
    }
    function renderMathSupport() {
        const support = get("mul-math-support");
        const button = get("mul-math-help");
        let available = false;
        support.querySelectorAll("[data-math-index]").forEach((entry) => {
            const current = Number(entry.dataset.mathIndex) === index;
            entry.hidden = !current;
            entry.querySelector(".reactor-math-hint").hidden = true;
            available = available || current;
        });
        support.hidden = !available;
        button.setAttribute("aria-expanded", "false");
        button.textContent = ([0, 1, 2, 3, 4, 5, 8, 9, 10, 14].includes(index) ? "Help — Understand It" : "Help — Solve It");
    }
    get("mul-math-help").addEventListener("click", () => {
        const entry = get("mul-math-support").querySelector("[data-math-index]:not([hidden])");
        if (!entry) {
            return;
        }
        const hint = entry.querySelector(".reactor-math-hint");
        hint.hidden = !hint.hidden;
        const button = get("mul-math-help");
        button.setAttribute("aria-expanded", String(!hint.hidden));
        button.textContent = hint.hidden ? ([0, 1, 2, 3, 4, 5, 8, 9, 10, 14].includes(index) ? "Help — Understand It" : "Help — Solve It") : "Close Math Help";
    });
    function render() {
        renderVocabulary();
        const question = questions[index];
        get("mul-title").textContent = `${activeSet === 0 ? "Foundational Understanding" : "Applied Understanding"} · ${index % 10 + 1}/10`;
        get("mul-instruction").textContent = question.instruction;
        get("mul-prompt").textContent = question.prompt;
        get("mul-meaning").textContent = question.meaning + " — " + question.audio;
        get("mul-meaning").hidden = true;
        renderMathSupport();
        get("mul-feedback").textContent = "";
        root.querySelectorAll("[data-mul-choice]").forEach((button) => {
            button.textContent = question.choices[Number(button.dataset.mulChoice)];
            button.disabled = solved;
        });
        root.querySelectorAll("[data-mul-set]").forEach((button) => {
            button.setAttribute("aria-pressed", String(Number(button.dataset.mulSet) === activeSet + 1));
        });
        get("mul-reset").textContent = `Restart Set ${activeSet + 1}`;
        get("mul-switch").textContent = `Go to Set ${2 - activeSet}`;
        get("mul-next").hidden = true;
        get("mul-model").hidden = !solved;
        energy();
    }
    function selectSet(set) {
        activeSet = set;
        index = set * 10 + Math.min(counts[set], 9);
        solved = counts[set] === 10;
        get("mul-guide").hidden = true;
        get("mul-exercises").hidden = false;
        render();
    }
    root.querySelectorAll("[data-mul-set]").forEach((button) => {
        button.addEventListener("click", () => selectSet(Number(button.dataset.mulSet) - 1));
    });
    get("mul-switch").addEventListener("click", () => selectSet(1 - activeSet));
    root.querySelectorAll("[data-mul-choice]").forEach((button) => {
        button.addEventListener("click", () => {
            if (solved) {
                return;
            }
            if (Number(button.dataset.mulChoice) !== questions[index].correct) {
                get("mul-feedback").textContent = "Попробуйте ещё раз.";
                return;
            }
            solved = true;
            counts[activeSet] = index % 10 + 1;
            save();
            energy();
            root.querySelectorAll("[data-mul-choice]").forEach((choice) => {
                choice.disabled = true;
            });
            get("mul-model").hidden = false;
            get("mul-feedback").textContent = "Верно!";
            get("mul-next").hidden = counts[activeSet] === 10;
            get("mul-next").textContent = "Next exercise →";
            speak(questions[index].model);
        });
    });
    get("mul-next").addEventListener("click", () => selectSet(activeSet));
    get("mul-reset").addEventListener("click", () => {
        if (!window.confirm(`Restart Set ${activeSet + 1}?`)) {
            return;
        }
        counts[activeSet] = 0;
        save();
        selectSet(activeSet);
    });
    get("mul-listen").addEventListener("click", () => speak(questions[index].audio));
    get("mul-slow").addEventListener("click", () => speak(questions[index].audio, 0.55));
    get("mul-model").addEventListener("click", () => speak(questions[index].model));
    get("mul-help").addEventListener("click", () => {
        get("mul-meaning").hidden = !get("mul-meaning").hidden;
    });
    root.querySelectorAll("[data-mul-say]").forEach((button) => {
        button.addEventListener("click", () => speak(button.dataset.mulSay));
    });
    function chain() {
        return units.slice(3 - stage).join("").trim();
    }
    function guide(audio = true) {
        get("mul-stage").textContent = `Stage ${stage + 1} of 4`;
        get("mul-full-word").querySelectorAll("span").forEach((span, i) => {
            span.classList.toggle("active-unit", i >= 3 - stage);
        });
        get("mul-guide").querySelectorAll(".zero-units span").forEach((span, i) => {
            span.textContent = i >= 3 - stage ? units[i] : "··";
            span.classList.toggle("new-unit", i >= 3 - stage);
        });
        get("mul-prev").disabled = stage === 0;
        get("mul-add").disabled = stage === 3;
        if (audio) {
            speak(chain());
        }
    }
    get("mul-guide-open").addEventListener("click", () => {
        get("mul-exercises").hidden = true;
        get("mul-guide").hidden = false;
        stage = 0;
        guide();
    });
    get("mul-guide-back").addEventListener("click", () => {
        window.speechSynthesis?.cancel();
        get("mul-guide").hidden = true;
        get("mul-exercises").hidden = false;
    });
    get("mul-prev").addEventListener("click", () => {
        stage = Math.max(0, stage - 1);
        guide();
    });
    get("mul-add").addEventListener("click", () => {
        stage = Math.min(3, stage + 1);
        guide();
    });
    root.querySelectorAll("[data-mul-rate]").forEach((button) => {
        button.addEventListener("click", () => speak(chain(), Number(button.dataset.mulRate)));
    });
    root.querySelector(".reactor-return").addEventListener("click", () => window.speechSynthesis?.cancel());
    render();
})();


// Division — persistent two-stage energy activation.
(() => {
    const questions = [
        {
            "instruction": "Calculate and choose the Russian answer.",
            "prompt": "Шесть разделить на два.",
            "audio": "Шесть разделить на два.",
            "meaning": "Six divided by two.",
            "choices": [
                "три",
                "четыре",
                "восемь"
            ],
            "correct": 0,
            "model": "три"
        },
        {
            "instruction": "Calculate and choose the Russian answer.",
            "prompt": "Десять разделить на пять.",
            "audio": "Десять разделить на пять.",
            "meaning": "Ten divided by five.",
            "choices": [
                "пятнадцать",
                "два",
                "пять"
            ],
            "correct": 1,
            "model": "два"
        },
        {
            "instruction": "Calculate and choose the Russian answer.",
            "prompt": "Двенадцать разделить на четыре.",
            "audio": "Двенадцать разделить на четыре.",
            "meaning": "Twelve divided by four.",
            "choices": [
                "четыре",
                "восемь",
                "три"
            ],
            "correct": 2,
            "model": "три"
        },
        {
            "instruction": "Calculate and choose the Russian answer.",
            "prompt": "Восемнадцать разделить на три равно ___.",
            "audio": "Восемнадцать разделить на три равно .",
            "meaning": "Eighteen divided by three equals…",
            "choices": [
                "шесть",
                "девять",
                "пятнадцать"
            ],
            "correct": 0,
            "model": "шесть"
        },
        {
            "instruction": "Calculate and choose the Russian answer.",
            "prompt": "Сколько будет двадцать разделить на четыре?",
            "audio": "Сколько будет двадцать разделить на четыре?",
            "meaning": "How much is twenty divided by four?",
            "choices": [
                "восемь",
                "пять",
                "шесть"
            ],
            "correct": 1,
            "model": "пять"
        },
        {
            "instruction": "Calculate and choose the Russian answer.",
            "prompt": "Двадцать четыре разделить на шесть.",
            "audio": "Двадцать четыре разделить на шесть.",
            "meaning": "Twenty-four divided by six.",
            "choices": [
                "шесть",
                "восемь",
                "четыре"
            ],
            "correct": 2,
            "model": "четыре"
        },
        {
            "instruction": "Calculate and choose the Russian answer.",
            "prompt": "Тридцать разделить на пять.",
            "audio": "Тридцать разделить на пять.",
            "meaning": "Thirty divided by five.",
            "choices": [
                "шесть",
                "пять",
                "десять"
            ],
            "correct": 0,
            "model": "шесть"
        },
        {
            "instruction": "Calculate and choose the Russian answer.",
            "prompt": "Уменьшите число сорок в два раза.",
            "audio": "Уменьшите число сорок в два раза.",
            "meaning": "Halve the number forty.",
            "choices": [
                "восемьдесят",
                "двадцать",
                "тридцать восемь"
            ],
            "correct": 1,
            "model": "двадцать"
        },
        {
            "instruction": "Calculate and choose the Russian answer.",
            "prompt": "Сорок девять разделить на семь.",
            "audio": "Сорок девять разделить на семь.",
            "meaning": "Forty-nine divided by seven.",
            "choices": [
                "восемь",
                "девять",
                "семь"
            ],
            "correct": 2,
            "model": "семь"
        },
        {
            "instruction": "Calculate and choose the Russian answer.",
            "prompt": "Сто разделить на десять.",
            "audio": "Сто разделить на десять.",
            "meaning": "One hundred divided by ten.",
            "choices": [
                "десять",
                "двадцать",
                "пятьдесят"
            ],
            "correct": 0,
            "model": "десять"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Разделите двенадцать яблок поровну между тремя детьми. Сколько каждому?",
            "audio": "Разделите двенадцать яблок поровну между тремя детьми. Сколько каждому?",
            "meaning": "Share twelve apples equally among three children. How many for each?",
            "choices": [
                "шесть",
                "четыре",
                "три"
            ],
            "correct": 1,
            "model": "четыре"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Шесть билетов стоят триста рублей. Сколько стоит один билет?",
            "audio": "Шесть билетов стоят триста рублей. Сколько стоит один билет?",
            "meaning": "Six tickets cost 300 rubles. How much is one?",
            "choices": [
                "шестьдесят рублей",
                "сто рублей",
                "пятьдесят рублей"
            ],
            "correct": 2,
            "model": "пятьдесят рублей"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "В коробке двадцать четыре карандаша. Разложите их в четыре пакета поровну.",
            "audio": "В коробке двадцать четыре карандаша. Разложите их в четыре пакета поровну.",
            "meaning": "There are 24 pencils in a box. Put them equally into four bags.",
            "choices": [
                "шесть",
                "восемь",
                "десять"
            ],
            "correct": 0,
            "model": "шесть"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "За пять дней он прочитал пятьдесят страниц. Сколько в день в среднем?",
            "audio": "За пять дней он прочитал пятьдесят страниц. Сколько в день в среднем?",
            "meaning": "He read fifty pages in five days. How many per day on average?",
            "choices": [
                "двадцать",
                "десять",
                "пять"
            ],
            "correct": 1,
            "model": "десять"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Автобус проехал сто двадцать километров за три часа. Какова средняя скорость?",
            "audio": "Автобус проехал сто двадцать километров за три часа. Какова средняя скорость?",
            "meaning": "A bus traveled 120 km in three hours. What was its average speed?",
            "choices": [
                "30 км/ч",
                "60 км/ч",
                "40 км/ч"
            ],
            "correct": 2,
            "model": "40 км/ч"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "В зале восемьдесят мест в десяти одинаковых рядах. Сколько мест в ряду?",
            "audio": "В зале восемьдесят мест в десяти одинаковых рядах. Сколько мест в ряду?",
            "meaning": "A hall has 80 seats in ten identical rows. How many per row?",
            "choices": [
                "восемь",
                "десять",
                "двенадцать"
            ],
            "correct": 0,
            "model": "восемь"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Четыре друга делят счёт на восемьсот рублей поровну. Сколько платит каждый?",
            "audio": "Четыре друга делят счёт на восемьсот рублей поровну. Сколько платит каждый?",
            "meaning": "Four friends split an 800-ruble bill equally. How much does each pay?",
            "choices": [
                "четыреста рублей",
                "двести рублей",
                "сто рублей"
            ],
            "correct": 1,
            "model": "двести рублей"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "На складе девяносто бутылок. В каждый ящик кладут по десять. Сколько ящиков нужно?",
            "audio": "На складе девяносто бутылок. В каждый ящик кладут по десять. Сколько ящиков нужно?",
            "meaning": "There are 90 bottles in storage. Ten go into each crate. How many crates are needed?",
            "choices": [
                "десять",
                "восемь",
                "девять"
            ],
            "correct": 2,
            "model": "девять"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Уменьшите число девяносто в три раза.",
            "audio": "Уменьшите число девяносто в три раза.",
            "meaning": "Reduce ninety by a factor of three.",
            "choices": [
                "тридцать",
                "восемьдесят семь",
                "двадцать"
            ],
            "correct": 0,
            "model": "тридцать"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Рабочие изготовили двести сорок деталей за восемь часов. Сколько деталей в час в среднем?",
            "audio": "Рабочие изготовили двести сорок деталей за восемь часов. Сколько деталей в час в среднем?",
            "meaning": "Workers made 240 parts in eight hours. How many per hour on average?",
            "choices": [
                "двадцать",
                "тридцать",
                "сорок"
            ],
            "correct": 1,
            "model": "тридцать"
        }
    ];
    const get = (id) => document.getElementById(id);
    const root = get("reactor-division");
    const key = "numbers-reactor-division-v1";
    let counts = [0, 0];
    try {
        const stored = JSON.parse(localStorage.getItem(key) || "0");
        counts = Array.isArray(stored) ? [0, 1].map(i => Math.max(0, Math.min(10, Math.floor(Number(stored[i]) || 0)))) : [Math.min(10, Math.max(0, Number(stored) || 0)), Math.min(10, Math.max(0, (Number(stored) || 0) - 10))];
    } catch (error) {
        console.warn("Division progress unavailable", error);
    }
    let activeSet = 0;
    let index = Math.min(counts[0], 9);
    let solved = counts[0] === 10;
    let stage = 0;
    const units = ["раз", "де", "ли́ть", " на"];
    function speak(text, rate = 1) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            get("div-feedback").textContent = "Russian audio is unavailable. Use Help to continue.";
            return;
        }
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.replace(/\u0301/g, ""));
        utterance.lang = "ru-RU";
        utterance.rate = rate;
        const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(counts));
        } catch (error) {
            console.warn("Division progress could not be saved", error);
        }
    }
    function energy() {
        root.querySelectorAll("[data-div-wheel]").forEach((wheel) => {
            const set = Number(wheel.dataset.divWheel) - 1;
            wheel.hidden = set !== activeSet;
            wheel.classList.toggle("is-complete", counts[set] === 10);
            wheel.querySelectorAll("[data-div-cell]").forEach((cell) => {
                cell.classList.toggle("is-lit", Number(cell.dataset.divCell) <= counts[set]);
            });
        });
        const complete = counts.every(count => count === 10);
        document.querySelector(".reactor-nodule--divide").classList.toggle("is-energized", complete);
        updateQuantumReactorIllumination();
        document.querySelector(".reactor-divide").setAttribute("aria-label", complete ? "Division — fully energized" : "Division");
    }
    function renderVocabulary() {
        const step = index % 10 + 1;
        const panel = root.querySelector(".div-vocab-scroll");
        let newest = null;
        panel.querySelectorAll("[data-vocab-set]").forEach((entry) => {
            const sameSet = Number(entry.dataset.vocabSet) === activeSet + 1;
            const introduced = Number(entry.dataset.vocabStep);
            const visible = sameSet && introduced <= step;
            entry.hidden = !visible;
            entry.classList.toggle("is-new", visible && introduced === step);
            if (visible && introduced === step && !newest) {
                newest = entry;
            }
        });
        requestAnimationFrame(() => {
            if (newest && panel.clientHeight) {
                panel.scrollTop = newest.offsetTop;
            } else if (panel.clientHeight) {
                panel.scrollTop = panel.scrollHeight;
            }
        });
    }
    function renderMathSupport() {
        const support = get("div-math-support");
        const button = get("div-math-help");
        let available = false;
        support.querySelectorAll("[data-math-index]").forEach((entry) => {
            const current = Number(entry.dataset.mathIndex) === index;
            entry.hidden = !current;
            entry.querySelector(".reactor-math-hint").hidden = true;
            available = available || current;
        });
        support.hidden = !available;
        button.setAttribute("aria-expanded", "false");
        button.textContent = "Help — Solve It";
    }
    get("div-math-help").addEventListener("click", () => {
        const entry = get("div-math-support").querySelector("[data-math-index]:not([hidden])");
        if (!entry) {
            return;
        }
        const hint = entry.querySelector(".reactor-math-hint");
        hint.hidden = !hint.hidden;
        const button = get("div-math-help");
        button.setAttribute("aria-expanded", String(!hint.hidden));
        button.textContent = hint.hidden ? "Help — Solve It" : "Close Math Help";
    });
    function render() {
        renderVocabulary();
        const question = questions[index];
        get("div-title").textContent = `${activeSet === 0 ? "Foundational Understanding" : "Applied Understanding"} · ${index % 10 + 1}/10`;
        get("div-instruction").textContent = question.instruction;
        get("div-prompt").textContent = question.prompt;
        get("div-meaning").textContent = question.meaning + " — " + question.audio;
        get("div-meaning").hidden = true;
        renderMathSupport();
        get("div-feedback").textContent = "";
        root.querySelectorAll("[data-div-choice]").forEach((button) => {
            button.textContent = question.choices[Number(button.dataset.divChoice)];
            button.disabled = solved;
        });
        root.querySelectorAll("[data-div-set]").forEach((button) => {
            button.setAttribute("aria-pressed", String(Number(button.dataset.divSet) === activeSet + 1));
        });
        get("div-reset").textContent = `Restart Set ${activeSet + 1}`;
        get("div-switch").textContent = `Go to Set ${2 - activeSet}`;
        get("div-next").hidden = true;
        get("div-model").hidden = !solved;
        energy();
    }
    function selectSet(set) {
        activeSet = set;
        index = set * 10 + Math.min(counts[set], 9);
        solved = counts[set] === 10;
        get("div-guide").hidden = true;
        get("div-exercises").hidden = false;
        render();
    }
    root.querySelectorAll("[data-div-set]").forEach((button) => {
        button.addEventListener("click", () => selectSet(Number(button.dataset.divSet) - 1));
    });
    get("div-switch").addEventListener("click", () => selectSet(1 - activeSet));
    root.querySelectorAll("[data-div-choice]").forEach((button) => {
        button.addEventListener("click", () => {
            if (solved) {
                return;
            }
            if (Number(button.dataset.divChoice) !== questions[index].correct) {
                get("div-feedback").textContent = "Попробуйте ещё раз.";
                return;
            }
            solved = true;
            counts[activeSet] = index % 10 + 1;
            save();
            energy();
            root.querySelectorAll("[data-div-choice]").forEach((choice) => {
                choice.disabled = true;
            });
            get("div-model").hidden = false;
            get("div-feedback").textContent = "Верно!";
            get("div-next").hidden = counts[activeSet] === 10;
            get("div-next").textContent = "Next exercise →";
            speak(questions[index].model);
        });
    });
    get("div-next").addEventListener("click", () => selectSet(activeSet));
    get("div-reset").addEventListener("click", () => {
        if (!window.confirm(`Restart Set ${activeSet + 1}?`)) {
            return;
        }
        counts[activeSet] = 0;
        save();
        selectSet(activeSet);
    });
    get("div-listen").addEventListener("click", () => speak(questions[index].audio));
    get("div-slow").addEventListener("click", () => speak(questions[index].audio, 0.55));
    get("div-model").addEventListener("click", () => speak(questions[index].model));
    get("div-help").addEventListener("click", () => {
        get("div-meaning").hidden = !get("div-meaning").hidden;
    });
    root.querySelectorAll("[data-div-say]").forEach((button) => {
        button.addEventListener("click", () => speak(button.dataset.divSay));
    });
    function chain() {
        return units.slice(3 - stage).join("").trim();
    }
    function guide(audio = true) {
        get("div-stage").textContent = `Stage ${stage + 1} of 4`;
        get("div-full-word").querySelectorAll("span").forEach((span, i) => {
            span.classList.toggle("active-unit", i >= 3 - stage);
        });
        get("div-guide").querySelectorAll(".zero-units span").forEach((span, i) => {
            span.textContent = i >= 3 - stage ? units[i] : "··";
            span.classList.toggle("new-unit", i >= 3 - stage);
        });
        get("div-prev").disabled = stage === 0;
        get("div-add").disabled = stage === 3;
        if (audio) {
            speak(chain());
        }
    }
    get("div-guide-open").addEventListener("click", () => {
        get("div-exercises").hidden = true;
        get("div-guide").hidden = false;
        stage = 0;
        guide();
    });
    get("div-guide-back").addEventListener("click", () => {
        window.speechSynthesis?.cancel();
        get("div-guide").hidden = true;
        get("div-exercises").hidden = false;
    });
    get("div-prev").addEventListener("click", () => {
        stage = Math.max(0, stage - 1);
        guide();
    });
    get("div-add").addEventListener("click", () => {
        stage = Math.min(3, stage + 1);
        guide();
    });
    root.querySelectorAll("[data-div-rate]").forEach((button) => {
        button.addEventListener("click", () => speak(chain(), Number(button.dataset.divRate)));
    });
    root.querySelector(".reactor-return").addEventListener("click", () => window.speechSynthesis?.cancel());
    render();
})();


// Fractions — persistent two-stage energy activation.
(() => {
    const questions = [
        {
            "instruction": "Choose the matching fraction.",
            "prompt": "Одна вторая.",
            "audio": "Одна вторая.",
            "meaning": "One half.",
            "choices": [
                "1/2",
                "1/3",
                "2/1"
            ],
            "correct": 0,
            "model": "1/2"
        },
        {
            "instruction": "Choose the matching fraction.",
            "prompt": "Одна третья.",
            "audio": "Одна третья.",
            "meaning": "One third.",
            "choices": [
                "1/4",
                "1/3",
                "3/1"
            ],
            "correct": 1,
            "model": "1/3"
        },
        {
            "instruction": "Choose the matching fraction.",
            "prompt": "Две третьих.",
            "audio": "Две третьих.",
            "meaning": "Two thirds.",
            "choices": [
                "3/2",
                "2/4",
                "2/3"
            ],
            "correct": 2,
            "model": "2/3"
        },
        {
            "instruction": "Choose the matching fraction.",
            "prompt": "Одна четвёртая.",
            "audio": "Одна четвёртая.",
            "meaning": "One fourth.",
            "choices": [
                "1/4",
                "4/1",
                "1/5"
            ],
            "correct": 0,
            "model": "1/4"
        },
        {
            "instruction": "Choose the matching fraction.",
            "prompt": "Три четвёртых.",
            "audio": "Три четвёртых.",
            "meaning": "Three fourths.",
            "choices": [
                "3/5",
                "3/4",
                "4/3"
            ],
            "correct": 1,
            "model": "3/4"
        },
        {
            "instruction": "Choose the matching fraction.",
            "prompt": "Две пятых.",
            "audio": "Две пятых.",
            "meaning": "Two fifths.",
            "choices": [
                "5/2",
                "2/6",
                "2/5"
            ],
            "correct": 2,
            "model": "2/5"
        },
        {
            "instruction": "Choose the matching fraction.",
            "prompt": "Пять шестых.",
            "audio": "Пять шестых.",
            "meaning": "Five sixths.",
            "choices": [
                "5/6",
                "6/5",
                "5/7"
            ],
            "correct": 0,
            "model": "5/6"
        },
        {
            "instruction": "Choose the matching fraction.",
            "prompt": "Три восьмых.",
            "audio": "Три восьмых.",
            "meaning": "Three eighths.",
            "choices": [
                "3/7",
                "3/8",
                "8/3"
            ],
            "correct": 1,
            "model": "3/8"
        },
        {
            "instruction": "Choose the matching fraction.",
            "prompt": "Семь десятых.",
            "audio": "Семь десятых.",
            "meaning": "Seven tenths.",
            "choices": [
                "10/7",
                "7/9",
                "7/10"
            ],
            "correct": 2,
            "model": "7/10"
        },
        {
            "instruction": "Choose the matching fraction.",
            "prompt": "Девять сотых.",
            "audio": "Девять сотых.",
            "meaning": "Nine hundredths.",
            "choices": [
                "9/100",
                "9/10",
                "100/9"
            ],
            "correct": 0,
            "model": "9/100"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Половина от двадцати яблок.",
            "audio": "Половина от двадцати яблок.",
            "meaning": "Half of twenty apples.",
            "choices": [
                "двадцать",
                "десять",
                "пять"
            ],
            "correct": 1,
            "model": "десять"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Четверть от сорока рублей.",
            "audio": "Четверть от сорока рублей.",
            "meaning": "A quarter of forty rubles.",
            "choices": [
                "двадцать рублей",
                "пять рублей",
                "десять рублей"
            ],
            "correct": 2,
            "model": "десять рублей"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Треть от тридцати страниц.",
            "audio": "Треть от тридцати страниц.",
            "meaning": "A third of thirty pages.",
            "choices": [
                "десять",
                "двадцать",
                "три"
            ],
            "correct": 0,
            "model": "десять"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Две третьих от двенадцати литров.",
            "audio": "Две третьих от двенадцати литров.",
            "meaning": "Two thirds of twelve liters.",
            "choices": [
                "шесть",
                "восемь",
                "четыре"
            ],
            "correct": 1,
            "model": "восемь"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Три четвёртых от двадцати билетов.",
            "audio": "Три четвёртых от двадцати билетов.",
            "meaning": "Three quarters of twenty tickets.",
            "choices": [
                "пять",
                "десять",
                "пятнадцать"
            ],
            "correct": 2,
            "model": "пятнадцать"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Мы съели половину пиццы. Какая часть осталась?",
            "audio": "Мы съели половину пиццы. Какая часть осталась?",
            "meaning": "We ate half the pizza. What fraction remains?",
            "choices": [
                "1/2",
                "1/4",
                "3/4"
            ],
            "correct": 0,
            "model": "1/2"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Из десяти заданий выполнено семь. Какая часть выполнена?",
            "audio": "Из десяти заданий выполнено семь. Какая часть выполнена?",
            "meaning": "Seven of ten tasks are completed. What fraction is completed?",
            "choices": [
                "7/100",
                "7/10",
                "3/10"
            ],
            "correct": 1,
            "model": "7/10"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "В бутылке литр воды. Выпили одну четвёртую. Какая часть осталась?",
            "audio": "В бутылке литр воды. Выпили одну четвёртую. Какая часть осталась?",
            "meaning": "A bottle contains a liter of water. One quarter was drunk. What fraction remains?",
            "choices": [
                "1/4",
                "1/2",
                "3/4"
            ],
            "correct": 2,
            "model": "3/4"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Две пятых от пятидесяти деталей.",
            "audio": "Две пятых от пятидесяти деталей.",
            "meaning": "Two fifths of fifty parts.",
            "choices": [
                "двадцать",
                "десять",
                "тридцать"
            ],
            "correct": 0,
            "model": "двадцать"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Из восьмидесяти мест заняты три четвёртых. Сколько мест занято?",
            "audio": "Из восьмидесяти мест заняты три четвёртых. Сколько мест занято?",
            "meaning": "Three quarters of eighty seats are occupied. How many seats are occupied?",
            "choices": [
                "сорок",
                "шестьдесят",
                "двадцать"
            ],
            "correct": 1,
            "model": "шестьдесят"
        }
    ];
    const get = (id) => document.getElementById(id);
    const root = get("reactor-fractions");
    const key = "numbers-reactor-fractions-v1";
    let counts = [0, 0];
    try {
        const stored = JSON.parse(localStorage.getItem(key) || "0");
        counts = Array.isArray(stored) ? [0, 1].map(i => Math.max(0, Math.min(10, Math.floor(Number(stored[i]) || 0)))) : [Math.min(10, Math.max(0, Number(stored) || 0)), Math.min(10, Math.max(0, (Number(stored) || 0) - 10))];
    } catch (error) {
        console.warn("Fractions progress unavailable", error);
    }
    let activeSet = 0;
    let index = Math.min(counts[0], 9);
    let solved = counts[0] === 10;
    let stage = 0;
    const units = ["две", " тре́", "ть", "их"];
    function speak(text, rate = 1) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            get("fra-feedback").textContent = "Russian audio is unavailable. Use Help to continue.";
            return;
        }
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.replace(/\u0301/g, ""));
        utterance.lang = "ru-RU";
        utterance.rate = rate;
        const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(counts));
        } catch (error) {
            console.warn("Fractions progress could not be saved", error);
        }
    }
    function energy() {
        root.querySelectorAll("[data-fra-wheel]").forEach((wheel) => {
            const set = Number(wheel.dataset.fraWheel) - 1;
            wheel.hidden = set !== activeSet;
            wheel.classList.toggle("is-complete", counts[set] === 10);
            wheel.querySelectorAll("[data-fra-cell]").forEach((cell) => {
                cell.classList.toggle("is-lit", Number(cell.dataset.fraCell) <= counts[set]);
            });
        });
        const complete = counts.every(count => count === 10);
        document.querySelector(".reactor-nodule--fractions").classList.toggle("is-energized", complete);
        updateQuantumReactorIllumination();
        document.querySelector(".reactor-fractions").setAttribute("aria-label", complete ? "Fractions — fully energized" : "Fractions");
    }
    function renderVocabulary() {
        const step = index % 10 + 1;
        const panel = root.querySelector(".fra-vocab-scroll");
        let newest = null;
        panel.querySelectorAll("[data-vocab-set]").forEach((entry) => {
            const sameSet = Number(entry.dataset.vocabSet) === activeSet + 1;
            const introduced = Number(entry.dataset.vocabStep);
            const visible = sameSet && introduced <= step;
            entry.hidden = !visible;
            entry.classList.toggle("is-new", visible && introduced === step);
            if (visible && introduced === step && !newest) {
                newest = entry;
            }
        });
        requestAnimationFrame(() => {
            if (newest && panel.clientHeight) {
                panel.scrollTop = newest.offsetTop;
            } else if (panel.clientHeight) {
                panel.scrollTop = panel.scrollHeight;
            }
        });
    }
    function renderMathSupport() {
        const support = get("fra-math-support");
        const button = get("fra-math-help");
        let available = false;
        support.querySelectorAll("[data-math-index]").forEach((entry) => {
            const current = Number(entry.dataset.mathIndex) === index;
            entry.hidden = !current;
            entry.querySelector(".reactor-math-hint").hidden = true;
            available = available || current;
        });
        support.hidden = !available;
        button.setAttribute("aria-expanded", "false");
        button.textContent = ([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].includes(index) ? "Help — Understand It" : "Help — Solve It");
    }
    get("fra-math-help").addEventListener("click", () => {
        const entry = get("fra-math-support").querySelector("[data-math-index]:not([hidden])");
        if (!entry) {
            return;
        }
        const hint = entry.querySelector(".reactor-math-hint");
        hint.hidden = !hint.hidden;
        const button = get("fra-math-help");
        button.setAttribute("aria-expanded", String(!hint.hidden));
        button.textContent = hint.hidden ? ([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].includes(index) ? "Help — Understand It" : "Help — Solve It") : "Close Math Help";
    });
    function render() {
        renderVocabulary();
        const question = questions[index];
        get("fra-title").textContent = `${activeSet === 0 ? "Foundational Understanding" : "Applied Understanding"} · ${index % 10 + 1}/10`;
        get("fra-instruction").textContent = question.instruction;
        get("fra-prompt").textContent = question.prompt;
        get("fra-meaning").textContent = question.meaning + " — " + question.audio;
        get("fra-meaning").hidden = true;
        renderMathSupport();
        get("fra-feedback").textContent = "";
        root.querySelectorAll("[data-fra-choice]").forEach((button) => {
            button.textContent = question.choices[Number(button.dataset.fraChoice)];
            button.disabled = solved;
        });
        root.querySelectorAll("[data-fra-set]").forEach((button) => {
            button.setAttribute("aria-pressed", String(Number(button.dataset.fraSet) === activeSet + 1));
        });
        get("fra-reset").textContent = `Restart Set ${activeSet + 1}`;
        get("fra-switch").textContent = `Go to Set ${2 - activeSet}`;
        get("fra-next").hidden = true;
        get("fra-model").hidden = !solved;
        energy();
    }
    function selectSet(set) {
        activeSet = set;
        index = set * 10 + Math.min(counts[set], 9);
        solved = counts[set] === 10;
        get("fra-guide").hidden = true;
        get("fra-exercises").hidden = false;
        render();
    }
    root.querySelectorAll("[data-fra-set]").forEach((button) => {
        button.addEventListener("click", () => selectSet(Number(button.dataset.fraSet) - 1));
    });
    get("fra-switch").addEventListener("click", () => selectSet(1 - activeSet));
    root.querySelectorAll("[data-fra-choice]").forEach((button) => {
        button.addEventListener("click", () => {
            if (solved) {
                return;
            }
            if (Number(button.dataset.fraChoice) !== questions[index].correct) {
                get("fra-feedback").textContent = "Попробуйте ещё раз.";
                return;
            }
            solved = true;
            counts[activeSet] = index % 10 + 1;
            save();
            energy();
            root.querySelectorAll("[data-fra-choice]").forEach((choice) => {
                choice.disabled = true;
            });
            get("fra-model").hidden = false;
            get("fra-feedback").textContent = "Верно!";
            get("fra-next").hidden = counts[activeSet] === 10;
            get("fra-next").textContent = "Next exercise →";
            speak(questions[index].model);
        });
    });
    get("fra-next").addEventListener("click", () => selectSet(activeSet));
    get("fra-reset").addEventListener("click", () => {
        if (!window.confirm(`Restart Set ${activeSet + 1}?`)) {
            return;
        }
        counts[activeSet] = 0;
        save();
        selectSet(activeSet);
    });
    get("fra-listen").addEventListener("click", () => speak(questions[index].audio));
    get("fra-slow").addEventListener("click", () => speak(questions[index].audio, 0.55));
    get("fra-model").addEventListener("click", () => speak(questions[index].model));
    get("fra-help").addEventListener("click", () => {
        get("fra-meaning").hidden = !get("fra-meaning").hidden;
    });
    root.querySelectorAll("[data-fra-say]").forEach((button) => {
        button.addEventListener("click", () => speak(button.dataset.fraSay));
    });
    function chain() {
        return units.slice(3 - stage).join("").trim();
    }
    function guide(audio = true) {
        get("fra-stage").textContent = `Stage ${stage + 1} of 4`;
        get("fra-full-word").querySelectorAll("span").forEach((span, i) => {
            span.classList.toggle("active-unit", i >= 3 - stage);
        });
        get("fra-guide").querySelectorAll(".zero-units span").forEach((span, i) => {
            span.textContent = i >= 3 - stage ? units[i] : "··";
            span.classList.toggle("new-unit", i >= 3 - stage);
        });
        get("fra-prev").disabled = stage === 0;
        get("fra-add").disabled = stage === 3;
        if (audio) {
            speak(chain());
        }
    }
    get("fra-guide-open").addEventListener("click", () => {
        get("fra-exercises").hidden = true;
        get("fra-guide").hidden = false;
        stage = 0;
        guide();
    });
    get("fra-guide-back").addEventListener("click", () => {
        window.speechSynthesis?.cancel();
        get("fra-guide").hidden = true;
        get("fra-exercises").hidden = false;
    });
    get("fra-prev").addEventListener("click", () => {
        stage = Math.max(0, stage - 1);
        guide();
    });
    get("fra-add").addEventListener("click", () => {
        stage = Math.min(3, stage + 1);
        guide();
    });
    root.querySelectorAll("[data-fra-rate]").forEach((button) => {
        button.addEventListener("click", () => speak(chain(), Number(button.dataset.fraRate)));
    });
    root.querySelector(".reactor-return").addEventListener("click", () => window.speechSynthesis?.cancel());
    render();
})();


// Percentages — persistent two-stage energy activation.
(() => {
    const questions = [
        {
            "instruction": "Choose the matching percentage.",
            "prompt": "Один процент.",
            "audio": "Один процент.",
            "meaning": "One percent.",
            "choices": [
                "1%",
                "10%",
                "11%"
            ],
            "correct": 0,
            "model": "1%"
        },
        {
            "instruction": "Choose the matching percentage.",
            "prompt": "Два процента.",
            "audio": "Два процента.",
            "meaning": "Two percent.",
            "choices": [
                "20%",
                "2%",
                "12%"
            ],
            "correct": 1,
            "model": "2%"
        },
        {
            "instruction": "Choose the matching percentage.",
            "prompt": "Пять процентов.",
            "audio": "Пять процентов.",
            "meaning": "Five percent.",
            "choices": [
                "15%",
                "50%",
                "5%"
            ],
            "correct": 2,
            "model": "5%"
        },
        {
            "instruction": "Choose the matching percentage.",
            "prompt": "Одиннадцать процентов.",
            "audio": "Одиннадцать процентов.",
            "meaning": "Eleven percent.",
            "choices": [
                "11%",
                "1%",
                "21%"
            ],
            "correct": 0,
            "model": "11%"
        },
        {
            "instruction": "Choose the matching percentage.",
            "prompt": "Двадцать один процент.",
            "audio": "Двадцать один процент.",
            "meaning": "Twenty-one percent.",
            "choices": [
                "20%",
                "21%",
                "12%"
            ],
            "correct": 1,
            "model": "21%"
        },
        {
            "instruction": "Choose the matching percentage.",
            "prompt": "Двадцать четыре процента.",
            "audio": "Двадцать четыре процента.",
            "meaning": "Twenty-four percent.",
            "choices": [
                "42%",
                "14%",
                "24%"
            ],
            "correct": 2,
            "model": "24%"
        },
        {
            "instruction": "Choose the matching percentage.",
            "prompt": "Пятьдесят процентов.",
            "audio": "Пятьдесят процентов.",
            "meaning": "Fifty percent.",
            "choices": [
                "50%",
                "15%",
                "5%"
            ],
            "correct": 0,
            "model": "50%"
        },
        {
            "instruction": "Choose the matching percentage.",
            "prompt": "Семьдесят пять процентов.",
            "audio": "Семьдесят пять процентов.",
            "meaning": "Seventy-five percent.",
            "choices": [
                "70%",
                "75%",
                "57%"
            ],
            "correct": 1,
            "model": "75%"
        },
        {
            "instruction": "Choose the matching percentage.",
            "prompt": "Девяносто процентов.",
            "audio": "Девяносто процентов.",
            "meaning": "Ninety percent.",
            "choices": [
                "19%",
                "9%",
                "90%"
            ],
            "correct": 2,
            "model": "90%"
        },
        {
            "instruction": "Choose the matching percentage.",
            "prompt": "Сто процентов.",
            "audio": "Сто процентов.",
            "meaning": "One hundred percent.",
            "choices": [
                "100%",
                "10%",
                "1%"
            ],
            "correct": 0,
            "model": "100%"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Десять процентов от двухсот рублей.",
            "audio": "Десять процентов от двухсот рублей.",
            "meaning": "Ten percent of 200 rubles.",
            "choices": [
                "сто рублей",
                "двадцать рублей",
                "десять рублей"
            ],
            "correct": 1,
            "model": "двадцать рублей"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Половина — это сколько процентов?",
            "audio": "Половина — это сколько процентов?",
            "meaning": "Half is what percentage?",
            "choices": [
                "25%",
                "10%",
                "50%"
            ],
            "correct": 2,
            "model": "50%"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Четверть — это сколько процентов?",
            "audio": "Четверть — это сколько процентов?",
            "meaning": "A quarter is what percentage?",
            "choices": [
                "25%",
                "50%",
                "75%"
            ],
            "correct": 0,
            "model": "25%"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Цена сто рублей. Скидка двадцать процентов. Какова новая цена?",
            "audio": "Цена сто рублей. Скидка двадцать процентов. Какова новая цена?",
            "meaning": "Price is 100 rubles. Discount is 20%. What is the new price?",
            "choices": [
                "сто двадцать рублей",
                "восемьдесят рублей",
                "двадцать рублей"
            ],
            "correct": 1,
            "model": "восемьдесят рублей"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Цена двести рублей. Она выросла на десять процентов.",
            "audio": "Цена двести рублей. Она выросла на десять процентов.",
            "meaning": "Price is 200 rubles. It increased by 10%.",
            "choices": [
                "сто восемьдесят рублей",
                "двести десять рублей",
                "двести двадцать рублей"
            ],
            "correct": 2,
            "model": "двести двадцать рублей"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Из ста учеников восемьдесят сдали экзамен. Какой процент сдал экзамен?",
            "audio": "Из ста учеников восемьдесят сдали экзамен. Какой процент сдал экзамен?",
            "meaning": "Eighty out of 100 students passed the exam. What percentage passed?",
            "choices": [
                "80%",
                "20%",
                "8%"
            ],
            "correct": 0,
            "model": "80%"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Батарея заряжена на семьдесят процентов. Сколько процентов не хватает до ста?",
            "audio": "Батарея заряжена на семьдесят процентов. Сколько процентов не хватает до ста?",
            "meaning": "Battery is charged to 70%. How many percentage points remain to 100%?",
            "choices": [
                "20%",
                "30%",
                "70%"
            ],
            "correct": 1,
            "model": "30%"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "В магазине скидка пятьдесят процентов на товар за шестьсот рублей. Сколько стоит товар со скидкой?",
            "audio": "В магазине скидка пятьдесят процентов на товар за шестьсот рублей. Сколько стоит товар со скидкой?",
            "meaning": "A shop offers 50% off an item priced at 600 rubles. What is the sale price?",
            "choices": [
                "пятьсот рублей",
                "сто рублей",
                "триста рублей"
            ],
            "correct": 2,
            "model": "триста рублей"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Двадцать пять процентов от восьмидесяти мест свободны. Сколько свободных мест?",
            "audio": "Двадцать пять процентов от восьмидесяти мест свободны. Сколько свободных мест?",
            "meaning": "25% of 80 seats are free. How many free seats?",
            "choices": [
                "двадцать",
                "сорок",
                "шестьдесят"
            ],
            "correct": 0,
            "model": "двадцать"
        },
        {
            "instruction": "Interpret the Russian and choose the correct answer.",
            "prompt": "Из четырёхсот деталей пять процентов бракованные. Сколько бракованных деталей?",
            "audio": "Из четырёхсот деталей пять процентов бракованные. Сколько бракованных деталей?",
            "meaning": "Five percent of 400 parts are defective. How many defective parts?",
            "choices": [
                "пять",
                "двадцать",
                "сорок"
            ],
            "correct": 1,
            "model": "двадцать"
        }
    ];
    const get = (id) => document.getElementById(id);
    const root = get("reactor-percentages");
    const key = "numbers-reactor-percentages-v1";
    let counts = [0, 0];
    try {
        const stored = JSON.parse(localStorage.getItem(key) || "0");
        counts = Array.isArray(stored) ? [0, 1].map(i => Math.max(0, Math.min(10, Math.floor(Number(stored[i]) || 0)))) : [Math.min(10, Math.max(0, Number(stored) || 0)), Math.min(10, Math.max(0, (Number(stored) || 0) - 10))];
    } catch (error) {
        console.warn("Percentages progress unavailable", error);
    }
    let activeSet = 0;
    let index = Math.min(counts[0], 9);
    let solved = counts[0] === 10;
    let stage = 0;
    const units = ["про", "це́н", "т", "ов"];
    function speak(text, rate = 1) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            get("pct-feedback").textContent = "Russian audio is unavailable. Use Help to continue.";
            return;
        }
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.replace(/\u0301/g, ""));
        utterance.lang = "ru-RU";
        utterance.rate = rate;
        const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(counts));
        } catch (error) {
            console.warn("Percentages progress could not be saved", error);
        }
    }
    function energy() {
        root.querySelectorAll("[data-pct-wheel]").forEach((wheel) => {
            const set = Number(wheel.dataset.pctWheel) - 1;
            wheel.hidden = set !== activeSet;
            wheel.classList.toggle("is-complete", counts[set] === 10);
            wheel.querySelectorAll("[data-pct-cell]").forEach((cell) => {
                cell.classList.toggle("is-lit", Number(cell.dataset.pctCell) <= counts[set]);
            });
        });
        const complete = counts.every(count => count === 10);
        document.querySelector(".reactor-nodule--percent").classList.toggle("is-energized", complete);
        updateQuantumReactorIllumination();
        document.querySelector(".reactor-percent").setAttribute("aria-label", complete ? "Percentages — fully energized" : "Percentages");
    }
    function renderVocabulary() {
        const step = index % 10 + 1;
        const panel = root.querySelector(".pct-vocab-scroll");
        let newest = null;
        panel.querySelectorAll("[data-vocab-set]").forEach((entry) => {
            const sameSet = Number(entry.dataset.vocabSet) === activeSet + 1;
            const introduced = Number(entry.dataset.vocabStep);
            const visible = sameSet && introduced <= step;
            entry.hidden = !visible;
            entry.classList.toggle("is-new", visible && introduced === step);
            if (visible && introduced === step && !newest) {
                newest = entry;
            }
        });
        requestAnimationFrame(() => {
            if (newest && panel.clientHeight) {
                panel.scrollTop = newest.offsetTop;
            } else if (panel.clientHeight) {
                panel.scrollTop = panel.scrollHeight;
            }
        });
    }
    function renderMathSupport() {
        const support = get("pct-math-support");
        const button = get("pct-math-help");
        let available = false;
        support.querySelectorAll("[data-math-index]").forEach((entry) => {
            const current = Number(entry.dataset.mathIndex) === index;
            entry.hidden = !current;
            entry.querySelector(".reactor-math-hint").hidden = true;
            available = available || current;
        });
        support.hidden = !available;
        button.setAttribute("aria-expanded", "false");
        button.textContent = ([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].includes(index) ? "Help — Understand It" : "Help — Solve It");
    }
    get("pct-math-help").addEventListener("click", () => {
        const entry = get("pct-math-support").querySelector("[data-math-index]:not([hidden])");
        if (!entry) {
            return;
        }
        const hint = entry.querySelector(".reactor-math-hint");
        hint.hidden = !hint.hidden;
        const button = get("pct-math-help");
        button.setAttribute("aria-expanded", String(!hint.hidden));
        button.textContent = hint.hidden ? ([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].includes(index) ? "Help — Understand It" : "Help — Solve It") : "Close Math Help";
    });
    function render() {
        renderVocabulary();
        const question = questions[index];
        get("pct-title").textContent = `${activeSet === 0 ? "Foundational Understanding" : "Applied Understanding"} · ${index % 10 + 1}/10`;
        get("pct-instruction").textContent = question.instruction;
        get("pct-prompt").textContent = question.prompt;
        get("pct-meaning").textContent = question.meaning + " — " + question.audio;
        get("pct-meaning").hidden = true;
        renderMathSupport();
        get("pct-feedback").textContent = "";
        root.querySelectorAll("[data-pct-choice]").forEach((button) => {
            button.textContent = question.choices[Number(button.dataset.pctChoice)];
            button.disabled = solved;
        });
        root.querySelectorAll("[data-pct-set]").forEach((button) => {
            button.setAttribute("aria-pressed", String(Number(button.dataset.pctSet) === activeSet + 1));
        });
        get("pct-reset").textContent = `Restart Set ${activeSet + 1}`;
        get("pct-switch").textContent = `Go to Set ${2 - activeSet}`;
        get("pct-next").hidden = true;
        get("pct-model").hidden = !solved;
        energy();
    }
    function selectSet(set) {
        activeSet = set;
        index = set * 10 + Math.min(counts[set], 9);
        solved = counts[set] === 10;
        get("pct-guide").hidden = true;
        get("pct-exercises").hidden = false;
        render();
    }
    root.querySelectorAll("[data-pct-set]").forEach((button) => {
        button.addEventListener("click", () => selectSet(Number(button.dataset.pctSet) - 1));
    });
    get("pct-switch").addEventListener("click", () => selectSet(1 - activeSet));
    root.querySelectorAll("[data-pct-choice]").forEach((button) => {
        button.addEventListener("click", () => {
            if (solved) {
                return;
            }
            if (Number(button.dataset.pctChoice) !== questions[index].correct) {
                get("pct-feedback").textContent = "Попробуйте ещё раз.";
                return;
            }
            solved = true;
            counts[activeSet] = index % 10 + 1;
            save();
            energy();
            root.querySelectorAll("[data-pct-choice]").forEach((choice) => {
                choice.disabled = true;
            });
            get("pct-model").hidden = false;
            get("pct-feedback").textContent = "Верно!";
            get("pct-next").hidden = counts[activeSet] === 10;
            get("pct-next").textContent = "Next exercise →";
            speak(questions[index].model);
        });
    });
    get("pct-next").addEventListener("click", () => selectSet(activeSet));
    get("pct-reset").addEventListener("click", () => {
        if (!window.confirm(`Restart Set ${activeSet + 1}?`)) {
            return;
        }
        counts[activeSet] = 0;
        save();
        selectSet(activeSet);
    });
    get("pct-listen").addEventListener("click", () => speak(questions[index].audio));
    get("pct-slow").addEventListener("click", () => speak(questions[index].audio, 0.55));
    get("pct-model").addEventListener("click", () => speak(questions[index].model));
    get("pct-help").addEventListener("click", () => {
        get("pct-meaning").hidden = !get("pct-meaning").hidden;
    });
    root.querySelectorAll("[data-pct-say]").forEach((button) => {
        button.addEventListener("click", () => speak(button.dataset.pctSay));
    });
    function chain() {
        return units.slice(3 - stage).join("").trim();
    }
    function guide(audio = true) {
        get("pct-stage").textContent = `Stage ${stage + 1} of 4`;
        get("pct-full-word").querySelectorAll("span").forEach((span, i) => {
            span.classList.toggle("active-unit", i >= 3 - stage);
        });
        get("pct-guide").querySelectorAll(".zero-units span").forEach((span, i) => {
            span.textContent = i >= 3 - stage ? units[i] : "··";
            span.classList.toggle("new-unit", i >= 3 - stage);
        });
        get("pct-prev").disabled = stage === 0;
        get("pct-add").disabled = stage === 3;
        if (audio) {
            speak(chain());
        }
    }
    get("pct-guide-open").addEventListener("click", () => {
        get("pct-exercises").hidden = true;
        get("pct-guide").hidden = false;
        stage = 0;
        guide();
    });
    get("pct-guide-back").addEventListener("click", () => {
        window.speechSynthesis?.cancel();
        get("pct-guide").hidden = true;
        get("pct-exercises").hidden = false;
    });
    get("pct-prev").addEventListener("click", () => {
        stage = Math.max(0, stage - 1);
        guide();
    });
    get("pct-add").addEventListener("click", () => {
        stage = Math.min(3, stage + 1);
        guide();
    });
    root.querySelectorAll("[data-pct-rate]").forEach((button) => {
        button.addEventListener("click", () => speak(chain(), Number(button.dataset.pctRate)));
    });
    root.querySelector(".reactor-return").addEventListener("click", () => window.speechSynthesis?.cancel());
    render();
})();

// Also synchronize after all four operator initializers and on class changes.
(() => {
    const scene = document.getElementById("reactor-landing");
    const observer = new MutationObserver(updateQuantumReactorIllumination);
    scene.querySelectorAll(".reactor-nodule").forEach((nodule) => {
        observer.observe(nodule, { attributes: true, attributeFilter: ["class"] });
    });
    updateQuantumReactorIllumination();
})();


// SERVER RACK — navigation, independent tab state and temporary completion tests.
(() => {
    const key = "numbers-server-rack-progress-v1";
    let progress = {};
    try {
        progress = JSON.parse(localStorage.getItem(key) || "{}") || {};
    } catch (error) {
        progress = {};
    }
    function show(id) {
        const destination = document.getElementById(id);
        if (!destination) {
            return;
        }
        window.speechSynthesis?.cancel();
        numbersDoorLandings.forEach((landing) => {
            landing.hidden = landing !== destination;
        });
        destination.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    document.getElementById("server-room-open").addEventListener("click", () => {
        show("server-room-landing");
    });
    document.querySelectorAll("[data-sr-target]").forEach((button) => {
        button.addEventListener("click", () => show(button.dataset.srTarget));
    });
    document.querySelectorAll(".sr-workspace:not(#server-verification)").forEach((workspace) => {
        const tabs = Array.from(workspace.querySelectorAll("[data-sr-tab]"));
        const panels = workspace.querySelectorAll("[data-sr-panel]");
        const checks = Array.from(workspace.querySelectorAll("[data-sr-complete]"));
        const lights = workspace.querySelectorAll(".sr-light");
        function selectTab(number) {
            tabs.forEach((tab) => {
                tab.setAttribute("aria-selected", String(tab.dataset.srTab === number));
            });
            panels.forEach((panel) => {
                panel.hidden = panel.dataset.srPanel !== number;
            });
        }
        function updateLights() {
            const count = checks.filter((check) => check.checked).length;
            lights.forEach((light, index) => {
                light.classList.toggle("is-lit", index < count * 2 || count === 3);
            });
            workspace.querySelector(".sr-rack").classList.toggle("is-complete", count === 3);
        }
        tabs.forEach((tab) => {
            tab.addEventListener("click", () => selectTab(tab.dataset.srTab));
        });
        checks.forEach((check) => {
            const id = `${workspace.id}-${check.dataset.srComplete}`;
            check.checked = progress[id] === true;
            check.addEventListener("change", () => {
                progress[id] = check.checked;
                try {
                    localStorage.setItem(key, JSON.stringify(progress));
                } catch (error) {
                    console.warn("Server Rack progress could not be saved.", error);
                }
                updateLights();
            });
        });
        updateLights();
    });
})();

// Data Verification — all interactive elements are authored in HTML.
(() => {
    const root = document.getElementById("server-verification");
    const key = "numbers-data-verification-v1";
    const views = [...root.querySelectorAll("[data-dv-view]")];
    const bank = [...root.querySelectorAll("[data-dv-vocab]")];
    let state = { words: [], solved: [[], [], []] };
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (saved && Array.isArray(saved.words) && Array.isArray(saved.solved)) {
            state = saved;
        }
    } catch (error) {
        console.warn("Data Verification progress unavailable.", error);
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(state));
        } catch (error) {
            console.warn("Data Verification progress could not be saved.", error);
        }
    }
    function discover(text) {
        const normalized = text.toLowerCase();
        const tokens = normalized.split(/[^а-яё]+/u);
        bank.forEach((item) => {
            const word = item.dataset.dvVocab;
            if ((tokens.includes(word) || (word === "не равно" && normalized.includes(word))) && !state.words.includes(word)) {
                state.words.push(word);
                item.hidden = false;
                item.classList.add("dv-new");
            }
        });
        save();
    }
    bank.forEach((item) => {
        item.hidden = !state.words.includes(item.dataset.dvVocab);
    });
    function speak(text, slow = false) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            return;
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "ru-RU";
        utterance.rate = slow ? 0.55 : 0.85;
        const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
    }
    const totals = [6, 6, 12];
    function lights() {
        const done = totals.map((total, index) => state.solved[index].length === total);
        root.querySelectorAll(".sr-light").forEach((light, index) => {
            light.classList.toggle("is-lit", done[index < 4 ? 0 : 1]);
        });
        root.classList.toggle("dv-all-complete", done.every(Boolean));
        root.querySelector(".dv-complete").hidden = !done.every(Boolean) || views[0].hidden;
        root.querySelectorAll("[data-dv-tab]").forEach((tab, index) => {
            tab.classList.toggle("dv-tab-done", done[index]);
        });
    }
    const rounds = views.slice(1).map((view, index) => {
        const questions = [...view.querySelectorAll(".dv-question")];
        if (index === 2) {
            for (let i = questions.length - 1; i > 0; i -= 1) {
                const other = Math.floor(Math.random() * (i + 1));
                [questions[i], questions[other]] = [questions[other], questions[i]];
            }
        }
        return questions;
    });
    function render(index) {
        const view = views[index + 1];
        const solved = state.solved[index];
        const question = rounds[index].find((item) => !solved.includes(item.dataset.dvQuestion));
        rounds[index].forEach((item) => {
            item.hidden = item !== question;
            item.querySelectorAll("[data-dv-answer]").forEach((button) => {
                button.disabled = false;
                button.classList.remove("dv-correct");
            });
            item.querySelector(".dv-feedback").textContent = "";
        });
        view.querySelector(".dv-next").hidden = true;
        view.querySelector(".dv-count").textContent = `${solved.length} of ${totals[index]} completed`;
        view.querySelector(".dv-finished").hidden = Boolean(question);
        if (question && index !== 2) {
            discover(question.dataset.dvModel);
        }
        lights();
    }
    function show(number) {
        window.speechSynthesis?.cancel();
        views.forEach((view) => {
            view.hidden = Number(view.dataset.dvView) !== number;
        });
        root.querySelector(".dv-back").hidden = number === 0;
        root.querySelector("[data-sr-target]").hidden = number !== 0;
        root.querySelectorAll("[data-dv-tab]").forEach((tab) => {
            tab.setAttribute("aria-selected", String(Number(tab.dataset.dvTab) === number));
        });
        lights();
        if (number) {
            render(number - 1);
        } else {
            root.querySelectorAll(".dv-row").forEach((row) => discover(row.dataset.dvWords));
        }
    }
    root.querySelectorAll("[data-dv-tab]").forEach((tab) => {
        tab.addEventListener("click", () => show(Number(tab.dataset.dvTab)));
    });
    root.querySelector(".dv-back").addEventListener("click", () => show(0));
    document.querySelectorAll('[data-sr-target="server-verification"]').forEach((button) => {
        button.addEventListener("click", () => show(0));
    });
    root.querySelectorAll(".dv-expand").forEach((button) => {
        button.addEventListener("click", () => {
            const panel = document.getElementById(button.getAttribute("aria-controls"));
            const open = panel.hidden;
            root.querySelectorAll(".dv-discovery").forEach((item) => { item.hidden = true; });
            root.querySelectorAll(".dv-expand").forEach((item) => { item.setAttribute("aria-expanded", "false"); });
            panel.hidden = !open;
            button.setAttribute("aria-expanded", String(open));
            if (open) {
                panel.querySelectorAll("[data-dv-say]").forEach((item) => discover(item.dataset.dvSay));
            }
        });
    });
    root.querySelectorAll("[data-dv-say]").forEach((button) => {
        button.addEventListener("click", () => {
            speak(button.dataset.dvSay, button.dataset.dvSlow === "true");
        });
    });
    rounds.forEach((questions, index) => {
        questions.forEach((question) => {
            const choices = [...question.querySelectorAll("[data-dv-answer]")];
            for (let i = choices.length - 1; i > 0; i -= 1) {
                const other = Math.floor(Math.random() * (i + 1));
                [choices[i], choices[other]] = [choices[other], choices[i]];
            }
            choices.forEach((button) => question.querySelector(".dv-choices").appendChild(button));
            choices.forEach((button) => {
                button.addEventListener("click", () => {
                    const feedback = question.querySelector(".dv-feedback");
                    if (button.dataset.dvAnswer !== "true") {
                        feedback.textContent = "Not quite. Try again.";
                        return;
                    }
                    if (!state.solved[index].includes(question.dataset.dvQuestion)) {
                        state.solved[index].push(question.dataset.dvQuestion);
                    }
                    save();
                    choices.forEach((item) => { item.disabled = true; });
                    button.classList.add("dv-correct");
                    feedback.textContent = `Верно! ${question.dataset.dvModel}`;
                    speak(question.dataset.dvModel);
                    views[index + 1].querySelector(".dv-count").textContent = `${state.solved[index].length} of ${totals[index]} completed`;
                    views[index + 1].querySelector(".dv-next").hidden = false;
                    views[index + 1].querySelector(".dv-next").textContent = state.solved[index].length === totals[index] ? "Finish tab" : "Next exercise →";
                    lights();
                });
            });
        });
        views[index + 1].querySelector(".dv-next").addEventListener("click", () => render(index));
        views[index + 1].querySelector(".dv-reset").addEventListener("click", () => {
            if (window.confirm("Restart this tab?")) {
                state.solved[index] = [];
                save();
                render(index);
            }
        });
    });
    lights();
})();


// Door 1 — Podium Chip navigation and placeholder set controls.
(() => {
    const experience = document.getElementById("podium-experience");
    const board = document.getElementById("podium-landing");
    const door = document.getElementById("numbers-door-one-landing");
    const sets = experience.querySelectorAll("[data-podium-set]");
    const chronos = document.getElementById("podium-chronos");
    const chronosSets = chronos.querySelectorAll("[data-chronos-set]");

    function show(destination) {
        [door, board, experience, chronos].forEach((page) => {
            page.hidden = page !== destination;
        });
        destination.scrollIntoView({ block: "start" });
    }

    function selectSet(selected) {
        sets.forEach((button) => {
            button.setAttribute("aria-pressed", String(button === selected));
        });
        const isTeens = experience.dataset.topic === "11th–19th Ordinals";
        const isTens = experience.dataset.topic === "Tens through 100th Ordinals";
        const discovery = isTeens && selected.dataset.podiumSet === "1";
        sets[0].textContent = isTeens ? "Discover the Pattern" : isTens ? "Gold Rule" : "Set 1";
        sets[1].textContent = isTeens ? "Apply the Pattern" : isTens ? "Big Milestone" : "Set 2";
        experience.querySelector(".podium-teens:not(.podium-apply)").hidden = !discovery;
        const placeholder = experience.querySelector(".podium-core-placeholder");
        placeholder.hidden = isTeens || isTens;
        experience.querySelector(".ordinal-engine").hidden = !isTens;
        if (isTens) {
            experience.dispatchEvent(new CustomEvent("ordinal-engine-set", { detail: selected.dataset.podiumSet }));
        }
        experience.querySelector(".podium-apply").hidden = !isTeens || discovery;
        placeholder.textContent = isTeens ? "Apply the Pattern — coming next" : "Core Experience here";
        experience.querySelector(".podium-instructions").textContent = discovery
            ? "Select each number. Compare its cardinal and ordinal forms,\nlisten, and discover the pattern."
            : isTeens ? "Identify hotel floors or listen and recognize ordinals. Complete both challenges." : isTens ? "Explore how Russian counting numbers become ordinals." : "<<Instructions here>>";
    }

    document.querySelectorAll("[data-podium-target]").forEach((button) => {
        button.addEventListener("click", () => {
            show(document.getElementById(button.dataset.podiumTarget));
        });
    });

    board.querySelectorAll("[data-podium-topic]").forEach((button) => {
        button.addEventListener("click", () => {
            if (button.dataset.podiumTopic === "Interactive Circuit Builder") {
                chronosSets[0].click();
                show(chronos);
                return;
            }
            experience.dataset.topic = button.dataset.podiumTopic;
            experience.querySelectorAll("[data-podium-emblem]").forEach((emblem) => {
                emblem.hidden = emblem.dataset.podiumEmblem !== button.dataset.podiumTopic;
            });
            experience.setAttribute("aria-label", button.dataset.podiumTopic);
            selectSet(sets[0]);
            show(experience);
        });
    });

    sets.forEach((button) => {
        button.addEventListener("click", () => {
            selectSet(button);
        });
    });
    chronosSets.forEach((button) => {
        button.addEventListener("click", () => {
            chronosSets.forEach((tab) => {
                const active = tab === button;
                tab.setAttribute("aria-pressed", String(active));
                document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
            });
        });
    });
})();


// The main board activates only when all three independent chips are energized.
function updatePodiumMainEnergy() {
    const board = document.getElementById("podium-landing");
    const fullyEnergized = [
        "is-teens-energized",
        "is-tens-energized",
        "is-circuit-energized"
    ].every((state) => board.classList.contains(state));

    board.classList.toggle("is-fully-energized", fullyEnergized);
    board.querySelector(".podium-main-animation-layer").hidden = !fullyEnergized;
}

// Persist the first chip's exercise progress across browser reloads.
function readPodiumTeenProgress(section) {
    try {
        return JSON.parse(localStorage.getItem(`podium-teen-${section}-v1`) || "null");
    } catch (error) {
        return null;
    }
}

function savePodiumTeenProgress(section, progress) {
    try {
        localStorage.setItem(`podium-teen-${section}-v1`, JSON.stringify(progress));
    } catch (error) {
        console.warn("Podium progress could not be saved.", error);
    }
}

// Podium 11–19: completion is retained during navigation and replay.
const podiumTeenEnergy = {
    discover: false,
    apply: false
};

function updatePodiumTeenEnergy() {
    const experience = document.getElementById("podium-experience");
    const board = document.getElementById("podium-landing");
    experience.querySelector(".podium-teen-coil").hidden = !podiumTeenEnergy.discover;
    experience.querySelector(".podium-teen-fan").hidden = !podiumTeenEnergy.apply;
    board.classList.toggle("is-teens-energized", podiumTeenEnergy.discover && podiumTeenEnergy.apply);
    updatePodiumMainEnergy();
}

// Podium Tens: independent activity completion drives the existing GIF assets.
const podiumTensEnergy = {
    gold: false,
    big: false
};

function updatePodiumTensEnergy(activity, complete) {
    podiumTensEnergy[activity] = complete;
    const experience = document.getElementById("podium-experience");
    const board = document.getElementById("podium-landing");
    experience.querySelector(".podium-tens-coil").hidden = !podiumTensEnergy.gold;
    experience.querySelector(".podium-tens-fan").hidden = !podiumTensEnergy.big;
    board.classList.toggle("is-tens-energized", podiumTensEnergy.gold && podiumTensEnergy.big);
    updatePodiumMainEnergy();
}

// Podium Chip — 11th–19th guided discovery. All controls are authored in HTML.
(() => {
    const panel = document.querySelector(".podium-teens:not(.podium-apply)");
    const words = [
        "оди́ннадцать",
        "двена́дцать",
        "трина́дцать",
        "четы́рнадцать",
        "пятна́дцать",
        "шестна́дцать",
        "семна́дцать",
        "восемна́дцать",
        "девятна́дцать"
];
    const saved = readPodiumTeenProgress("discover");
    const visited = new Set(saved?.visited || []);
    let index = 0;
    const status = panel.querySelector("[data-teen-status]");

    function speak(word, rate = 0.85) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            status.textContent = "Russian speech is unavailable in this browser.";
            return;
        }
        const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (!voice) {
            status.textContent = "A Russian speech voice is required for audio.";
            return;
        }
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(word.replace(/\u0301/g, ""));
        utterance.lang = "ru-RU";
        utterance.voice = voice;
        utterance.rate = rate;
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }

    function select(number, record = true) {
        index = number;
        const stem = words[index].slice(0, -1);
        panel.querySelectorAll("[data-teen-stem]").forEach((element) => {
            element.textContent = stem;
        });
        panel.querySelector("[data-teen-cardinal-number]").textContent = index + 11;
        panel.querySelector("[data-teen-rank]").textContent = `${index + 11}th`;
        guideStage = 0;
        renderGuide();
        panel.querySelectorAll("[data-teen-index]").forEach((button) => {
            button.setAttribute("aria-pressed", String(Number(button.dataset.teenIndex) === index));
        });
        if (record) {
            visited.add(index);
            saveDiscovery();
        }
        status.textContent = visited.size === 9 ? "All nine patterns explored!" : `${visited.size} of 9 patterns explored.`;
    }

    panel.querySelectorAll("[data-teen-index]").forEach((button) => {
        button.addEventListener("click", () => select(Number(button.dataset.teenIndex)));
    });
    panel.querySelectorAll("[data-teen-audio]").forEach((button) => {
        button.addEventListener("click", () => {
            const mode = button.dataset.teenAudio;
            speak(mode === "cardinal" ? words[index] : words[index].slice(0, -1) + "ый", mode === "slow" ? 0.6 : 0.85);
        });
    });
    panel.querySelectorAll("[data-teen-toggle]").forEach((button) => {
        button.addEventListener("click", () => {
            const target = panel.querySelector(`[data-teen-panel="${button.dataset.teenToggle}"]`);
            const open = target.hidden;
            panel.querySelectorAll("[data-teen-panel]").forEach((item) => {
                item.hidden = item !== target || !open;
            });
            panel.querySelectorAll("[data-teen-toggle]").forEach((item) => {
                item.setAttribute("aria-expanded", String(item === button && open));
            });
        });
    });
    const guideUnits = [
        ["о", "ди́н", "на", "дца", "тый"],
        ["две", "на́", "дца", "тый"],
        ["три", "на́", "дца", "тый"],
        ["че", "ты́р", "на", "дца", "тый"],
        ["пят", "на́", "дца", "тый"],
        ["шест", "на́", "дца", "тый"],
        ["сем", "на́", "дца", "тый"],
        ["во", "сем", "на́", "дца", "тый"],
        ["де", "вят", "на́", "дца", "тый"]
    ];
    let guideStage = 0;
    const guide = panel.querySelector('[data-teen-panel="guide"]');
    const guideSlots = Array.from(guide.querySelectorAll(".teen-guide-units span"));
    const previous = guide.querySelector("[data-teen-guide-prev]");
    const next = guide.querySelector("[data-teen-guide-next]");

    function renderGuide() {
        const units = guideUnits[index];
        const split = units.length - guideStage - 1;
        guide.querySelector("[data-teen-guide-stage]").textContent = `Stage ${guideStage + 1} of ${units.length}`;
        guide.querySelector("[data-teen-guide-prefix]").textContent = units.slice(0, split).join("");
        guide.querySelector("[data-teen-guide-suffix]").textContent = units.slice(split).join("");
        guideSlots.forEach((slot, position) => {
            slot.hidden = position >= units.length;
            slot.textContent = position >= split ? units[position] || "" : "··";
            slot.classList.toggle("is-revealed", position >= split);
        });
        previous.disabled = guideStage === 0;
        next.disabled = guideStage === units.length - 1;
    }

    previous.addEventListener("click", () => {
        guideStage = Math.max(0, guideStage - 1);
        renderGuide();
    });
    next.addEventListener("click", () => {
        guideStage = Math.min(guideUnits[index].length - 1, guideStage + 1);
        renderGuide();
    });
    guide.querySelectorAll("[data-teen-guide-rate]").forEach((button) => {
        button.addEventListener("click", () => {
            speak(guideUnits[index].slice(-guideStage - 1).join(""), Number(button.dataset.teenGuideRate));
        });
    });
    guide.querySelector("[data-teen-guide-close]").addEventListener("click", () => {
        guide.hidden = true;
        panel.querySelector('[data-teen-toggle="guide"]').setAttribute("aria-expanded", "false");
    });
    panel.querySelectorAll("[data-teen-say]").forEach((button) => {
        button.addEventListener("click", () => speak(button.dataset.teenSay, 0.7));
    });
    const inspection = panel.querySelector('[data-teen-panel="inspection"]');
    const questions = Array.from(inspection.querySelectorAll('[data-inspection-question]'));
    const inspectionNext = inspection.querySelector('[data-inspection-next]');
    const inspectionFeedback = inspection.querySelector('[data-inspection-feedback]');
    const inspectionProgress = panel.querySelector('[data-inspection-progress]');
    let questionIndex = saved?.questionIndex ?? 0;
    let correctCount = saved?.correctCount ?? 0;

    function saveDiscovery() {
        savePodiumTeenProgress("discover", {
            visited: Array.from(visited),
            index,
            questionIndex,
            correctCount
        });
    }

    function renderInspection() {
        saveDiscovery();
        questions.forEach((question, position) => {
            question.hidden = position !== questionIndex || correctCount === questions.length;
        });
        inspectionProgress.textContent = correctCount === questions.length
            ? "✓ Discover the Pattern complete — 5 / 5. Coil activated!"
            : `Knowledge Check: ${correctCount} / 5`;
        inspectionNext.disabled = correctCount !== questionIndex + 1 || correctCount === questions.length;
        inspectionNext.hidden = correctCount === questions.length;
    }

    questions.forEach((question, position) => {
        question.querySelectorAll('[data-inspection-answer]').forEach((button) => {
            button.addEventListener('click', () => {
                if (position !== questionIndex || correctCount !== questionIndex) {
                    return;
                }
                if (button.dataset.inspectionAnswer !== 'true') {
                    inspectionFeedback.textContent = 'Not quite. Review the pattern and try again.';
                    return;
                }
                correctCount += 1;
                question.querySelectorAll('button').forEach((choice) => {
                    choice.disabled = true;
                });
                inspectionFeedback.textContent = correctCount === questions.length
                    ? 'Excellent! Pattern inspection complete. Coil activated!'
                    : 'Correct! Continue to the next question.';
                podiumTeenEnergy.discover = correctCount === questions.length;
                updatePodiumTeenEnergy();
                renderInspection();
            });
        });
    });
    inspectionNext.addEventListener('click', () => {
        if (correctCount === questionIndex + 1 && correctCount < questions.length) {
            questionIndex += 1;
            inspectionFeedback.textContent = '';
            renderInspection();
        }
    });
    inspection.querySelector('[data-inspection-close]').addEventListener('click', () => {
        inspection.hidden = true;
        panel.querySelector('[data-teen-toggle="inspection"]').setAttribute('aria-expanded', 'false');
    });
    panel.querySelector('[data-teen-reset]').addEventListener('click', () => {
        visited.clear();
        questionIndex = 0;
        correctCount = 0;
        podiumTeenEnergy.discover = false;
        updatePodiumTeenEnergy();
        questions.forEach((question) => {
            question.querySelectorAll('button').forEach((button) => {
                button.disabled = false;
            });
        });
        panel.querySelectorAll('[data-teen-panel]').forEach((item) => {
            item.hidden = true;
        });
        panel.querySelectorAll('[data-teen-toggle]').forEach((button) => {
            button.setAttribute('aria-expanded', 'false');
        });
        inspectionFeedback.textContent = '';
        select(0, false);
        renderInspection();
    });
    podiumTeenEnergy.discover = correctCount === questions.length;
    questions.forEach((question, position) => {
        question.querySelectorAll('button').forEach((button) => {
            button.disabled = position < correctCount;
        });
    });
    select(saved?.index ?? 0, false);
    renderInspection();
    updatePodiumTeenEnergy();
})();

// Podium Chip — independent application; all controls are authored in HTML.
(() => {
    const panel = document.querySelector('.podium-apply');
    const words = ['оди́ннадцать', 'двена́дцать', 'трина́дцать', 'четы́рнадцать', 'пятна́дцать', 'шестна́дцать', 'семна́дцать', 'восемна́дцать', 'девятна́дцать'];
    const find = (selector) => panel.querySelector(selector);
    const all = (selector) => Array.from(panel.querySelectorAll(selector));
    const feedback = find('[data-apply-feedback]');
    const check = find('[data-apply-check]');
    const next = find('[data-apply-next]');
    let mode = 'build';
    let selected = null;
    function newRound() {
        const order = shuffleLessonTwoItems(words.map((word, index) => index));
        const correctPositions = shuffleLessonTwoItems([0, 0, 0, 1, 1, 1, 2, 2, 2]);
        const choices = order.map((index, questionIndex) => {
            const other = (index + 1 + Math.floor(Math.random() * 8)) % 9;
            const distractors = shuffleLessonTwoItems([
                { text: words[index] + ' этажей', correct: false },
                { text: words[other].slice(0, -1) + 'ый этаж', correct: false }
            ]);
            distractors.splice(correctPositions[questionIndex], 0, {
                text: words[index].slice(0, -1) + 'ый этаж',
                correct: true
            });
            return distractors;
        });
        return { order, position: 0, solved: false, choices };
    }
    const rounds = readPodiumTeenProgress("apply") || { build: newRound(), listen: newRound() };
    function render() {
        const round = rounds[mode];
        const finished = round.position === 9;
        const word = words[round.order[round.position]] || '';
        selected = null;
        find('[data-apply-build]').hidden = finished || mode !== 'build';
        find('[data-apply-listen]').hidden = finished || mode !== 'listen';
        find('[data-apply-progress]').textContent = finished ? '9 of 9 completed!' : `Challenge ${round.position + 1} of 9 · Correct: ${round.position + Number(round.solved)}/9`;
        panel.classList.toggle('hotel-active', mode === 'build' && !finished);
        if (mode === 'build' && !finished) {
            find('[data-hotel-floor]').textContent = round.order[round.position] + 11;
            all('[data-apply-choice]').forEach((button, index) => {
                button.textContent = round.choices[round.position][index].text;
            });
        }
        feedback.textContent = finished ? (Object.values(rounds).every(item => item.position === 9) ? 'Excellent! Both challenges complete.' : 'Excellent! Try the other challenge mode.') : round.solved ? 'Correct! Continue to the next challenge.' : '';
        all('[data-apply-choice], [data-apply-rank]').forEach(button => {
            button.disabled = round.solved || finished;
            button.setAttribute('aria-pressed', 'false');
        });
        check.disabled = finished || round.solved;
        next.disabled = finished || !round.solved;
        next.textContent = round.position === 8 ? 'Finish Challenge' : 'Next Challenge →';
        all('[data-apply-mode]').forEach((button) => {
            const item = rounds[button.dataset.applyMode];
            const count = item.position + Number(item.solved);
            button.querySelector('span').textContent = count === 9 ? '✓ 9 / 9 — COMPLETE' : `${count} / 9`;
            button.querySelector('progress').value = count;
            button.classList.toggle('is-complete', count === 9);
        });
        podiumTeenEnergy.apply = Object.values(rounds).every((item) => item.position + Number(item.solved) === 9);
        find('[data-apply-complete]').hidden = !podiumTeenEnergy.apply;
        savePodiumTeenProgress("apply", rounds);
        updatePodiumTeenEnergy();
    }
    all('[data-apply-mode]').forEach(button => {
        button.addEventListener('click', () => {
            mode = button.dataset.applyMode;
            all('[data-apply-mode]').forEach(item => {
                item.setAttribute('aria-pressed', String(item === button));
            });
            render();
        });
    });
    all('[data-apply-choice], [data-apply-rank]').forEach(button => {
        button.addEventListener('click', () => {
            selected = button.dataset.applyChoice || button.dataset.applyRank;
            all('[data-apply-choice], [data-apply-rank]').forEach(item => {
                item.setAttribute('aria-pressed', String(item === button));
            });

        });
    });
    check.addEventListener('click', () => {
        const round = rounds[mode];
        if (round.solved || round.position === 9) {
            return;
        }
        if (!selected) {
            feedback.textContent = 'Select an answer first.';
            return;
        }
        const index = round.order[round.position];
        if (mode === 'build' ? !round.choices[round.position][Number(selected)].correct : selected !== String(index + 11)) {
            feedback.textContent = mode === 'build' ? 'Look at the display. Choose the matching ordinal floor, not a quantity of floors.' : 'Not quite. Try again!';
            return;
        }
        round.solved = true;
        render();
        feedback.textContent = mode === 'build' ? `Верно! ${words[index].slice(0, -1)}ый этаж — floor ${index + 11}. An ordinal identifies a position.` : `Верно! ${words[index].slice(0, -1)}ый — ${index + 11}th.`;
    });
    next.addEventListener('click', () => {
        const round = rounds[mode];
        if (round.solved && round.position < 9) {
            round.position++;
            round.solved = false;
            render();
        }
    });
    find('[data-apply-reset]').addEventListener('click', () => {
        rounds[mode] = newRound();
        render();
    });
    find('[data-hotel-vocab]').addEventListener('click', () => {
        const meaning = find('[data-hotel-meaning]');
        meaning.hidden = !meaning.hidden;
        find('[data-hotel-vocab]').setAttribute('aria-expanded', String(!meaning.hidden));
    });
    all('[data-hotel-rate]').forEach((button) => {
        button.addEventListener('click', () => {
            const round = rounds.build;
            const options = round.choices[round.position];
            if (!options) return;
            if (selected === null && !round.solved) {
                feedback.textContent = 'Select a phrase to hear it.';
                return;
            }
            if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
                feedback.textContent = 'Russian audio is unavailable.';
                return;
            }
            const phrase = round.solved ? options.find(item => item.correct).text : options[Number(selected)].text;
            const voice = speechSynthesis.getVoices().find(item => item.lang.toLowerCase().startsWith('ru'));
            if (!voice) {
                feedback.textContent = 'A Russian speech voice is required.';
                return;
            }
            speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(phrase.replace(/\u0301/g, ''));
            utterance.lang = 'ru-RU';
            utterance.voice = voice;
            utterance.rate = Number(button.dataset.hotelRate);
            nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
        });
    });
    all('[data-apply-rate]').forEach(button => {
        button.addEventListener('click', () => {
            if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
                feedback.textContent = 'Russian audio is unavailable.';
                return;
            }
            const voice = speechSynthesis.getVoices().find(item => item.lang.toLowerCase().startsWith('ru'));
            if (!voice) {
                feedback.textContent = 'A Russian speech voice is required.';
                return;
            }
            const round = rounds.listen;
            const word = words[round.order[round.position]];
            if (!word) {
                return;
            }
            speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance((word.slice(0, -1) + 'ый').replace(/\u0301/g, ''));
            utterance.lang = 'ru-RU';
            utterance.voice = voice;
            utterance.rate = Number(button.dataset.applyRate);
            nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
        });
    });
    render();
})();


// Door 1 — Ordinal Transformation Engine. Controls are authored in HTML.
(() => {
    const rows = [
        [
            10,
            "де́сять",
            "деся́т",
            "ый",
            "Remove final ь; stress moves to я."
        ],
        [
            11,
            "оди́ннадцать",
            "оди́ннадцат",
            "ый",
            "Remove final ь; keep the stress."
        ],
        [
            20,
            "два́дцать",
            "два́дцат",
            "ый",
            "Remove final ь, just like the teens."
        ],
        [
            30,
            "три́дцать",
            "три́дцат",
            "ый",
            "Remove final ь."
        ],
        [
            40,
            "со́рок",
            "сороков",
            "о́й",
            "Special form: add -ов- and stressed -ой."
        ],
        [
            50,
            "пятьдеся́т",
            "пятидеся́т",
            "ый",
            "Change пять to пяти-."
        ],
        [
            60,
            "шестьдеся́т",
            "шестидеся́т",
            "ый",
            "Change шесть to шести-."
        ],
        [
            70,
            "се́мьдесят",
            "семидеся́т",
            "ый",
            "Change семь to семи-; stress moves."
        ],
        [
            80,
            "во́семьдесят",
            "восьмидеся́т",
            "ый",
            "Change восемь to восьми-; stress moves."
        ],
        [
            90,
            "девяно́сто",
            "девяно́ст",
            "ый",
            "Remove final о, not ь."
        ],
        [
            100,
            "сто",
            "со́т",
            "ый",
            "Special stem: сот-."
        ],
        [
            200,
            "две́сти",
            "двухсо́т",
            "ый",
            "Join двух- and -сотый."
        ],
        [
            300,
            "три́ста",
            "трёхсо́т",
            "ый",
            "Join трёх- and -сотый."
        ],
        [
            400,
            "четы́реста",
            "четырёхсо́т",
            "ый",
            "Join четырёх- and -сотый."
        ],
        [
            500,
            "пятьсо́т",
            "пятисо́т",
            "ый",
            "Join пяти- and -сотый."
        ],
        [
            600,
            "шестьсо́т",
            "шестисо́т",
            "ый",
            "Join шести- and -сотый."
        ],
        [
            700,
            "семьсо́т",
            "семисо́т",
            "ый",
            "Join семи- and -сотый."
        ],
        [
            800,
            "восемьсо́т",
            "восьмисо́т",
            "ый",
            "Join восьми- and -сотый."
        ],
        [
            900,
            "девятьсо́т",
            "девятисо́т",
            "ый",
            "Join девяти- and -сотый."
        ],
        [
            1000,
            "ты́сяча",
            "ты́сяч",
            "ный",
            "Special form: тысяч- + -ный."
        ]
    ];
    const page = document.getElementById("podium-experience");
    const panel = page.querySelector(".ordinal-engine");
    const find = (selector) => panel.querySelector(selector);
    const buttons = Array.from(panel.querySelectorAll("[data-engine-number]"));
    let row = rows[0];
    let stage = 0;

    const rhythms = {
        10: "де|ся́|тый",
        11: "о|ди́н|на|дца|тый",
        20: "два́|дца|тый",
        30: "три́|дца|тый",
        40: "со|ро|ко|во́й",
        50: "пя|ти|де|ся́|тый",
        60: "ше|сти|де|ся́|тый",
        70: "се|ми|де|ся́|тый",
        80: "вось|ми|де|ся́|тый",
        90: "де|вя|но́|стый",
        100: "со́|тый",
        200: "двух|со́|тый",
        300: "трёх|со́|тый",
        400: "че|ты|рёх|со́|тый",
        500: "пя|ти|со́|тый",
        600: "ше|сти|со́|тый",
        700: "се|ми|со́|тый",
        800: "вось|ми|со́|тый",
        900: "де|вя|ти|со́|тый",
        1000: "ты́|сяч|ный"
    };
    let activeSpeech = null;

    function stopEngineSpeech() {
        if (activeSpeech && window.speechSynthesis) {
            activeSpeech = null;
            window.speechSynthesis.cancel();
        }
        panel.querySelectorAll(".is-speaking").forEach((cell) => {
            cell.classList.remove("is-speaking");
        });
    }

    function speakEngineWord(ordinal, rate) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            find("[data-engine-note]").textContent = "Speech playback is unavailable.";
            return;
        }
        stopEngineSpeech();
        const word = ordinal ? row[2] + row[3] : row[1];
        const cell = find(ordinal ? "[data-engine-output]" : "[data-engine-cardinal]");
        const speech = new SpeechSynthesisUtterance(word.replace(/\u0301/g, ""));
        speech.lang = "ru-RU";
        speech.rate = rate;
        const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            speech.voice = voice;
        }
        speechSynthesis.cancel();
        activeSpeech = speech;
        speech.onstart = () => {
            if (activeSpeech === speech) {
                cell.classList.add("is-speaking");
            }
        };
        function finish() {
            if (activeSpeech === speech) {
                cell.classList.remove("is-speaking");
                activeSpeech = null;
            }
        }
        speech.onend = finish;
        speech.onerror = finish;
        nfCaptureModel(speech);
        speechSynthesis.speak(speech);
    }

    function render() {
        stopEngineSpeech();
        const syllables = rhythms[row[0]].split("|");
        panel.querySelectorAll("[data-engine-beat]").forEach((beat, index) => {
            const syllable = syllables[index] || "";
            const stressed = syllable.includes("\u0301");
            beat.hidden = stage !== 2 || !syllable;
            beat.classList.toggle("is-stressed", stressed);
            beat.querySelector("[data-beat-text]").textContent = syllable;
            beat.querySelector("[data-beat-label]").textContent = stressed ? "TAP!" : "";
        });
        find("[data-engine-output]").disabled = stage !== 2;
        buttons.forEach((button) => {
            button.setAttribute("aria-pressed", String(Number(button.dataset.engineNumber) === row[0]));
        });
        find("[data-engine-input]").textContent = row[1];
        find("[data-engine-stem]").textContent = stage >= 1 ? row[2] : "?";
        find("[data-engine-result]").textContent = stage === 2 ? row[2] : "?";
        find("[data-engine-ending]").textContent = stage === 2 ? row[3] : "";
        find("[data-engine-note]").textContent = stage ? row[4] : "Select a number, then activate the processor.";
        find("[data-engine-step]").textContent = ["Activate Stem Processor", "Attach Ordinal Ending", "Transformation Complete"][stage];
        find("[data-engine-step]").disabled = stage === 2;
        find("[data-engine-processor]").classList.toggle("is-powered", stage >= 1);
        find("[data-engine-output]").classList.toggle("is-powered", stage === 2);
    }

    page.addEventListener("ordinal-engine-set", (event) => {
        const big = event.detail === "2";
        buttons.forEach((button) => {
            button.hidden = (Number(button.dataset.engineNumber) >= 200) !== big;
        });
        find("[data-engine-intro]").textContent = big
            ? "Build round hundreds with -сотый. Discover the special form for 1,000th."
            : "Recall the teens: remove final ь and add -ый. Explore how the tens follow or modify this pattern.";
        row = rows.find((item) => item[0] === (big ? 200 : 10));
        stage = 0;
        render();
    });
    buttons.forEach((button) => {
        button.addEventListener("click", () => {
            row = rows.find((item) => item[0] === Number(button.dataset.engineNumber));
            stage = 0;
            render();
        });
    });
    find("[data-engine-step]").addEventListener("click", () => {
        stage = Math.min(2, stage + 1);
        render();
        if (stage === 2) {
            speakEngineWord(true, 1);
        }
    });
    find("[data-engine-reset]").addEventListener("click", () => {
        stage = 0;
        render();
    });
    find("[data-engine-cardinal]").addEventListener("click", () => {
        speakEngineWord(false, 1);
    });
    find("[data-engine-output]").addEventListener("click", () => {
        if (stage === 2) {
            speakEngineWord(true, 1);
        }
    });
    panel.querySelectorAll("[data-engine-rate]").forEach((button) => {
        button.addEventListener("click", () => {
            speakEngineWord(stage === 2, Number(button.dataset.engineRate));
        });
    });
    // Golden Rule practice — fixed HTML controls, independent saved progress.
    const gold = panel.querySelector("[data-gold-practice]");
    const g = (selector) => gold.querySelector(selector);
    const stemButtons = [...gold.querySelectorAll("[data-gold-stem]")];
    const endingButtons = [...gold.querySelectorAll("[data-gold-ending]")];
    const goldRows = rows.slice(0, 11);
    const goldKey = "numbers-golden-rule-v1";
    const plain = (word) => word.replace(/\u0301/g, "");
    const distractors = {
        10: ["десять", "деся"],
        11: ["одиннадцать", "одиннадца"],
        20: ["двадцать", "двадца"],
        30: ["тридцать", "тридца"],
        40: ["сорок", "сорока"],
        50: ["пятьдесят", "пятдесят"],
        60: ["шестьдесят", "шестдесят"],
        70: ["семьдесят", "семдесят"],
        80: ["восемьдесят", "восьмьдесят"],
        90: ["девяносто", "девянос"],
        100: ["сто", "ст"]
    };
    const explanations = {
        10: "Remove the final soft sign (ь), add -ый, and move the stress from де́ to ся́.",
        11: "Remove final ь and add -ый. The stress stays on ди́.",
        20: "Remove final ь and add -ый. The stress stays on два́.",
        30: "Remove final ь and add -ый. The stress stays on три́.",
        40: "Rule breaker! Russian uses the special stem сороков- and the stressed ending -ой. Learn this form as a unit: сороково́й.",
        50: "The 50–80 family changes its first component: пять becomes пяти-. Keep -десят- and add -ый.",
        60: "The 50–80 family changes шесть to шести-. Keep -десят- and add -ый.",
        70: "The 50–80 family changes семь to семи-. Add -ый; stress moves to ся́.",
        80: "The 50–80 family changes восемь to восьми-. Add -ый; stress moves to ся́.",
        90: "Rule breaker! Девяносто ends in -о, not ь. Drop -о and add -ый. Stress stays on но́.",
        100: "Rule breaker! Сто uses the special ordinal stem сот-. Add -ый to form со́тый. Memorize this special stem."
    };
    function shuffleGold(values) {
        const copy = [...values];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const k = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[k]] = [copy[k], copy[i]];
        }
        return copy;
    }
    let done = new Set();
    try {
        const saved = JSON.parse(localStorage.getItem(goldKey) || "[]");
        done = new Set(saved.filter((n) => goldRows.some((r) => r[0] === n)));
    } catch (error) {
        done = new Set();
    }
    let order = shuffleGold(goldRows);
    let current = null;
    let selectedStem = "";
    let selectedEnding = "";
    let solved = false;
    function saveGold() {
        try {
            localStorage.setItem(goldKey, JSON.stringify([...done]));
        } catch (error) {
            console.warn("Golden Rule progress could not be saved.", error);
        }
    }
    function progressGold() {
        updatePodiumTensEnergy("gold", done.size === 11);
        g("[data-gold-progress]").textContent = `${done.size} of 11 completed`;
        gold.querySelectorAll("[data-gold-light]").forEach((light, i) => {
            light.classList.toggle("is-lit", i < done.size);
            light.textContent = i < done.size ? "✓" : i + 1;
        });
        g("[data-gold-mastered]").hidden = done.size !== 11;
    }
    function speakGold(word, rate) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            g("[data-gold-feedback]").textContent = "Russian speech playback is unavailable.";
            return;
        }
        stopEngineSpeech();
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(plain(word));
        utterance.lang = "ru-RU";
        utterance.rate = rate;
        const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    function startGold() {
        current = order.find((r) => !done.has(r[0])) || null;
        selectedStem = "";
        selectedEnding = "";
        solved = false;
        progressGold();
        gold.classList.remove("is-solved");
        g("[data-gold-rule]").hidden = true;
        g("[data-gold-rhythm]").hidden = true;
        g("[data-gold-result]").textContent = "?";
        g("[data-gold-feedback]").textContent = current ? "Choose both pieces." : "All challenges completed. Reset to play again.";
        g("[data-gold-check]").disabled = true;
        g("[data-gold-next]").disabled = true;
        g("[data-gold-output]").disabled = true;
        g("[data-gold-cardinal]").disabled = !current;
        g("[data-gold-help]").disabled = !current;
        g("[data-gold-target]").textContent = current ? `Build the ${current[0]}th ordinal` : "COMPLETE";
        g("[data-gold-input]").textContent = current ? current[1] : "✓";
        const stems = current ? shuffleGold([plain(current[2]), ...distractors[current[0]]]) : [];
        const endings = shuffleGold(["ый", "ой", "ий"]);
        stemButtons.forEach((button, i) => {
            button.textContent = stems[i] || "—";
            button.disabled = !current;
            button.setAttribute("aria-pressed", "false");
        });
        endingButtons.forEach((button, i) => {
            button.dataset.value = endings[i];
            button.textContent = "-" + endings[i];
            button.disabled = !current;
            button.setAttribute("aria-pressed", "false");
        });
    }
    function selectGold(button, group, isStem) {
        if (solved || !current) {
            return;
        }
        group.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
        if (isStem) {
            selectedStem = button.textContent;
        } else {
            selectedEnding = button.dataset.value;
        }
        g("[data-gold-result]").textContent = (selectedStem || "?") + (selectedEnding || "?");
        g("[data-gold-check]").disabled = !(selectedStem && selectedEnding);
        g("[data-gold-feedback]").textContent = "Verify your transformation when ready.";
    }
    stemButtons.forEach((b) => b.addEventListener("click", () => selectGold(b, stemButtons, true)));
    endingButtons.forEach((b) => b.addEventListener("click", () => selectGold(b, endingButtons, false)));
    function showGoldRule() {
        g("[data-gold-rule]").textContent = explanations[current[0]];
        g("[data-gold-rule]").hidden = false;
    }
    g("[data-gold-help]").addEventListener("click", () => {
        if (current) {
            showGoldRule();
        }
    });
    g("[data-gold-check]").addEventListener("click", () => {
        if (!current || solved) {
            return;
        }
        showGoldRule();
        if (selectedStem !== plain(current[2]) || selectedEnding !== plain(current[3])) {
            g("[data-gold-feedback]").textContent = "Not quite. Read the rule and try again.";
            return;
        }
        solved = true;
        done.add(current[0]);
        saveGold();
        progressGold();
        gold.classList.add("is-solved");
        g("[data-gold-result]").textContent = current[2] + current[3];
        g("[data-gold-feedback]").textContent = "Correct! Circuit energized.";
        g("[data-gold-check]").disabled = true;
        g("[data-gold-next]").disabled = done.size === 11;
        g("[data-gold-output]").disabled = false;
        [...stemButtons, ...endingButtons].forEach((b) => { b.disabled = true; });
        const beats = rhythms[current[0]].split("|");
        gold.querySelectorAll("[data-gold-beat]").forEach((beat, i) => {
            const syllable = beats[i] || "";
            const stressed = syllable.includes("\u0301");
            beat.hidden = !syllable;
            beat.classList.toggle("is-stressed", stressed);
            beat.querySelector("[data-beat-text]").textContent = syllable;
            beat.querySelector("[data-beat-label]").textContent = stressed ? "TAP!" : "";
        });
        g("[data-gold-rhythm]").hidden = false;
        speakGold(current[2] + current[3], 1);
    });
    g("[data-gold-cardinal]").addEventListener("click", () => {
        if (current) {
            speakGold(current[1], 1);
        }
    });
    g("[data-gold-output]").addEventListener("click", () => {
        if (solved) {
            speakGold(current[2] + current[3], 1);
        }
    });
    gold.querySelectorAll("[data-gold-rate]").forEach((button) => {
        button.addEventListener("click", () => {
            if (solved) {
                speakGold(current[2] + current[3], Number(button.dataset.goldRate));
            }
        });
    });
    g("[data-gold-next]").addEventListener("click", startGold);
    g("[data-gold-reset]").addEventListener("click", () => {
        done.clear();
        saveGold();
        order = shuffleGold(goldRows);
        startGold();
    });
    page.addEventListener("ordinal-engine-set", (event) => {
        gold.hidden = event.detail !== "1";
    });
    {
        const big = panel.querySelector("[data-big-practice]");
        const g = (selector) => big.querySelector(selector);
        const stemButtons = [...big.querySelectorAll("[data-big-stem]")];
        const middleButtons = [...big.querySelectorAll("[data-big-middle]")];
        const endingButtons = [...big.querySelectorAll("[data-big-ending]")];
        const bigRows = rows.slice(11);
        const bigKey = "numbers-big-milestone-v1";
        const plain = (word) => word.replace(/\u0301/g, "");
        const pieces = {
            "200": [
                    "двух",
                    "сот",
                    "две",
                    "два"
            ],
            "300": [
                    "трёх",
                    "сот",
                    "три",
                    "тре"
            ],
            "400": [
                    "четырёх",
                    "сот",
                    "четыре",
                    "четыр"
            ],
            "500": [
                    "пяти",
                    "сот",
                    "пять",
                    "пят"
            ],
            "600": [
                    "шести",
                    "сот",
                    "шесть",
                    "шест"
            ],
            "700": [
                    "семи",
                    "сот",
                    "семь",
                    "сем"
            ],
            "800": [
                    "восьми",
                    "сот",
                    "восемь",
                    "восьм"
            ],
            "900": [
                    "девяти",
                    "сот",
                    "девять",
                    "девят"
            ],
            "1000": [
                    "тысяч",
                    "н",
                    "тысяча",
                    "тыся"
            ]
    };
        const explanations = {
            "200": "Use двух- (related to the genitive of the counting number), then -сот- and the masculine adjective ending -ый. Primary stress falls on со́.",
            "300": "Use трёх- (related to the genitive of the counting number), then -сот- and the masculine adjective ending -ый. Primary stress falls on со́.",
            "400": "Use четырёх- (related to the genitive of the counting number), then -сот- and the masculine adjective ending -ый. Primary stress falls on со́.",
            "500": "Use пяти- (related to the genitive of the counting number), then -сот- and the masculine adjective ending -ый. Primary stress falls on со́.",
            "600": "Use шести- (related to the genitive of the counting number), then -сот- and the masculine adjective ending -ый. Primary stress falls on со́.",
            "700": "Use семи- (related to the genitive of the counting number), then -сот- and the masculine adjective ending -ый. Primary stress falls on со́.",
            "800": "Use восьми- (related to the genitive of the counting number), then -сот- and the masculine adjective ending -ый. Primary stress falls on со́.",
            "900": "Use девяти- (related to the genitive of the counting number), then -сот- and the masculine adjective ending -ый. Primary stress falls on со́.",
            "1000": "Rule breaker! Тысяча is a noun. Drop final -а, add the adjective-forming suffix -н-, then -ый. Stress stays on ты́."
    };
        function shuffleBig(values) {
            const copy = [...values];
            for (let i = copy.length - 1; i > 0; i -= 1) {
                const k = Math.floor(Math.random() * (i + 1));
                [copy[i], copy[k]] = [copy[k], copy[i]];
            }
            return copy;
        }
        let done = new Set();
        try {
            const saved = JSON.parse(localStorage.getItem(bigKey) || "[]");
            done = new Set(saved.filter((n) => bigRows.some((r) => r[0] === n)));
        } catch (error) {
            done = new Set();
        }
        let order = shuffleBig(bigRows);
        let current = null;
        let selectedStem = "";
        let selectedMiddle = "";
        let selectedEnding = "";
        let solved = false;
        function saveBig() {
            try {
                localStorage.setItem(bigKey, JSON.stringify([...done]));
            } catch (error) {
                console.warn("Bigen Rule progress could not be saved.", error);
            }
        }
        function progressBig() {
            updatePodiumTensEnergy("big", done.size === 9);
            g("[data-big-progress]").textContent = `${done.size} of 9 completed`;
            big.querySelectorAll("[data-big-light]").forEach((light, i) => {
                light.classList.toggle("is-lit", i < done.size);
                light.textContent = i < done.size ? "✓" : i + 1;
            });
            g("[data-big-mastered]").hidden = done.size !== 9;
        }
        function speakBig(word, rate) {
            if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
                g("[data-big-feedback]").textContent = "Russian speech playback is unavailable.";
                return;
            }
            stopEngineSpeech();
            speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(plain(word));
            utterance.lang = "ru-RU";
            utterance.rate = rate;
            const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("ru"));
            if (voice) {
                utterance.voice = voice;
            }
            nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
        }
        function startBig() {
            current = order.find((r) => !done.has(r[0])) || null;
            selectedStem = "";
            selectedMiddle = "";
            selectedEnding = "";
            solved = false;
            progressBig();
            big.classList.remove("is-solved");
            g("[data-big-rule]").hidden = true;
            g("[data-big-rhythm]").hidden = true;
            g("[data-big-result]").textContent = "?";
            g("[data-big-feedback]").textContent = current ? "Choose all three pieces." : "All challenges completed. Reset to play again.";
            g("[data-big-check]").disabled = true;
            g("[data-big-next]").disabled = true;
            g("[data-big-output]").disabled = true;
            g("[data-big-cardinal]").disabled = !current;
            g("[data-big-help]").disabled = !current;
            g("[data-big-target]").textContent = current ? `Build the ${current[0]}th ordinal` : "COMPLETE";
            g("[data-big-input]").textContent = current ? current[1] : "✓";
            const stems = current ? shuffleBig([pieces[current[0]][0], ...pieces[current[0]].slice(2)]) : [];
            const endings = shuffleBig(["ый", "ой", "ий"]);
            stemButtons.forEach((button, i) => {
                button.textContent = stems[i] || "—";
                button.disabled = !current;
                button.setAttribute("aria-pressed", "false");
            });
            const middles = shuffleBig(["сот", "н", "ста"]);
            middleButtons.forEach((button, i) => {
                button.dataset.value = middles[i];
                button.textContent = "-" + middles[i] + "-";
                button.disabled = !current;
                button.setAttribute("aria-pressed", "false");
            });
            endingButtons.forEach((button, i) => {
                button.dataset.value = endings[i];
                button.textContent = "-" + endings[i];
                button.disabled = !current;
                button.setAttribute("aria-pressed", "false");
            });
        }
        function selectBig(button, group, isStem) {
            if (solved || !current) {
                return;
            }
            group.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
            if (group === middleButtons) {
                selectedMiddle = button.dataset.value;
            } else if (isStem) {
                selectedStem = button.textContent;
            } else {
                selectedEnding = button.dataset.value;
            }
            g("[data-big-result]").textContent = (selectedStem || "?") + (selectedMiddle || "?") + (selectedEnding || "?");
            g("[data-big-check]").disabled = !(selectedStem && selectedMiddle && selectedEnding);
            g("[data-big-feedback]").textContent = "Verify your transformation when ready.";
        }
        stemButtons.forEach((b) => b.addEventListener("click", () => selectBig(b, stemButtons, true)));
        middleButtons.forEach((b) => b.addEventListener("click", () => selectBig(b, middleButtons, false)));
        endingButtons.forEach((b) => b.addEventListener("click", () => selectBig(b, endingButtons, false)));
        function showBigRule() {
            g("[data-big-rule]").textContent = explanations[current[0]];
            g("[data-big-rule]").hidden = false;
        }
        g("[data-big-help]").addEventListener("click", () => {
            if (current) {
                showBigRule();
            }
        });
        g("[data-big-check]").addEventListener("click", () => {
            if (!current || solved) {
                return;
            }
            showBigRule();
            if (selectedStem !== pieces[current[0]][0] || selectedMiddle !== pieces[current[0]][1] || selectedEnding !== "ый") {
                g("[data-big-feedback]").textContent = "Not quite. Read the rule and try again.";
                return;
            }
            solved = true;
            done.add(current[0]);
            saveBig();
            progressBig();
            big.classList.add("is-solved");
            g("[data-big-result]").textContent = current[2] + current[3];
            g("[data-big-feedback]").textContent = "Correct! Circuit energized.";
            g("[data-big-check]").disabled = true;
            g("[data-big-next]").disabled = done.size === 9;
            g("[data-big-output]").disabled = false;
            [...stemButtons, ...middleButtons, ...endingButtons].forEach((b) => { b.disabled = true; });
            const beats = rhythms[current[0]].split("|");
            big.querySelectorAll("[data-big-beat]").forEach((beat, i) => {
                const syllable = beats[i] || "";
                const stressed = syllable.includes("\u0301");
                beat.hidden = !syllable;
                beat.classList.toggle("is-stressed", stressed);
                beat.querySelector("[data-beat-text]").textContent = syllable;
                beat.querySelector("[data-beat-label]").textContent = stressed ? "TAP!" : "";
            });
            g("[data-big-rhythm]").hidden = false;
            speakBig(current[2] + current[3], 1);
        });
        g("[data-big-cardinal]").addEventListener("click", () => {
            if (current) {
                speakBig(current[1], 1);
            }
        });
        g("[data-big-output]").addEventListener("click", () => {
            if (solved) {
                speakBig(current[2] + current[3], 1);
            }
        });
        big.querySelectorAll("[data-big-rate]").forEach((button) => {
            button.addEventListener("click", () => {
                if (solved) {
                    speakBig(current[2] + current[3], Number(button.dataset.bigRate));
                }
            });
        });
        g("[data-big-next]").addEventListener("click", startBig);
        g("[data-big-reset]").addEventListener("click", () => {
            done.clear();
            saveBig();
            order = shuffleBig(bigRows);
            startBig();
        });
        page.addEventListener("ordinal-engine-set", (event) => {
            big.hidden = event.detail !== "2";
        });
        startBig();
    }
    startGold();
    render();
})();

// Chronos Chamber — HTML-authored choices and independent saved progress.
(() => {
    const chamber = document.getElementById("podium-chronos");
    const panels = Array.from(chamber.querySelectorAll("[data-chronos-experience]"));
    const key = "numbers-chronos-progress-v1";
    let progress = {};
    try {
        progress = JSON.parse(localStorage.getItem(key) || "{}");
    } catch (error) {
        progress = {};
    }

    function speak(text, rate) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            return;
        }
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "ru-RU";
        utterance.rate = rate;
        const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        speechSynthesis.cancel();
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }

    function updateEnergy() {
        const completed = panels.filter((panel) => progress[panel.dataset.chronosExperience] === 6).length;
        const device = chamber.querySelector(".chronos-device-layer");
        device.style.opacity = String((70 + completed * 10) / 100);
        device.classList.toggle("is-active", completed === 3);
        const board = document.getElementById("podium-landing");
        board.classList.toggle("is-circuit-energized", completed === 3);
        updatePodiumMainEnergy();
        const image = device.querySelector("img");
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const source = completed === 3 && !reducedMotion
            ? image.dataset.activatedSrc
            : image.dataset.stationarySrc;
        if (image.getAttribute("src") !== source) {
            image.setAttribute("src", source);
        }
        try {
            localStorage.setItem(key, JSON.stringify(progress));
        } catch (error) {
            console.warn("Chronos progress could not be saved.", error);
        }
    }

    panels.forEach((panel) => {
        const name = panel.dataset.chronosExperience;
        const questions = Array.from(panel.querySelectorAll(".chronos-question"));
        let count = Number(progress[name]) || 0;
        count = Math.max(0, Math.min(6, Math.floor(count)));
        progress[name] = count;
        let index = count;

        function render() {
            questions.forEach((question, i) => {
                question.hidden = i !== index;
            });
            panel.querySelectorAll(".chronos-progress span").forEach((cell, i) => {
                cell.classList.toggle("is-lit", i < count);
            });
            panel.querySelector(".chronos-count").textContent = `${count} / 6`;
            panel.querySelector(".chronos-complete").hidden = index !== 6;
            progress[name] = count;
            updateEnergy();
        }

        function clear(question) {
            question.querySelectorAll("[data-chronos-choice]").forEach((button) => {
                button.disabled = false;
                button.setAttribute("aria-pressed", "false");
            });
            question.querySelector(".chronos-output").textContent = "________";
            question.querySelector(".chronos-feedback").textContent = "";
            question.querySelector("[data-chronos-check]").hidden = false;
            question.querySelector("[data-chronos-check]").disabled = true;
            question.querySelector("[data-chronos-next]").hidden = true;
            question.querySelectorAll("[data-chronos-audio]").forEach((button) => {
                button.disabled = true;
            });
        }

        questions.forEach((question, i) => {
            const columns = Array.from(question.querySelectorAll("[data-chronos-column]"));
            const answer = question.dataset.answer.split("|");
            const phrase = answer.filter((word) => word !== "None").join(" ");
            const check = question.querySelector("[data-chronos-check]");
            const next = question.querySelector("[data-chronos-next]");
            const feedback = question.querySelector(".chronos-feedback");
            const selected = () => columns.map((column) => column.querySelector('[aria-pressed="true"]')?.dataset.chronosChoice || "");
            columns.forEach((column) => {
                column.querySelectorAll("[data-chronos-choice]").forEach((button) => {
                    button.addEventListener("click", () => {
                        column.querySelectorAll("button").forEach((choice) => {
                            choice.setAttribute("aria-pressed", String(choice === button));
                        });
                        const words = selected();
                        question.querySelector(".chronos-output").textContent = words.map((word) => word === "None" ? "" : word || "________").filter(Boolean).join(" ");
                        check.disabled = words.some((word) => !word);
                        feedback.textContent = "";
                    });
                });
            });
            check.addEventListener("click", () => {
                if (!selected().every((word, k) => word === answer[k])) {
                    feedback.textContent = "Try again. Only the final word becomes ordinal.";
                    return;
                }
                count = Math.max(count, i + 1);
                feedback.textContent = "Correct! Energy cell activated.";
                check.hidden = true;
                next.hidden = false;
                next.textContent = i === 5 ? "Complete Experience" : "Next Transformation";
                question.querySelectorAll("[data-chronos-choice]").forEach((button) => {
                    button.disabled = true;
                });
                question.querySelectorAll("[data-chronos-audio]").forEach((button) => {
                    button.disabled = false;
                });
                speak(phrase, 1);
                render();
            });
            next.addEventListener("click", () => {
                index = i + 1;
                render();
            });
            question.querySelectorAll("[data-chronos-audio]").forEach((button) => {
                button.addEventListener("click", () => speak(phrase, Number(button.dataset.chronosAudio)));
            });
        });
        panel.querySelectorAll("[data-chronos-say]").forEach((button) => {
            button.addEventListener("click", () => speak(button.dataset.chronosSay, 1));
        });
        panel.querySelector("[data-chronos-reset]").addEventListener("click", () => {
            count = 0;
            index = 0;
            questions.forEach(clear);
            render();
        });
        render();
    });
})();

// ENERGY CORE — HTML-authored navigation and preview panels.
(() => {
    const landing = document.getElementById("energy-core-landing");
    const door = document.getElementById("numbers-door-one-landing");
    const opener = door?.querySelector(".energy-core-open");
    if (!landing || !door || !opener) {
        return;
    }
    opener.addEventListener("click", () => {
        door.hidden = true;
        landing.hidden = false;
        landing.scrollIntoView({ block: "start" });
    });
    landing.querySelectorAll("[data-energy-return]").forEach((button) => {
        button.addEventListener("click", () => {
            landing.scrollIntoView({ behavior: "smooth", block: "start" });
        });
    });
    landing.querySelectorAll("[data-energy-back]").forEach((button) => {
        button.addEventListener("click", () => {
            landing.hidden = true;
            door.hidden = false;
            door.scrollIntoView({ block: "start" });
            opener.focus({ preventScroll: true });
        });
    });
    landing.querySelectorAll("[data-energy-panel]").forEach((button) => {
        button.addEventListener("click", () => {
            const panel = document.getElementById(`energy-${button.dataset.energyPanel}`);
            if (panel && !panel.open) {
                panel.showModal();
            }
        });
    });
})();


// PORT 01 — Noun Selection Terminal. All controls are authored in HTML.
(() => {
    const panel = document.getElementById("energy-port-1");
    if (!panel) {
        return;
    }
    const find = (id) => document.getElementById(id);
    const categories = [...panel.querySelectorAll("[data-p01-category]")];
    const nouns = [...panel.querySelectorAll("[data-p01-nouns]")];
    const modes = [...panel.querySelectorAll("[data-p01-mode]")];
    const number = find("p01-number");
    let category = 0;
    let mode = "cardinal";
    let spoken = {};
    const small = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять", "десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
    const ordinal = ["", "первый", "второй", "третий", "четвёртый", "пятый", "шестой", "седьмой", "восьмой", "девятый", "десятый", "одиннадцатый", "двенадцатый", "тринадцатый", "четырнадцатый", "пятнадцатый", "шестнадцатый", "семнадцатый", "восемнадцатый", "девятнадцатый"];
    const tens = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
    const ordinalTens = ["", "", "двадцатый", "тридцатый", "сороковой", "пятидесятый", "шестидесятый", "семидесятый", "восьмидесятый", "девяностый"];
    const hundreds = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];
    const ordinalHundreds = ["", "сотый", "двухсотый", "трёхсотый", "четырёхсотый", "пятисотый", "шестисотый", "семисотый", "восьмисотый", "девятисотый"];
    function spell(n, isOrdinal) {
        if (n < 20) {
            return (isOrdinal ? ordinal : small)[n];
        }
        if (n < 100) {
            const t = Math.floor(n / 10);
            const r = n % 10;
            return r ? `${tens[t]} ${spell(r, isOrdinal)}` : (isOrdinal ? ordinalTens : tens)[t];
        }
        const h = Math.floor(n / 100);
        const r = n % 100;
        return r ? `${hundreds[h]} ${spell(r, isOrdinal)}` : (isOrdinal ? ordinalHundreds : hundreds)[h];
    }
    function render() {
        const option = nouns[category].selectedOptions[0];
        const base = option.value;
        const n = Number(number.value);
        const isOrdinal = mode === "ordinal";
        const teen = n % 100 >= 11 && n % 100 <= 14;
        const one = !teen && n % 10 === 1;
        const few = !teen && n % 10 >= 2 && n % 10 <= 4;
        const noun = isOrdinal || one ? base : few ? option.dataset.genSingular : option.dataset.genPlural;
        const numeral = spell(n, isOrdinal);
        let split = 0;
        while (split < base.length && split < noun.length && base[split] === noun[split]) {
            split++;
        }
        find("p01-original").textContent = base;
        find("p01-english").textContent = option.dataset.english;
        find("p01-number-stem").textContent = isOrdinal ? numeral.slice(0, -2) : numeral;
        find("p01-number-ending").textContent = isOrdinal ? numeral.slice(-2) : "";
        find("p01-noun-stem").textContent = noun.slice(0, split);
        find("p01-noun-ending").textContent = noun.slice(split);
        find("p01-case").textContent = isOrdinal ? "Masculine · Nominative Singular" : one ? "Nominative Singular" : few ? "Genitive Singular" : "Genitive Plural";
        find("p01-rule").textContent = isOrdinal ? "The final ordinal word agrees with the masculine singular noun." : one ? "Numbers ending in 1 (except 11) use the nominative singular." : few ? "Numbers ending in 2–4 (except 12–14) use the genitive singular." : "Numbers ending in 0 or 5–9, and 11–14, use the genitive plural.";
        find("p01-number-label").textContent = isOrdinal ? "NOW SELECT THE POSITION" : "NOW SELECT HOW MANY YOU WANT";
        spoken = { original: base, number: numeral, noun: noun, phrase: `${numeral} ${noun}` };
    }
    categories.forEach((button, index) => {
        button.addEventListener("click", () => {
            category = index;
            categories.forEach((item, i) => item.setAttribute("aria-pressed", String(i === index)));
            nouns.forEach((select, i) => { select.hidden = i !== index; });
            render();
        });
    });
    nouns.forEach((select) => select.addEventListener("change", render));
    number.addEventListener("change", render);
    modes.forEach((button) => {
        button.addEventListener("click", () => {
            mode = button.dataset.p01Mode;
            modes.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
            render();
        });
    });
    panel.querySelectorAll("[data-p01-speak]").forEach((button) => {
        button.addEventListener("click", () => {
            if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
                return;
            }
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(spoken[button.dataset.p01Speak]);
            utterance.lang = "ru-RU";
            const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (voice) {
                utterance.voice = voice;
            }
            nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
        });
    });
    render();
})();


// PORT 02 — Noun Selection Terminal. All controls are authored in HTML.
(() => {
    const panel = document.getElementById("energy-port-2");
    if (!panel) {
        return;
    }
    const find = (id) => document.getElementById(id);
    const categories = [...panel.querySelectorAll("[data-p02-category]")];
    const nouns = [...panel.querySelectorAll("[data-p02-nouns]")];
    const modes = [...panel.querySelectorAll("[data-p02-mode]")];
    const number = find("p02-number");
    let category = 0;
    let mode = "cardinal";
    let spoken = {};
    const small = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять", "десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
    const ordinal = ["", "первый", "второй", "третий", "четвёртый", "пятый", "шестой", "седьмой", "восьмой", "девятый", "десятый", "одиннадцатый", "двенадцатый", "тринадцатый", "четырнадцатый", "пятнадцатый", "шестнадцатый", "семнадцатый", "восемнадцатый", "девятнадцатый"];
    const tens = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
    const ordinalTens = ["", "", "двадцатый", "тридцатый", "сороковой", "пятидесятый", "шестидесятый", "семидесятый", "восьмидесятый", "девяностый"];
    const hundreds = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];
    const ordinalHundreds = ["", "сотый", "двухсотый", "трёхсотый", "четырёхсотый", "пятисотый", "шестисотый", "семисотый", "восьмисотый", "девятисотый"];
    function spell(n, isOrdinal) {
        if (n < 20) {
            return (isOrdinal ? ordinal : small)[n];
        }
        if (n < 100) {
            const t = Math.floor(n / 10);
            const r = n % 10;
            return r ? `${tens[t]} ${spell(r, isOrdinal)}` : (isOrdinal ? ordinalTens : tens)[t];
        }
        const h = Math.floor(n / 100);
        const r = n % 100;
        return r ? `${hundreds[h]} ${spell(r, isOrdinal)}` : (isOrdinal ? ordinalHundreds : hundreds)[h];
    }
    function render() {
        const option = nouns[category].selectedOptions[0];
        const base = option.value;
        const n = Number(number.value);
        const isOrdinal = mode === "ordinal";
        const teen = n % 100 >= 11 && n % 100 <= 14;
        const one = !teen && n % 10 === 1;
        const few = !teen && n % 10 >= 2 && n % 10 <= 4;
        const noun = isOrdinal || one ? base : few ? option.dataset.genSingular : option.dataset.genPlural;
        let numeral = spell(n, isOrdinal);
        if (isOrdinal) {
            numeral = numeral.endsWith("третий")
                ? numeral.slice(0, -2) + "ья"
                : numeral.slice(0, -2) + "ая";
        } else if (one) {
            numeral = numeral.replace(/один$/, "одна");
        } else if (n % 10 === 2 && !teen) {
            numeral = numeral.replace(/два$/, "две");
        }
        const numberEnding = isOrdinal ? 2 : one ? 1 : n % 10 === 2 && !teen ? 1 : 0;
        let split = 0;
        while (split < base.length && split < noun.length && base[split] === noun[split]) {
            split++;
        }
        find("p02-original").textContent = base;
        find("p02-english").textContent = option.dataset.english;
        find("p02-number-stem").textContent = numberEnding ? numeral.slice(0, -numberEnding) : numeral;
        find("p02-number-ending").textContent = numberEnding ? numeral.slice(-numberEnding) : "";
        find("p02-noun-stem").textContent = noun.slice(0, split);
        find("p02-noun-ending").textContent = noun.slice(split);
        find("p02-case").textContent = isOrdinal ? "Feminine · Nominative Singular" : one ? "Nominative Singular" : few ? "Genitive Singular" : "Genitive Plural";
        find("p02-rule").textContent = isOrdinal ? "The final ordinal word agrees with the feminine singular noun." : one ? "Numbers ending in 1 (except 11) use одна and the nominative singular." : few ? "Numbers ending in 2–4 (except 12–14) use the genitive singular. Use две for feminine nouns when the number ends in 2 (except 12)." : "Numbers ending in 0 or 5–9, and 11–14, use the genitive plural.";
        find("p02-number-label").textContent = isOrdinal ? "NOW SELECT THE POSITION" : "NOW SELECT HOW MANY YOU WANT";
        spoken = { original: base, number: numeral, noun: noun, phrase: `${numeral} ${noun}` };
    }
    categories.forEach((button, index) => {
        button.addEventListener("click", () => {
            category = index;
            categories.forEach((item, i) => item.setAttribute("aria-pressed", String(i === index)));
            nouns.forEach((select, i) => { select.hidden = i !== index; });
            render();
        });
    });
    nouns.forEach((select) => select.addEventListener("change", render));
    number.addEventListener("change", render);
    modes.forEach((button) => {
        button.addEventListener("click", () => {
            mode = button.dataset.p02Mode;
            modes.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
            render();
        });
    });
    panel.querySelectorAll("[data-p02-speak]").forEach((button) => {
        button.addEventListener("click", () => {
            if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
                return;
            }
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(spoken[button.dataset.p02Speak]);
            utterance.lang = "ru-RU";
            const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (voice) {
                utterance.voice = voice;
            }
            nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
        });
    });
    render();
})();


// PORT 03 — Noun Selection Terminal. All controls are authored in HTML.
(() => {
    const panel = document.getElementById("energy-port-3");
    if (!panel) {
        return;
    }
    const find = (id) => document.getElementById(id);
    const categories = [...panel.querySelectorAll("[data-p03-category]")];
    const nouns = [...panel.querySelectorAll("[data-p03-nouns]")];
    const modes = [...panel.querySelectorAll("[data-p03-mode]")];
    const number = find("p03-number");
    let category = 0;
    let mode = "cardinal";
    let spoken = {};
    const small = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять", "десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
    const ordinal = ["", "первый", "второй", "третий", "четвёртый", "пятый", "шестой", "седьмой", "восьмой", "девятый", "десятый", "одиннадцатый", "двенадцатый", "тринадцатый", "четырнадцатый", "пятнадцатый", "шестнадцатый", "семнадцатый", "восемнадцатый", "девятнадцатый"];
    const tens = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
    const ordinalTens = ["", "", "двадцатый", "тридцатый", "сороковой", "пятидесятый", "шестидесятый", "семидесятый", "восьмидесятый", "девяностый"];
    const hundreds = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];
    const ordinalHundreds = ["", "сотый", "двухсотый", "трёхсотый", "четырёхсотый", "пятисотый", "шестисотый", "семисотый", "восьмисотый", "девятисотый"];
    function spell(n, isOrdinal) {
        if (n < 20) {
            return (isOrdinal ? ordinal : small)[n];
        }
        if (n < 100) {
            const t = Math.floor(n / 10);
            const r = n % 10;
            return r ? `${tens[t]} ${spell(r, isOrdinal)}` : (isOrdinal ? ordinalTens : tens)[t];
        }
        const h = Math.floor(n / 100);
        const r = n % 100;
        return r ? `${hundreds[h]} ${spell(r, isOrdinal)}` : (isOrdinal ? ordinalHundreds : hundreds)[h];
    }
    function render() {
        const option = nouns[category].selectedOptions[0];
        const base = option.value;
        const n = Number(number.value);
        const isOrdinal = mode === "ordinal";
        const teen = n % 100 >= 11 && n % 100 <= 14;
        const one = !teen && n % 10 === 1;
        const few = !teen && n % 10 >= 2 && n % 10 <= 4;
        const noun = isOrdinal || one ? base : few ? option.dataset.genSingular : option.dataset.genPlural;
        let numeral = spell(n, isOrdinal);
        if (isOrdinal) {
            numeral = numeral.endsWith("третий")
                ? numeral.slice(0, -2) + "ье"
                : numeral.slice(0, -2) + "ое";
        } else if (one) {
            numeral = numeral.replace(/один$/, "одно");
        }
        const numberEnding = isOrdinal ? 2 : one ? 1 : 0;
        let split = 0;
        while (split < base.length && split < noun.length && base[split] === noun[split]) {
            split++;
        }
        find("p03-original").textContent = base;
        find("p03-english").textContent = option.dataset.english;
        find("p03-number-stem").textContent = numberEnding ? numeral.slice(0, -numberEnding) : numeral;
        find("p03-number-ending").textContent = numberEnding ? numeral.slice(-numberEnding) : "";
        find("p03-noun-stem").textContent = noun.slice(0, split);
        find("p03-noun-ending").textContent = noun.slice(split);
        find("p03-case").textContent = isOrdinal ? "Neuter · Nominative Singular" : one ? "Nominative Singular" : few ? "Genitive Singular" : "Genitive Plural";
        find("p03-rule").textContent = isOrdinal ? "The final ordinal word agrees with the neuter singular noun." : one ? "Numbers ending in 1 (except 11) use одно and the nominative singular." : few ? "Numbers ending in 2–4 (except 12–14) use the genitive singular." : "Numbers ending in 0 or 5–9, and 11–14, use the genitive plural.";
        find("p03-number-label").textContent = isOrdinal ? "NOW SELECT THE POSITION" : "NOW SELECT HOW MANY YOU WANT";
        spoken = { original: base, number: numeral, noun: noun, phrase: `${numeral} ${noun}` };
    }
    categories.forEach((button, index) => {
        button.addEventListener("click", () => {
            category = index;
            categories.forEach((item, i) => item.setAttribute("aria-pressed", String(i === index)));
            nouns.forEach((select, i) => { select.hidden = i !== index; });
            render();
        });
    });
    nouns.forEach((select) => select.addEventListener("change", render));
    number.addEventListener("change", render);
    modes.forEach((button) => {
        button.addEventListener("click", () => {
            mode = button.dataset.p03Mode;
            modes.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
            render();
        });
    });
    panel.querySelectorAll("[data-p03-speak]").forEach((button) => {
        button.addEventListener("click", () => {
            if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
                return;
            }
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(spoken[button.dataset.p03Speak]);
            utterance.lang = "ru-RU";
            const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (voice) {
                utterance.voice = voice;
            }
            nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
        });
    });
    render();
})();

// PORT 04 — Comparison terminal. All controls are authored in HTML.
(() => {
    const panel = document.getElementById("energy-port-4");
    const find = (id) => document.getElementById(id);
    const categories = [...panel.querySelectorAll("[data-p04-category]")];
    const modes = [...panel.querySelectorAll("[data-p04-mode]")];
    const rows = [...panel.querySelectorAll("[data-p04-gender]")];
    let category = 0;
    let mode = "cardinal";
    const small = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять", "десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
    const ordinal = ["", "первый", "второй", "третий", "четвёртый", "пятый", "шестой", "седьмой", "восьмой", "девятый", "десятый", "одиннадцатый", "двенадцатый", "тринадцатый", "четырнадцатый", "пятнадцатый", "шестнадцатый", "семнадцатый", "восемнадцатый", "девятнадцатый"];
    const tens = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
    const ordinalTens = ["", "", "двадцатый", "тридцатый", "сороковой", "пятидесятый", "шестидесятый", "семидесятый", "восьмидесятый", "девяностый"];
    const hundreds = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];
    const ordinalHundreds = ["", "сотый", "двухсотый", "трёхсотый", "четырёхсотый", "пятисотый", "шестисотый", "семисотый", "восьмисотый", "девятисотый"];
    function spell(n, isOrdinal) {
        if (n < 20) {
            return (isOrdinal ? ordinal : small)[n];
        }
        if (n < 100) {
            const t = Math.floor(n / 10);
            const r = n % 10;
            return r ? `${tens[t]} ${spell(r, isOrdinal)}` : (isOrdinal ? ordinalTens : tens)[t];
        }
        const h = Math.floor(n / 100);
        const r = n % 100;
        return r ? `${hundreds[h]} ${spell(r, isOrdinal)}` : (isOrdinal ? ordinalHundreds : hundreds)[h];
    }

    function speak(word) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            return;
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(word);
        utterance.lang = "ru-RU";
        const voice = window.speechSynthesis.getVoices().find((item) => item.lang.startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
    }
    function highlight(row, key, word, base) {
        let split = 0;
        while (split < word.length && split < base.length && word[split] === base[split]) {
            split++;
        }
        row.querySelector(`[data-p04-${key}]`).textContent = word.slice(0, split);
        row.querySelector(`[data-p04-${key}-end]`).textContent = word.slice(split);
    }
    function englishNumber(n) {
        const units = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
        const decades = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
        if (n < 20) {
            return units[n];
        }
        if (n < 100) {
            return decades[Math.floor(n / 10)] + (n % 10 ? "-" + units[n % 10] : "");
        }
        return units[Math.floor(n / 100)] + " hundred" + (n % 100 ? " " + englishNumber(n % 100) : "");
    }

    function englishNoun(option, n) {
        const word = option.dataset.english.toLowerCase();
        if (n === 1) {
            return word === "room or premises" ? "room" : word;
        }
        const exceptions = {
            "child": "children",
            "person": "people",
            "mouse": "mice",
            "taxi": "taxis",
            "room or premises": "rooms",
            "branch": "branches",
            "bus": "buses"
        };
        if (exceptions[word]) {
            return exceptions[word];
        }
        if (/[^aeiou]y$/.test(word)) {
            return word.slice(0, -1) + "ies";
        }
        return word + (/(s|x|z|ch|sh)$/.test(word) ? "es" : "s");
    }

    function render() {
        const n = Number(find("p04-number").value);
        const teen = n % 100 >= 11 && n % 100 <= 14;
        const one = !teen && n % 10 === 1;
        const few = !teen && n % 10 >= 2 && n % 10 <= 4;
        rows.forEach((row, i) => {
            const option = row.querySelector(`[data-p04-nouns="${category}"]`).selectedOptions[0];
            const base = option.value;
            const numeral = spell(n, mode === "ordinal");
            let first = numeral;
            let second = base;
            let phrase = "";
            const owner = row.querySelector("[data-p04-owner]");
            const ownerWord = row.querySelector("[data-p04-owner-word]");
            const exists = row.querySelector("[data-p04-exists]");
            const translation = row.querySelector("[data-p04-translation]");
            const isOrdinal = mode === "ordinal";
            owner.hidden = isOrdinal;
            ownerWord.hidden = isOrdinal;
            exists.hidden = isOrdinal;
            translation.hidden = isOrdinal;
            ownerWord.textContent = owner.value;
            if (mode === "ordinal") {
                const third = numeral.endsWith("третий");
                const stem = numeral.slice(0, -2);
                const singular = i === 0 ? numeral : stem + (third ? (i === 1 ? "ья" : "ье") : (i === 1 ? "ая" : "ое"));
                const plural = stem + (third ? "ьи" : /[гкхжчшщ]$/.test(stem) ? "ие" : "ые");
                first = `${singular} ${base}`;
                second = `${plural} ${option.dataset.plural}`;
                highlight(row, "first", first, first);
                highlight(row, "second", second, stem);
                phrase = second;
                row.querySelector("[data-p04-case]").textContent = "Nominative singular → nominative plural";
            } else {
                if (one) {
                    first = numeral.replace(/один$/, ["один", "одна", "одно"][i]);
                } else if (i === 1 && !teen && n % 10 === 2) {
                    first = numeral.replace(/два$/, "две");
                }
                second = one ? base : few ? option.dataset.genSingular : option.dataset.genPlural;
                highlight(row, "first", first, numeral);
                highlight(row, "second", second, base);
                phrase = `${owner.value} есть ${first} ${second}`;
                translation.textContent = `${owner.selectedOptions[0].dataset.english} ${englishNumber(n)} ${englishNoun(option, n)}.`;
                row.querySelector("[data-p04-case]").textContent = one ? "Nominative singular" : few ? "Genitive singular" : "Genitive plural";
            }
            row.querySelector("[data-p04-arrow]").hidden = mode !== "ordinal";
            row.querySelector('[data-p04-speak="first"]').dataset.word = first;
            row.querySelector('[data-p04-speak="second"]').dataset.word = second;
            row.querySelector('[data-p04-speak="phrase"]').dataset.word = phrase;
        });
        find("p04-number-label").textContent = mode === "ordinal" ? "SELECT A POSITION" : "SELECT A QUANTITY";
        find("p04-rule").textContent = mode === "ordinal" ? "All three genders share the plural ordinal endings -ые and -ие. Plural ordinals describe groups or items sharing a position." : one ? "Ending in 1 (except 11): nominative singular. One agrees in gender." : few ? "Ending in 2–4 (except 12–14): genitive singular. Two has a feminine form." : "Ending in 0 or 5–9, or 11–14: genitive plural in all genders.";
    }
    categories.forEach((button, index) => {
        button.addEventListener("click", () => {
            category = index;
            categories.forEach((item, i) => item.setAttribute("aria-pressed", String(i === index)));
            panel.querySelectorAll("[data-p04-nouns]").forEach((select) => {
                select.hidden = Number(select.dataset.p04Nouns) !== index;
            });
            render();
        });
    });
    modes.forEach((button) => {
        button.addEventListener("click", () => {
            mode = button.dataset.p04Mode;
            modes.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
            render();
        });
    });
    panel.querySelectorAll("[data-p04-nouns], [data-p04-owner], #p04-number").forEach((select) => select.addEventListener("change", render));
    panel.querySelectorAll("[data-p04-speak]").forEach((button) => button.addEventListener("click", () => speak(button.dataset.word)));
    function special() {
        const option = find("p04-special-noun").selectedOptions[0];
        const n = Number(find("p04-special-number").value);
        const word = ["", "одни", "двое", "трое", "четверо"][n] || spell(n, false);
        find("p04-special-phrase").textContent = `${word} ${n === 1 ? option.value : option.dataset.gen}`;
        find("p04-special-rule").textContent = n === 1 ? "Одни + nominative plural" : n <= 4 ? "Collective numeral + genitive plural" : "Cardinal numeral + genitive plural";
    }
    find("p04-special-noun").addEventListener("change", special);
    find("p04-special-number").addEventListener("change", special);
    find("p04-special-phrase").addEventListener("click", () => speak(find("p04-special-phrase").textContent));
    render();
    special();
})();



// Energy Core — station shell navigation; all buttons are authored in HTML.
(() => {
    document.querySelectorAll(".energy-room").forEach((room) => {
        const areas = [...room.querySelectorAll("[data-room-area]")];
        const environments = [...room.querySelectorAll("[data-room-environment]")];
        const subnav = room.querySelector(".energy-room-subtabs");
        const groups = [...room.querySelectorAll("[data-room-group]")];
        const heading = room.querySelector("[data-room-heading]");
        const message = room.querySelector(".energy-room-placeholder p");
        const market = room.querySelector("#market-simulation");
        const engineering = room.querySelector("#engineering-workshop");
        const mission = room.querySelector("#mission-control");
        const cafe = room.querySelector("#crew-cafe");
        const library = room.querySelector("#ship-library");
        const lounge = room.querySelector("#observation-lounge");
        const conference = room.querySelector("#captain-conference");
        const treasures = room.querySelector("#russia-treasures");
        const crypto = room.querySelector("#cryptography-lab");
        const placeholder = room.querySelector(".energy-room-placeholder");
        areas.forEach((button) => {
            button.addEventListener("click", () => {
                if (market) {
                    if (crypto) crypto.hidden = true;
                    if (treasures) treasures.hidden = true;
                    if (conference) {
                        conference.hidden = true;
                    }
                    if (lounge) {
                        lounge.hidden = true;
                    }
                    market.hidden = true;
                    if (library) {
                        library.hidden = true;
                    }
                    if (cafe) {
                        cafe.hidden = true;
                    }
                    if (mission) {
                        mission.hidden = true;
                    }
                    if (engineering) {
                        engineering.hidden = true;
                    }
                    placeholder.hidden = false;
                }
                areas.forEach((item) => {
                    item.setAttribute("aria-pressed", String(item === button));
                });
                environments.forEach((item) => {
                    item.setAttribute("aria-pressed", "false");
                });
                if (groups.length) {
                    groups.forEach((group) => {
                        group.hidden = group.dataset.roomGroup !== button.dataset.roomArea;
                    });
                } else if (subnav) {
                    subnav.hidden = button.dataset.roomArea !== "1";
                }
                heading.textContent = button.textContent.trim();
                message.textContent = (groups.some((group) => !group.hidden) || (subnav && !subnav.hidden))
                    ? "Select a virtual environment."
                    : "Learning experiences coming soon.";
            });
        });
        environments.forEach((button) => {
            button.addEventListener("click", () => {
                environments.forEach((item) => {
                    item.setAttribute("aria-pressed", String(item === button));
                });
                if (market) {
                    market.hidden = button.dataset.roomEnvironment !== "The Marketplace";
                    if (engineering) {
                        engineering.hidden = button.dataset.roomEnvironment !== "Engineering Workshop";
                    }
                    if (mission) {
                        mission.hidden = button.dataset.roomEnvironment !== "Mission Control";
                    }
                    if (cafe) {
                        cafe.hidden = button.dataset.roomEnvironment !== "The Crew Café";
                    }
                    if (library) {
                        library.hidden = button.dataset.roomEnvironment !== "The Ship's Library";
                    }
                    if (lounge) {
                        lounge.hidden = button.dataset.roomEnvironment !== "The Observation Lounge";
                    }
                    if (conference) {
                        conference.hidden = button.dataset.roomEnvironment !== "The Captain’s Conference Room";
                    }
                    if (treasures) treasures.hidden = button.dataset.roomEnvironment !== "The Treasures of Russia";
                    if (crypto) crypto.hidden = button.dataset.roomEnvironment !== "The Cryptography Lab";
                    placeholder.hidden = (crypto && !crypto.hidden) || (treasures && !treasures.hidden) || (conference && !conference.hidden) || (lounge && !lounge.hidden) || (library && !library.hidden) || !market.hidden || (engineering && !engineering.hidden) || (mission && !mission.hidden) || (cafe && !cafe.hidden);
                    room.querySelector(".energy-room-content").scrollTop = 0;
                }
                heading.textContent = button.dataset.roomEnvironment;
                message.textContent = "Learning experiences coming soon.";
            });
        });
    });
})();

// Station 1 — Marketplace simulation. All interactive controls are authored in HTML.
(() => {
    const root = document.getElementById("market-simulation");
    if (!root) return;
    const find = (selector) => root.querySelector(selector);
    const all = (selector) => [...root.querySelectorAll(selector)];
    const at = (name, i) => find(`[data-market-${name}="${i}"]`);
    const prices = [35, 65, 45, 90];
    let finished = false;
    const names = ["яблоки", "хлеб", "воду", "сыр"];
    const prompts = ["Сколько яблок вам нужно?", "Сколько буханок хлеба вам нужно?", "Сколько бутылок воды вам нужно?", "Сколько граммов сыра вам нужно?"];
    const translations = ["How many apples do you need?", "How many loaves of bread do you need?", "How many bottles of water do you need?", "How many grams of cheese do you need?"];
    const questions = ["Сколько яблок вы купили?", "Сколько рублей вы потратили?", "Сколько денег у вас осталось?", "Что вы купили первым?"];
    let bag = [0, 0, 0, 0];
    let transactions = [];
    let done = [false, false, false, false];
    let selected = 0;
    let quantity = 1;
    let question = 0;
    const spent = () => bag.reduce((sum, count, i) => sum + count * prices[i], 0);
    const ready = () => finished;
    function speak(text, rate = 0.9) {
        if (!window.speechSynthesis) return;
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "ru-RU";
        utterance.rate = rate;
        const voice = speechSynthesis.getVoices().find((item) => item.lang.startsWith("ru"));
        if (voice) utterance.voice = voice;
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    function words(n) {
        const ones = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"];
        const teens = ["десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
        const tens = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
        const hundreds = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];
        if (n < 0) return `минус ${words(-n)}`;
        if (!n) return "ноль";
        if (n >= 1000) {
            const thousands = Math.floor(n / 1000);
            const last = thousands % 10;
            const teen = thousands % 100 >= 11 && thousands % 100 <= 14;
            const prefix = words(thousands).replace(/один$/, "одна").replace(/два$/, "две");
            const noun = !teen && last === 1 ? "тысяча" : !teen && last >= 2 && last <= 4 ? "тысячи" : "тысяч";
            return `${prefix} ${noun}${n % 1000 ? " " + words(n % 1000) : ""}`;
        }
        const rest = n % 100;
        return [n >= 1000 ? "одна тысяча" : "", hundreds[Math.floor(n % 1000 / 100)], rest >= 10 && rest < 20 ? teens[rest - 10] : [tens[Math.floor(rest / 10)], ones[rest % 10]].filter(Boolean).join(" ")].filter(Boolean).join(" ");
    }
    let answerKey = "";
    function answerPhrase(n, i) {
        const last = Math.abs(n) % 10;
        const teen = Math.abs(n) % 100 >= 11 && Math.abs(n) % 100 <= 14;
        const form = !teen && last === 1 ? 0 : !teen && last >= 2 && last <= 4 ? 1 : 2;
        let numeral = words(n);
        if (i === 0 && !teen && last === 1) {
            numeral = numeral.replace(/один$/, "одно");
        }
        return `${numeral} ${(i === 0 ? ["яблоко", "яблока", "яблок"] : ["рубль", "рубля", "рублей"])[form]}`;
    }
    function populateAnswers() {
        if (!ready()) return;
        const key = JSON.stringify([bag, transactions]);
        if (key === answerKey) return;
        answerKey = key;
        for (let i = 0; i < 4; i++) {
            const select = at("answer", i);
            const target = expected(i);
            const values = i === 3 ? [...names] : [target];
            while (values.length < 4) {
                const offset = i === 0 ? 1 + Math.floor(Math.random() * 9) : 5 + Math.floor(Math.random() * 150);
                const candidate = target + (Math.random() < 0.5 ? -offset : offset);
                if ((i === 2 || candidate >= 0) && !values.includes(candidate)) {
                    values.push(candidate);
                }
            }
            for (let k = values.length - 1; k > 0; k--) {
                const r = Math.floor(Math.random() * (k + 1));
                [values[k], values[r]] = [values[r], values[k]];
            }
            const options = [...select.options].filter((option) => option.value !== "");
            options.forEach((option, k) => {
                option.value = String(values[k]);
                option.textContent = i === 3 ? values[k] : answerPhrase(values[k], i);
            });
            select.value = "";
        }
    }
    function render() {
        populateAnswers();
        find("[data-market-wallet]").textContent = `${1500 - spent()} ₽`;
        find("[data-market-prompt]").textContent = prompts[selected];
        find("[data-market-translation]").textContent = translations[selected];
        find("[data-market-quantity]").textContent = selected === 3 ? `${quantity * 100} г` : quantity;
        find("[data-market-price]").textContent = `${quantity * prices[selected]} ₽`;
        find("[data-market-buy]").disabled = quantity <= 0;
        all("[data-market-product]").forEach((button, i) => button.setAttribute("aria-pressed", String(i === selected)));
        bag.forEach((count, i) => {
            const scale = i === 3 ? 100 : 1;
            at("basket", i).textContent = `${count * scale}${i === 3 ? " г" : ""}`;
            at("remove", i).disabled = count === 0;
        });
        const balance = 1500 - spent();
        const warning = find("[data-market-budget]");
        warning.hidden = balance > 50;
        warning.classList.toggle("is-over", balance < 0);
        warning.textContent = balance < 0
            ? `Вы превысили бюджет! — You are ${-balance} ₽ over budget. Adjust your purchases.`
            : "Осторожно! — Stop! You are about to go over budget!";
        const finishButton = find("[data-market-finish]");
        finishButton.disabled = !bag.some(Boolean) || finished;
        finishButton.classList.toggle("is-finished", finished);
        finishButton.textContent = finished ? "✓ Shopping Finished" : "Finish Shopping";
        find("[data-market-mission]").textContent = ready()
            ? "Your vendor is ready! Select a question to begin the conversation."
            : "When you are satisfied with your purchases, click Finish Shopping to begin the Vendor Conversation.";
        find("[data-market-question]").disabled = !ready();
        all("[data-market-answer], [data-market-verify]").forEach((element) => element.disabled = !ready());
        find("[data-market-conversation-status]").textContent = ready() ? `${done.filter(Boolean).length} of 4 questions complete` : "Click Finish Shopping to proceed.";
        find("[data-market-prev]").disabled = !ready() || question === 0;
        find("[data-market-next]").disabled = !ready() || question === 3;
        find("[data-market-counter]").textContent = `${question + 1} of 4`;
        all("[data-market-panel]").forEach((panel, i) => panel.hidden = i !== question);
        all("[data-market-question] option").forEach((option, i) => option.textContent = `${done[i] ? "✓ " : ""}Question 0${i + 1} — ${questions[i]}`);
    }
    all("[data-market-product]").forEach((button, i) => button.addEventListener("click", () => {
        selected = i;
        quantity = 1;
        render();
        speak(prompts[i]);
    }));
    find("[data-market-minus]").addEventListener("click", () => { quantity = Math.max(1, quantity - 1); render(); });
    find("[data-market-plus]").addEventListener("click", () => { quantity += 1; render(); });
    find("[data-market-hear]").addEventListener("click", () => speak(prompts[selected]));
    find("[data-market-slow]").addEventListener("click", () => speak(prompts[selected], 0.65));
    find("[data-market-buy]").addEventListener("click", () => {
        if (find("[data-market-buy]").disabled) return;
        adjustBasket(selected, quantity);
        find("[data-market-feedback]").textContent = `Purchase complete: ${quantity * prices[selected]} ₽`;
        quantity = 1;
        render();
    });
    function invalidateConversation() {
        finished = false;
        answerKey = "";
        done = [false, false, false, false];
        all("[data-market-answer]").forEach((element) => element.value = "");
        all("[data-market-result]").forEach((element) => element.textContent = "");
        all("[data-market-help]").forEach((element) => element.hidden = true);
        find("[data-market-order]").value = "";
        find("[data-market-order-feedback]").textContent = "";
    }
    function adjustBasket(i, delta) {
        if (bag[i] + delta < 0) return;
        bag[i] += delta;
        if (delta > 0) {
            transactions.push({ item: i, quantity: delta });
        } else {
            let remaining = -delta;
            for (let k = transactions.length - 1; k >= 0 && remaining > 0; k--) {
                const entry = transactions[k];
                if (entry.item !== i) continue;
                const removed = Math.min(entry.quantity, remaining);
                entry.quantity -= removed;
                remaining -= removed;
                if (!entry.quantity) transactions.splice(k, 1);
            }
        }
        invalidateConversation();
        render();
    }
    all("[data-market-add]").forEach((button, i) => button.addEventListener("click", () => adjustBasket(i, 1)));
    all("[data-market-remove]").forEach((button, i) => button.addEventListener("click", () => adjustBasket(i, -1)));
    find("[data-market-finish]").addEventListener("click", () => {
        if (!bag.some(Boolean)) return;
        finished = true;
        changeQuestion(0);
        find("[data-market-conversation-status]").closest(".market-card").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });
    function changeQuestion(i) {
        question = i;
        find("[data-market-question]").value = String(i);
        render();
    }
    find("[data-market-question]").addEventListener("change", (event) => changeQuestion(Number(event.target.value)));
    find("[data-market-prev]").addEventListener("click", () => changeQuestion(question - 1));
    find("[data-market-next]").addEventListener("click", () => changeQuestion(question + 1));
    all("[data-market-question-hear]").forEach((button, i) => button.addEventListener("click", () => speak(questions[i])));
    function expected(i) {
        return [bag[0], spent(), 1500 - spent(), names[transactions[0]?.item]][i];
    }
    function formula(i) {
        const a = Number(at("a", i).value);
        const b = Number(at("b", i).value);
        const op = at("op", i).value;
        const value = op === "+" ? a + b : op === "−" ? a - b : a * b;
        at("equation", i).textContent = `${a} ${op} ${b} = ${value}`;
        const valid = i === 2 ? a === 1500 && b === spent() && op === "−" : i === 0 ? a === bag[0] && b === 0 && op === "+" : a === bag[0] * prices[0] + bag[1] * prices[1] && b === bag[2] * prices[2] + bag[3] * prices[3] && op === "+";
        at("hint", i).textContent = valid ? `${words(value)}${i === 0 ? " яблок" : " рублей"}` : "Select the correct numbers and mathematical operation.";
    }
    function help(i) {
        at("help", i).hidden = false;
        const facts = [[`${bag[0]} яблок`, "0 дополнительных яблок"], [`${bag[0]} × 35 + ${bag[1]} × 65 = ${bag[0]*35+bag[1]*65} ₽`, `${bag[2]} × 45 + ${bag[3]} × 90 = ${bag[2]*45+bag[3]*90} ₽`], ["1500 ₽", `${spent()} ₽`], [transactions.map((t, index) => `${index + 1}. ${names[t.item]}`).join("\n"), "Выберите первый товар"]];
        at("fact-a", i).textContent = facts[i][0];
        at("fact-b", i).textContent = facts[i][1];
        if (i < 3) formula(i);
    }
    all("[data-market-verify]").forEach((button, i) => button.addEventListener("click", () => {
        const answer = at("answer", i).value.trim().toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ");
        const target = expected(i);
        const correct = i === 3 ? answer === target : answer !== "" && answer === String(target);
        done[i] = correct;
        at("result", i).textContent = correct ? "✓ Правильно!" : "Не совсем. — Try the assistance below.";
        if (!answer) {
            at("result", i).textContent = "Select a response first.";
            return;
        }
        if (correct) {
            at("help", i).hidden = true;
            speak(i === 3 ? `Сначала я купил ${target}` : answerPhrase(target, i));
        } else help(i);
        render();
    }));
    for (let i = 0; i < 3; i++) {
        ["a", "b", "op"].forEach((name) => at(name, i).addEventListener("input", () => formula(i)));
    }
    find("[data-market-order]").addEventListener("change", (event) => {
        find("[data-market-order-feedback]").textContent = event.target.value !== "" && Number(event.target.value) === transactions[0]?.item ? "Правильно! " + names[transactions[0].item] : "Review the purchase sequence.";
    });
    const popup = find("[data-market-popup]");
    all("[data-market-meaning]").forEach((button) => button.addEventListener("click", (event) => {
        event.stopPropagation();
        popup.textContent = button.dataset.marketMeaning;
        popup.hidden = false;
        const parent = popup.parentElement.getBoundingClientRect();
        const rect = button.getBoundingClientRect();
        popup.style.left = `${Math.max(0, Math.min(rect.left - parent.left, parent.width - popup.offsetWidth - 8))}px`;
        popup.style.top = `${rect.bottom - parent.top + 5}px`;
    }));
    document.addEventListener("click", () => { popup.hidden = true; });
    find("[data-market-reset]").addEventListener("click", () => {
        invalidateConversation();
        bag = [0, 0, 0, 0];
        transactions = [];
        done = [false, false, false, false];
        selected = 0;
        quantity = 1;
        all("[data-market-answer]").forEach((input) => input.value = "");
        all("[data-market-result]").forEach((element) => element.textContent = "");
        all("[data-market-help]").forEach((element) => element.hidden = true);
        find("[data-market-feedback]").textContent = "";
        changeQuestion(0);
    });
    render();
})();


// Engineering Workshop — Understanding Measurements.
(() => {
    const root = document.getElementById("engineering-workshop");
    if (!root) {
        return;
    }
    const find = (selector) => root.querySelector(selector);
    const all = (selector) => [...root.querySelectorAll(selector)];
    // Each pair uses the same physical distance on both scales.
    const units = [
        { stem: "миллиметр", en: "millimeter", symbol: "мм", other: "in", ratio: 1 / 25.4, max: 50, major: 10, minor: 1, otherMajor: 0.5, otherMinor: 0.0625 },
        { stem: "сантиметр", en: "centimeter", symbol: "см", other: "in", ratio: 1 / 2.54, max: 30, major: 5, minor: 0.1, otherMajor: 2, otherMinor: 0.125 },
        { stem: "дециметр", en: "decimeter", symbol: "дм", other: "in", ratio: 10 / 2.54, max: 30, major: 5, minor: 1, otherMajor: 20, otherMinor: 2 },
        { stem: "метр", en: "meter", symbol: "м", other: "yd", ratio: 1 / 0.9144, max: 30, major: 5, minor: 1, otherMajor: 5, otherMinor: 1 },
        { stem: "километр", en: "kilometer", symbol: "км", other: "mi", ratio: 1 / 1.609344, max: 30, major: 5, minor: 1, otherMajor: 5, otherMinor: 1 },
        { stem: "дюйм", en: "inch", plural: "inches", symbol: "in", other: "см", ratio: 2.54, max: 30, major: 5, minor: 0.125, otherMajor: 10, otherMinor: 1 },
        { stem: "фут", en: "foot", plural: "feet", symbol: "ft", other: "см", ratio: 30.48, max: 30, major: 5, minor: 1, otherMajor: 100, otherMinor: 10 },
        { stem: "ярд", en: "yard", symbol: "yd", other: "м", ratio: 0.9144, max: 30, major: 5, minor: 1, otherMajor: 5, otherMinor: 1 },
        { stem: "мил", en: "mile", symbol: "mi", other: "км", ratio: 1.609344, max: 30, major: 5, minor: 1, otherMajor: 5, otherMinor: 1 }
    ];
    const small = ["ноль", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять", "десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
    const tens = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят"];
    let selected = 5;
    let quantity = 6;
    const range = find("[data-eng-range]");
    const table = find("[data-eng-table-unit]");
    function grammar(n) {
        if (n % 100 >= 11 && n % 100 <= 14) {
            return 2;
        }
        return n % 10 === 1 ? 0 : n % 10 >= 2 && n % 10 <= 4 ? 1 : 2;
    }
    function ending(index, n) {
        return (index === 8 ? ["я", "и", "ь"] : ["", "а", "ов"])[grammar(n)];
    }
    function number(n, index) {
        let word = n < 20 ? small[n] : tens[Math.floor(n / 10)] + (n % 10 ? " " + small[n % 10] : "");
        if (index === 8 && grammar(n) === 0) {
            word = word.replace(/один$/, "одна");
        }
        if (index === 8 && grammar(n) === 1) {
            word = word.replace(/два$/, "две");
        }
        return word;
    }
    function speak(text, slow) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            return;
        }
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "ru-RU";
        utterance.rate = slow ? 0.65 : 1;
        const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        speechSynthesis.cancel();
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    // Only noninteractive SVG scale marks are drawn programmatically.
    function drawScale(group, max, major, minor, upper) {
        group.replaceChildren();
        const ns = "http://www.w3.org/2000/svg";
        for (let i = 0; i <= Math.floor(max / minor + 0.000001); i += 1) {
            const value = i * minor;
            const x = 45 + value / max * 910;
            const isMajor = Math.abs(value / major - Math.round(value / major)) < 0.000001;
            const line = document.createElementNS(ns, "line");
            line.setAttribute("x1", x);
            line.setAttribute("x2", x);
            line.setAttribute("y1", upper ? 27 : 153);
            line.setAttribute("y2", upper ? (isMajor ? 58 : 40) : (isMajor ? 122 : 140));
            line.setAttribute("stroke", "#27342f");
            line.setAttribute("stroke-width", isMajor ? 1.8 : 0.8);
            group.appendChild(line);
            if (isMajor) {
                const label = document.createElementNS(ns, "text");
                label.setAttribute("x", x);
                label.setAttribute("y", upper ? 77 : 112);
                label.setAttribute("text-anchor", "middle");
                label.setAttribute("font-size", "15");
                label.setAttribute("fill", "#17231f");
                label.textContent = Number(value.toFixed(4));
                group.appendChild(label);
            }
        }
    }
    function renderTable() {
        const index = Number(table.value);
        all("[data-eng-row]").forEach((cell) => {
            cell.children[0].textContent = units[index].stem;
            cell.children[1].textContent = ending(index, Number(cell.dataset.engRow));
        });
    }
    function render() {
        const unit = units[selected];
        const equivalent = quantity * unit.ratio;
        const rounded = Number(equivalent.toFixed(4));
        range.max = unit.max;
        range.value = quantity;
        find("[data-eng-primary]").textContent = `${quantity} ${unit.symbol}`;
        find("[data-eng-equivalent]").textContent = `${rounded} ${unit.other}`;
        find("[data-eng-comparison]").textContent = `${quantity} ${unit.symbol} ${Math.abs(equivalent - rounded) < 1e-9 ? "=" : "≈"} ${rounded} ${unit.other}`;
        find("[data-eng-number]").textContent = number(quantity, selected);
        find("[data-eng-stem]").textContent = unit.stem;
        find("[data-eng-ending]").textContent = ending(selected, quantity);
        find("[data-eng-english]").textContent = `— ${quantity} ${quantity === 1 ? unit.en : unit.plural || unit.en + "s"}`;
        find("[data-eng-case]").textContent = ["Nominative Singular", "Genitive Singular", "Genitive Plural"][grammar(quantity)];
        const width = quantity / unit.max * 910;
        find("[data-eng-fill]").setAttribute("width", width);
        const marker = find("[data-eng-marker]");
        marker.setAttribute("x1", 45 + width);
        marker.setAttribute("x2", 45 + width);
        find("[data-eng-minus]").disabled = quantity <= 1;
        find("[data-eng-plus]").disabled = quantity >= unit.max;
    }
    function configure() {
        const unit = units[selected];
        drawScale(find("[data-eng-top]"), unit.max, unit.major, unit.minor, true);
        drawScale(find("[data-eng-bottom]"), unit.max * unit.ratio, unit.otherMajor, unit.otherMinor, false);
        find("[data-eng-top-unit]").textContent = unit.symbol;
        find("[data-eng-bottom-unit]").textContent = unit.other;
        all("[data-eng-unit]").forEach((button) => {
            button.setAttribute("aria-pressed", String(Number(button.dataset.engUnit) === selected));
        });
        render();
    }
    all("[data-eng-unit]").forEach((button) => {
        button.addEventListener("click", () => {
            selected = Number(button.dataset.engUnit);
            quantity = Math.min(quantity, units[selected].max);
            configure();
            speak(units[selected].stem + ending(selected, 1), false);
        });
    });
    range.addEventListener("input", () => {
        quantity = Number(range.value);
        render();
    });
    find("[data-eng-minus]").addEventListener("click", () => {
        quantity = Math.max(1, quantity - 1);
        render();
    });
    find("[data-eng-plus]").addEventListener("click", () => {
        quantity = Math.min(units[selected].max, quantity + 1);
        render();
    });
    all("[data-eng-audio]").forEach((button) => {
        button.addEventListener("click", () => {
            speak(units[selected].stem + ending(selected, 1), button.dataset.engAudio === "slow");
        });
    });
    all("[data-eng-phrase-audio]").forEach((button) => {
        button.addEventListener("click", () => {
            speak(number(quantity, selected) + " " + units[selected].stem + ending(selected, quantity), button.dataset.engPhraseAudio === "slow");
        });
    });
    table.addEventListener("change", renderTable);
    configure();
    renderTable();
})();


// Engineering Workshop — Learning Center 02
(() => {
    const center = document.getElementById("eng-dimensions");
    if (!center) {
        return;
    }

    center.querySelectorAll("[data-dim-object]").forEach((object) => {
        const choices = Array.from(object.querySelectorAll("[data-dim-choice]"));
        const overlays = Array.from(object.querySelectorAll("[data-dim-overlay]"));
        const examples = Array.from(object.querySelectorAll("[data-dim-example]"));
        const title = object.querySelector("[data-dim-title]");
        const caption = object.querySelector("[data-dim-caption]");
        let selected = choices.findIndex((choice) => choice.getAttribute("aria-pressed") === "true");

        function speak(text, rate) {
            if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
                return;
            }
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text.replace(/\u0301/g, ""));
            utterance.lang = "ru-RU";
            utterance.rate = rate;
            const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (voice) {
                utterance.voice = voice;
            }
            nfCaptureModel(utterance);
        window.speechSynthesis.speak(utterance);
        }

        function render() {
            choices.forEach((choice, index) => {
                choice.setAttribute("aria-pressed", String(index === selected));
            });
            overlays.forEach((overlay, index) => {
                overlay.style.display = index === selected ? "" : "none";
            });
            examples.forEach((example, index) => {
                example.hidden = index !== selected;
                example.querySelector(".eng-dim-translation").hidden = true;
            });
            title.textContent = choices[selected].querySelector("strong").textContent;
            if (object.dataset.dimObject === "cube") {
                caption.textContent = selected === 4 ? "Hollow cube — wall thickness exaggerated" : "Cube with 20 cm edges";
            } else {
                caption.textContent = [0, 1, 8, 10, 11, 12, 15].includes(selected) ? "Flat circular cross-section — radius 10 cm" : "Sphere with a 10 cm radius";
            }
        }

        choices.forEach((choice, index) => {
            choice.addEventListener("click", () => {
                selected = index;
                render();
                speak(title.textContent, 1);
            });
        });
        object.querySelectorAll("[data-dim-audio]").forEach((button) => {
            button.addEventListener("click", () => {
                const text = button.hasAttribute("data-dim-word") ? title.textContent : examples[selected].querySelector("[data-dim-meaning]").textContent;
                speak(text, Number(button.dataset.dimAudio));
            });
        });
        examples.forEach((example) => {
            example.querySelector("[data-dim-meaning]").addEventListener("click", () => {
                const translation = example.querySelector(".eng-dim-translation");
                translation.hidden = !translation.hidden;
            });
        });
        render();
    });
})();


// Engineering Workshop — optional advanced preview.
(() => {
    const preview = document.getElementById("eng-advanced-preview");
    const trigger = document.querySelector("[data-eng-preview-open]");

    if (!preview || !trigger) {
        return;
    }

    trigger.addEventListener("click", () => {
        if (!preview.open) {
            preview.showModal();
        }
    });
})();


// Engineering Workshop — scroll without changing learner selections.
(() => {
    const workshop = document.getElementById("engineering-workshop");
    if (!workshop) {
        return;
    }

    const scrollPanel = workshop.closest(".energy-room-content");
    if (!scrollPanel) {
        return;
    }

    workshop.querySelectorAll("[data-eng-back-top]").forEach((button) => {
        button.addEventListener("click", () => {
            scrollPanel.scrollTo({
                top: 0,
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
            });
        });
    });
})();

// Mission Control — three independent, persistent restoration stations.
(() => {
    const root = document.getElementById("mission-control");
    if (!root) {
        return;
    }
    const find = (selector) => root.querySelector(selector);
    const stations = [...root.querySelectorAll(".mc-station")];
    const gauges = [...root.querySelectorAll(".mc-gauge")];
    const key = "numbers-mission-control-v2";
    const fresh = () => stations.map(() => ({ index: 0, solved: 0 }));
    let state = fresh();
    function valid(item) {
        return item && Number.isInteger(item.index) && Number.isInteger(item.solved)
            && item.index >= 0 && item.solved <= 10 && item.index <= item.solved
            && item.solved - item.index <= 1;
    }
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (Array.isArray(saved) && saved.length === 3 && saved.every(valid)) {
            state = saved;
        } else {
            const legacy = JSON.parse(localStorage.getItem("numbers-mission-control-v1"));
            if (legacy && Number.isInteger(legacy.index) && Number.isInteger(legacy.solved)) {
                const migrated = stations.map((station, i) => ({
                    index: Math.max(0, Math.min(10, legacy.index - i * 10)),
                    solved: Math.max(0, Math.min(10, legacy.solved - i * 10))
                }));
                if (migrated.every(valid)) {
                    state = migrated;
                }
            }
        }
    } catch (error) {
        console.warn("Mission progress unavailable", error);
    }
    state.forEach((item) => {
        if (item.solved === 10) {
            item.index = 10;
        }
    });
    const popup = find("#mc-popup");
    const vocabularyKey = "numbers-mission-control-vocabulary-v1";
    let seen = new Map();
    try {
        const savedVocabulary = JSON.parse(localStorage.getItem(vocabularyKey));
        if (Array.isArray(savedVocabulary)) {
            seen = new Map(savedVocabulary);
        }
    } catch (error) {
        console.warn("Mission vocabulary unavailable", error);
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(state));
        } catch (error) {
            console.warn("Mission progress could not be saved", error);
        }
    }
    function speak(text, rate = 0.9) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "ru-RU";
        utterance.rate = rate;
        const voice = speechSynthesis.getVoices().find((item) => item.lang.startsWith("ru"));
        if (voice) utterance.voice = voice;
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    function renderBank() {
        stations.forEach((station, i) => {
            const questions = [...station.querySelectorAll(".mc-question")];
            questions.slice(0, Math.min(10, state[i].index + 1)).forEach((question) => {
                question.querySelectorAll(".mc-word").forEach((word) => {
                    seen.set(word.dataset.mcRu, word.dataset.mcEn);
                });
            });
        });
        try {
            localStorage.setItem(vocabularyKey, JSON.stringify([...seen]));
        } catch (error) {
            console.warn("Mission vocabulary could not be saved", error);
        }
        const bank = find("#mc-bank-list");
        bank.replaceChildren();
        seen.forEach((en, ru) => {
            const entry = document.createElement("div");
            entry.className = "mc-bank-entry";
            const russian = document.createElement("span");
            russian.lang = "ru";
            russian.className = "mc-bank-ru";
            russian.textContent = ru;
            const english = document.createElement("span");
            english.className = "mc-bank-en";
            english.textContent = ` — ${en}`;
            entry.append(russian, english);
            bank.appendChild(entry);
        });
    }
    function renderStation(i) {
        const station = stations[i];
        const progress = state[i];
        const questions = [...station.querySelectorAll(".mc-question")];
        const transmit = station.querySelector(".mc-transmit");
        const feedback = station.querySelector(".mc-feedback");
        const gauge = gauges[i];
        const percent = progress.solved * 10;
        const complete = progress.index === 10;
        const accepted = progress.solved > progress.index;
        gauge.style.setProperty("--mc-level", percent <= 35 ? "#ff4545" : percent <= 70 ? "#ffda36" : "#39ff88");
        gauge.querySelector(".mc-arc").style.strokeDasharray = `${percent} 100`;
        gauge.querySelector(".mc-percent").textContent = `${percent}%`;
        gauge.querySelector(".mc-status").textContent = percent === 100 ? "RESTORED" : percent <= 35 ? "CRITICAL" : percent <= 70 ? "CAUTION" : "STRONG";
        gauge.querySelector(".mc-count").textContent = `${progress.solved} of 10 challenges`;
        gauge.classList.toggle("mc-active", false);
        questions.forEach((question, n) => {
            question.hidden = complete || n !== progress.index;
        });
        station.querySelector(".mc-system-complete").hidden = !complete;
        station.querySelector(".mc-station-questions").hidden = complete;
        feedback.hidden = complete;
        transmit.hidden = complete;
        feedback.textContent = "";
        feedback.classList.toggle("mc-success", accepted);
        transmit.classList.toggle("mc-next", accepted);
        if (!complete) {
            const question = questions[progress.index];
            const select = question.querySelector("select");
            select.disabled = accepted;
            if (accepted) {
                select.value = question.dataset.answer;
                feedback.textContent = `Transmission Accepted! ${question.dataset.response} ${question.dataset.hint} System strength +10 percentage points.`;
            }
            transmit.textContent = accepted ? "Next Question" : "Transmit Response";
            transmit.disabled = !accepted && !select.value;
        }
        find("#mc-complete").hidden = !state.every((item) => item.solved === 10);
    }
    stations.forEach((station, i) => {
        const questions = [...station.querySelectorAll(".mc-question")];
        const transmit = station.querySelector(".mc-transmit");
        const feedback = station.querySelector(".mc-feedback");
        questions.forEach((question) => {
            question.querySelector("select").addEventListener("change", () => {
                feedback.textContent = "";
                transmit.disabled = !question.querySelector("select").value;
            });
        });
        transmit.addEventListener("click", () => {
            const progress = state[i];
            if (progress.index >= 10) {
                return;
            }
            if (progress.solved > progress.index) {
                progress.index += 1;
            } else {
                const question = questions[progress.index];
                if (question.querySelector("select").value !== question.dataset.answer) {
                    feedback.textContent = `Try again. ${question.dataset.hint}`;
                    return;
                }
                progress.solved += 1;
                if (progress.solved === 10) {
                    progress.index = 10;
                }
            }
            save();
            renderStation(i);
            renderBank();
        });
    });
    root.querySelectorAll(".mc-word").forEach((word) => {
        word.addEventListener("click", () => {
            find("#mc-popup-ru").textContent = word.dataset.mcRu;
            find("#mc-popup-en").textContent = word.dataset.mcEn;
            popup.showModal();
        });
    });
    root.querySelectorAll("[data-mc-say]").forEach((button) => {
        button.addEventListener("click", () => speak(button.dataset.mcSay, button.dataset.slow ? 0.65 : 0.9));
    });
    find("#mc-popup-hear").addEventListener("click", () => speak(find("#mc-popup-ru").textContent));
    find("#mc-popup-close").addEventListener("click", () => popup.close());
    stations.forEach((station, i) => {
        station.querySelector(".mc-station-reset").addEventListener("click", () => {
            if (state[i].solved !== 10) {
                return;
            }
            state[i] = { index: 0, solved: 0 };
            station.querySelectorAll(".mc-question select").forEach((select) => {
                select.value = "";
                select.disabled = false;
            });
            save();
            renderStation(i);
            renderBank();
        });
    });
    stations.forEach((station, i) => renderStation(i));
    renderBank();
    save();
})();

// Crew Café — all dialogue variants, vocabulary and controls are authored in HTML.
(() => {
    const root = document.getElementById("crew-cafe");
    if (!root) {
        return;
    }
    const all = (selector) => Array.from(root.querySelectorAll(selector));
    const steps = all("[data-cafe-step]");
    const scrollPanel = root.closest(".energy-room-content");
    const key = "numbers-crew-cafe-v1";
    let choices = Array(7).fill(null);
    let stage = 0;
    let encountered = new Set();
    try {
        const saved = JSON.parse(localStorage.getItem(key) || "{}");
        if (Array.isArray(saved.choices) && saved.choices.length === 7) {
            choices = saved.choices;
            stage = Math.max(0, Math.min(7, Number(saved.stage) || 0));
        }
        encountered = new Set(saved.encountered || []);
    } catch (error) {
        console.warn("Café progress unavailable", error);
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify({ choices, stage, encountered: [...encountered] }));
        } catch (error) {
            console.warn("Café progress could not be saved", error);
        }
    }
    function top() {
        scrollPanel.scrollTo({ top: 0, behavior: "smooth" });
    }
    function sugarApplies() {
        return choices[0] !== null && choices[0] < 3 && [1, 2].includes(choices[3]);
    }
    function render() {
        const kind = choices[0] < 3 ? "hot" : "cold";
        steps.forEach((step, i) => {
            step.hidden = i > stage || (i === 4 && !sugarApplies());
        });
        all("[data-cafe-drink]").forEach((el) => {
            el.hidden = Number(el.dataset.cafeDrink) !== choices[0];
        });
        all("[data-cafe-kind]").forEach((el) => {
            el.hidden = el.dataset.cafeKind !== kind;
        });
        all("[data-cafe-reaction]").forEach((el) => {
            const [i, value] = el.dataset.cafeReaction.split(":").map(Number);
            el.hidden = choices[i] !== value;
        });
        all(".cafe-choice").forEach((button) => {
            const i = Number(button.closest("[data-cafe-step]").dataset.cafeStep);
            const selected = choices[i] === Number(button.dataset.choice);
            button.setAttribute("aria-pressed", String(selected));
            button.textContent = selected ? "Selected ✓" : "Choose";
            button.closest(".cafe-option").classList.toggle("is-selected", selected);
        });
        all("[data-cafe-next]").forEach((button) => {
            const i = Number(button.closest("[data-cafe-step]").dataset.cafeStep);
            button.disabled = choices[i] === null;
            button.hidden = i < stage;
        });
        all(".cafe-word").forEach((word) => {
            const hiddenParent = word.closest("[hidden]");
            if (!hiddenParent || hiddenParent === root) {
                encountered.add(word.textContent.trim());
            }
        });
        all("[data-cafe-bank]").forEach((item) => {
            item.hidden = !encountered.has(item.dataset.cafeBank);
        });
        save();
    }
    function speak(text, rate) {
        const status = root.querySelector(".cafe-audio-status");
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            status.textContent = "Russian speech is unavailable in this browser.";
            return;
        }
        const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("ru"));
        if (!voice) {
            status.textContent = "A Russian speech voice is required. Please enable one in your browser or system.";
            return;
        }
        status.textContent = "";
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "ru-RU";
        utterance.voice = voice;
        utterance.rate = rate;
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    root.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button) {
            return;
        }
        const gloss = root.querySelector(".cafe-gloss");
        if (button.matches(".cafe-word")) {
            gloss.querySelector(".conversation-gloss-text").textContent = `${button.textContent} — ${button.dataset.gloss}`;
            const pronunciation = gloss.querySelector(".conversation-pron-open");
            const words = button.textContent.toLowerCase().match(/[а-яё]+/g) || [];
            const available = Array.from(document.querySelectorAll("[data-pron-word]")).filter((item) => words.includes(item.dataset.pronWord));
            pronunciation.dataset.words = available.map((item) => item.dataset.pronWord).join(" ");
            pronunciation.hidden = available.length === 0;
            gloss.hidden = false;
            speak(button.textContent, 1);
            return;
        }
        gloss.hidden = true;
        if (button.matches("[data-cafe-top]")) {
            top();
        } else if (button.matches(".cafe-choice")) {
            const i = Number(button.closest("[data-cafe-step]").dataset.cafeStep);
            choices[i] = Number(button.dataset.choice);
            if (stage === 4 && !sugarApplies()) {
                stage = 5;
            }
            if (stage > 4 && sugarApplies() && choices[4] === null) {
                stage = 4;
            }
            render();
        } else if (button.matches("[data-cafe-next]")) {
            const i = Number(button.closest("[data-cafe-step]").dataset.cafeStep);
            if (choices[i] === null) {
                return;
            }
            stage = i === 3 && !sugarApplies() ? 5 : i + 1;
            render();
            steps[stage].scrollIntoView({ behavior: "smooth", block: "start" });
        } else if (button.matches("[data-cafe-audio]")) {
            const text = Array.from(button.closest(".cafe-audio").parentElement.querySelectorAll(".cafe-word")).map((word) => word.textContent.trim()).join(" ");
            speak(text, Number(button.dataset.cafeAudio));
        } else if (button.id === "cafe-bank-toggle") {
            const bank = root.querySelector("#cafe-bank");
            bank.open = !bank.open;
            button.setAttribute("aria-expanded", String(bank.open));
        } else if (button.id === "cafe-reset") {
            choices = Array(7).fill(null);
            stage = 0;
            render();
            top();
        }
    });
    root.querySelector("#cafe-english").addEventListener("change", (event) => {
        root.classList.toggle("cafe-no-english", !event.target.checked);
    });
    render();
})();

// Ship Library — all dialogue variants, vocabulary and controls are authored in HTML.
(() => {
    const root = document.getElementById("ship-library");
    if (!root) {
        return;
    }
    const all = (selector) => Array.from(root.querySelectorAll(selector));
    const steps = all("[data-lib-step]");
    const scrollPanel = root.closest(".energy-room-content");
    const key = "numbers-ship-library-v1";
    let choices = Array(7).fill(null);
    let stage = 0;
    let encountered = new Set();
    try {
        const saved = JSON.parse(localStorage.getItem(key) || "{}");
        if (Array.isArray(saved.choices) && saved.choices.length === 7) {
            choices = saved.choices;
            stage = Math.max(0, Math.min(7, Number(saved.stage) || 0));
        }
        encountered = new Set(saved.encountered || []);
    } catch (error) {
        console.warn("Café progress unavailable", error);
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify({ choices, stage, encountered: [...encountered] }));
        } catch (error) {
            console.warn("Café progress could not be saved", error);
        }
    }
    function top() {
        scrollPanel.scrollTo({ top: 0, behavior: "smooth" });
    }
    function render() {
        const kind = choices[0] === 9 ? "audio" : [1, 6, 7, 8].includes(choices[0]) ? "short" : "print";
        steps.forEach((step, i) => {
            step.hidden = i > stage;
        });
        all("[data-lib-genre]").forEach((el) => {
            el.hidden = Number(el.dataset.libGenre) !== choices[0];
        });
        all("[data-lib-kind]").forEach((el) => {
            el.hidden = el.dataset.libKind !== kind;
        });
        all("[data-lib-reaction]").forEach((el) => {
            const [i, value] = el.dataset.libReaction.split(":").map(Number);
            el.hidden = choices[i] !== value;
        });
        all(".cafe-choice").forEach((button) => {
            const i = Number(button.closest("[data-lib-step]").dataset.libStep);
            const selected = choices[i] === Number(button.dataset.choice);
            button.setAttribute("aria-pressed", String(selected));
            button.textContent = selected ? "Selected ✓" : "Choose";
            button.closest(".cafe-option").classList.toggle("is-selected", selected);
        });
        all("[data-lib-next]").forEach((button) => {
            const i = Number(button.closest("[data-lib-step]").dataset.libStep);
            button.disabled = choices[i] === null;
            button.hidden = i < stage;
        });
        all(".cafe-word").forEach((word) => {
            const hiddenParent = word.closest("[hidden]");
            if (!hiddenParent || hiddenParent === root) {
                encountered.add(word.textContent.trim());
            }
        });
        all("[data-lib-bank]").forEach((item) => {
            item.hidden = !encountered.has(item.dataset.libBank);
        });
        save();
    }
    function speak(text, rate) {
        const status = root.querySelector(".cafe-audio-status");
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            status.textContent = "Russian speech is unavailable in this browser.";
            return;
        }
        const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("ru"));
        if (!voice) {
            status.textContent = "A Russian speech voice is required. Please enable one in your browser or system.";
            return;
        }
        status.textContent = "";
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "ru-RU";
        utterance.voice = voice;
        utterance.rate = rate;
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    root.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button) {
            return;
        }
        const gloss = root.querySelector(".cafe-gloss");
        if (button.matches(".cafe-word")) {
            gloss.querySelector(".conversation-gloss-text").textContent = `${button.textContent} — ${button.dataset.gloss}`;
            const pronunciation = gloss.querySelector(".conversation-pron-open");
            const words = button.textContent.toLowerCase().match(/[а-яё]+/g) || [];
            const available = Array.from(document.querySelectorAll("[data-pron-word]")).filter((item) => words.includes(item.dataset.pronWord));
            pronunciation.dataset.words = available.map((item) => item.dataset.pronWord).join(" ");
            pronunciation.hidden = available.length === 0;
            gloss.hidden = false;
            speak(button.textContent, 1);
            return;
        }
        gloss.hidden = true;
        if (button.matches("[data-lib-top]")) {
            top();
        } else if (button.matches(".cafe-choice")) {
            const i = Number(button.closest("[data-lib-step]").dataset.libStep);
            choices[i] = Number(button.dataset.choice);
            // Earlier selections remain editable; reset only incompatible downstream choices.
            if (i === 0 && stage > 0) {
                choices = choices.map((value, index) => index === 0 ? value : null);
                stage = 1;
            }
            render();
        } else if (button.matches("[data-lib-next]")) {
            const i = Number(button.closest("[data-lib-step]").dataset.libStep);
            if (choices[i] === null) {
                return;
            }
            stage = i + 1;
            render();
            steps[stage].scrollIntoView({ behavior: "smooth", block: "start" });
        } else if (button.matches("[data-lib-audio]")) {
            const text = Array.from(button.closest(".cafe-audio").parentElement.querySelectorAll(".cafe-russian .cafe-word")).map((word) => word.textContent.trim()).join(" ");
            speak(text, Number(button.dataset.libAudio));
        } else if (button.id === "lib-bank-toggle") {
            const bank = root.querySelector("#lib-bank");
            bank.open = !bank.open;
            button.setAttribute("aria-expanded", String(bank.open));
        } else if (button.id === "lib-reset") {
            choices = Array(7).fill(null);
            stage = 0;
            render();
            top();
        }
    });
    root.querySelector("#lib-english").addEventListener("change", (event) => {
        root.classList.toggle("cafe-no-english", !event.target.checked);
    });
    new MutationObserver(() => {
        if (!root.hidden) {
            render();
        }
    }).observe(root, { attributes: true, attributeFilter: ["hidden"] });
    render();
})();

// Observation Lounge — all dialogue variants, vocabulary and controls are authored in HTML.
(() => {
    const root = document.getElementById("observation-lounge");
    if (!root) {
        return;
    }
    const all = (selector) => Array.from(root.querySelectorAll(selector));
    const steps = all("[data-lounge-step]");
    const scrollPanel = root.closest(".energy-room-content");
    const key = "numbers-observation-lounge-v1";
    let choices = Array(7).fill(null);
    let stage = 0;
    let encountered = new Set();
    try {
        const saved = JSON.parse(localStorage.getItem(key) || "{}");
        if (Array.isArray(saved.choices) && saved.choices.length === 7) {
            choices = saved.choices;
            stage = Math.max(0, Math.min(7, Number(saved.stage) || 0));
        }
        encountered = new Set(saved.encountered || []);
    } catch (error) {
        console.warn("Lounge progress unavailable", error);
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify({ choices, stage, encountered: [...encountered] }));
        } catch (error) {
            console.warn("Lounge progress could not be saved", error);
        }
    }
    function top() {
        scrollPanel.scrollTo({ top: 0, behavior: "smooth" });
    }
    function render() {
        steps.forEach((step, i) => {
            step.hidden = i > stage;
        });
        all("[data-lounge-reaction]").forEach((el) => {
            const [i, value] = el.dataset.loungeReaction.split(":").map(Number);
            el.hidden = choices[i] !== value;
        });
        all(".cafe-choice").forEach((button) => {
            const i = Number(button.closest("[data-lounge-step]").dataset.loungeStep);
            const selected = choices[i] === Number(button.dataset.choice);
            button.setAttribute("aria-pressed", String(selected));
            button.textContent = selected ? "Selected ✓" : "Choose";
            button.closest(".cafe-option").classList.toggle("is-selected", selected);
        });
        all("[data-lounge-next]").forEach((button) => {
            const i = Number(button.closest("[data-lounge-step]").dataset.loungeStep);
            button.disabled = choices[i] === null;
            button.hidden = i < stage;
        });
        all(".cafe-word").forEach((word) => {
            const hiddenParent = word.closest("[hidden]");
            if (!hiddenParent || hiddenParent === root) {
                encountered.add(word.textContent.trim());
            }
        });
        all("[data-lounge-bank]").forEach((item) => {
            item.hidden = !encountered.has(item.dataset.loungeBank);
        });
        save();
    }
    function speak(text, rate) {
        const status = root.querySelector(".cafe-audio-status");
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            status.textContent = "Russian speech is unavailable in this browser.";
            return;
        }
        const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("ru"));
        if (!voice) {
            status.textContent = "A Russian speech voice is required. Please enable one in your browser or system.";
            return;
        }
        status.textContent = "";
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "ru-RU";
        utterance.voice = voice;
        utterance.rate = rate;
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    root.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button) {
            return;
        }
        const gloss = root.querySelector(".cafe-gloss");
        if (button.matches(".cafe-word")) {
            gloss.querySelector(".conversation-gloss-text").textContent = `${button.textContent} — ${button.dataset.gloss}`;
            const pronunciation = gloss.querySelector(".conversation-pron-open");
            const words = button.textContent.toLowerCase().match(/[а-яё]+/g) || [];
            const available = Array.from(document.querySelectorAll("[data-pron-word]")).filter((item) => words.includes(item.dataset.pronWord));
            pronunciation.dataset.words = available.map((item) => item.dataset.pronWord).join(" ");
            pronunciation.hidden = available.length === 0;
            gloss.hidden = false;
            speak(button.textContent, 1);
            return;
        }
        gloss.hidden = true;
        if (button.matches("[data-lounge-top]")) {
            top();
        } else if (button.matches(".cafe-choice")) {
            const i = Number(button.closest("[data-lounge-step]").dataset.loungeStep);
            choices[i] = Number(button.dataset.choice);
            render();
        } else if (button.matches("[data-lounge-next]")) {
            const i = Number(button.closest("[data-lounge-step]").dataset.loungeStep);
            if (choices[i] === null) {
                return;
            }
            stage = i + 1;
            render();
            steps[stage].scrollIntoView({ behavior: "smooth", block: "start" });
        } else if (button.matches("[data-lounge-audio]")) {
            const text = Array.from(button.closest(".cafe-audio").parentElement.querySelectorAll(".cafe-russian .cafe-word")).map((word) => word.textContent.trim()).join(" ");
            speak(text, Number(button.dataset.loungeAudio));
        } else if (button.id === "lounge-bank-toggle") {
            const bank = root.querySelector("#lounge-bank");
            bank.open = !bank.open;
            button.setAttribute("aria-expanded", String(bank.open));
        } else if (button.id === "lounge-reset") {
            choices = Array(7).fill(null);
            stage = 0;
            render();
            top();
        }
    });
    root.querySelector("#lounge-english").addEventListener("change", (event) => {
        root.classList.toggle("cafe-no-english", !event.target.checked);
    });
    new MutationObserver(() => {
        if (!root.hidden) {
            render();
        }
    }).observe(root, { attributes: true, attributeFilter: ["hidden"] });
    render();
})();


// Shared optional backwards pronunciation builder for all three conversations.
(() => {
    const dialog = document.getElementById("conversation-pron-dialog");
    if (!dialog) {
        return;
    }
    const cards = Array.from(dialog.querySelectorAll("[data-pron-word]"));
    document.querySelectorAll(".conversation-pron-open").forEach((button) => {
        button.addEventListener("click", (event) => {
            event.stopPropagation();
            const selected = button.dataset.words.split(" ");
            cards.forEach((card) => {
                card.hidden = !selected.includes(card.dataset.pronWord);
                card.querySelectorAll(".conversation-pron-stage").forEach((stage, index) => {
                    stage.hidden = index !== 0;
                });
                card.querySelector(".conversation-pron-next").hidden = false;
            });
            dialog.querySelector("form[method=dialog] button").textContent = button.hasAttribute("data-tr-pron") ? "Back to the Game" : "Back to Conversation";
            dialog.showModal();
        });
    });
    dialog.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button) {
            return;
        }
        if (button.matches(".conversation-pron-next")) {
            const card = button.closest("[data-pron-word]");
            const remaining = Array.from(card.querySelectorAll(".conversation-pron-stage[hidden]"));
            if (remaining.length) {
                remaining[0].hidden = false;
            }
            button.hidden = remaining.length <= 1;
        }
        if (button.dataset.pronAudio && window.speechSynthesis && window.SpeechSynthesisUtterance) {
            const speech = window.speechSynthesis;
            speech.cancel();
            const utterance = new SpeechSynthesisUtterance(button.dataset.pronAudio);
            utterance.lang = "ru-RU";
            utterance.rate = Number(button.dataset.pronRate || 0.65);
            const voice = speech.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (voice) {
                utterance.voice = voice;
            }
            nfCaptureModel(utterance);
        speech.speak(utterance);
        }
    });
    dialog.addEventListener("close", () => {
        window.speechSynthesis?.cancel();
    });
})();

// Captain's Conference Room — static HTML controls, independent saved briefing.
(() => {
    const root = document.getElementById('captain-conference');
    if (!root) return;
    const find = (selector) => root.querySelector(selector);
    const all = (selector) => Array.from(root.querySelectorAll(selector));
    const steps = all('[data-cf-stage]');
    const key = 'numbers-captain-conference-v1';
    const limits = [3, 3, 2, 3, 3, 3, 3, 2];
    let choices = Array(8).fill(null);
    let stage = 0;
    let approved = false;
    let encountered = new Set();
    try {
        const saved = JSON.parse(localStorage.getItem(key) || '{}');
        if (Array.isArray(saved.choices)) {
            choices = limits.map((limit, i) => Number.isInteger(saved.choices[i]) && saved.choices[i] >= 0 && saved.choices[i] < limit ? saved.choices[i] : null);
        }
        stage = Math.min(7, Math.max(0, Number(saved.stage) || 0));
        approved = saved.approved === true;
        encountered = new Set(Array.isArray(saved.encountered) ? saved.encountered : []);
    } catch (error) {
        console.warn('Conference progress unavailable.', error);
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify({ choices, stage, approved, encountered: [...encountered] }));
        } catch (error) {
            console.warn('Conference progress could not be saved.', error);
        }
    }
    function plan() {
        let destination = choices[1];
        let speed = choices[2] === null ? null : [60, 120][choices[2]];
        let crew = choices[4] === null ? null : [4, 6, 8][choices[4]];
        if (choices[5] === 1) destination = 0;
        if (choices[5] === 2) speed = 60;
        if (choices[6] === 1 || choices[6] === 2) {
            destination = 0;
            speed = 60;
        }
        if (choices[6] === 2) crew = 4;
        const distance = destination === null ? null : [120, 240, 360][destination];
        const time = distance === null || speed === null ? null : distance * 2 / speed;
        const fuel = time === null ? null : 100 - distance * 2 / 120 * (speed === 60 ? 10 : 20);
        const oxygen = time === null || crew === null ? null : 200 - time * crew * 2;
        const energy = time === null ? null : (stage >= 5 ? 90 : 100) - time * 5;
        const reserve = choices[3] === null ? null : [10, 20, 30][choices[3]];
        const feasible = [fuel, oxygen, energy, reserve].every(value => value !== null) && fuel >= reserve && oxygen >= 0 && energy >= 0;
        return { destination, distance, speed, crew, time, fuel, oxygen, energy, reserve, feasible };
    }
    function metric(id, value, suffix = '') {
        find('#cf-' + id).textContent = value === null || value === undefined ? '—' : value + suffix;
    }
    function render() {
        const data = plan();
        metric('objective', ['Exploration', 'Equipment delivery', 'Satellite inspection'][choices[0]]);
        metric('destination', ['Alpha', 'Beta', 'Gamma'][data.destination]);
        metric('distance', data.distance, ' km');
        metric('time', data.time, ' h');
        metric('fuel', data.fuel, ' units');
        metric('oxygen', data.oxygen, ' units');
        metric('energy', data.energy, ' units');
        metric('reserve', data.reserve, ' units');
        find('#cf-status').textContent = stage < 4 ? 'Planning in progress.' : data.feasible ? 'Resources support this plan.' : 'Review the plan: fuel reserve, oxygen or energy may be insufficient.';
        steps.forEach((step, i) => {
            step.hidden = i > stage;
            step.querySelectorAll('[data-cf-if]').forEach(item => {
                const [index, value] = item.dataset.cfIf.split(':').map(Number);
                item.hidden = choices[index] !== value;
            });
            step.querySelectorAll('[data-cf-choice]').forEach(button => {
                const selected = choices[i] === Number(button.dataset.cfChoice);
                button.setAttribute('aria-pressed', String(selected));
                button.closest('.cf-option').classList.toggle('is-selected', selected);
            });
            const next = step.querySelector('[data-cf-next]');
            next.disabled = choices[i] === null;
            const feedback = step.querySelector('.cf-feedback');
            feedback.textContent = choices[i] === null ? '' : 'Recommendation recorded. You may change it at any time.';
            if (i === 7 && choices[i] === 0 && !data.feasible) {
                feedback.textContent = 'Арджун: План нужно изменить. — The plan needs revision. Return to an earlier choice or choose a shorter route in stage 7.';
            }
            if (i === 7 && choices[i] === 1) {
                feedback.textContent = 'Review the mission display and revise any earlier recommendation.';
            }
            if (!step.hidden) {
                step.querySelectorAll('.cf-word').forEach(button => {
                    if (!button.closest('[hidden]')) encountered.add(button.textContent.trim());
                });
            }
        });
        // The station itself can be hidden while initializing; record visible stage content on entry.
        all('[data-cf-bank]').forEach(item => {
            item.hidden = !encountered.has(item.dataset.cfBank);
        });
        find('#cf-complete').hidden = !(approved && data.feasible && choices[7] === 0);
        save();
    }
    function speak(text, rate) {
        const status = find('#cf-audio-status');
        const speech = window.speechSynthesis;
        if (!speech || !window.SpeechSynthesisUtterance) {
            status.textContent = 'Speech playback is unavailable.';
            return;
        }
        const voice = speech.getVoices().find(item => item.lang.toLowerCase().startsWith('ru'));
        if (!voice) {
            status.textContent = 'Please enable a Russian speech voice.';
            return;
        }
        status.textContent = '';
        speech.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ru-RU';
        utterance.voice = voice;
        utterance.rate = rate;
        nfCaptureModel(utterance);
        speech.speak(utterance);
    }
    function top() {
        root.closest('.energy-room-content').scrollTo({ top: 0, behavior: 'smooth' });
    }
    root.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        const gloss = find('.cf-gloss');
        if (button.matches('.cf-word')) {
            find('#cf-gloss-text').textContent = button.textContent + ' — ' + button.dataset.gloss;
            const words = button.textContent.toLowerCase().match(/[а-яё]+/g) || [];
            const available = Array.from(document.querySelectorAll('[data-pron-word]')).filter(card => words.includes(card.dataset.pronWord));
            const opener = gloss.querySelector('.conversation-pron-open');
            opener.dataset.words = available.map(card => card.dataset.pronWord).join(' ');
            opener.hidden = !available.length;
            gloss.hidden = false;
            speak(button.textContent, 1);
        } else if (button.matches('[data-cf-close]')) {
            gloss.hidden = true;
        } else if (button.matches('[data-cf-say]')) {
            speak(button.dataset.cfSay, Number(button.dataset.rate));
        } else if (button.matches('[data-cf-top]')) {
            top();
        } else if (button.matches('[data-cf-choice]')) {
            const i = Number(button.closest('[data-cf-stage]').dataset.cfStage);
            choices[i] = Number(button.dataset.cfChoice);
            approved = false;
            render();
        } else if (button.matches('[data-cf-next]')) {
            const i = Number(button.closest('[data-cf-stage]').dataset.cfStage);
            if (choices[i] === null) return;
            if (i < 7) {
                stage = Math.max(stage, i + 1);
                render();
                steps[i + 1].scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
                approved = choices[7] === 0 && plan().feasible;
                render();
                if (approved) find('#cf-complete').scrollIntoView({ behavior: 'smooth', block: 'start' });
                else if (choices[7] === 1) top();
            }
        } else if (button.id === 'cf-reset') {
            if (!window.confirm('Reset only this conference briefing and its vocabulary bank?')) return;
            choices = Array(8).fill(null);
            stage = 0;
            approved = false;
            encountered.clear();
            gloss.hidden = true;
            render();
            top();
        }
    });
    find('#cf-english').addEventListener('change', event => {
        root.classList.toggle('cf-no-english', !event.target.checked);
    });
    new MutationObserver(() => {
        if (!root.hidden) render();
    }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
    render();
})();


// Treasures of Russia — fixed HTML tiles, adaptive vocabulary and persistent boards.
(() => {
    const root = document.getElementById("russia-treasures");
    if (!root) return;
    const key = "numbers-door1-treasures-v1";
    const vocabulary = [
    [
        "стул",
        "chair",
        0
    ],
    [
        "стол",
        "table",
        0
    ],
    [
        "шкаф",
        "cabinet",
        0
    ],
    [
        "ключ",
        "key",
        0
    ],
    [
        "холодильник",
        "refrigerator",
        0
    ],
    [
        "брат",
        "brother",
        0
    ],
    [
        "сын",
        "son",
        0
    ],
    [
        "отец",
        "father",
        0
    ],
    [
        "дедушка",
        "grandfather",
        0
    ],
    [
        "дядя",
        "uncle",
        0
    ],
    [
        "внук",
        "grandson",
        0
    ],
    [
        "ребёнок",
        "child",
        0
    ],
    [
        "дом",
        "house",
        0
    ],
    [
        "этаж",
        "floor",
        0
    ],
    [
        "кабинет",
        "office",
        0
    ],
    [
        "магазин",
        "store",
        0
    ],
    [
        "ресторан",
        "restaurant",
        0
    ],
    [
        "аэропорт",
        "airport",
        0
    ],
    [
        "вокзал",
        "station",
        0
    ],
    [
        "поезд",
        "train",
        0
    ],
    [
        "вагон",
        "railcar",
        0
    ],
    [
        "автобус",
        "bus",
        0
    ],
    [
        "самолёт",
        "airplane",
        0
    ],
    [
        "билет",
        "ticket",
        0
    ],
    [
        "чемодан",
        "suitcase",
        0
    ],
    [
        "телефон",
        "phone",
        0
    ],
    [
        "компьютер",
        "computer",
        0
    ],
    [
        "экран",
        "screen",
        0
    ],
    [
        "урок",
        "lesson",
        0
    ],
    [
        "вопрос",
        "question",
        0
    ],
    [
        "ответ",
        "answer",
        0
    ],
    [
        "карандаш",
        "pencil",
        0
    ],
    [
        "день",
        "day",
        0
    ],
    [
        "лампа",
        "lamp",
        0
    ],
    [
        "чашка",
        "cup",
        0
    ],
    [
        "тарелка",
        "plate",
        0
    ],
    [
        "ложка",
        "spoon",
        0
    ],
    [
        "вилка",
        "fork",
        0
    ],
    [
        "сестра",
        "sister",
        0
    ],
    [
        "дочь",
        "daughter",
        0
    ],
    [
        "мать",
        "mother",
        0
    ],
    [
        "бабушка",
        "grandmother",
        0
    ],
    [
        "тётя",
        "aunt",
        0
    ],
    [
        "внучка",
        "granddaughter",
        0
    ],
    [
        "девочка",
        "girl",
        0
    ],
    [
        "комната",
        "room",
        0
    ],
    [
        "квартира",
        "apartment",
        0
    ],
    [
        "дверь",
        "door",
        0
    ],
    [
        "улица",
        "street",
        0
    ],
    [
        "школа",
        "school",
        0
    ],
    [
        "библиотека",
        "library",
        0
    ],
    [
        "аптека",
        "pharmacy",
        0
    ],
    [
        "машина",
        "car",
        0
    ],
    [
        "остановка",
        "stop",
        0
    ],
    [
        "станция",
        "station",
        0
    ],
    [
        "дорога",
        "road",
        0
    ],
    [
        "сумка",
        "bag",
        0
    ],
    [
        "платформа",
        "platform",
        0
    ],
    [
        "клавиатура",
        "keyboard",
        0
    ],
    [
        "мышь",
        "mouse",
        0
    ],
    [
        "камера",
        "camera",
        0
    ],
    [
        "книга",
        "book",
        0
    ],
    [
        "тетрадь",
        "notebook",
        0
    ],
    [
        "ручка",
        "pen",
        0
    ],
    [
        "страница",
        "page",
        0
    ],
    [
        "неделя",
        "week",
        0
    ],
    [
        "окно",
        "window",
        0
    ],
    [
        "зеркало",
        "mirror",
        0
    ],
    [
        "кресло",
        "armchair",
        0
    ],
    [
        "одеяло",
        "blanket",
        0
    ],
    [
        "полотенце",
        "towel",
        0
    ],
    [
        "имя",
        "name",
        0
    ],
    [
        "отчество",
        "patronymic",
        0
    ],
    [
        "лицо",
        "face",
        0
    ],
    [
        "поколение",
        "generation",
        0
    ],
    [
        "семейство",
        "family group",
        0
    ],
    [
        "существо",
        "being",
        0
    ],
    [
        "животное",
        "animal",
        0
    ],
    [
        "здание",
        "building",
        0
    ],
    [
        "село",
        "village",
        0
    ],
    [
        "место",
        "place",
        0
    ],
    [
        "помещение",
        "room or premises",
        0
    ],
    [
        "общежитие",
        "dormitory",
        0
    ],
    [
        "кафе",
        "café",
        0
    ],
    [
        "отделение",
        "branch",
        0
    ],
    [
        "такси",
        "taxi",
        0
    ],
    [
        "колесо",
        "wheel",
        0
    ],
    [
        "сиденье",
        "seat",
        0
    ],
    [
        "судно",
        "vessel",
        0
    ],
    [
        "крыло",
        "wing",
        0
    ],
    [
        "расписание",
        "schedule",
        0
    ],
    [
        "устройство",
        "device",
        0
    ],
    [
        "сообщение",
        "message",
        0
    ],
    [
        "приложение",
        "application",
        0
    ],
    [
        "слово",
        "word",
        0
    ],
    [
        "упражнение",
        "exercise",
        0
    ],
    [
        "задание",
        "task",
        0
    ],
    [
        "письмо",
        "letter",
        0
    ],
    [
        "яблоко",
        "apple",
        0
    ],
    [
        "кофе",
        "coffee",
        1
    ],
    [
        "чай",
        "tea",
        1
    ],
    [
        "сахар",
        "sugar",
        1
    ],
    [
        "хлеб",
        "bread",
        1
    ],
    [
        "сыр",
        "cheese",
        1
    ],
    [
        "бутылка",
        "bottle",
        1
    ],
    [
        "глава",
        "chapter",
        1
    ],
    [
        "путешествие",
        "journey",
        1
    ],
    [
        "оборудование",
        "equipment",
        1
    ],
    [
        "спутник",
        "satellite",
        1
    ],
    [
        "данные",
        "data",
        1
    ],
    [
        "топливо",
        "fuel",
        1
    ],
    [
        "кислород",
        "oxygen",
        1
    ],
    [
        "расстояние",
        "distance",
        1
    ],
    [
        "время",
        "time",
        1
    ],
    [
        "экипаж",
        "crew",
        1
    ],
    [
        "резерв",
        "reserve",
        1
    ],
    [
        "скорость",
        "speed",
        1
    ],
    [
        "час",
        "hour",
        1
    ],
    [
        "рубль",
        "ruble",
        1
    ],
    [
        "сумма",
        "amount",
        2
    ],
    [
        "число",
        "number",
        2
    ],
    [
        "процент",
        "percent",
        2
    ],
    [
        "метр",
        "meter",
        2
    ],
    [
        "сантиметр",
        "centimeter",
        2
    ],
    [
        "миллиметр",
        "millimeter",
        2
    ],
    [
        "километр",
        "kilometer",
        2
    ],
    [
        "миля",
        "mile",
        2
    ],
    [
        "дюйм",
        "inch",
        2
    ],
    [
        "ярд",
        "yard",
        2
    ],
    [
        "грамм",
        "gram",
        2
    ],
    [
        "литр",
        "liter",
        2
    ],
    [
        "куб",
        "cube",
        2
    ],
    [
        "сфера",
        "sphere",
        2
    ],
    [
        "шар",
        "solid ball",
        2
    ],
    [
        "радиус",
        "radius",
        2
    ],
    [
        "диаметр",
        "diameter",
        2
    ],
    [
        "окружность",
        "circumference",
        2
    ],
    [
        "длина",
        "length",
        2
    ],
    [
        "ширина",
        "width",
        2
    ],
    [
        "высота",
        "height",
        2
    ],
    [
        "глубина",
        "depth",
        2
    ],
    [
        "толщина",
        "thickness",
        2
    ],
    [
        "ребро",
        "edge",
        2
    ],
    [
        "грань",
        "face",
        2
    ],
    [
        "вершина",
        "vertex",
        2
    ],
    [
        "диагональ",
        "diagonal",
        2
    ],
    [
        "площадь",
        "area",
        2
    ],
    [
        "объём",
        "volume",
        2
    ]
];
    const small = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять", "десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
    const ordinal = ["", "первый", "второй", "третий", "четвёртый", "пятый", "шестой", "седьмой", "восьмой", "девятый", "десятый", "одиннадцатый", "двенадцатый", "тринадцатый", "четырнадцатый", "пятнадцатый", "шестнадцатый", "семнадцатый", "восемнадцатый", "девятнадцатый"];
    const tens = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
    const ordinalTens = ["", "", "двадцатый", "тридцатый", "сороковой", "пятидесятый", "шестидесятый", "семидесятый", "восьмидесятый", "девяностый"];
    const hundreds = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];
    const ordinalHundreds = ["", "сотый", "двухсотый", "трёхсотый", "четырёхсотый", "пятисотый", "шестисотый", "семисотый", "восьмисотый", "девятисотый"];
    function spell(n, isOrdinal) {
        if (n < 20) {
            return (isOrdinal ? ordinal : small)[n];
        }
        if (n < 100) {
            const t = Math.floor(n / 10);
            const r = n % 10;
            return r ? `${tens[t]} ${spell(r, isOrdinal)}` : (isOrdinal ? ordinalTens : tens)[t];
        }
        const h = Math.floor(n / 100);
        const r = n % 100;
        return r ? `${hundreds[h]} ${spell(r, isOrdinal)}` : (isOrdinal ? ordinalHundreds : hundreds)[h];
    }
    for (let n = 0; n <= 999; n++) {
        vocabulary.push([n === 0 ? "ноль" : spell(n, false), String(n), 2]);
        if (n > 0) {
            const suffix = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({1:"st",2:"nd",3:"rd"}[n % 10] || "th");
            vocabulary.push([spell(n, true), n + suffix, 2]);
        }
    }
    const byWord = new Map(vocabulary.map(word => [word[0], word]));
    const sizes = [12, 18, 24, 24];
    const treasures = {
    "st-basil": {
        "ru": "Собо́р Васи́лия Блаже́нного",
        "name": "Saint Basil’s Cathedral",
        "location": "Moscow",
        "history": "Commissioned by Ivan IV, the cathedral was built between 1555 and 1561 to commemorate the conquest of Kazan.",
        "fact": "Its colorful domes crown a group of interconnected churches."
    },
    "hermitage": {
        "ru": "Эрмита́ж",
        "name": "The Hermitage",
        "location": "Saint Petersburg",
        "history": "Catherine II began the imperial art collection in 1764. The museum now occupies several buildings, including the Winter Palace.",
        "fact": "The Winter Palace was once a residence of Russian emperors."
    },
    "bolshoi-theater": {
        "ru": "Большо́й теа́тр",
        "name": "Bolshoi Theatre",
        "location": "Moscow",
        "history": "The theatre traces its history to 1776. Its present historic building reopened in 1856 after a fire.",
        "fact": "Bolshoi means large or grand in Russian."
    },
    "garibaldi": {
        "ru": "За́мок Гариба́льди",
        "name": "Garibaldi Castle",
        "location": "Khryashchevka, Samara region",
        "history": "This modern castle was designed in a romantic Gothic Revival style, drawing inspiration from medieval European architecture.",
        "fact": "Despite its medieval appearance, it is a modern creation."
    },
    "cathedral-peter-paul": {
        "ru": "Собо́р Святы́х Петра́ и Па́вла",
        "name": "Cathedral of Saints Peter and Paul",
        "location": "Peterhof",
        "history": "Built between 1894 and 1905, the cathedral stands near Olga’s Pond and exemplifies Russian Revival architecture.",
        "fact": "It is distinct from the cathedral inside the Peter and Paul Fortress."
    },
    "catherine-palace": {
        "ru": "Екатери́нинский дворе́ц",
        "name": "Catherine Palace",
        "location": "Pushkin, Saint Petersburg",
        "history": "Established in 1717 for Catherine I, the palace was transformed under Empress Elizabeth into a Russian Baroque masterpiece.",
        "fact": "It houses the reconstructed Amber Room."
    },
    "izmailovo-kremlin": {
        "ru": "Изма́йловский кремль",
        "name": "Izmailovo Kremlin",
        "location": "Moscow",
        "history": "This modern cultural complex draws inspiration from traditional Russian wooden architecture and fairy-tale imagery.",
        "fact": "It is not the historic Moscow Kremlin; it is a separate cultural and entertainment complex."
    },
    "mikhailovsky-castle": {
        "ru": "Миха́йловский за́мок",
        "name": "Mikhailovsky Castle",
        "location": "Saint Petersburg",
        "history": "Built for Emperor Paul I and completed in 1801, the castle served briefly as his imperial residence.",
        "fact": "It is also known as the Engineers’ Castle and now houses collections of the Russian Museum."
    },
    "peter-paul-fortress": {
        "ru": "Петропа́вловская кре́пость",
        "name": "Peter and Paul Fortress",
        "location": "Saint Petersburg",
        "history": "Founded in 1703 under Peter the Great, the fortress marks the beginnings of Saint Petersburg.",
        "fact": "Its cathedral is the burial place of many Russian emperors and empresses."
    },
    "peterhof": {
        "ru": "Петерго́ф",
        "name": "Peterhof",
        "location": "Peterhof, Saint Petersburg",
        "history": "Peter the Great established this imperial residence in the early eighteenth century, with elaborate gardens and fountains.",
        "fact": "Many of its fountains operate using gravity rather than pumps."
    },
    "russian-embassy": {
        "ru": "Посо́льство Росси́и",
        "name": "Russian Embassy",
        "location": "Location to be confirmed",
        "history": "An embassy represents a country abroad and supports diplomatic relations with its host country.",
        "fact": "The Russian word посольство means embassy. The specific building’s history depends on its location."
    },
    "smolny-cathedral": {
        "ru": "Смо́льный собо́р",
        "name": "Smolny Cathedral",
        "location": "Saint Petersburg",
        "history": "Begun in 1748 under Empress Elizabeth, the cathedral was designed by Bartolomeo Rastrelli in the Baroque style and completed in the nineteenth century.",
        "fact": "Its blue-and-white exterior is a distinctive feature of the Smolny ensemble."
    }
};
    const images = Object.keys(treasures);
    const originalImages = images.slice(0, 4);
    const imagePath = image => `../../Images/numbers/door-1-image-reveal-${image}.png`;
    let state = { boards: {}, mastery: {}, discovered: {} };
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (saved && saved.boards && saved.mastery && saved.discovered) state = saved;
    } catch (error) {
        console.warn("Treasure progress could not be loaded", error);
    }
    originalImages.forEach((image, i) => {
        if (state.boards[i] && !treasures[state.boards[i].image]) state.boards[i].image = image;
        if (state.discovered[i]) {
            state.discovered[image] = true;
            delete state.discovered[i];
        }
    });
    function nextImage(i) {
        const previous = state.boards[i]?.image;
        const occupied = Object.entries(state.boards).filter(([index]) => Number(index) !== i).map(([, board]) => board.image);
        const candidates = images.filter(image => image !== previous);
        const pools = [
            candidates.filter(image => !state.discovered[image] && !occupied.includes(image)),
            candidates.filter(image => !state.discovered[image]),
            candidates.filter(image => !occupied.includes(image)),
            candidates
        ];
        const pool = pools.find(items => items.length);
        return pool[Math.floor(Math.random() * pool.length)];
    }
    const save = () => {
        try { localStorage.setItem(key, JSON.stringify(state)); }
        catch (error) { console.warn("Treasure progress could not be saved", error); }
    };
    const shuffle = list => {
        for (let i = list.length - 1; i > 0; i--) {
            const k = Math.floor(Math.random() * (i + 1));
            [list[i], list[k]] = [list[k], list[i]];
        }
        return list;
    };
    function choose(pool, count, used, meanings) {
        const result = [];
        while (result.length < count) {
            const available = pool.filter(w => !used.has(w[0]) && !meanings.has(w[1]));
            if (!available.length) break;
            const weights = available.map(w => {
                const m = state.mastery[w[0]] || { good: 0, bad: 0 };
                return Math.max(0.2, (1 + m.bad * 2) / (1 + m.good));
            });
            let draw = Math.random() * weights.reduce((a, b) => a + b, 0);
            let index = 0;
            while (index < weights.length - 1 && (draw -= weights[index]) >= 0) index++;
            const word = available[index];
            used.add(word[0]);
            meanings.add(word[1]);
            result.push(word);
        }
        return result;
    }
    function fresh(i) {
        const used = new Set();
        const meanings = new Set();
        const ordinary = vocabulary.filter(w => w[2] < 2);
        const technical = vocabulary.filter(w => w[2] === 2 && !/^\d/.test(w[1]));
        const numbers = vocabulary.filter(w => /^\d/.test(w[1]));
        let words;
        if (i === 0) words = choose(vocabulary.filter(w => w[2] === 0), sizes[i], used, meanings);
        else if (i === 1) words = choose(ordinary.concat(technical), sizes[i], used, meanings);
        else if (i === 2) words = choose(technical, 12, used, meanings).concat(choose(numbers, 12, used, meanings));
        else words = choose(ordinary, 12, used, meanings).concat(choose(technical, 6, used, meanings), choose(numbers, 6, used, meanings));
        words = words.concat(choose(vocabulary, sizes[i] - words.length, used, meanings));
        const tiles = shuffle(words.flatMap(w => [{word:w[0], side:0}, {word:w[0], side:1}]));
        state.boards[i] = { tiles, matched: [], misses: 0, image: state.boards[i] ? nextImage(i) : (Object.values(state.boards).some(board => board.image === originalImages[i]) ? nextImage(i) : originalImages[i]) };
        save();
    }
    function fillStory(container, image) {
        const story = treasures[image];
        if (!story) return;
        Object.entries(story).forEach(([field, value]) => {
            container.querySelector(`[data-tr-story-field="${field}"]`).textContent = value;
        });
        container.querySelector("[data-tr-story-audio]").dataset.name = story.ru;
    }
    function gallery() {
        root.querySelector(".tr-count").textContent = `Treasures discovered: ${images.filter(image => state.discovered[image]).length} of ${images.length}`;
        originalImages.forEach((image, i) => {
            const board = state.boards[i];
            const complete = board && board.matched.length === sizes[i] * 2;
            const cover = root.querySelector(`[data-tr-cover="${i}"]`);
            cover.style.backgroundImage = complete ? `url(${imagePath(board.image)})` : "";
            cover.textContent = complete ? "" : "?";
            root.querySelector(`[data-tr-status="${i}"]`).textContent = complete ? "Discovered • View story" : "Undiscovered";
        });
        root.querySelectorAll("[data-tr-collection]").forEach(button => {
            const image = button.dataset.trCollection;
            const discovered = !!state.discovered[image];
            button.disabled = !discovered;
            button.querySelector(".tr-collection-cover").style.backgroundImage = discovered ? `url(${imagePath(image)})` : "";
            button.querySelector(".tr-collection-cover").textContent = discovered ? "" : "?";
            button.querySelector(".tr-collection-name").textContent = discovered ? treasures[image].name : "Hidden treasure";
        });
    }
    function speak(word) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
        const utterance = new SpeechSynthesisUtterance(word.replace(/\u0301/g, ""));
        utterance.lang = "ru-RU";
        utterance.rate = 0.85;
        const voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith("ru"));
        if (voice) utterance.voice = voice;
        speechSynthesis.cancel();
        nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
    }
    root.querySelectorAll("[data-tr-board]").forEach(panel => {
        const i = Number(panel.dataset.trBoard);
        const buttons = [...panel.querySelectorAll("[data-tr-tile]")];
        const feedback = panel.querySelector(".tr-feedback");
        let selected = -1;
        let busy = false;
        let timer;
        let lastRussian = "";
        const pronButton = panel.querySelector("[data-tr-pron]");
        function updatePronunciation() {
            const words = lastRussian.toLowerCase().replace(/\u0301/g, "").split(/\s+/);
            const available = words.filter(word => document.querySelector(`#conversation-pron-dialog [data-pron-word="${word}"]`));
            pronButton.dataset.words = available.join(" ");
            pronButton.hidden = !available.length;
        }
        function render() {
            const board = state.boards[i];
            buttons.forEach((button, index) => {
                const tile = board.tiles[index];
                const word = byWord.get(tile.word);
                button.textContent = word[tile.side];
                button.lang = tile.side ? "en" : "ru";
                button.disabled = board.matched.includes(index);
                button.classList.toggle("tr-matched", button.disabled);
                button.classList.toggle("tr-selected", selected === index);
                button.setAttribute("aria-pressed", String(selected === index));
            });
            const count = board.matched.length / 2;
            const percent = Math.round(count / sizes[i] * 100);
            panel.querySelector(".tr-progress").textContent = `${count} / ${sizes[i]} pairs • ${percent}% revealed • ${board.misses} missed matches`;
            panel.querySelector(".tr-meter").value = percent;
            panel.querySelector(".tr-board").style.setProperty("--tr-image", `url(${imagePath(board.image)})`);
            const reward = panel.querySelector(".tr-reward");
            reward.hidden = count !== sizes[i];
            if (!reward.hidden) fillStory(reward, board.image);
        }
        function clear() {
            clearTimeout(timer);
            busy = false;
            selected = -1;
            buttons.forEach(b => b.classList.remove("tr-wrong", "tr-right"));
        }
        root.querySelector(`[data-tr-open="${i}"]`).addEventListener("click", () => {
            if (!state.boards[i]) fresh(i);
            root.querySelector(".tr-gallery").hidden = true;
            root.querySelectorAll("[data-tr-board]").forEach(p => p.hidden = p !== panel);
            clear();
            lastRussian = "";
            updatePronunciation();
            render();
            feedback.textContent = state.boards[i].matched.length === buttons.length ? "Treasure discovered! Read its story below the picture." : "Select two matching tiles.";
            root.closest(".energy-room-content").scrollTop = 0;
        });
        buttons.forEach((button, index) => button.addEventListener("click", () => {
            if (busy || button.disabled) return;
            const board = state.boards[i];
            const tile = board.tiles[index];
            if (!tile.side) {
                lastRussian = tile.word;
                updatePronunciation();
                if (i < 2) speak(tile.word);
            }
            if (selected === index) { selected = -1; render(); return; }
            if (selected < 0 || board.tiles[selected].side === tile.side) {
                selected = index;
                render();
                return;
            }
            const first = selected;
            const other = board.tiles[first];
            const correct = other.word === tile.word;
            const russian = tile.side ? other.word : tile.word;
            const record = state.mastery[russian] ||= { good: 0, bad: 0 };
            busy = true;
            selected = -1;
            if (correct) {
                record.good++;
                board.matched.push(first, index);
                if (board.matched.length === buttons.length) state.discovered[board.image] = true;
            } else {
                record.bad++;
                board.misses++;
            }
            save();
            const css = correct ? "tr-right" : "tr-wrong";
            buttons[first].classList.add(css);
            button.classList.add(css);
            feedback.textContent = correct ? "Correct match!" : "Not quite. Try again.";
            timer = setTimeout(() => {
                clear();
                render();
                gallery();
                if (board.matched.length === buttons.length) feedback.textContent = "Treasure discovered!";
            }, 450);
        }));
        panel.querySelector("[data-tr-reset]").addEventListener("click", () => {
            clear();
            fresh(i);
            lastRussian = "";
            updatePronunciation();
            render();
            feedback.textContent = "A fresh vocabulary board and a different hidden treasure await you!";
        });
        panel.querySelector("[data-tr-back]").addEventListener("click", () => {
            clear();
            panel.hidden = true;
            root.querySelector(".tr-gallery").hidden = false;
            gallery();
        });
        panel.querySelector("[data-tr-audio]").addEventListener("click", () => {
            if (lastRussian) speak(lastRussian);
            else feedback.textContent = "Select a Russian tile first.";
        });
        panel.querySelector("[data-tr-top]").addEventListener("click", () => root.closest(".energy-room-content").scrollTo({top:0, behavior:"smooth"}));
    });
    root.querySelector("[data-tr-mastery-reset]").addEventListener("click", () => {
        if (window.confirm("Clear vocabulary mastery records? Your boards and discovered pictures will remain.")) {
            state.mastery = {};
            save();
        }
    });
    const storyDialog = root.querySelector("[data-tr-story-dialog]");
    root.querySelectorAll("[data-tr-story-audio]").forEach(button => {
        button.addEventListener("click", () => speak(button.dataset.name || ""));
    });
    root.querySelectorAll("[data-tr-collection]").forEach(button => {
        button.addEventListener("click", () => {
            const image = button.dataset.trCollection;
            if (!state.discovered[image]) return;
            fillStory(storyDialog, image);
            const photo = storyDialog.querySelector("img");
            photo.src = imagePath(image);
            photo.alt = treasures[image].name;
            storyDialog.showModal();
        });
    });
    storyDialog.querySelector("[data-tr-story-close]").addEventListener("click", () => storyDialog.close());
    save();
    gallery();
})();

// Cryptography Lab — all controls are authored in HTML.
(() => {
    const root = document.getElementById("cryptography-lab");
    if (!root) return;
    const pools = {
    "3": [
        [
            "сын",
            "son"
        ],
        [
            "дом",
            "house"
        ],
        [
            "имя",
            "name"
        ],
        [
            "чай",
            "tea"
        ],
        [
            "сыр",
            "cheese"
        ],
        [
            "час",
            "hour"
        ],
        [
            "ярд",
            "yard"
        ],
        [
            "куб",
            "cube"
        ],
        [
            "шар",
            "solid ball"
        ],
        [
            "три",
            "three"
        ],
        [
            "два",
            "two"
        ],
        [
            "сто",
            "one hundred"
        ]
    ],
    "5": [
        [
            "поезд",
            "train"
        ],
        [
            "вагон",
            "railcar"
        ],
        [
            "билет",
            "ticket"
        ],
        [
            "экран",
            "screen"
        ],
        [
            "ответ",
            "answer"
        ],
        [
            "лампа",
            "lamp"
        ],
        [
            "чашка",
            "cup"
        ],
        [
            "ложка",
            "spoon"
        ],
        [
            "вилка",
            "fork"
        ],
        [
            "дверь",
            "door"
        ],
        [
            "улица",
            "street"
        ],
        [
            "школа",
            "school"
        ],
        [
            "сумка",
            "bag"
        ],
        [
            "книга",
            "book"
        ],
        [
            "ручка",
            "pen"
        ],
        [
            "место",
            "place"
        ],
        [
            "такси",
            "taxi"
        ],
        [
            "судно",
            "vessel"
        ],
        [
            "крыло",
            "wing"
        ],
        [
            "слово",
            "word"
        ],
        [
            "сахар",
            "sugar"
        ],
        [
            "глава",
            "chapter"
        ],
        [
            "время",
            "time"
        ],
        [
            "рубль",
            "ruble"
        ],
        [
            "сумма",
            "amount"
        ],
        [
            "число",
            "number"
        ],
        [
            "грамм",
            "gram"
        ],
        [
            "сфера",
            "sphere"
        ],
        [
            "длина",
            "length"
        ],
        [
            "ребро",
            "edge"
        ],
        [
            "грань",
            "face"
        ],
        [
            "объём",
            "volume"
        ]
    ],
    "7": [
        [
            "дедушка",
            "grandfather"
        ],
        [
            "ребёнок",
            "child"
        ],
        [
            "кабинет",
            "office"
        ],
        [
            "магазин",
            "store"
        ],
        [
            "автобус",
            "bus"
        ],
        [
            "самолёт",
            "airplane"
        ],
        [
            "чемодан",
            "suitcase"
        ],
        [
            "телефон",
            "phone"
        ],
        [
            "тарелка",
            "plate"
        ],
        [
            "бабушка",
            "grandmother"
        ],
        [
            "девочка",
            "girl"
        ],
        [
            "комната",
            "room"
        ],
        [
            "станция",
            "station"
        ],
        [
            "тетрадь",
            "notebook"
        ],
        [
            "зеркало",
            "mirror"
        ],
        [
            "сиденье",
            "seat"
        ],
        [
            "задание",
            "task"
        ],
        [
            "бутылка",
            "bottle"
        ],
        [
            "спутник",
            "satellite"
        ],
        [
            "топливо",
            "fuel"
        ],
        [
            "процент",
            "percent"
        ],
        [
            "диаметр",
            "diameter"
        ],
        [
            "глубина",
            "depth"
        ],
        [
            "толщина",
            "thickness"
        ],
        [
            "вершина",
            "vertex"
        ],
        [
            "площадь",
            "area"
        ]
    ],
    "9": [
        [
            "компьютер",
            "computer"
        ],
        [
            "остановка",
            "stop"
        ],
        [
            "платформа",
            "platform"
        ],
        [
            "полотенце",
            "towel"
        ],
        [
            "поколение",
            "generation"
        ],
        [
            "семейство",
            "family group"
        ],
        [
            "помещение",
            "room or premises"
        ],
        [
            "общежитие",
            "dormitory"
        ],
        [
            "отделение",
            "branch"
        ],
        [
            "сообщение",
            "message"
        ],
        [
            "сантиметр",
            "centimeter"
        ],
        [
            "миллиметр",
            "millimeter"
        ],
        [
            "диагональ",
            "diagonal"
        ],
        [
            "пятьдесят",
            "fifty"
        ],
        [
            "семьдесят",
            "seventy"
        ]
    ],
    "12": [
        [
            "оборудование",
            "equipment"
        ],
        [
            "четырнадцать",
            "fourteen"
        ],
        [
            "восемнадцать",
            "eighteen"
        ],
        [
            "девятнадцать",
            "nineteen"
        ]
    ]
};
    const phrases = [
    [
        "У нас три книги",
        "We have three books"
    ],
    [
        "У меня два стула",
        "I have two chairs"
    ],
    [
        "У нас пять яблок",
        "We have five apples"
    ],
    [
        "У меня один билет",
        "I have one ticket"
    ],
    [
        "У нас четыре чашки",
        "We have four cups"
    ],
    [
        "У меня три брата",
        "I have three brothers"
    ],
    [
        "У нас два телефона",
        "We have two phones"
    ],
    [
        "У меня пять рублей",
        "I have five rubles"
    ],
    [
        "У нас десять минут",
        "We have ten minutes"
    ],
    [
        "У меня одна книга",
        "I have one book"
    ],
    [
        "У нас три окна",
        "We have three windows"
    ],
    [
        "У меня два ключа",
        "I have two keys"
    ],
    [
        "У нас семь столов",
        "We have seven tables"
    ],
    [
        "У меня четыре яблока",
        "I have four apples"
    ],
    [
        "У нас шесть стульев",
        "We have six chairs"
    ],
    [
        "У меня один чемодан",
        "I have one suitcase"
    ],
    [
        "У нас восемь книг",
        "We have eight books"
    ],
    [
        "У меня девять рублей",
        "I have nine rubles"
    ],
    [
        "У нас два билета",
        "We have two tickets"
    ],
    [
        "У меня три сестры",
        "I have three sisters"
    ],
    [
        "У нас пять минут",
        "We have five minutes"
    ],
    [
        "У меня одна чашка",
        "I have one cup"
    ],
    [
        "У нас два компьютера",
        "We have two computers"
    ],
    [
        "У меня четыре книги",
        "I have four books"
    ],
    [
        "У нас три вагона",
        "We have three railcars"
    ],
    [
        "У меня два карандаша",
        "I have two pencils"
    ],
    [
        "У нас десять яблок",
        "We have ten apples"
    ],
    [
        "У меня один телефон",
        "I have one phone"
    ],
    [
        "У нас семь билетов",
        "We have seven tickets"
    ],
    [
        "У меня три ключа",
        "I have three keys"
    ]
];
    const alphabet = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
    const names = 'а бэ вэ гэ дэ е ё жэ зэ и и-краткое ка эл эм эн о пэ эр эс тэ у эф ха цэ че ша ща твёрдый-знак ы мягкий-знак э ю я'.split(' ');
    const numbers = ['','один','два','три','четыре','пять','шесть','семь','восемь','девять','десять','одиннадцать','двенадцать','тринадцать','четырнадцать','пятнадцать','шестнадцать','семнадцать','восемнадцать','девятнадцать','двадцать','двадцать один','двадцать два','двадцать три','двадцать четыре','двадцать пять','двадцать шесть','двадцать семь','двадцать восемь','двадцать девять','тридцать','тридцать один','тридцать два','тридцать три'];
    const q = selector => root.querySelector(selector);
    const all = selector => [...root.querySelectorAll(selector)];
    const action = name => q(`[data-cl-action="${name}"]`);
    const field = name => q(`[data-cl-${name}]`);
    const storage = 'numbers-cryptography-v1';
    let state = {level:'3', rounds:{}, earned:{}};
    try {
        const saved = JSON.parse(localStorage.getItem(storage));
        if (saved && saved.rounds && saved.earned) state = saved;
    } catch (error) { /* Storage unavailable. */ }
    let selected = 0;
    let generation = 0;
    const round = () => state.rounds[state.level];
    const master = () => state.level === 'master';
    const bank = () => master() ? phrases : pools[state.level];
    function save() {
        try { localStorage.setItem(storage, JSON.stringify(state)); } catch (error) { /* Storage unavailable. */ }
    }
    function fresh(previous, retry = false) {
        const choices = bank().filter(pair => pair[0] !== previous?.pair[0]);
        const pair = retry && previous ? previous.pair : (choices.length ? choices : bank())[Math.floor(Math.random() * (choices.length || bank().length))];
        return {pair, fullPhrase:true, index:0, nums:[], letters:[], verified:false, done:false, accepted:!master() || retry};
    }
    function word() {
        return round().pair[0].replaceAll(' ', '').toUpperCase();
    }
    function codes() {
        return [...word()].map(letter => alphabet.indexOf(letter) + 1);
    }
    function stop() {
        generation++;
        window.speechSynthesis?.cancel();
        root.classList.remove('cl-speaking');
        updateMonitor();
    }
    function speak(items, rate = .85, boundaries = [], transmission = false) {
        stop();
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            field('feedback').textContent = 'Russian speech is unavailable in this browser.';
            return;
        }
        const token = generation;
        root.classList.add('cl-speaking');
        updateMonitor();
        function play(i) {
            if (token !== generation) return;
            if (i >= items.length) {
                if (transmission) {
                    round().heard = true;
                    save();
                }
                root.classList.remove('cl-speaking');
        updateMonitor();
                return;
            }
            const u = new SpeechSynthesisUtterance(items[i]);
            u.lang = 'ru-RU';
            u.rate = rate;
            const voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith('ru'));
            if (voice) u.voice = voice;
            u.onend = () => setTimeout(() => play(i + 1), boundaries.includes(i + 1) ? 1800 : 850);
            u.onerror = () => {
                if (token === generation) {
                    root.classList.remove('cl-speaking');
        updateMonitor();
                    field('feedback').textContent = 'Audio interrupted or unavailable. Try again.';
                }
            };
            nfCaptureModel(u);
        speechSynthesis.speak(u);
        }
        play(0);
    }
    function wordBoundaries() {
        let count = 0;
        return round().pair[0].split(' ').slice(0, -1).map(part => {
            count += part.length;
            return count;
        });
    }
    function updateMonitor() {
        const r = round();
        const total = word().length;
        const entered = r.letters.slice(0, total).filter(Boolean).length;
        const verified = r.verified ? total : 0;
        field('monitor-numbers').textContent = `${verified} / ${total}`;
        field('monitor-letters').textContent = `${entered} / ${total}`;
        q('#cl-monitor-numbers').max = total;
        q('#cl-monitor-numbers').value = verified;
        q('#cl-monitor-letters').max = total;
        q('#cl-monitor-letters').value = entered;
        const intercepted = Boolean(r.heard || r.verified);
        const speaking = root.classList.contains('cl-speaking');
        field('monitor-signal').textContent = r.done ? 'MESSAGE DECIPHERED' :
            speaking ? 'AUDIO PLAYBACK ACTIVE' : r.verified ? 'DECODING ACTIVE' :
            intercepted ? 'SIGNAL ACQUIRED' : 'AWAITING TRANSMISSION';
        const steps = [intercepted, r.verified, r.done, r.done];
        all('[data-cl-monitor-step]').forEach((item, index) => {
            item.classList.toggle('is-done', Boolean(steps[index]));
            item.classList.toggle('is-active', index === 2 && r.verified && !r.done);
        });
        q('.cl-monitor').classList.toggle('is-complete', r.done);
    }
    function render() {
        const r = round();
        const complete = r.done;
        const boundaries = wordBoundaries();
        field('intro').hidden = r.accepted;
        field('work').hidden = !r.accepted;
        root.classList.toggle('cl-complete', master() && complete);
        all('[data-cl-level]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.clLevel === state.level)));
        field('stage').textContent = master() ? `Classified message · ${word().length} numerical clues · ${r.pair[0].split(' ').length} words` : `${word().length} numerical clues`;
        all('[data-cl-slot]').forEach((slot,i) => {
            slot.hidden = i >= word().length;
            const input = slot.querySelector('input');
            input.value = r.nums[i] || '';
            input.disabled = r.verified;
            slot.classList.toggle('cl-word-start', boundaries.includes(i));
        });
        all('[data-cl-letter-slot]').forEach((slot, i) => {
            slot.hidden = i >= word().length;
            slot.classList.toggle('cl-word-start', boundaries.includes(i));
            slot.querySelector('[data-cl-code]').textContent = r.verified ? r.nums[i] : '—';
            const pick = slot.querySelector('[data-cl-pick]');
            pick.textContent = r.letters[i] || '?';
            pick.disabled = !r.verified || r.done;
            pick.classList.toggle('cl-selected', r.verified && !r.done && i === selected);
        });
        action('verify').disabled = r.verified;
        action('decode').disabled = !r.verified || r.done;
        field('result').hidden = !r.done;
        field('result-title').textContent = complete ? (master() ? 'MISSION ACCOMPLISHED — MASTER CRYPTOGRAPHER' : 'Transmission deciphered!') : 'Word deciphered!';
        field('russian').textContent = complete ? r.pair[0] : word();
        field('english').textContent = complete ? r.pair[1] : 'Continue decoding to reveal the complete message.';
        action('reset').textContent = master() ? 'Accept a New Mission' : 'Reset Transmission';
        field('progress').textContent = `Completed transmissions: ${state.earned[state.level] || 0}`;
        updateMonitor();
        save();
    }
    function reset(retry) {
        stop();
        state.rounds[state.level] = fresh(round(), retry);
        selected = 0;
        field('feedback').textContent = '';
        render();
    }
    all('[data-cl-level]').forEach(b => b.addEventListener('click', () => {
        stop();
        state.level = b.dataset.clLevel;
        if (!round()) state.rounds[state.level] = fresh();
        selected = 0;
        field('feedback').textContent = '';
        render();
    }));
    all('[data-cl-number]').forEach((input,i) => input.addEventListener('input', () => {
        round().nums[i] = input.value;
        save();
    }));
    all('[data-cl-hear]').forEach((b,i) => b.addEventListener('click', () => speak([numbers[codes()[i]]], .7, [], true)));
    all('[data-cl-pick]').forEach((b,i) => b.addEventListener('click', () => {
        selected = i;
        render();
    }));
    all('[data-cl-letter]').forEach((b,i) => b.addEventListener('click', () => {
        const r = round();
        if (r.accepted && r.verified && !r.done) {
            r.letters[selected] = b.dataset.clLetter;
            selected = Math.min(selected + 1, word().length - 1);
            render();
        }
        speak([names[i].replaceAll('-', ' ')]);
    }));
    action('accept').addEventListener('click', () => { round().accepted = true; render(); });
    action('listen').addEventListener('click', () => speak(codes().map(n => numbers[n]), .85, wordBoundaries(), true));
    action('slow').addEventListener('click', () => speak(codes().map(n => numbers[n]), .65, wordBoundaries(), true));
    action('stop').addEventListener('click', stop);
    action('verify').addEventListener('click', () => {
        const r = round();
        r.verified = codes().every((n,i) => Number(r.nums[i]) === n);
        field('feedback').textContent = r.verified ? 'Sequence verified. Select the letters using the Cipher Key.' : 'Sequence not recognized. Listen again and check your numbers.';
        selected = 0;
        render();
    });
    action('decode').addEventListener('click', () => {
        const r = round();
        if (!r.verified || r.done) return;
        r.done = [...word()].every((letter,i) => r.letters[i] === letter);
        field('feedback').textContent = r.done ? 'Correct! Transmission deciphered.' : 'Check your letter selections against the Cipher Key.';
        if (r.done) state.earned[state.level] = (state.earned[state.level] || 0) + 1;
        render();
    });
    action('word').addEventListener('click', () => speak([field('russian').textContent]));
    action('wordslow').addEventListener('click', () => speak([field('russian').textContent], .65));
    action('retry').addEventListener('click', () => reset(true));
    action('reset').addEventListener('click', () => reset(false));
    const oldMaster = state.rounds.master;
    if (oldMaster && !oldMaster.fullPhrase) {
        const finished = oldMaster.done && oldMaster.index === oldMaster.pair[0].split(' ').length - 1;
        const letters = [...oldMaster.pair[0].replaceAll(' ', '').toUpperCase()];
        Object.assign(oldMaster, {
            index: 0,
            nums: finished ? letters.map(letter => alphabet.indexOf(letter) + 1) : [],
            letters: finished ? letters : [],
            verified: finished,
            done: finished,
            fullPhrase: true
        });
    }
    if (!round()) state.rounds[state.level] = fresh();
    render();
})();

// Energy Core — Stations 2–4 curated challenge banks.
const masteryStationBank = {
    "2": {
        "Easy": [
            {
                "en": "They have 1 cup.",
                "ru": "У них одна чашка",
                "bad": "У них одна чашки",
                "answer": "чашка",
                "wrong": "чашки",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "них",
                    "одна",
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "They have 2 liters.",
                "ru": "У них два литра",
                "bad": "У них два литр",
                "answer": "литра",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "них",
                    "два",
                    "литра",
                    "литр",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "They have 3 meters.",
                "ru": "У них три метра",
                "bad": "У них три метр",
                "answer": "метра",
                "wrong": "метр",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "них",
                    "три",
                    "метра",
                    "метр",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "They have 4 pages.",
                "ru": "У них четыре страницы",
                "bad": "У них четыре страница",
                "answer": "страницы",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "них",
                    "четыре",
                    "страницы",
                    "страница",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "They have 5 windows.",
                "ru": "У них пять окон",
                "bad": "У них пять окно",
                "answer": "окон",
                "wrong": "окно",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "них",
                    "пять",
                    "окон",
                    "окно",
                    "окна",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "You have (informal) 6 books.",
                "ru": "У тебя шесть книг",
                "bad": "У тебя шесть книга",
                "answer": "книг",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "шесть",
                    "книг",
                    "книга",
                    "книги",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "You have (informal) 7 chairs.",
                "ru": "У тебя семь стульев",
                "bad": "У тебя семь стул",
                "answer": "стульев",
                "wrong": "стул",
                "forms": [
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "семь",
                    "стульев",
                    "стул",
                    "стула",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "You have (informal) 8 apples.",
                "ru": "У тебя восемь яблок",
                "bad": "У тебя восемь яблоко",
                "answer": "яблок",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "восемь",
                    "яблок",
                    "яблоко",
                    "яблока",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "You have (informal) 9 tickets.",
                "ru": "У тебя девять билетов",
                "bad": "У тебя девять билет",
                "answer": "билетов",
                "wrong": "билет",
                "forms": [
                    "билет",
                    "билета",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "девять",
                    "билетов",
                    "билет",
                    "билета",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "You have (informal) 10 cups.",
                "ru": "У тебя десять чашек",
                "bad": "У тебя десять чашка",
                "answer": "чашек",
                "wrong": "чашка",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "десять",
                    "чашек",
                    "чашка",
                    "чашки",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "I have 1 meter.",
                "ru": "У меня один метр",
                "bad": "У меня один метра",
                "answer": "метр",
                "wrong": "метра",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "один",
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "I have 2 pages.",
                "ru": "У меня две страницы",
                "bad": "У меня две страница",
                "answer": "страницы",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "две",
                    "страницы",
                    "страница",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "I have 3 windows.",
                "ru": "У меня три окна",
                "bad": "У меня три окно",
                "answer": "окна",
                "wrong": "окно",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "три",
                    "окна",
                    "окно",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "I have 4 books.",
                "ru": "У меня четыре книги",
                "bad": "У меня четыре книга",
                "answer": "книги",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "четыре",
                    "книги",
                    "книга",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "I have 5 chairs.",
                "ru": "У меня пять стульев",
                "bad": "У меня пять стул",
                "answer": "стульев",
                "wrong": "стул",
                "forms": [
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "пять",
                    "стульев",
                    "стул",
                    "стула",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "We have 6 apples.",
                "ru": "У нас шесть яблок",
                "bad": "У нас шесть яблоко",
                "answer": "яблок",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "шесть",
                    "яблок",
                    "яблоко",
                    "яблока",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "We have 7 tickets.",
                "ru": "У нас семь билетов",
                "bad": "У нас семь билет",
                "answer": "билетов",
                "wrong": "билет",
                "forms": [
                    "билет",
                    "билета",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "семь",
                    "билетов",
                    "билет",
                    "билета",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "We have 8 cups.",
                "ru": "У нас восемь чашек",
                "bad": "У нас восемь чашка",
                "answer": "чашек",
                "wrong": "чашка",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "восемь",
                    "чашек",
                    "чашка",
                    "чашки",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "We have 9 liters.",
                "ru": "У нас девять литров",
                "bad": "У нас девять литр",
                "answer": "литров",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "девять",
                    "литров",
                    "литр",
                    "литра",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "We have 10 meters.",
                "ru": "У нас десять метров",
                "bad": "У нас десять метр",
                "answer": "метров",
                "wrong": "метр",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "десять",
                    "метров",
                    "метр",
                    "метра",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            }
        ],
        "Medium": [
            {
                "en": "They have 11 cups.",
                "ru": "У них одиннадцать чашек",
                "bad": "У них одиннадцать чашка",
                "answer": "чашек",
                "wrong": "чашка",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "них",
                    "одиннадцать",
                    "чашек",
                    "чашка",
                    "чашки",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "They have 12 liters.",
                "ru": "У них двенадцать литров",
                "bad": "У них двенадцать литр",
                "answer": "литров",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "них",
                    "двенадцать",
                    "литров",
                    "литр",
                    "литра",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "They have 14 meters.",
                "ru": "У них четырнадцать метров",
                "bad": "У них четырнадцать метр",
                "answer": "метров",
                "wrong": "метр",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "них",
                    "четырнадцать",
                    "метров",
                    "метр",
                    "метра",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "They have 17 pages.",
                "ru": "У них семнадцать страниц",
                "bad": "У них семнадцать страница",
                "answer": "страниц",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "них",
                    "семнадцать",
                    "страниц",
                    "страница",
                    "страницы",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "This is the twenty-third window.",
                "ru": "Это двадцать третье окно",
                "bad": "Это двадцать третий окно",
                "answer": "третье",
                "wrong": "третий",
                "forms": [
                    "третий",
                    "третья",
                    "третье",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "двадцать",
                    "третье",
                    "окно",
                    "третий",
                    "третья",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "You have (informal) 22 books.",
                "ru": "У тебя двадцать две книги",
                "bad": "У тебя двадцать две книга",
                "answer": "книги",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "двадцать",
                    "две",
                    "книги",
                    "книга",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "You have (informal) 24 chairs.",
                "ru": "У тебя двадцать четыре стула",
                "bad": "У тебя двадцать четыре стул",
                "answer": "стула",
                "wrong": "стул",
                "forms": [
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "двадцать",
                    "четыре",
                    "стула",
                    "стул",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "You have (informal) 35 apples.",
                "ru": "У тебя тридцать пять яблок",
                "bad": "У тебя тридцать пять яблоко",
                "answer": "яблок",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "тридцать",
                    "пять",
                    "яблок",
                    "яблоко",
                    "яблока",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "You have (informal) 48 tickets.",
                "ru": "У тебя сорок восемь билетов",
                "bad": "У тебя сорок восемь билет",
                "answer": "билетов",
                "wrong": "билет",
                "forms": [
                    "билет",
                    "билета",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "сорок",
                    "восемь",
                    "билетов",
                    "билет",
                    "билета",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "This is the twenty-fourth cup.",
                "ru": "Это двадцать четвёртая чашка",
                "bad": "Это двадцать четвёртое чашка",
                "answer": "четвёртая",
                "wrong": "четвёртое",
                "forms": [
                    "четвёртый",
                    "четвёртая",
                    "четвёртое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "двадцать",
                    "четвёртая",
                    "чашка",
                    "четвёртый",
                    "четвёртое",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "I have 11 meters.",
                "ru": "У меня одиннадцать метров",
                "bad": "У меня одиннадцать метр",
                "answer": "метров",
                "wrong": "метр",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "одиннадцать",
                    "метров",
                    "метр",
                    "метра",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "I have 12 pages.",
                "ru": "У меня двенадцать страниц",
                "bad": "У меня двенадцать страница",
                "answer": "страниц",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "двенадцать",
                    "страниц",
                    "страница",
                    "страницы",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "I have 14 windows.",
                "ru": "У меня четырнадцать окон",
                "bad": "У меня четырнадцать окно",
                "answer": "окон",
                "wrong": "окно",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "четырнадцать",
                    "окон",
                    "окно",
                    "окна",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "I have 17 books.",
                "ru": "У меня семнадцать книг",
                "bad": "У меня семнадцать книга",
                "answer": "книг",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "семнадцать",
                    "книг",
                    "книга",
                    "книги",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "This is the twenty-fifth chair.",
                "ru": "Это двадцать пятый стул",
                "bad": "Это двадцать пятая стул",
                "answer": "пятый",
                "wrong": "пятая",
                "forms": [
                    "пятый",
                    "пятая",
                    "пятое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "двадцать",
                    "пятый",
                    "стул",
                    "пятая",
                    "пятое",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "We have 22 apples.",
                "ru": "У нас двадцать два яблока",
                "bad": "У нас двадцать два яблоко",
                "answer": "яблока",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "двадцать",
                    "два",
                    "яблока",
                    "яблоко",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "We have 24 tickets.",
                "ru": "У нас двадцать четыре билета",
                "bad": "У нас двадцать четыре билет",
                "answer": "билета",
                "wrong": "билет",
                "forms": [
                    "билет",
                    "билета",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "двадцать",
                    "четыре",
                    "билета",
                    "билет",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "We have 35 cups.",
                "ru": "У нас тридцать пять чашек",
                "bad": "У нас тридцать пять чашка",
                "answer": "чашек",
                "wrong": "чашка",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "тридцать",
                    "пять",
                    "чашек",
                    "чашка",
                    "чашки",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "We have 48 liters.",
                "ru": "У нас сорок восемь литров",
                "bad": "У нас сорок восемь литр",
                "answer": "литров",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "сорок",
                    "восемь",
                    "литров",
                    "литр",
                    "литра",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "This is the twenty-first meter.",
                "ru": "Это двадцать первый метр",
                "bad": "Это двадцать первая метр",
                "answer": "первый",
                "wrong": "первая",
                "forms": [
                    "первый",
                    "первая",
                    "первое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "двадцать",
                    "первый",
                    "метр",
                    "первая",
                    "первое",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            }
        ],
        "Hard": [
            {
                "en": "They have 101 cups and 205 liters.",
                "ru": "У них сто одна чашка и двести пять литров",
                "bad": "У них сто одна чашки и двести пять литров",
                "answer": "чашка",
                "wrong": "чашки",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "них",
                    "сто",
                    "одна",
                    "чашка",
                    "и",
                    "двести",
                    "пять",
                    "литров",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "They have 112 liters.",
                "ru": "У них сто двенадцать литров",
                "bad": "У них сто двенадцать литр",
                "answer": "литров",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "них",
                    "сто",
                    "двенадцать",
                    "литров",
                    "литр",
                    "литра",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "They have 123 meters and 321 pages.",
                "ru": "У них сто двадцать три метра и триста двадцать одна страница",
                "bad": "У них сто двадцать три метр и триста двадцать одна страница",
                "answer": "метра",
                "wrong": "метр",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "них",
                    "сто",
                    "двадцать",
                    "три",
                    "метра",
                    "и",
                    "триста",
                    "двадцать",
                    "одна",
                    "страница",
                    "метр",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "They have 205 pages.",
                "ru": "У них двести пять страниц",
                "bad": "У них двести пять страница",
                "answer": "страниц",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "них",
                    "двести",
                    "пять",
                    "страниц",
                    "страница",
                    "страницы",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "This is the one hundred twenty-third window.",
                "ru": "Это сто двадцать третье окно",
                "bad": "Это сто двадцать третий окно",
                "answer": "третье",
                "wrong": "третий",
                "forms": [
                    "третий",
                    "третья",
                    "третье",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "сто",
                    "двадцать",
                    "третье",
                    "окно",
                    "третий",
                    "третья",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "You have (informal) 321 books.",
                "ru": "У тебя триста двадцать одна книга",
                "bad": "У тебя триста двадцать одна книги",
                "answer": "книга",
                "wrong": "книги",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "триста",
                    "двадцать",
                    "одна",
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "You have (informal) 442 chairs and 999 apples.",
                "ru": "У тебя четыреста сорок два стула и девятьсот девяносто девять яблок",
                "bad": "У тебя четыреста сорок два стул и девятьсот девяносто девять яблок",
                "answer": "стула",
                "wrong": "стул",
                "forms": [
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "четыреста",
                    "сорок",
                    "два",
                    "стула",
                    "и",
                    "девятьсот",
                    "девяносто",
                    "девять",
                    "яблок",
                    "стул",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "You have (informal) 567 apples.",
                "ru": "У тебя пятьсот шестьдесят семь яблок",
                "bad": "У тебя пятьсот шестьдесят семь яблоко",
                "answer": "яблок",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "пятьсот",
                    "шестьдесят",
                    "семь",
                    "яблок",
                    "яблоко",
                    "яблока",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "You have (informal) 805 tickets and 112 cups.",
                "ru": "У тебя восемьсот пять билетов и сто двенадцать чашек",
                "bad": "У тебя восемьсот пять билет и сто двенадцать чашек",
                "answer": "билетов",
                "wrong": "билет",
                "forms": [
                    "билет",
                    "билета",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "восемьсот",
                    "пять",
                    "билетов",
                    "и",
                    "сто",
                    "двенадцать",
                    "чашек",
                    "билет",
                    "билета",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "This is the one hundred twenty-fourth cup.",
                "ru": "Это сто двадцать четвёртая чашка",
                "bad": "Это сто двадцать четвёртое чашка",
                "answer": "четвёртая",
                "wrong": "четвёртое",
                "forms": [
                    "четвёртый",
                    "четвёртая",
                    "четвёртое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "сто",
                    "двадцать",
                    "четвёртая",
                    "чашка",
                    "четвёртый",
                    "четвёртое",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "I have 101 meters and 205 meters.",
                "ru": "У меня сто один метр и двести пять метров",
                "bad": "У меня сто один метра и двести пять метров",
                "answer": "метр",
                "wrong": "метра",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "сто",
                    "один",
                    "метр",
                    "и",
                    "двести",
                    "пять",
                    "метров",
                    "метра",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой",
                    "мне"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "I have 112 pages.",
                "ru": "У меня сто двенадцать страниц",
                "bad": "У меня сто двенадцать страница",
                "answer": "страниц",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "сто",
                    "двенадцать",
                    "страниц",
                    "страница",
                    "страницы",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "I have 123 windows and 321 windows.",
                "ru": "У меня сто двадцать три окна и триста двадцать одно окно",
                "bad": "У меня сто двадцать три окно и триста двадцать одно окно",
                "answer": "окна",
                "wrong": "окно",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "сто",
                    "двадцать",
                    "три",
                    "окна",
                    "и",
                    "триста",
                    "двадцать",
                    "одно",
                    "окно",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой",
                    "мне"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "I have 205 books.",
                "ru": "У меня двести пять книг",
                "bad": "У меня двести пять книга",
                "answer": "книг",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "двести",
                    "пять",
                    "книг",
                    "книга",
                    "книги",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "This is the one hundred twenty-fifth chair.",
                "ru": "Это сто двадцать пятый стул",
                "bad": "Это сто двадцать пятая стул",
                "answer": "пятый",
                "wrong": "пятая",
                "forms": [
                    "пятый",
                    "пятая",
                    "пятое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "сто",
                    "двадцать",
                    "пятый",
                    "стул",
                    "пятая",
                    "пятое",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "We have 321 apples.",
                "ru": "У нас триста двадцать одно яблоко",
                "bad": "У нас триста двадцать одно яблока",
                "answer": "яблоко",
                "wrong": "яблока",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "триста",
                    "двадцать",
                    "одно",
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "We have 442 tickets and 999 tickets.",
                "ru": "У нас четыреста сорок два билета и девятьсот девяносто девять билетов",
                "bad": "У нас четыреста сорок два билет и девятьсот девяносто девять билетов",
                "answer": "билета",
                "wrong": "билет",
                "forms": [
                    "билет",
                    "билета",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "четыреста",
                    "сорок",
                    "два",
                    "билета",
                    "и",
                    "девятьсот",
                    "девяносто",
                    "девять",
                    "билетов",
                    "билет",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты",
                    "мой",
                    "мне"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "We have 567 cups.",
                "ru": "У нас пятьсот шестьдесят семь чашек",
                "bad": "У нас пятьсот шестьдесят семь чашка",
                "answer": "чашек",
                "wrong": "чашка",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "пятьсот",
                    "шестьдесят",
                    "семь",
                    "чашек",
                    "чашка",
                    "чашки",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "We have 805 liters and 112 liters.",
                "ru": "У нас восемьсот пять литров и сто двенадцать литров",
                "bad": "У нас восемьсот пять литр и сто двенадцать литров",
                "answer": "литров",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "восемьсот",
                    "пять",
                    "литров",
                    "и",
                    "сто",
                    "двенадцать",
                    "литров",
                    "литр",
                    "литра",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "This is the one hundred twenty-first meter.",
                "ru": "Это сто двадцать первый метр",
                "bad": "Это сто двадцать первая метр",
                "answer": "первый",
                "wrong": "первая",
                "forms": [
                    "первый",
                    "первая",
                    "первое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "сто",
                    "двадцать",
                    "первый",
                    "метр",
                    "первая",
                    "первое",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            }
        ]
    },
    "3": {
        "Easy": [
            {
                "en": "You have (informal) 1 meter.",
                "ru": "У тебя один метр",
                "bad": "У тебя один метра",
                "answer": "метр",
                "wrong": "метра",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "один",
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "You have (informal) 2 pages.",
                "ru": "У тебя две страницы",
                "bad": "У тебя две страница",
                "answer": "страницы",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "две",
                    "страницы",
                    "страница",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "You have (informal) 3 windows.",
                "ru": "У тебя три окна",
                "bad": "У тебя три окно",
                "answer": "окна",
                "wrong": "окно",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "три",
                    "окна",
                    "окно",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "You have (informal) 4 books.",
                "ru": "У тебя четыре книги",
                "bad": "У тебя четыре книга",
                "answer": "книги",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "четыре",
                    "книги",
                    "книга",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "You have (informal) 5 chairs.",
                "ru": "У тебя пять стульев",
                "bad": "У тебя пять стул",
                "answer": "стульев",
                "wrong": "стул",
                "forms": [
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "пять",
                    "стульев",
                    "стул",
                    "стула",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "I have 6 apples.",
                "ru": "У меня шесть яблок",
                "bad": "У меня шесть яблоко",
                "answer": "яблок",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "шесть",
                    "яблок",
                    "яблоко",
                    "яблока",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "I have 7 tickets.",
                "ru": "У меня семь билетов",
                "bad": "У меня семь билет",
                "answer": "билетов",
                "wrong": "билет",
                "forms": [
                    "билет",
                    "билета",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "семь",
                    "билетов",
                    "билет",
                    "билета",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "I have 8 cups.",
                "ru": "У меня восемь чашек",
                "bad": "У меня восемь чашка",
                "answer": "чашек",
                "wrong": "чашка",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "восемь",
                    "чашек",
                    "чашка",
                    "чашки",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "I have 9 liters.",
                "ru": "У меня девять литров",
                "bad": "У меня девять литр",
                "answer": "литров",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "девять",
                    "литров",
                    "литр",
                    "литра",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "I have 10 meters.",
                "ru": "У меня десять метров",
                "bad": "У меня десять метр",
                "answer": "метров",
                "wrong": "метр",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "десять",
                    "метров",
                    "метр",
                    "метра",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "We have 1 window.",
                "ru": "У нас одно окно",
                "bad": "У нас одно окна",
                "answer": "окно",
                "wrong": "окна",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "одно",
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "We have 2 books.",
                "ru": "У нас две книги",
                "bad": "У нас две книга",
                "answer": "книги",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "две",
                    "книги",
                    "книга",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "We have 3 chairs.",
                "ru": "У нас три стула",
                "bad": "У нас три стул",
                "answer": "стула",
                "wrong": "стул",
                "forms": [
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "три",
                    "стула",
                    "стул",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "We have 4 apples.",
                "ru": "У нас четыре яблока",
                "bad": "У нас четыре яблоко",
                "answer": "яблока",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "четыре",
                    "яблока",
                    "яблоко",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "We have 5 tickets.",
                "ru": "У нас пять билетов",
                "bad": "У нас пять билет",
                "answer": "билетов",
                "wrong": "билет",
                "forms": [
                    "билет",
                    "билета",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "пять",
                    "билетов",
                    "билет",
                    "билета",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "They have 6 cups.",
                "ru": "У них шесть чашек",
                "bad": "У них шесть чашка",
                "answer": "чашек",
                "wrong": "чашка",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "них",
                    "шесть",
                    "чашек",
                    "чашка",
                    "чашки",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "They have 7 liters.",
                "ru": "У них семь литров",
                "bad": "У них семь литр",
                "answer": "литров",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "них",
                    "семь",
                    "литров",
                    "литр",
                    "литра",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "They have 8 meters.",
                "ru": "У них восемь метров",
                "bad": "У них восемь метр",
                "answer": "метров",
                "wrong": "метр",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "них",
                    "восемь",
                    "метров",
                    "метр",
                    "метра",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "They have 9 pages.",
                "ru": "У них девять страниц",
                "bad": "У них девять страница",
                "answer": "страниц",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "них",
                    "девять",
                    "страниц",
                    "страница",
                    "страницы",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "They have 10 windows.",
                "ru": "У них десять окон",
                "bad": "У них десять окно",
                "answer": "окон",
                "wrong": "окно",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "них",
                    "десять",
                    "окон",
                    "окно",
                    "окна",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            }
        ],
        "Medium": [
            {
                "en": "You have (informal) 11 meters.",
                "ru": "У тебя одиннадцать метров",
                "bad": "У тебя одиннадцать метр",
                "answer": "метров",
                "wrong": "метр",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "одиннадцать",
                    "метров",
                    "метр",
                    "метра",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "You have (informal) 12 pages.",
                "ru": "У тебя двенадцать страниц",
                "bad": "У тебя двенадцать страница",
                "answer": "страниц",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "двенадцать",
                    "страниц",
                    "страница",
                    "страницы",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "You have (informal) 14 windows.",
                "ru": "У тебя четырнадцать окон",
                "bad": "У тебя четырнадцать окно",
                "answer": "окон",
                "wrong": "окно",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "четырнадцать",
                    "окон",
                    "окно",
                    "окна",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "You have (informal) 17 books.",
                "ru": "У тебя семнадцать книг",
                "bad": "У тебя семнадцать книга",
                "answer": "книг",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "семнадцать",
                    "книг",
                    "книга",
                    "книги",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "This is the twenty-fourth chair.",
                "ru": "Это двадцать четвёртый стул",
                "bad": "Это двадцать четвёртая стул",
                "answer": "четвёртый",
                "wrong": "четвёртая",
                "forms": [
                    "четвёртый",
                    "четвёртая",
                    "четвёртое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "двадцать",
                    "четвёртый",
                    "стул",
                    "четвёртая",
                    "четвёртое",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "I have 22 apples.",
                "ru": "У меня двадцать два яблока",
                "bad": "У меня двадцать два яблоко",
                "answer": "яблока",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "двадцать",
                    "два",
                    "яблока",
                    "яблоко",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "I have 24 tickets.",
                "ru": "У меня двадцать четыре билета",
                "bad": "У меня двадцать четыре билет",
                "answer": "билета",
                "wrong": "билет",
                "forms": [
                    "билет",
                    "билета",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "двадцать",
                    "четыре",
                    "билета",
                    "билет",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "I have 35 cups.",
                "ru": "У меня тридцать пять чашек",
                "bad": "У меня тридцать пять чашка",
                "answer": "чашек",
                "wrong": "чашка",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "тридцать",
                    "пять",
                    "чашек",
                    "чашка",
                    "чашки",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "I have 48 liters.",
                "ru": "У меня сорок восемь литров",
                "bad": "У меня сорок восемь литр",
                "answer": "литров",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "сорок",
                    "восемь",
                    "литров",
                    "литр",
                    "литра",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "This is the twenty-fifth meter.",
                "ru": "Это двадцать пятый метр",
                "bad": "Это двадцать пятая метр",
                "answer": "пятый",
                "wrong": "пятая",
                "forms": [
                    "пятый",
                    "пятая",
                    "пятое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "двадцать",
                    "пятый",
                    "метр",
                    "пятая",
                    "пятое",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "We have 11 windows.",
                "ru": "У нас одиннадцать окон",
                "bad": "У нас одиннадцать окно",
                "answer": "окон",
                "wrong": "окно",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "одиннадцать",
                    "окон",
                    "окно",
                    "окна",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "We have 12 books.",
                "ru": "У нас двенадцать книг",
                "bad": "У нас двенадцать книга",
                "answer": "книг",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "двенадцать",
                    "книг",
                    "книга",
                    "книги",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "We have 14 chairs.",
                "ru": "У нас четырнадцать стульев",
                "bad": "У нас четырнадцать стул",
                "answer": "стульев",
                "wrong": "стул",
                "forms": [
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "четырнадцать",
                    "стульев",
                    "стул",
                    "стула",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "We have 17 apples.",
                "ru": "У нас семнадцать яблок",
                "bad": "У нас семнадцать яблоко",
                "answer": "яблок",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "семнадцать",
                    "яблок",
                    "яблоко",
                    "яблока",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "This is the twenty-first ticket.",
                "ru": "Это двадцать первый билет",
                "bad": "Это двадцать первая билет",
                "answer": "первый",
                "wrong": "первая",
                "forms": [
                    "первый",
                    "первая",
                    "первое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "двадцать",
                    "первый",
                    "билет",
                    "первая",
                    "первое",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "They have 22 cups.",
                "ru": "У них двадцать две чашки",
                "bad": "У них двадцать две чашка",
                "answer": "чашки",
                "wrong": "чашка",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "них",
                    "двадцать",
                    "две",
                    "чашки",
                    "чашка",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "They have 24 liters.",
                "ru": "У них двадцать четыре литра",
                "bad": "У них двадцать четыре литр",
                "answer": "литра",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "них",
                    "двадцать",
                    "четыре",
                    "литра",
                    "литр",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "They have 35 meters.",
                "ru": "У них тридцать пять метров",
                "bad": "У них тридцать пять метр",
                "answer": "метров",
                "wrong": "метр",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "них",
                    "тридцать",
                    "пять",
                    "метров",
                    "метр",
                    "метра",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "They have 48 pages.",
                "ru": "У них сорок восемь страниц",
                "bad": "У них сорок восемь страница",
                "answer": "страниц",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "них",
                    "сорок",
                    "восемь",
                    "страниц",
                    "страница",
                    "страницы",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "This is the twenty-second window.",
                "ru": "Это двадцать второе окно",
                "bad": "Это двадцать второй окно",
                "answer": "второе",
                "wrong": "второй",
                "forms": [
                    "второй",
                    "вторая",
                    "второе",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "двадцать",
                    "второе",
                    "окно",
                    "второй",
                    "вторая",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            }
        ],
        "Hard": [
            {
                "en": "You have (informal) 101 meters and 205 meters.",
                "ru": "У тебя сто один метр и двести пять метров",
                "bad": "У тебя сто один метра и двести пять метров",
                "answer": "метр",
                "wrong": "метра",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "сто",
                    "один",
                    "метр",
                    "и",
                    "двести",
                    "пять",
                    "метров",
                    "метра",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой",
                    "мне"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "You have (informal) 112 pages.",
                "ru": "У тебя сто двенадцать страниц",
                "bad": "У тебя сто двенадцать страница",
                "answer": "страниц",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "сто",
                    "двенадцать",
                    "страниц",
                    "страница",
                    "страницы",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "You have (informal) 123 windows and 321 windows.",
                "ru": "У тебя сто двадцать три окна и триста двадцать одно окно",
                "bad": "У тебя сто двадцать три окно и триста двадцать одно окно",
                "answer": "окна",
                "wrong": "окно",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "сто",
                    "двадцать",
                    "три",
                    "окна",
                    "и",
                    "триста",
                    "двадцать",
                    "одно",
                    "окно",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой",
                    "мне"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "You have (informal) 205 books.",
                "ru": "У тебя двести пять книг",
                "bad": "У тебя двести пять книга",
                "answer": "книг",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "двести",
                    "пять",
                    "книг",
                    "книга",
                    "книги",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "This is the one hundred twenty-fourth chair.",
                "ru": "Это сто двадцать четвёртый стул",
                "bad": "Это сто двадцать четвёртая стул",
                "answer": "четвёртый",
                "wrong": "четвёртая",
                "forms": [
                    "четвёртый",
                    "четвёртая",
                    "четвёртое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "сто",
                    "двадцать",
                    "четвёртый",
                    "стул",
                    "четвёртая",
                    "четвёртое",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "I have 321 apples.",
                "ru": "У меня триста двадцать одно яблоко",
                "bad": "У меня триста двадцать одно яблока",
                "answer": "яблоко",
                "wrong": "яблока",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "триста",
                    "двадцать",
                    "одно",
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "I have 442 tickets and 999 tickets.",
                "ru": "У меня четыреста сорок два билета и девятьсот девяносто девять билетов",
                "bad": "У меня четыреста сорок два билет и девятьсот девяносто девять билетов",
                "answer": "билета",
                "wrong": "билет",
                "forms": [
                    "билет",
                    "билета",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "четыреста",
                    "сорок",
                    "два",
                    "билета",
                    "и",
                    "девятьсот",
                    "девяносто",
                    "девять",
                    "билетов",
                    "билет",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты",
                    "мой",
                    "мне"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "I have 567 cups.",
                "ru": "У меня пятьсот шестьдесят семь чашек",
                "bad": "У меня пятьсот шестьдесят семь чашка",
                "answer": "чашек",
                "wrong": "чашка",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "пятьсот",
                    "шестьдесят",
                    "семь",
                    "чашек",
                    "чашка",
                    "чашки",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "I have 805 liters and 112 liters.",
                "ru": "У меня восемьсот пять литров и сто двенадцать литров",
                "bad": "У меня восемьсот пять литр и сто двенадцать литров",
                "answer": "литров",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "восемьсот",
                    "пять",
                    "литров",
                    "и",
                    "сто",
                    "двенадцать",
                    "литров",
                    "литр",
                    "литра",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "This is the one hundred twenty-fifth meter.",
                "ru": "Это сто двадцать пятый метр",
                "bad": "Это сто двадцать пятая метр",
                "answer": "пятый",
                "wrong": "пятая",
                "forms": [
                    "пятый",
                    "пятая",
                    "пятое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "сто",
                    "двадцать",
                    "пятый",
                    "метр",
                    "пятая",
                    "пятое",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "We have 101 windows and 205 pages.",
                "ru": "У нас сто одно окно и двести пять страниц",
                "bad": "У нас сто одно окна и двести пять страниц",
                "answer": "окно",
                "wrong": "окна",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "сто",
                    "одно",
                    "окно",
                    "и",
                    "двести",
                    "пять",
                    "страниц",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "We have 112 books.",
                "ru": "У нас сто двенадцать книг",
                "bad": "У нас сто двенадцать книга",
                "answer": "книг",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "сто",
                    "двенадцать",
                    "книг",
                    "книга",
                    "книги",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "We have 123 chairs and 321 books.",
                "ru": "У нас сто двадцать три стула и триста двадцать одна книга",
                "bad": "У нас сто двадцать три стул и триста двадцать одна книга",
                "answer": "стула",
                "wrong": "стул",
                "forms": [
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "сто",
                    "двадцать",
                    "три",
                    "стула",
                    "и",
                    "триста",
                    "двадцать",
                    "одна",
                    "книга",
                    "стул",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "We have 205 apples.",
                "ru": "У нас двести пять яблок",
                "bad": "У нас двести пять яблоко",
                "answer": "яблок",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "двести",
                    "пять",
                    "яблок",
                    "яблоко",
                    "яблока",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "This is the one hundred twenty-first ticket.",
                "ru": "Это сто двадцать первый билет",
                "bad": "Это сто двадцать первая билет",
                "answer": "первый",
                "wrong": "первая",
                "forms": [
                    "первый",
                    "первая",
                    "первое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "сто",
                    "двадцать",
                    "первый",
                    "билет",
                    "первая",
                    "первое",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "They have 321 cups.",
                "ru": "У них триста двадцать одна чашка",
                "bad": "У них триста двадцать одна чашки",
                "answer": "чашка",
                "wrong": "чашки",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "них",
                    "триста",
                    "двадцать",
                    "одна",
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "They have 442 liters and 999 cups.",
                "ru": "У них четыреста сорок два литра и девятьсот девяносто девять чашек",
                "bad": "У них четыреста сорок два литр и девятьсот девяносто девять чашек",
                "answer": "литра",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "них",
                    "четыреста",
                    "сорок",
                    "два",
                    "литра",
                    "и",
                    "девятьсот",
                    "девяносто",
                    "девять",
                    "чашек",
                    "литр",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "They have 567 meters.",
                "ru": "У них пятьсот шестьдесят семь метров",
                "bad": "У них пятьсот шестьдесят семь метр",
                "answer": "метров",
                "wrong": "метр",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "них",
                    "пятьсот",
                    "шестьдесят",
                    "семь",
                    "метров",
                    "метр",
                    "метра",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "They have 805 pages and 112 meters.",
                "ru": "У них восемьсот пять страниц и сто двенадцать метров",
                "bad": "У них восемьсот пять страница и сто двенадцать метров",
                "answer": "страниц",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "них",
                    "восемьсот",
                    "пять",
                    "страниц",
                    "и",
                    "сто",
                    "двенадцать",
                    "метров",
                    "страница",
                    "страницы",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "This is the one hundred twenty-second window.",
                "ru": "Это сто двадцать второе окно",
                "bad": "Это сто двадцать второй окно",
                "answer": "второе",
                "wrong": "второй",
                "forms": [
                    "второй",
                    "вторая",
                    "второе",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "сто",
                    "двадцать",
                    "второе",
                    "окно",
                    "второй",
                    "вторая",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            }
        ]
    },
    "4": {
        "Easy": [
            {
                "en": "I have 1 window.",
                "ru": "У меня одно окно",
                "bad": "У меня одно окна",
                "answer": "окно",
                "wrong": "окна",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "одно",
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "I have 2 books.",
                "ru": "У меня две книги",
                "bad": "У меня две книга",
                "answer": "книги",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "две",
                    "книги",
                    "книга",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "I have 3 chairs.",
                "ru": "У меня три стула",
                "bad": "У меня три стул",
                "answer": "стула",
                "wrong": "стул",
                "forms": [
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "три",
                    "стула",
                    "стул",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "I have 4 apples.",
                "ru": "У меня четыре яблока",
                "bad": "У меня четыре яблоко",
                "answer": "яблока",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "четыре",
                    "яблока",
                    "яблоко",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "I have 5 tickets.",
                "ru": "У меня пять билетов",
                "bad": "У меня пять билет",
                "answer": "билетов",
                "wrong": "билет",
                "forms": [
                    "билет",
                    "билета",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "пять",
                    "билетов",
                    "билет",
                    "билета",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "We have 6 cups.",
                "ru": "У нас шесть чашек",
                "bad": "У нас шесть чашка",
                "answer": "чашек",
                "wrong": "чашка",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "шесть",
                    "чашек",
                    "чашка",
                    "чашки",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "We have 7 liters.",
                "ru": "У нас семь литров",
                "bad": "У нас семь литр",
                "answer": "литров",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "семь",
                    "литров",
                    "литр",
                    "литра",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "We have 8 meters.",
                "ru": "У нас восемь метров",
                "bad": "У нас восемь метр",
                "answer": "метров",
                "wrong": "метр",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "восемь",
                    "метров",
                    "метр",
                    "метра",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "We have 9 pages.",
                "ru": "У нас девять страниц",
                "bad": "У нас девять страница",
                "answer": "страниц",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "девять",
                    "страниц",
                    "страница",
                    "страницы",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "We have 10 windows.",
                "ru": "У нас десять окон",
                "bad": "У нас десять окно",
                "answer": "окон",
                "wrong": "окно",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "десять",
                    "окон",
                    "окно",
                    "окна",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "They have 1 chair.",
                "ru": "У них один стул",
                "bad": "У них один стула",
                "answer": "стул",
                "wrong": "стула",
                "forms": [
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья"
                ],
                "tiles": [
                    "У",
                    "них",
                    "один",
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "They have 2 apples.",
                "ru": "У них два яблока",
                "bad": "У них два яблоко",
                "answer": "яблока",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "них",
                    "два",
                    "яблока",
                    "яблоко",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "They have 3 tickets.",
                "ru": "У них три билета",
                "bad": "У них три билет",
                "answer": "билета",
                "wrong": "билет",
                "forms": [
                    "билет",
                    "билета",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты"
                ],
                "tiles": [
                    "У",
                    "них",
                    "три",
                    "билета",
                    "билет",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "They have 4 cups.",
                "ru": "У них четыре чашки",
                "bad": "У них четыре чашка",
                "answer": "чашки",
                "wrong": "чашка",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "них",
                    "четыре",
                    "чашки",
                    "чашка",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "They have 5 liters.",
                "ru": "У них пять литров",
                "bad": "У них пять литр",
                "answer": "литров",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "них",
                    "пять",
                    "литров",
                    "литр",
                    "литра",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "You have (informal) 6 meters.",
                "ru": "У тебя шесть метров",
                "bad": "У тебя шесть метр",
                "answer": "метров",
                "wrong": "метр",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "шесть",
                    "метров",
                    "метр",
                    "метра",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "You have (informal) 7 pages.",
                "ru": "У тебя семь страниц",
                "bad": "У тебя семь страница",
                "answer": "страниц",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "семь",
                    "страниц",
                    "страница",
                    "страницы",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "You have (informal) 8 windows.",
                "ru": "У тебя восемь окон",
                "bad": "У тебя восемь окно",
                "answer": "окон",
                "wrong": "окно",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "восемь",
                    "окон",
                    "окно",
                    "окна",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "You have (informal) 9 books.",
                "ru": "У тебя девять книг",
                "bad": "У тебя девять книга",
                "answer": "книг",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "девять",
                    "книг",
                    "книга",
                    "книги",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "You have (informal) 10 chairs.",
                "ru": "У тебя десять стульев",
                "bad": "У тебя десять стул",
                "answer": "стульев",
                "wrong": "стул",
                "forms": [
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "десять",
                    "стульев",
                    "стул",
                    "стула",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            }
        ],
        "Medium": [
            {
                "en": "I have 11 windows.",
                "ru": "У меня одиннадцать окон",
                "bad": "У меня одиннадцать окно",
                "answer": "окон",
                "wrong": "окно",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "одиннадцать",
                    "окон",
                    "окно",
                    "окна",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "I have 12 books.",
                "ru": "У меня двенадцать книг",
                "bad": "У меня двенадцать книга",
                "answer": "книг",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "двенадцать",
                    "книг",
                    "книга",
                    "книги",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "I have 14 chairs.",
                "ru": "У меня четырнадцать стульев",
                "bad": "У меня четырнадцать стул",
                "answer": "стульев",
                "wrong": "стул",
                "forms": [
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "четырнадцать",
                    "стульев",
                    "стул",
                    "стула",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "I have 17 apples.",
                "ru": "У меня семнадцать яблок",
                "bad": "У меня семнадцать яблоко",
                "answer": "яблок",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "семнадцать",
                    "яблок",
                    "яблоко",
                    "яблока",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "This is the twenty-fifth ticket.",
                "ru": "Это двадцать пятый билет",
                "bad": "Это двадцать пятая билет",
                "answer": "пятый",
                "wrong": "пятая",
                "forms": [
                    "пятый",
                    "пятая",
                    "пятое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "двадцать",
                    "пятый",
                    "билет",
                    "пятая",
                    "пятое",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "We have 22 cups.",
                "ru": "У нас двадцать две чашки",
                "bad": "У нас двадцать две чашка",
                "answer": "чашки",
                "wrong": "чашка",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "двадцать",
                    "две",
                    "чашки",
                    "чашка",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "We have 24 liters.",
                "ru": "У нас двадцать четыре литра",
                "bad": "У нас двадцать четыре литр",
                "answer": "литра",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "двадцать",
                    "четыре",
                    "литра",
                    "литр",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "We have 35 meters.",
                "ru": "У нас тридцать пять метров",
                "bad": "У нас тридцать пять метр",
                "answer": "метров",
                "wrong": "метр",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "тридцать",
                    "пять",
                    "метров",
                    "метр",
                    "метра",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "We have 48 pages.",
                "ru": "У нас сорок восемь страниц",
                "bad": "У нас сорок восемь страница",
                "answer": "страниц",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "сорок",
                    "восемь",
                    "страниц",
                    "страница",
                    "страницы",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "This is the twenty-first window.",
                "ru": "Это двадцать первое окно",
                "bad": "Это двадцать первый окно",
                "answer": "первое",
                "wrong": "первый",
                "forms": [
                    "первый",
                    "первая",
                    "первое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "двадцать",
                    "первое",
                    "окно",
                    "первый",
                    "первая",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "They have 11 chairs.",
                "ru": "У них одиннадцать стульев",
                "bad": "У них одиннадцать стул",
                "answer": "стульев",
                "wrong": "стул",
                "forms": [
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья"
                ],
                "tiles": [
                    "У",
                    "них",
                    "одиннадцать",
                    "стульев",
                    "стул",
                    "стула",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "They have 12 apples.",
                "ru": "У них двенадцать яблок",
                "bad": "У них двенадцать яблоко",
                "answer": "яблок",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "них",
                    "двенадцать",
                    "яблок",
                    "яблоко",
                    "яблока",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "They have 14 tickets.",
                "ru": "У них четырнадцать билетов",
                "bad": "У них четырнадцать билет",
                "answer": "билетов",
                "wrong": "билет",
                "forms": [
                    "билет",
                    "билета",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты"
                ],
                "tiles": [
                    "У",
                    "них",
                    "четырнадцать",
                    "билетов",
                    "билет",
                    "билета",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "They have 17 cups.",
                "ru": "У них семнадцать чашек",
                "bad": "У них семнадцать чашка",
                "answer": "чашек",
                "wrong": "чашка",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "них",
                    "семнадцать",
                    "чашек",
                    "чашка",
                    "чашки",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "This is the twenty-second liter.",
                "ru": "Это двадцать второй литр",
                "bad": "Это двадцать вторая литр",
                "answer": "второй",
                "wrong": "вторая",
                "forms": [
                    "второй",
                    "вторая",
                    "второе",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "двадцать",
                    "второй",
                    "литр",
                    "вторая",
                    "второе",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "You have (informal) 22 meters.",
                "ru": "У тебя двадцать два метра",
                "bad": "У тебя двадцать два метр",
                "answer": "метра",
                "wrong": "метр",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "двадцать",
                    "два",
                    "метра",
                    "метр",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "You have (informal) 24 pages.",
                "ru": "У тебя двадцать четыре страницы",
                "bad": "У тебя двадцать четыре страница",
                "answer": "страницы",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "двадцать",
                    "четыре",
                    "страницы",
                    "страница",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "You have (informal) 35 windows.",
                "ru": "У тебя тридцать пять окон",
                "bad": "У тебя тридцать пять окно",
                "answer": "окон",
                "wrong": "окно",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "тридцать",
                    "пять",
                    "окон",
                    "окно",
                    "окна",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "You have (informal) 48 books.",
                "ru": "У тебя сорок восемь книг",
                "bad": "У тебя сорок восемь книга",
                "answer": "книг",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "сорок",
                    "восемь",
                    "книг",
                    "книга",
                    "книги",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "This is the twenty-third chair.",
                "ru": "Это двадцать третий стул",
                "bad": "Это двадцать третья стул",
                "answer": "третий",
                "wrong": "третья",
                "forms": [
                    "третий",
                    "третья",
                    "третье",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "двадцать",
                    "третий",
                    "стул",
                    "третья",
                    "третье",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            }
        ],
        "Hard": [
            {
                "en": "I have 101 windows and 205 pages.",
                "ru": "У меня сто одно окно и двести пять страниц",
                "bad": "У меня сто одно окна и двести пять страниц",
                "answer": "окно",
                "wrong": "окна",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "сто",
                    "одно",
                    "окно",
                    "и",
                    "двести",
                    "пять",
                    "страниц",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "I have 112 books.",
                "ru": "У меня сто двенадцать книг",
                "bad": "У меня сто двенадцать книга",
                "answer": "книг",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "сто",
                    "двенадцать",
                    "книг",
                    "книга",
                    "книги",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "I have 123 chairs and 321 books.",
                "ru": "У меня сто двадцать три стула и триста двадцать одна книга",
                "bad": "У меня сто двадцать три стул и триста двадцать одна книга",
                "answer": "стула",
                "wrong": "стул",
                "forms": [
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "сто",
                    "двадцать",
                    "три",
                    "стула",
                    "и",
                    "триста",
                    "двадцать",
                    "одна",
                    "книга",
                    "стул",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "I have 205 apples.",
                "ru": "У меня двести пять яблок",
                "bad": "У меня двести пять яблоко",
                "answer": "яблок",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "меня",
                    "двести",
                    "пять",
                    "яблок",
                    "яблоко",
                    "яблока",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "This is the one hundred twenty-fifth ticket.",
                "ru": "Это сто двадцать пятый билет",
                "bad": "Это сто двадцать пятая билет",
                "answer": "пятый",
                "wrong": "пятая",
                "forms": [
                    "пятый",
                    "пятая",
                    "пятое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "сто",
                    "двадцать",
                    "пятый",
                    "билет",
                    "пятая",
                    "пятое",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "We have 321 cups.",
                "ru": "У нас триста двадцать одна чашка",
                "bad": "У нас триста двадцать одна чашки",
                "answer": "чашка",
                "wrong": "чашки",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "триста",
                    "двадцать",
                    "одна",
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "We have 442 liters and 999 cups.",
                "ru": "У нас четыреста сорок два литра и девятьсот девяносто девять чашек",
                "bad": "У нас четыреста сорок два литр и девятьсот девяносто девять чашек",
                "answer": "литра",
                "wrong": "литр",
                "forms": [
                    "литр",
                    "литра",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "четыреста",
                    "сорок",
                    "два",
                    "литра",
                    "и",
                    "девятьсот",
                    "девяносто",
                    "девять",
                    "чашек",
                    "литр",
                    "литров",
                    "литру",
                    "литром",
                    "о литре",
                    "литры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "We have 567 meters.",
                "ru": "У нас пятьсот шестьдесят семь метров",
                "bad": "У нас пятьсот шестьдесят семь метр",
                "answer": "метров",
                "wrong": "метр",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "пятьсот",
                    "шестьдесят",
                    "семь",
                    "метров",
                    "метр",
                    "метра",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "We have 805 pages and 112 meters.",
                "ru": "У нас восемьсот пять страниц и сто двенадцать метров",
                "bad": "У нас восемьсот пять страница и сто двенадцать метров",
                "answer": "страниц",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "нас",
                    "восемьсот",
                    "пять",
                    "страниц",
                    "и",
                    "сто",
                    "двенадцать",
                    "метров",
                    "страница",
                    "страницы",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "This is the one hundred twenty-first window.",
                "ru": "Это сто двадцать первое окно",
                "bad": "Это сто двадцать первый окно",
                "answer": "первое",
                "wrong": "первый",
                "forms": [
                    "первый",
                    "первая",
                    "первое",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "сто",
                    "двадцать",
                    "первое",
                    "окно",
                    "первый",
                    "первая",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "They have 101 chairs and 205 windows.",
                "ru": "У них сто один стул и двести пять окон",
                "bad": "У них сто один стула и двести пять окон",
                "answer": "стул",
                "wrong": "стула",
                "forms": [
                    "стул",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья"
                ],
                "tiles": [
                    "У",
                    "них",
                    "сто",
                    "один",
                    "стул",
                    "и",
                    "двести",
                    "пять",
                    "окон",
                    "стула",
                    "стульев",
                    "стулу",
                    "стулом",
                    "о стуле",
                    "стулья",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            },
            {
                "en": "They have 112 apples.",
                "ru": "У них сто двенадцать яблок",
                "bad": "У них сто двенадцать яблоко",
                "answer": "яблок",
                "wrong": "яблоко",
                "forms": [
                    "яблоко",
                    "яблока",
                    "яблок",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки"
                ],
                "tiles": [
                    "У",
                    "них",
                    "сто",
                    "двенадцать",
                    "яблок",
                    "яблоко",
                    "яблока",
                    "яблоку",
                    "яблоком",
                    "о яблоке",
                    "яблоки",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "apple",
                "vocab": {
                    "яблоко": "apple (inflected form)",
                    "яблока": "apple (inflected form)",
                    "яблок": "apple (inflected form)",
                    "яблоку": "apple (inflected form)",
                    "яблоком": "apple (inflected form)",
                    "о яблоке": "apple (inflected form)",
                    "яблоки": "apple (inflected form)"
                }
            },
            {
                "en": "They have 123 tickets and 321 chairs.",
                "ru": "У них сто двадцать три билета и триста двадцать один стул",
                "bad": "У них сто двадцать три билет и триста двадцать один стул",
                "answer": "билета",
                "wrong": "билет",
                "forms": [
                    "билет",
                    "билета",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты"
                ],
                "tiles": [
                    "У",
                    "них",
                    "сто",
                    "двадцать",
                    "три",
                    "билета",
                    "и",
                    "триста",
                    "двадцать",
                    "один",
                    "стул",
                    "билет",
                    "билетов",
                    "билету",
                    "билетом",
                    "о билете",
                    "билеты",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "ticket",
                "vocab": {
                    "билет": "ticket (inflected form)",
                    "билета": "ticket (inflected form)",
                    "билетов": "ticket (inflected form)",
                    "билету": "ticket (inflected form)",
                    "билетом": "ticket (inflected form)",
                    "о билете": "ticket (inflected form)",
                    "билеты": "ticket (inflected form)"
                }
            },
            {
                "en": "They have 205 cups.",
                "ru": "У них двести пять чашек",
                "bad": "У них двести пять чашка",
                "answer": "чашек",
                "wrong": "чашка",
                "forms": [
                    "чашка",
                    "чашки",
                    "чашек",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке"
                ],
                "tiles": [
                    "У",
                    "них",
                    "двести",
                    "пять",
                    "чашек",
                    "чашка",
                    "чашки",
                    "чашке",
                    "чашку",
                    "чашкой",
                    "о чашке",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "cup",
                "vocab": {
                    "чашка": "cup (inflected form)",
                    "чашки": "cup (inflected form)",
                    "чашек": "cup (inflected form)",
                    "чашке": "cup (inflected form)",
                    "чашку": "cup (inflected form)",
                    "чашкой": "cup (inflected form)",
                    "о чашке": "cup (inflected form)"
                }
            },
            {
                "en": "This is the one hundred twenty-second liter.",
                "ru": "Это сто двадцать второй литр",
                "bad": "Это сто двадцать вторая литр",
                "answer": "второй",
                "wrong": "вторая",
                "forms": [
                    "второй",
                    "вторая",
                    "второе",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "сто",
                    "двадцать",
                    "второй",
                    "литр",
                    "вторая",
                    "второе",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "liter",
                "vocab": {
                    "литр": "liter (inflected form)",
                    "литра": "liter (inflected form)",
                    "литров": "liter (inflected form)",
                    "литру": "liter (inflected form)",
                    "литром": "liter (inflected form)",
                    "о литре": "liter (inflected form)",
                    "литры": "liter (inflected form)"
                }
            },
            {
                "en": "You have (informal) 321 meters.",
                "ru": "У тебя триста двадцать один метр",
                "bad": "У тебя триста двадцать один метра",
                "answer": "метр",
                "wrong": "метра",
                "forms": [
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "триста",
                    "двадцать",
                    "один",
                    "метр",
                    "метра",
                    "метров",
                    "метру",
                    "метром",
                    "о метре",
                    "метры",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "meter",
                "vocab": {
                    "метр": "meter (inflected form)",
                    "метра": "meter (inflected form)",
                    "метров": "meter (inflected form)",
                    "метру": "meter (inflected form)",
                    "метром": "meter (inflected form)",
                    "о метре": "meter (inflected form)",
                    "метры": "meter (inflected form)"
                }
            },
            {
                "en": "You have (informal) 442 pages and 999 liters.",
                "ru": "У тебя четыреста сорок две страницы и девятьсот девяносто девять литров",
                "bad": "У тебя четыреста сорок две страница и девятьсот девяносто девять литров",
                "answer": "страницы",
                "wrong": "страница",
                "forms": [
                    "страница",
                    "страницы",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "четыреста",
                    "сорок",
                    "две",
                    "страницы",
                    "и",
                    "девятьсот",
                    "девяносто",
                    "девять",
                    "литров",
                    "страница",
                    "страниц",
                    "странице",
                    "страницу",
                    "страницей",
                    "о странице",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "page",
                "vocab": {
                    "страница": "page (inflected form)",
                    "страницы": "page (inflected form)",
                    "страниц": "page (inflected form)",
                    "странице": "page (inflected form)",
                    "страницу": "page (inflected form)",
                    "страницей": "page (inflected form)",
                    "о странице": "page (inflected form)"
                }
            },
            {
                "en": "You have (informal) 567 windows.",
                "ru": "У тебя пятьсот шестьдесят семь окон",
                "bad": "У тебя пятьсот шестьдесят семь окно",
                "answer": "окон",
                "wrong": "окно",
                "forms": [
                    "окно",
                    "окна",
                    "окон",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "пятьсот",
                    "шестьдесят",
                    "семь",
                    "окон",
                    "окно",
                    "окна",
                    "окну",
                    "окном",
                    "об окне",
                    "окнами",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "window",
                "vocab": {
                    "окно": "window (inflected form)",
                    "окна": "window (inflected form)",
                    "окон": "window (inflected form)",
                    "окну": "window (inflected form)",
                    "окном": "window (inflected form)",
                    "об окне": "window (inflected form)",
                    "окнами": "window (inflected form)"
                }
            },
            {
                "en": "You have (informal) 805 books and 112 pages.",
                "ru": "У тебя восемьсот пять книг и сто двенадцать страниц",
                "bad": "У тебя восемьсот пять книга и сто двенадцать страниц",
                "answer": "книг",
                "wrong": "книга",
                "forms": [
                    "книга",
                    "книги",
                    "книг",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге"
                ],
                "tiles": [
                    "У",
                    "тебя",
                    "восемьсот",
                    "пять",
                    "книг",
                    "и",
                    "сто",
                    "двенадцать",
                    "страниц",
                    "книга",
                    "книги",
                    "книге",
                    "книгу",
                    "книгой",
                    "о книге",
                    "мой"
                ],
                "hint": "Use genitive plural after 5–0 and 11–14; genitive singular after 2–4; nominative singular after 1 (except 11). Check the final digits and gender.",
                "meaning": "book",
                "vocab": {
                    "книга": "book (inflected form)",
                    "книги": "book (inflected form)",
                    "книг": "book (inflected form)",
                    "книге": "book (inflected form)",
                    "книгу": "book (inflected form)",
                    "книгой": "book (inflected form)",
                    "о книге": "book (inflected form)"
                }
            },
            {
                "en": "This is the one hundred twenty-third chair.",
                "ru": "Это сто двадцать третий стул",
                "bad": "Это сто двадцать третья стул",
                "answer": "третий",
                "wrong": "третья",
                "forms": [
                    "третий",
                    "третья",
                    "третье",
                    "первого",
                    "первому",
                    "первым"
                ],
                "tiles": [
                    "Это",
                    "сто",
                    "двадцать",
                    "третий",
                    "стул",
                    "третья",
                    "третье",
                    "первого",
                    "первому",
                    "первым",
                    "мой",
                    "мне"
                ],
                "hint": "Only the final word of a compound ordinal changes to agree with the noun’s gender.",
                "meaning": "chair",
                "vocab": {
                    "стул": "chair (inflected form)",
                    "стула": "chair (inflected form)",
                    "стульев": "chair (inflected form)",
                    "стулу": "chair (inflected form)",
                    "стулом": "chair (inflected form)",
                    "о стуле": "chair (inflected form)",
                    "стулья": "chair (inflected form)"
                }
            }
        ]
    }
};

// All interactive controls are authored in HTML; only their values change here.
(() => {
    const levels = ['Easy', 'Medium', 'Hard'];
    const normalize = value => value.toLowerCase().replace(/ё/g, 'е').replace(/[.,!?]/g, '').trim().replace(/\s+/g, ' ');
    function shuffle(items) {
        const result = [...items];
        for (let i = result.length - 1; i > 0; i--) {
            const k = Math.floor(Math.random() * (i + 1));
            [result[i], result[k]] = [result[k], result[i]];
        }
        return result;
    }
    document.querySelectorAll('[data-mastery-station]').forEach(root => {
        const station = Number(root.dataset.masteryStation);
        const q = name => root.querySelector('[data-m-' + name + ']');
        const buttons = name => [...q(name).querySelectorAll('button')];
        const key = 'numbers-energy-mastery-v1-' + station;
        let saved;
        try {
            saved = JSON.parse(localStorage.getItem(key) || '{}');
        } catch (error) {
            saved = {};
        }
        function fresh(previous) {
            let ids = shuffle(Array.from({length: 20}, (_, i) => i)).slice(0, 10);
            if (previous && ids.every(i => previous.ids.includes(i))) {
                ids[0] = Array.from({length: 20}, (_, i) => i).find(i => !ids.includes(i));
            }
            return {ids, index: 0, done: 0, solved: false, draft: '', selected: [], order: [], attempts: 0, first: 0, hintUsed: false};
        }
        levels.forEach(level => {
            if (!saved[level] || !Array.isArray(saved[level].ids)) saved[level] = fresh();
        });
        q('level').value = levels.includes(saved.level) ? saved.level : 'Easy';
        let word = '';
        const state = () => saved[q('level').value];
        const item = () => masteryStationBank[station][q('level').value][state().ids[state().index]];
        function save() {
            saved.level = q('level').value;
            try {
                localStorage.setItem(key, JSON.stringify(saved));
            } catch (error) {
                console.warn('Energy cell progress could not be saved.', error);
            }
        }
        function speak(text, rate = 0.85) {
            if (!text || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'ru-RU';
            utterance.rate = rate;
            const voice = speechSynthesis.getVoices().find(v => v.lang.startsWith('ru'));
            if (voice) utterance.voice = voice;
            nfCaptureModel(utterance);
        speechSynthesis.speak(utterance);
        }
        function fill(name, values) {
            buttons(name).forEach((button, i) => {
                button.hidden = i >= values.length;
                button.textContent = values[i] || '';
            });
        }
        function showWord(value) {
            word = value;
            const entry = item();
            const dictionary = {'У':'at / possession construction','меня':'me','нас':'us','них':'them','тебя':'you','Это':'this is','и':'and','есть':'there is / have','мой':'my','мне':'to me','в':'in'};
            const numberWords = {'один':'one','одна':'one (feminine)','одно':'one (neuter)','два':'two','две':'two (feminine)','три':'three','четыре':'four','пять':'five','шесть':'six','семь':'seven','восемь':'eight','девять':'nine','десять':'ten','одиннадцать':'eleven','двенадцать':'twelve','тринадцать':'thirteen','четырнадцать':'fourteen','пятнадцать':'fifteen','шестнадцать':'sixteen','семнадцать':'seventeen','восемнадцать':'eighteen','девятнадцать':'nineteen','двадцать':'twenty','тридцать':'thirty','сорок':'forty','пятьдесят':'fifty','шестьдесят':'sixty','семьдесят':'seventy','восемьдесят':'eighty','девяносто':'ninety','сто':'one hundred','двести':'two hundred','триста':'three hundred','четыреста':'four hundred','пятьсот':'five hundred','шестьсот':'six hundred','семьсот':'seven hundred','восемьсот':'eight hundred','девятьсот':'nine hundred'};
            q('meaning').textContent = value + ' — ' + (entry.vocab[value] || dictionary[value] || numberWords[value] || 'See the English sentence for context.');
            const chunks = {'одиннадцать':['цать','надцать','одиннадцать'],'четырнадцать':['цать','надцать','четырнадцать'],'девятнадцать':['цать','надцать','девятнадцать'],'восемнадцать':['цать','надцать','восемнадцать'],'семнадцать':['цать','надцать','семнадцать'],'шестнадцать':['цать','надцать','шестнадцать'],'пятнадцать':['цать','надцать','пятнадцать'],'двенадцать':['цать','надцать','двенадцать'],'тринадцать':['цать','надцать','тринадцать'],'четыреста':['ста','реста','четыреста'],'восемьдесят':['сят','десят','восемьдесят'],'девяносто':['сто','носто','девяносто'],'страница':['ца','ница','страница'],'страниц':['ниц','страниц']};
            fill('backwards', chunks[value] || [value]);
            speak(value);
        }
        // Visual feedback uses the actual submitted response, not a generic error.
        // Optional teaching support: compare the submitted response with the model.
        function closerLook(response, entry) {
            const words = q('closer-words');
            const patterns = q('closer-patterns');
            words.replaceChildren();
            patterns.replaceChildren();
            const nouns = {
                book: ['книга', 'книги', 'книг', 'feminine', '📕'],
                chair: ['стул', 'стула', 'стульев', 'masculine', '🪑'],
                apple: ['яблоко', 'яблока', 'яблок', 'neuter', '🍎'],
                ticket: ['билет', 'билета', 'билетов', 'masculine', '🎟️'],
                cup: ['чашка', 'чашки', 'чашек', 'feminine', '☕'],
                window: ['окно', 'окна', 'окон', 'neuter', '🪟'],
                page: ['страница', 'страницы', 'страниц', 'feminine', '📄'],
                meter: ['метр', 'метра', 'метров', 'masculine', '📏'],
                liter: ['литр', 'литра', 'литров', 'masculine', '💧']
            };
            const expected = normalize(station === 2 ? entry.answer : entry.ru).split(' ');
            const actual = normalize(response).split(' ');
            const remaining = expected.slice();
            const unmatched = [];
            function line(text, style) {
                const row = document.createElement('p');
                row.className = style;
                row.textContent = text;
                words.append(row);
            }
            actual.forEach(token => {
                const index = remaining.indexOf(token);
                if (index >= 0) {
                    remaining.splice(index, 1);
                    line('✓ ' + token + ' — matches the model', 'closer-good');
                } else if (token !== 'есть' || !entry.ru.startsWith('У ')) {
                    unmatched.push(token);
                }
            });
            unmatched.forEach(token => {
                let explanation = 'Review this word against the model below.';
                if (['два', 'две', 'один', 'одна', 'одно'].includes(token)) {
                    explanation = 'Check number gender: два for masculine/neuter, две for feminine; один, одна, одно for one.';
                } else if (Object.values(nouns).some(forms => forms.slice(0, 3).includes(token))) {
                    explanation = 'Check the noun form required by the quantity.';
                }
                line('↻ ' + token + ' — ' + explanation, 'closer-review');
            });
            if (remaining.length) line('Model words still needed: ' + remaining.join(' · '), 'closer-review');
            line('Compare with the model: ' + (station === 2 ? entry.answer : entry.ru), 'closer-model');
            if (!remaining.length && !unmatched.length) {
                line('The words match. Compare their order; another valid Russian order may not be accepted by this exercise.', 'closer-review');
            }
            const ordinal = entry.hint.includes('ordinal');
            Object.entries(nouns).forEach(([english, forms]) => {
                if (!new RegExp('\\b' + english + 's?\\b', 'i').test(entry.en)) return;
                const heading = document.createElement('h5');
                heading.textContent = forms[0] + ' — ' + forms[3] + ' noun';
                patterns.append(heading);
                if (ordinal) {
                    const note = document.createElement('p');
                    note.textContent = 'The final ordinal agrees with the noun: ' + entry.forms.slice(0, 3).join(' / ') + '. ' + entry.hint;
                    patterns.append(note);
                    return;
                }
                const grid = document.createElement('div');
                grid.className = 'closer-pattern-grid';
                const one = forms[3] === 'feminine' ? 'одна' : forms[3] === 'neuter' ? 'одно' : 'один';
                const two = forms[3] === 'feminine' ? 'две' : 'два';
                [one, two, 'пять'].forEach((number, index) => {
                    const card = document.createElement('div');
                    const visual = document.createElement('div');
                    visual.textContent = forms[4].repeat([1, 2, 5][index]);
                    const phrase = document.createElement('strong');
                    phrase.lang = 'ru';
                    phrase.textContent = number + ' ';
                    let common = 0;
                    while (common < forms[0].length && common < forms[index].length && forms[0][common] === forms[index][common]) common++;
                    phrase.append(document.createTextNode(forms[index].slice(0, common)));
                    const ending = document.createElement('mark');
                    ending.textContent = forms[index].slice(common) || (index === 0 ? '' : '∅');
                    phrase.append(ending);
                    const label = document.createElement('small');
                    label.textContent = ['Nominative singular', 'Genitive singular', 'Genitive plural'][index];
                    card.append(visual, phrase, label);
                    grid.append(card);
                });
                patterns.append(grid);
            });
            const rule = document.createElement('p');
            rule.textContent = entry.hint;
            patterns.append(rule);
        }
        function diagnostic(response, correct) {
            const entry = item();
            const panel = q('diagnostic');
            q('diag-display').hidden = !response;
            panel.dataset.result = response ? (correct ? 'correct' : 'wrong') : '';
            q('diag-status').textContent = !response ? 'Awaiting verification' : correct ? 'Pattern confirmed — energy transferred' : 'Review the pattern and try again';
            q('closer').hidden = !response || correct;
            q('closer').open = false;
            if (!response) return;
            if (!correct) closerLook(response, entry);
            const ordinal = entry.hint.includes('ordinal');
            const number = Number((entry.en.match(/\d+/) || [0])[0]);
            const icons = {book: '📚', chair: '🪑', apple: '🍎', ticket: '🎟️', cup: '☕', window: '🪟', page: '📄', meter: '📏', liter: '💧'};
            const icon = icons[entry.meaning] || '◇';
            const tail = number % 100;
            const group = tail >= 11 && tail <= 14 ? 2 : number % 10 === 1 ? 0 : number % 10 >= 2 && number % 10 <= 4 ? 1 : 2;
            const patterns = ['Nominative singular', 'Genitive singular', 'Genitive plural'];
            const nounForms = entry.forms;
            const feminine = ['book', 'cup', 'page'].includes(entry.meaning);
            const neuter = ['apple', 'window'].includes(entry.meaning);
            const gender = feminine ? 'Feminine' : neuter ? 'Neuter' : 'Masculine';
            const labels = feminine ? ['Nominative singular', 'Genitive singular / nominative plural', 'Genitive plural', 'Dative or prepositional singular', 'Accusative singular', 'Instrumental singular', 'Prepositional phrase'] : ['Nominative / accusative singular', 'Genitive singular' + (neuter ? ' / nominative plural' : ''), 'Genitive plural', 'Dative singular', 'Instrumental singular', 'Prepositional phrase', entry.meaning === 'window' ? 'Instrumental plural' : 'Nominative plural'];
            const ordinalLabels = ['Masculine nominative', 'Feminine nominative', 'Neuter nominative', 'Genitive masculine/neuter (first)', 'Dative masculine/neuter (first)', 'Instrumental masculine/neuter (first)'];
            q('diag-quantity').textContent = ordinal ? 'Position → ' + gender + ' noun' : number + ' × ' + entry.meaning;
            q('diag-objects').textContent = ordinal ? '① ② ③ … ' + icon : number <= 10 ? Array(number).fill(icon).join(' ') : icon + ' × ' + number;
            q('diag-choice').textContent = response;
            q('diag-target').textContent = ordinal ? gender + ' ordinal' : patterns[group];
            q('diag-rule').textContent = ordinal ? 'Only the final ordinal word agrees with the noun.' : tail >= 11 && tail <= 14 ? '11–14 override the last digit.' : group === 0 ? 'Ends in 1 (except 11).' : group === 1 ? 'Ends in 2–4 (except 12–14).' : 'Ends in 0 or 5–9.';
            const selectedForm = station === 2 ? response : response.split(/\s+/).find(token => nounForms.includes(token) && token !== entry.answer);
            const index = nounForms.indexOf(selectedForm);
            q('diag-form').textContent = index >= 0 ? (ordinal ? ordinalLabels : labels)[index] : correct ? 'Accepted response' : 'Check the words and their order.';
            q('diag-note').textContent = correct ? 'Confirmed: ' + entry.ru + '. ' + entry.hint : station === 2 ? 'Your selected form must match the required pattern shown above. Try another form.' : 'Compare your response with the quantity or ordinal pattern. Check every number, noun ending and sentence component. Other valid Russian word orders may not be recognized.';
        }
        // Station 4: HTML-authored Cyrillic terminal and optional learning support.
        let calibrationShift = false;
        const calibration = root.querySelector('[data-cal-keyboard]');
        const helper = root.querySelector('[data-cal-hints]');
        const cal = name => root.querySelector('[data-cal-' + name + ']');
        const lemmas = {
            book: 'книга', chair: 'стул', apple: 'яблоко', ticket: 'билет',
            cup: 'чашка', window: 'окно', page: 'страница', meter: 'метр', liter: 'литр'
        };
        const cardinalHelp = {
            'один': 'one', 'два': 'two', 'три': 'three', 'четыре': 'four', 'пять': 'five',
            'шесть': 'six', 'семь': 'seven', 'восемь': 'eight', 'девять': 'nine', 'десять': 'ten',
            'одиннадцать': 'eleven', 'двенадцать': 'twelve', 'четырнадцать': 'fourteen',
            'семнадцать': 'seventeen', 'двадцать': 'twenty', 'тридцать': 'thirty',
            'сорок': 'forty', 'шестьдесят': 'sixty', 'сто': 'one hundred', 'двести': 'two hundred',
            'триста': 'three hundred', 'четыреста': 'four hundred', 'пятьсот': 'five hundred',
            'восемьсот': 'eight hundred', 'девятьсот': 'nine hundred'
        };
        function updateCalibration() {
            if (!calibration) return;
            const entry = item();
            const ordinal = entry.en.startsWith('This is');
            const combined = entry.en.includes(' and ');
            calibrationShift = false;
            calibration.querySelectorAll('button').forEach(button => {
                button.disabled = state().solved;
                if (button.hasAttribute('data-cal-key') && button.dataset.calKey !== ' ') {
                    button.textContent = button.dataset.calKey;
                }
            });
            calibration.querySelector('[data-cal-action="shift"]').setAttribute('aria-pressed', 'false');
            helper.querySelectorAll('details').forEach(detail => { detail.open = false; });
            cal('structure').textContent = ordinal ? 'This is → ordinal position → noun.' :
                combined ? 'Possessor → quantity → noun → and → quantity → noun.' : 'Possessor → quantity → noun.';
            cal('grammar').textContent = ordinal ? 'Only the final ordinal word changes to agree with the noun in gender and case. Keep earlier number words cardinal.' :
                entry.hint + (combined ? ' Apply the rule separately to each quantity.' : '');
            cal('possession').textContent = ordinal ? 'This is an identification sentence, not a possession sentence. Use the possession reference for review.' : 'Choose the expression that matches the owner in the English prompt.';
            const values = [];
            Object.entries(lemmas).forEach(([english, russian]) => {
                if (new RegExp('\\b' + english + 's?\\b', 'i').test(entry.en)) values.push([russian, english]);
            });
            const words = entry.ru.toLowerCase().split(/\s+/);
            Object.entries(cardinalHelp).forEach(([russian, english]) => {
                if (words.includes(russian) || (russian === 'один' && words.some(w => ['одна', 'одно'].includes(w))) || (russian === 'два' && words.includes('две'))) values.push([russian, english]);
            });
            if (ordinal) values.push(['это', 'this is']);
            if (combined) values.push(['и', 'and']);
            helper.querySelectorAll('[data-cal-vocab]').forEach((button, index) => {
                const pair = values[index];
                button.hidden = !pair;
                button.textContent = pair ? pair[0] : '';
                button.dataset.meaning = pair ? pair[1] : '';
            });
            cal('meaning').textContent = '';
        }
        if (calibration) {
            const input = q('type');
            calibration.addEventListener('pointerdown', event => {
                if (event.target.closest('button')) event.preventDefault();
            });
            calibration.querySelectorAll('button').forEach(button => {
                button.addEventListener('click', () => {
                    if (input.disabled) return;
                    let start = input.selectionStart ?? input.value.length;
                    let end = input.selectionEnd ?? start;
                    const action = button.dataset.calAction;
                    if (action === 'shift') {
                        calibrationShift = !calibrationShift;
                        button.setAttribute('aria-pressed', String(calibrationShift));
                        calibration.querySelectorAll('[data-cal-key]').forEach(key => {
                            if (key.dataset.calKey !== ' ') key.textContent = calibrationShift ? key.dataset.calKey.toUpperCase() : key.dataset.calKey;
                        });
                        return;
                    }
                    input.focus({preventScroll: true});
                    if (action === 'left' || action === 'right') {
                        const position = action === 'left' ? Math.max(0, start - (start === end ? 1 : 0)) : Math.min(input.value.length, end + (start === end ? 1 : 0));
                        input.setSelectionRange(position, position);
                        return;
                    }
                    if (action === 'clear') {
                        input.value = '';
                    } else if (action === 'back') {
                        if (start === end) start = Math.max(0, start - 1);
                        input.setRangeText('', start, end, 'end');
                    } else {
                        const value = button.dataset.calKey;
                        input.setRangeText(calibrationShift ? value.toUpperCase() : value, start, end, 'end');
                    }
                    input.dispatchEvent(new Event('input', {bubbles: true}));
                });
            });
            helper.querySelectorAll('details').forEach(detail => detail.addEventListener('toggle', () => {
                if (detail.open) {
                    state().hintUsed = true;
                    save();
                }
            }));
            helper.querySelectorAll('[data-cal-vocab]').forEach(button => button.addEventListener('click', () => {
                cal('meaning').textContent = button.textContent + ' — ' + button.dataset.meaning;
                speak(button.textContent);
            }));
            helper.querySelectorAll('[data-cal-owner]').forEach(button => button.addEventListener('click', () => speak(button.dataset.calOwner)));
        }
        function render() {
            const st = state();
            const entry = item();
            diagnostic(st.solved ? (station === 2 ? entry.answer : st.lastResponse || entry.ru) : st.lastResponse || "", st.solved);
            if (!st.order.length) st.order = shuffle(station === 2 ? entry.forms : entry.tiles);
            levels.forEach(level => {
                const cell = root.querySelector('[data-m-cell="' + level + '"]');
                const count = saved[level].done;
                cell.querySelector('output').textContent = count + '/10';
                cell.classList.toggle('charged', count === 10);
                cell.querySelectorAll('[data-bar]').forEach(bar => bar.classList.toggle('lit', Number(bar.dataset.bar) <= count));
            });
            q('count').textContent = st.done === 10 ? 'ENERGY CELL FULLY CHARGED' : 'Challenge ' + (st.index + 1) + ' of 10';
            q('instruction').textContent = station === 2 ? 'Repair the incorrect word using the replacement menu.' : station === 3 ? 'How would you say this in Russian?' : 'Write the complete Russian sentence. Use words, not digits.';
            q('prompt').textContent = entry.en;
            q('bad').hidden = station !== 2;
            q('bad').textContent = st.solved ? entry.ru : entry.bad;
            q('repair-wrap').hidden = station !== 2;
            q('assembly').hidden = station !== 3;
            q('type-wrap').hidden = station !== 4;
            [...q('repair').options].slice(1).forEach((option, i) => {
                option.hidden = i >= st.order.length;
                option.value = st.order[i] || '';
                option.textContent = st.order[i] || '';
            });
            q('repair').value = st.draft;
            q('type').value = st.draft;
            fill('tiles', station === 3 ? st.order : []);
            buttons('tiles').forEach((button, i) => button.disabled = st.solved || st.selected.includes(i));
            fill('selected', st.selected.map(i => st.order[i]));
            buttons('selected').forEach(button => button.disabled = st.solved);
            q('repair').disabled = st.solved;
            q('type').disabled = st.solved;
            q('check').disabled = st.solved;
            const speaking = root.querySelector('[data-nf-mastery]');
            speaking.hidden = !st.solved;
            speaking.dataset.nfTarget = st.solved ? entry.ru : '';

            q('clear').disabled = st.solved;
            q('next').hidden = !st.solved || st.done === 10;
            q('hint').hidden = station === 4;
            updateCalibration();
            q('support').hidden = station === 4 && !st.attempts && !st.solved;
            q('hint-text').hidden = station === 4 || !st.hintUsed;
            q('hint-text').textContent = entry.hint;
            q('feedback').textContent = st.solved ? 'Correct! ' + entry.ru + '. ' + entry.hint + (st.done === 10 ? ' Fully charged! First-attempt successes: ' + st.first + '/10.' : '') : '';
            fill('vocab', [...new Set((st.solved ? entry.ru.split(' ') : station === 4 ? entry.forms : station === 2 ? entry.bad.split(' ').concat(entry.forms) : st.order))]);
            q('meaning').textContent = '';
            fill('backwards', []);
            word = '';
            save();
        }
        q('level').addEventListener('change', render);
        q('repair').addEventListener('change', () => { state().draft = q('repair').value; save(); });
        q('type').addEventListener('input', () => { state().draft = q('type').value; save(); });
        buttons('tiles').forEach((button, i) => button.addEventListener('click', () => {
            state().selected.push(i);
            speak(button.textContent);
            render();
        }));
        buttons('selected').forEach((button, i) => button.addEventListener('click', () => {
            state().selected.splice(i, 1);
            render();
        }));
        buttons('vocab').forEach(button => button.addEventListener('click', () => showWord(button.textContent)));
        buttons('backwards').forEach(button => button.addEventListener('click', () => speak(button.textContent, 0.7)));
        q('audio').addEventListener('click', () => speak(word));
        q('slow').addEventListener('click', () => speak(word, 0.65));
        q('hint').addEventListener('click', () => {
            state().hintUsed = true;
            q('hint-text').hidden = false;
            save();
        });
        q('check').addEventListener('click', () => {
            const st = state();
            if (st.solved) return;
            const entry = item();
            const response = station === 3 ? st.selected.map(i => st.order[i]).join(' ') : st.draft;
            if (!response.trim()) {
                q('feedback').textContent = 'Enter an answer first.';
                return;
            }
            const expected = station === 2 ? entry.answer : entry.ru;
            const valid = [expected];
            if (station !== 2 && expected.startsWith('У ')) valid.push(expected.replace(/^(У \S+) /, '$1 есть '));
            const correct = valid.some(value => normalize(value) === normalize(response));
            st.attempts++;
            st.lastResponse = response;
            if (correct) {
                st.solved = true;
                st.done++;
                if (st.attempts === 1 && !st.hintUsed) st.first++;
                render();
                speak(entry.ru);
            } else {
                save();
                q('hint').hidden = station === 4;
                q('support').hidden = false;
                q('feedback').textContent = 'Not quite. See Under the Microscope and try again.';
                diagnostic(response, false);
            }
        });
        q('next').addEventListener('click', () => {
            const st = state();
            if (!st.solved || st.done === 10) return;
            Object.assign(st, {index: st.index + 1, solved: false, draft: '', selected: [], order: [], attempts: 0, hintUsed: false, lastResponse: ''});
            render();
        });
        q('clear').addEventListener('click', () => {
            Object.assign(state(), {draft: '', selected: [], lastResponse: ''});
            render();
        });
        q('reset').addEventListener('click', () => {
            if (!window.confirm('Reset only ' + q('level').value + ' and begin a new round?')) return;
            saved[q('level').value] = fresh(state());
            render();
        });
        q('top').addEventListener('click', () => root.scrollTo({top: 0, behavior: 'smooth'}));
        q('exit').addEventListener('click', () => root.closest('dialog').close());
        render();
    });
})();
