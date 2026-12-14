// ============================================================
// RUSSIAN ALPHABET FOUNDATION — REUSABLE LEARNING SHELL
// Navigation and completion tracking only; no lesson content.
// ============================================================

const foundationSections = [...document.querySelectorAll(".learning-stage")];
const foundationTabs = [...document.querySelectorAll(".stage-tab")];
const foundationRailSections = [...document.querySelectorAll(".journey-rail__section[data-stage]")];
const foundationProgressKey = "michaels-foundations-alphabet-progress-v1";

function readFoundationProgress() {
    try {
        return JSON.parse(localStorage.getItem(foundationProgressKey) || "{}");
    } catch (error) {
        return {};
    }
}

function saveFoundationProgress(progress) {
    try {
        localStorage.setItem(foundationProgressKey, JSON.stringify(progress));
    } catch (error) {
        console.warn("Progress could not be saved.", error);
    }
}

function updateFoundationProgress() {
    const counts = {
        learn: { complete: 0, total: 0, id: "lesson-progress-count" },
        build: { complete: 0, total: 0, id: "exercise-progress-count" },
        practice: { complete: 0, total: 0, id: "practice-progress-count" },
        use: { complete: 0, total: 0, id: "use-progress-count" }
    };

    document.querySelectorAll("[data-progress-item]").forEach((section) => {
        const phase = section.dataset.progressItem;
        const checkbox = section.querySelector(".mark-complete");

        if (counts[phase]) {
            counts[phase].total += 1;
        }

        if (checkbox && checkbox.checked && counts[phase]) {
            counts[phase].complete += 1;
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

function setFoundationActiveStage(stage) {
    foundationTabs.forEach((tab) => {
        const active = tab.dataset.stage === stage;
        tab.classList.toggle("stage-tab--active", active);
        tab.setAttribute("aria-pressed", String(active));
    });

    foundationRailSections.forEach((section) => {
        section.classList.toggle("journey-rail__section--current", section.dataset.stage === stage);
    });
}

foundationTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
        const stage = tab.dataset.stage;
        document.getElementById(`${stage}-phase`)?.scrollIntoView({ behavior: "smooth" });
        setFoundationActiveStage(stage);
    });
});

const savedFoundationProgress = readFoundationProgress();

// Retire saved progress from the removed PRACTICE activities once.
try {
    const cleanupKey = "alphabet-practice-cleanup-v1";
    if (localStorage.getItem(cleanupKey) !== "done") {
        for (let index = 1; index <= 6; index += 1) {
            delete savedFoundationProgress[`practice-${index}`];
            localStorage.removeItem(`alphabet-practice-v1-practice-${index}`);
        }
        saveFoundationProgress(savedFoundationProgress);
        localStorage.setItem(cleanupKey, "done");
    }
} catch (error) {
    console.warn("Old practice progress could not be cleared.", error);
}


// Preserve completion if the possessive activity was previously used as Lesson 7.
if (savedFoundationProgress["lesson-7"] === true && !("exercise-3" in savedFoundationProgress)) {
    savedFoundationProgress["exercise-3"] = true;
    saveFoundationProgress(savedFoundationProgress);
}

document.querySelectorAll(".mark-complete").forEach((checkbox) => {
    checkbox.checked = savedFoundationProgress[checkbox.dataset.completion] === true;

    checkbox.addEventListener("change", () => {
        savedFoundationProgress[checkbox.dataset.completion] = checkbox.checked;
        saveFoundationProgress(savedFoundationProgress);
        updateFoundationProgress();
    });
});

updateFoundationProgress();

if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);

        if (visible.length) {
            visible.sort((a, b) => b.intersectionRatio - a.intersectionRatio);
            setFoundationActiveStage(visible[0].target.dataset.stage);
        }
    }, { rootMargin: "-10% 0px -40% 0px", threshold: [0, 0.1, 0.3] });

    foundationSections.forEach((section) => observer.observe(section));
}


// ==================================================
// THE LISTENING ROOM — 6-ENCOUNTER LISTEN/BUILD/RESPOND VERSION
// Replaces the old "Part A/B/C" Listening Room JS.
// Wrapped in an IIFE to match this file's existing scoping convention.
// NOTE 1: .feedback class renamed to .encounter-feedback throughout to
// avoid colliding with the site-wide .feedback class used elsewhere.
// NOTE 2 (2026-09-10 fix): scrollTo(top:0) calls changed to scroll the
// .listening-room wrapper into view instead of the whole page — see
// integration notes for why.
// ==================================================
(() => {
    // Content-free data placeholders: navigation and interactions remain testable.
    // Replace these six objects with Russian Alphabet content later.
    const encounters = Array.from({ length: 6 }, (_, index) => ({
        primary: "",
        variation: "",
        catch: ["Content pending"],
        meaningQuestion: `Encounter ${index + 1} — meaning activity pending`,
        meaningChoices: ["Continue through the shell"],
        meaningAnswer: 0,
        inferQuestion: "Inference activity pending",
        inferChoices: ["Continue through the shell"],
        inferAnswer: 0,
        respondQuestion: "Response activity pending",
        respondChoices: ["Continue through the shell"],
        respondAnswer: 0,
        support: "Russian Alphabet listening content will be added here.",
        transcript: "Content pending."
    }));

    const moves = [
        {
            label: "HEAR",
            prompt: "Listen once. Do not try to catch every word.",
            purpose: "First, listen for the overall shape of the message."
        },
        {
            label: "CATCH",
            prompt: "What did your ears catch?",
            purpose: "Recognize familiar Russian without requiring the whole sentence."
        },
        {
            label: "LISTEN AGAIN",
            prompt: "Listen again with a purpose.",
            purpose: "This time, listen for familiar sounds and words."
        },
        {
            label: "BUILD MEANING",
            prompt: "Put the pieces together.",
            purpose: "Use what you understood to decide what the message means."
        },
        {
            label: "INFER",
            prompt: "Listen for what changed.",
            purpose: "The Russian changed naturally. Follow the meaning, not a memorized sentence."
        },
        {
            label: "RESPOND",
            prompt: "Respond to what you understood.",
            purpose: "Use the meaning you built to choose the response that fits."
        }
    ];

    const el = {
        room: document.querySelector(".listening-room"),
        landing: document.getElementById("landingScreen"),
        experience: document.getElementById("experienceScreen"),
        completion: document.getElementById("completionScreen"),
        enter: document.getElementById("enterButton"),
        listen: document.getElementById("listenButton"),
        slower: document.getElementById("slowerButton"),
        audioStatus: document.getElementById("audioStatus"),

        navigator: document.getElementById("encounterNavigator"),
        navigatorButtons: [...document.querySelectorAll(".encounter-nav-button")],
        navigatorStatus: document.getElementById("encounterNavigatorStatus"),
        moveLabel: document.getElementById("moveLabel"),
        movePrompt: document.getElementById("movePrompt"),
        movePurpose: document.getElementById("movePurpose"),
        catchPanel: document.getElementById("catchPanel"),
        catchGrid: document.getElementById("catchGrid"),
        catchContinue: document.getElementById("catchContinueButton"),
        meaningPanel: document.getElementById("meaningPanel"),
        meaningQuestion: document.getElementById("meaningQuestion"),
        meaningChoices: document.getElementById("meaningChoices"),
        meaningFeedback: document.getElementById("meaningFeedback"),
        inferPanel: document.getElementById("inferPanel"),
        inferQuestion: document.getElementById("inferQuestion"),
        inferChoices: document.getElementById("inferChoices"),
        inferFeedback: document.getElementById("inferFeedback"),
        respondPanel: document.getElementById("respondPanel"),
        respondQuestion: document.getElementById("respondQuestion"),
        respondChoices: document.getElementById("respondChoices"),
        respondFeedback: document.getElementById("respondFeedback"),
        supportPanel: document.getElementById("supportPanel"),
        supportText: document.getElementById("supportText"),
        supportButton: document.getElementById("supportButton"),
        revealTranscript: document.getElementById("revealTranscriptButton"),
        transcript: document.getElementById("transcriptText"),
        nextMove: document.getElementById("nextMoveButton"),
        nextEncounter: document.getElementById("nextEncounterButton"),
        reset: document.getElementById("resetButton"),
        restart: document.getElementById("restartButton")
    };

    let encounterIndex = 0;
    let moveIndex = 0;
    let lastSpokenText = "";
    let lastRate = 0.86;

    // Completion belongs to individual encounters, not to their position
    // in a forced sequence. A learner may jump around freely; an encounter
    // is earned only after its final RESPOND choice is completed successfully.
    const completedEncounters = new Set();

    function updateEncounterNavigator() {
        el.navigatorButtons.forEach((button) => {
            const index = Number(button.dataset.encounterIndex);
            const isCurrent = index === encounterIndex;
            const isComplete = completedEncounters.has(index);
            const state = button.querySelector(".encounter-nav-button__state");

            button.classList.toggle("encounter-nav-button--current", isCurrent);
            button.classList.toggle("encounter-nav-button--complete", isComplete);

            if (isCurrent) {
                button.setAttribute("aria-current", "step");
            } else {
                button.removeAttribute("aria-current");
            }

            if (state) {
                if (isCurrent && isComplete) {
                    state.textContent = "✓ Complete • You are here";
                } else if (isCurrent) {
                    state.textContent = "You are here";
                } else if (isComplete) {
                    state.textContent = "✓ Complete";
                } else {
                    state.textContent = "Open";
                }
            }
        });

        if (el.navigatorStatus) {
            el.navigatorStatus.textContent =
                `You are in Encounter ${encounterIndex + 1}. Completed: ${completedEncounters.size} of ${encounters.length}.`;
        }
    }

    function jumpToEncounter(index) {
        if (index < 0 || index >= encounters.length) {
            return;
        }

        window.speechSynthesis?.cancel();
        encounterIndex = index;

        // Version 1 rule: if a learner leaves an unfinished encounter midway,
        // returning to it restarts that encounter at HEAR rather than preserving
        // every internal Listening Move state.
        moveIndex = 0;
        renderMove();
    }

    function markCurrentEncounterComplete() {
        completedEncounters.add(encounterIndex);
        updateEncounterNavigator();

        el.nextMove.hidden = true;
        el.nextEncounter.hidden = false;
        el.nextEncounter.textContent =
            completedEncounters.size === encounters.length
                ? "Finish Listening Room"
                : "Next Encounter";
    }

    function nextRecommendedEncounterIndex() {
        // Keep the normal recommended forward path when possible. If the learner
        // is at Encounter 6 but earlier encounters remain unfinished, wrap to the
        // first unfinished encounter instead of falsely completing the Room.
        for (let offset = 1; offset <= encounters.length; offset += 1) {
            const candidate = (encounterIndex + offset) % encounters.length;
            if (!completedEncounters.has(candidate)) {
                return candidate;
            }
        }

        return null;
    }

    function speak(text, rate = 0.86) {
        if (!("speechSynthesis" in window)) {
            el.audioStatus.textContent = "Speech synthesis is not available in this browser.";
            return;
        }

        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "ru-RU";
        utterance.rate = rate;

        const voices = window.speechSynthesis.getVoices();
        const russianVoice = voices.find((voice) => voice.lang && voice.lang.toLowerCase().startsWith("ru"));
        if (russianVoice) {
            utterance.voice = russianVoice;
        }

        utterance.onstart = () => {
            el.audioStatus.textContent = "Listening...";
        };

        utterance.onend = () => {
            el.audioStatus.textContent = "Ready to listen again.";
        };

        utterance.onerror = () => {
            el.audioStatus.textContent = "The browser could not play this Russian audio.";
        };

        lastSpokenText = text;
        lastRate = rate;
        if (text && text.trim()) {
            window.speechSynthesis.speak(utterance);
        } else {
            el.audioStatus.textContent = "Audio content pending.";
        }
    }

    function clearPanels() {
        [
            el.catchPanel,
            el.meaningPanel,
            el.inferPanel,
            el.respondPanel,
            el.supportPanel
        ].forEach((panel) => {
            panel.hidden = true;
        });

        el.slower.hidden = true;
        el.supportButton.hidden = true;
        el.nextMove.hidden = true;
        el.nextEncounter.hidden = true;

        el.meaningFeedback.textContent = "";
        el.meaningFeedback.className = "encounter-feedback";
        el.inferFeedback.textContent = "";
        el.inferFeedback.className = "encounter-feedback";
        el.respondFeedback.textContent = "";
        el.respondFeedback.className = "encounter-feedback";
    }

    function makeChoiceButtons(
        container,
        choices,
        answerIndex,
        feedbackEl,
        successText,
        acceptAny = false,
        onSuccess = null,
        showNextMove = true
    ) {
        container.innerHTML = "";

        choices.forEach((choice, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "choice-button";
            button.textContent = choice;

            button.addEventListener("click", () => {
                if (acceptAny || index === answerIndex) {
                    feedbackEl.textContent = successText;
                    feedbackEl.className = "encounter-feedback encounter-feedback--success";
                    [...container.querySelectorAll("button")].forEach((item) => {
                        item.disabled = true;
                    });
                    if (showNextMove) {
                        el.nextMove.hidden = false;
                    }

                    if (onSuccess) {
                        onSuccess();
                    }
                } else {
                    feedbackEl.textContent = "Not quite. Listen again and use what you do understand.";
                    feedbackEl.className = "encounter-feedback encounter-feedback--try";
                }
            });

            container.appendChild(button);
        });
    }

    function renderCatch(encounter) {
        el.catchGrid.innerHTML = "";

        encounter.catch.forEach((word) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "catch-chip";
            button.textContent = word;
            button.setAttribute("aria-pressed", "false");

            button.addEventListener("click", () => {
                const pressed = button.getAttribute("aria-pressed") === "true";
                button.setAttribute("aria-pressed", String(!pressed));
            });

            el.catchGrid.appendChild(button);
        });
    }

    function renderMove() {
        const encounter = encounters[encounterIndex];
        const move = moves[moveIndex];

        clearPanels();

        updateEncounterNavigator();
        el.moveLabel.textContent = move.label;
        el.movePrompt.textContent = move.prompt;
        el.movePurpose.textContent = move.purpose;
        el.audioStatus.textContent = "Ready when you are.";

        if (moveIndex === 0) {
            el.listen.onclick = () => speak(encounter.primary, 0.86);
            el.nextMove.hidden = false;
        }

        if (moveIndex === 1) {
            renderCatch(encounter);
            el.catchPanel.hidden = false;
            el.listen.onclick = () => speak(encounter.primary, 0.86);
            el.catchContinue.onclick = () => {
                moveIndex += 1;
                renderMove();
            };
        }

        if (moveIndex === 2) {
            el.listen.onclick = () => speak(encounter.primary, 0.86);
            el.slower.hidden = false;
            el.slower.onclick = () => speak(encounter.primary, 0.68);
            el.supportButton.hidden = false;
            el.nextMove.hidden = false;
        }

        if (moveIndex === 3) {
            el.meaningPanel.hidden = false;
            el.meaningQuestion.textContent = encounter.meaningQuestion;
            makeChoiceButtons(
                el.meaningChoices,
                encounter.meaningChoices,
                encounter.meaningAnswer,
                el.meaningFeedback,
                "Yes. You followed the meaning."
            );
            el.listen.onclick = () => speak(encounter.primary, 0.86);
            el.supportButton.hidden = false;
        }

        if (moveIndex === 4) {
            el.inferPanel.hidden = false;
            el.inferQuestion.textContent = encounter.inferQuestion;
            makeChoiceButtons(
                el.inferChoices,
                encounter.inferChoices,
                encounter.inferAnswer,
                el.inferFeedback,
                "Exactly. You followed the change without needing the original wording."
            );
            el.listen.onclick = () => speak(encounter.variation, 0.86);
            el.slower.hidden = false;
            el.slower.onclick = () => speak(encounter.variation, 0.68);
            el.supportButton.hidden = false;
        }

        if (moveIndex === 5) {
            el.respondPanel.hidden = false;
            el.respondQuestion.textContent = encounter.respondQuestion;
            makeChoiceButtons(
                el.respondChoices,
                encounter.respondChoices,
                encounter.respondAnswer,
                el.respondFeedback,
                "Well done. You responded to what you understood.",
                Boolean(encounter.respondAcceptsAny),
                markCurrentEncounterComplete,
                false
            );
            el.listen.onclick = () => speak(encounter.variation, 0.86);
            el.supportButton.hidden = false;
        }

        el.supportText.textContent = encounter.support;
        el.transcript.textContent = encounter.transcript;
        el.transcript.hidden = true;

        if (moveIndex === 5) {
            el.nextMove.hidden = true;
        }
    }

    function advanceMove() {
        if (moveIndex < moves.length - 1) {
            moveIndex += 1;
            renderMove();
            return;
        }

        el.nextEncounter.hidden = false;
    }


    function showCompletion() {
        window.speechSynthesis?.cancel();
        el.landing.hidden = true;
        el.experience.hidden = true;
        el.completion.hidden = false;
        el.room?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function resetRoom() {
        window.speechSynthesis?.cancel();
        completedEncounters.clear();
        encounterIndex = 0;
        moveIndex = 0;
        updateEncounterNavigator();
        el.completion.hidden = true;
        el.landing.hidden = false;
        el.experience.hidden = true;
        el.room?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    el.enter.addEventListener("click", () => {
        el.landing.hidden = true;
        el.completion.hidden = true;
        el.experience.hidden = false;
        completedEncounters.clear();
        encounterIndex = 0;
        moveIndex = 0;
        renderMove();
        el.room?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    el.nextMove.addEventListener("click", advanceMove);

    el.nextEncounter.addEventListener("click", () => {
        if (completedEncounters.size === encounters.length) {
            showCompletion();
            return;
        }

        const nextIndex = nextRecommendedEncounterIndex();
        if (nextIndex !== null) {
            jumpToEncounter(nextIndex);
        }
    });

    el.navigatorButtons.forEach((button) => {
        button.addEventListener("click", () => {
            jumpToEncounter(Number(button.dataset.encounterIndex));
        });
    });

    el.supportButton.addEventListener("click", () => {
        el.supportPanel.hidden = false;
    });

    el.revealTranscript.addEventListener("click", () => {
        el.transcript.hidden = false;
    });

    el.reset.addEventListener("click", resetRoom);
    el.restart.addEventListener("click", resetRoom);

    el.slower.addEventListener("click", () => {
        if (lastSpokenText) {
            speak(lastSpokenText, 0.68);
        }
    });
})();
// END THE LISTENING ROOM


// ============================================================
// LESSON 1 — LETTER DISCOVERY
// All interactive controls are authored in HTML.
// ============================================================
(() => {
    const block = document.getElementById("lesson-1");
    const tiles = [...block.querySelectorAll(".alphabet-tile")];
    const panels = [...block.querySelectorAll(".alphabet-discovery")];
    const progress = document.getElementById("alphabet-discovery-progress");
    const storageKey = "michaels-foundations-alphabet-block1-repetitions-v1";
    let repetitions = {};
    let activeAudio = null;

    try {
        repetitions = JSON.parse(localStorage.getItem(storageKey) || "{}");
    } catch (error) {
        repetitions = {};
    }
    if (!repetitions || typeof repetitions !== "object") {
        repetitions = {};
    }

    function stopAudio() {
        window.speechSynthesis?.cancel();
        if (activeAudio) {
            activeAudio.pause();
            activeAudio = null;
        }
    }

    function updateProgress() {
        let completed = 0;
        panels.forEach((panel, index) => {
            const marks = Array.isArray(repetitions[index]) ? repetitions[index] : [];
            const buttons = [...panel.querySelectorAll(".alphabet-repetitions button")];
            buttons.forEach((button, position) => {
                button.setAttribute("aria-pressed", String(marks.includes(position)));
            });
            const complete = buttons.every((button) => button.getAttribute("aria-pressed") === "true");
            const star = tiles[index].querySelector(".alphabet-star");
            star.textContent = complete ? "★" : "☆";
            star.setAttribute("aria-label", complete ? "Completed" : "Not completed");
            if (complete) {
                completed += 1;
            }
        });
        progress.textContent = `${completed} of 6 letters discovered`;
        try {
            localStorage.setItem(storageKey, JSON.stringify(repetitions));
        } catch (error) {
            console.warn("Letter progress could not be saved.", error);
        }
    }

    function selectLetter(index) {
        stopAudio();
        panels.forEach((panel, position) => {
            panel.hidden = position !== index;
            tiles[position].setAttribute("aria-expanded", String(position === index));
            panel.querySelector(".alphabet-audio-status").textContent = "";
        });
    }

    tiles.forEach((tile, index) => {
        tile.addEventListener("click", () => {
            selectLetter(panels[index].hidden ? index : -1);
        });
    });

    panels.forEach((panel, index) => {
        const status = panel.querySelector(".alphabet-audio-status");
        panel.querySelectorAll(".alphabet-close").forEach((button) => {
            button.addEventListener("click", () => {
                selectLetter(-1);
                tiles[index].focus();
            });
        });
        panel.querySelector(".alphabet-name").addEventListener("click", (event) => {
            stopAudio();
            if (!("speechSynthesis" in window)) {
                status.textContent = "Russian speech synthesis is unavailable in this browser.";
                return;
            }
            const utterance = new SpeechSynthesisUtterance(event.currentTarget.dataset.name);
            utterance.lang = "ru-RU";
            utterance.rate = 0.85;
            const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (voice) {
                utterance.voice = voice;
            }
            utterance.onend = () => { status.textContent = "Ready to listen again."; };
            utterance.onerror = () => { status.textContent = "Russian voice playback unavailable."; };
            status.textContent = "Playing letter name…";
            window.speechSynthesis.speak(utterance);
        });
        panel.querySelector(".alphabet-sound").addEventListener("click", (event) => {
            stopAudio();
            playAlphabetExamples(event.currentTarget.dataset.examples.split("|"), status);
        });
        panel.querySelectorAll(".alphabet-repetitions button").forEach((button, position) => {
            button.addEventListener("click", () => {
                const marks = new Set(Array.isArray(repetitions[index]) ? repetitions[index] : []);
                if (marks.has(position)) {
                    marks.delete(position);
                } else {
                    marks.add(position);
                }
                repetitions[index] = [...marks];
                updateProgress();
            });
        });
        panel.querySelector(".alphabet-reset").addEventListener("click", () => {
            repetitions[index] = [];
            updateProgress();
        });
    });
    updateProgress();
})();

// LESSON 1 — WORD DISCOVERY AND UNDERSTANDING
(() => {
    const section = document.querySelector(".alphabet-word-section");
    const status = document.getElementById("alphabet-word-status");
    section.querySelectorAll(".alphabet-word-listen").forEach((button) => {
        button.addEventListener("click", () => {
            if (!("speechSynthesis" in window)) {
                status.textContent = "Russian speech synthesis is unavailable.";
                return;
            }
            window.speechSynthesis.cancel();
            const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (!voice) {
                status.textContent = "No Russian voice is available in this browser.";
                return;
            }
            const utterance = new SpeechSynthesisUtterance(button.dataset.word);
            utterance.lang = "ru-RU";
            utterance.voice = voice;
            utterance.rate = 0.85;
            utterance.onend = () => { status.textContent = "Ready to listen again."; };
            utterance.onerror = () => { status.textContent = "Word audio could not play."; };
            status.textContent = "Playing Russian word…";
            window.speechSynthesis.speak(utterance);
        });
    });
    section.querySelectorAll(".alphabet-word-reveal").forEach((button) => {
        button.addEventListener("click", () => {
            const meaning = document.getElementById(button.getAttribute("aria-controls"));
            meaning.hidden = !meaning.hidden;
            button.setAttribute("aria-expanded", String(!meaning.hidden));
            button.textContent = meaning.hidden ? "Reveal English" : "Hide English";
        });
    });
    section.querySelectorAll(".alphabet-word-question").forEach((row) => {
        const select = row.querySelector("select");
        const feedback = row.querySelector(".alphabet-word-feedback");
        select.addEventListener("change", () => { feedback.textContent = ""; });
        row.querySelector("button").addEventListener("click", () => {
            const correct = select.value === select.dataset.answer;
            feedback.textContent = correct ? "✓ Correct!" : "Try again.";
            feedback.style.color = correct ? "#1d7b3a" : "#8c2334";
        });
    });
    document.getElementById("alphabet-word-reset").addEventListener("click", () => {
        section.querySelectorAll("select").forEach((select) => { select.selectedIndex = 0; });
        section.querySelectorAll(".alphabet-word-feedback").forEach((feedback) => { feedback.textContent = ""; });
    });
})();

// LESSON 2 — LETTER DISCOVERY
// All interactive controls are authored in HTML.
// ============================================================
(() => {
    const block = document.getElementById("lesson-2");
    const tiles = [...block.querySelectorAll(".alphabet-tile")];
    const panels = [...block.querySelectorAll(".alphabet-discovery")];
    const progress = document.getElementById("alphabet-b2-discovery-progress");
    const storageKey = "michaels-foundations-alphabet-block2-repetitions-v1";
    let repetitions = {};
    let activeAudio = null;

    try {
        repetitions = JSON.parse(localStorage.getItem(storageKey) || "{}");
    } catch (error) {
        repetitions = {};
    }
    if (!repetitions || typeof repetitions !== "object") {
        repetitions = {};
    }

    function stopAudio() {
        window.speechSynthesis?.cancel();
        if (activeAudio) {
            activeAudio.pause();
            activeAudio = null;
        }
    }

    function updateProgress() {
        let completed = 0;
        panels.forEach((panel, index) => {
            const marks = Array.isArray(repetitions[index]) ? repetitions[index] : [];
            const buttons = [...panel.querySelectorAll(".alphabet-repetitions button")];
            buttons.forEach((button, position) => {
                button.setAttribute("aria-pressed", String(marks.includes(position)));
            });
            const complete = buttons.every((button) => button.getAttribute("aria-pressed") === "true");
            const star = tiles[index].querySelector(".alphabet-star");
            star.textContent = complete ? "★" : "☆";
            star.setAttribute("aria-label", complete ? "Completed" : "Not completed");
            if (complete) {
                completed += 1;
            }
        });
        progress.textContent = `${completed} of ${tiles.length} letters discovered`;
        try {
            localStorage.setItem(storageKey, JSON.stringify(repetitions));
        } catch (error) {
            console.warn("Letter progress could not be saved.", error);
        }
    }

    function selectLetter(index) {
        stopAudio();
        panels.forEach((panel, position) => {
            panel.hidden = position !== index;
            tiles[position].setAttribute("aria-expanded", String(position === index));
            panel.querySelector(".alphabet-audio-status").textContent = "";
        });
    }

    tiles.forEach((tile, index) => {
        tile.addEventListener("click", () => {
            selectLetter(panels[index].hidden ? index : -1);
        });
    });

    panels.forEach((panel, index) => {
        const status = panel.querySelector(".alphabet-audio-status");
        panel.querySelectorAll(".alphabet-close").forEach((button) => {
            button.addEventListener("click", () => {
                selectLetter(-1);
                tiles[index].focus();
            });
        });
        panel.querySelector(".alphabet-name").addEventListener("click", (event) => {
            stopAudio();
            if (!("speechSynthesis" in window)) {
                status.textContent = "Russian speech synthesis is unavailable in this browser.";
                return;
            }
            const utterance = new SpeechSynthesisUtterance(event.currentTarget.dataset.name);
            utterance.lang = "ru-RU";
            utterance.rate = 0.85;
            const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (voice) {
                utterance.voice = voice;
            }
            utterance.onend = () => { status.textContent = "Ready to listen again."; };
            utterance.onerror = () => { status.textContent = "Russian voice playback unavailable."; };
            status.textContent = "Playing letter name…";
            window.speechSynthesis.speak(utterance);
        });
        panel.querySelector(".alphabet-sound").addEventListener("click", (event) => {
            stopAudio();
            playAlphabetExamples(event.currentTarget.dataset.examples.split("|"), status);
        });
        panel.querySelectorAll(".alphabet-repetitions button").forEach((button, position) => {
            button.addEventListener("click", () => {
                const marks = new Set(Array.isArray(repetitions[index]) ? repetitions[index] : []);
                if (marks.has(position)) {
                    marks.delete(position);
                } else {
                    marks.add(position);
                }
                repetitions[index] = [...marks];
                updateProgress();
            });
        });
        panel.querySelector(".alphabet-reset").addEventListener("click", () => {
            repetitions[index] = [];
            updateProgress();
        });
    });
    updateProgress();
})();


// LESSON 2 — WORD DISCOVERY AND UNDERSTANDING
(() => {
    const section = document.querySelector("#lesson-2 .alphabet-word-section");
    const status = document.getElementById("alphabet-b2-word-status");
    section.querySelectorAll(".alphabet-word-listen").forEach((button) => {
        button.addEventListener("click", () => {
            if (!("speechSynthesis" in window)) {
                status.textContent = "Russian speech synthesis is unavailable.";
                return;
            }
            window.speechSynthesis.cancel();
            const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (!voice) {
                status.textContent = "No Russian voice is available in this browser.";
                return;
            }
            const utterance = new SpeechSynthesisUtterance(button.dataset.word);
            utterance.lang = "ru-RU";
            utterance.voice = voice;
            utterance.rate = 0.85;
            utterance.onend = () => { status.textContent = "Ready to listen again."; };
            utterance.onerror = () => { status.textContent = "Word audio could not play."; };
            status.textContent = "Playing Russian word…";
            window.speechSynthesis.speak(utterance);
        });
    });
    section.querySelectorAll(".alphabet-word-reveal").forEach((button) => {
        button.addEventListener("click", () => {
            const meaning = document.getElementById(button.getAttribute("aria-controls"));
            meaning.hidden = !meaning.hidden;
            button.setAttribute("aria-expanded", String(!meaning.hidden));
            button.textContent = meaning.hidden ? "Reveal English" : "Hide English";
        });
    });
    section.querySelectorAll(".alphabet-word-question").forEach((row) => {
        const select = row.querySelector("select");
        const feedback = row.querySelector(".alphabet-word-feedback");
        select.addEventListener("change", () => { feedback.textContent = ""; });
        row.querySelector("button").addEventListener("click", () => {
            const correct = select.value === select.dataset.answer;
            feedback.textContent = correct ? "✓ Correct!" : "Try again.";
            feedback.style.color = correct ? "#1d7b3a" : "#8c2334";
        });
    });
    document.getElementById("alphabet-b2-word-reset").addEventListener("click", () => {
        section.querySelectorAll("select").forEach((select) => { select.selectedIndex = 0; });
        section.querySelectorAll(".alphabet-word-feedback").forEach((feedback) => { feedback.textContent = ""; });
    });
})();

// LESSON 3 — LETTER DISCOVERY
// All interactive controls are authored in HTML.
// ============================================================
(() => {
    const block = document.getElementById("lesson-3");
    const tiles = [...block.querySelectorAll(".alphabet-tile")];
    const panels = [...block.querySelectorAll(".alphabet-discovery")];
    const progress = document.getElementById("alphabet-b3-discovery-progress");
    const storageKey = "michaels-foundations-alphabet-block3-repetitions-v1";
    let repetitions = {};
    let activeAudio = null;

    try {
        repetitions = JSON.parse(localStorage.getItem(storageKey) || "{}");
    } catch (error) {
        repetitions = {};
    }
    if (!repetitions || typeof repetitions !== "object") {
        repetitions = {};
    }

    function stopAudio() {
        window.speechSynthesis?.cancel();
        if (activeAudio) {
            activeAudio.pause();
            activeAudio = null;
        }
    }

    function updateProgress() {
        let completed = 0;
        panels.forEach((panel, index) => {
            const marks = Array.isArray(repetitions[index]) ? repetitions[index] : [];
            const buttons = [...panel.querySelectorAll(".alphabet-repetitions button")];
            buttons.forEach((button, position) => {
                button.setAttribute("aria-pressed", String(marks.includes(position)));
            });
            const complete = buttons.every((button) => button.getAttribute("aria-pressed") === "true");
            const star = tiles[index].querySelector(".alphabet-star");
            star.textContent = complete ? "★" : "☆";
            star.setAttribute("aria-label", complete ? "Completed" : "Not completed");
            if (complete) {
                completed += 1;
            }
        });
        progress.textContent = `${completed} of ${tiles.length} letters discovered`;
        try {
            localStorage.setItem(storageKey, JSON.stringify(repetitions));
        } catch (error) {
            console.warn("Letter progress could not be saved.", error);
        }
    }

    function selectLetter(index) {
        stopAudio();
        panels.forEach((panel, position) => {
            panel.hidden = position !== index;
            tiles[position].setAttribute("aria-expanded", String(position === index));
            panel.querySelector(".alphabet-audio-status").textContent = "";
        });
    }

    tiles.forEach((tile, index) => {
        tile.addEventListener("click", () => {
            selectLetter(panels[index].hidden ? index : -1);
        });
    });

    panels.forEach((panel, index) => {
        const status = panel.querySelector(".alphabet-audio-status");
        panel.querySelectorAll(".alphabet-close").forEach((button) => {
            button.addEventListener("click", () => {
                selectLetter(-1);
                tiles[index].focus();
            });
        });
        panel.querySelector(".alphabet-name").addEventListener("click", (event) => {
            stopAudio();
            if (!("speechSynthesis" in window)) {
                status.textContent = "Russian speech synthesis is unavailable in this browser.";
                return;
            }
            const utterance = new SpeechSynthesisUtterance(event.currentTarget.dataset.name);
            utterance.lang = "ru-RU";
            utterance.rate = 0.85;
            const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (voice) {
                utterance.voice = voice;
            }
            utterance.onend = () => { status.textContent = "Ready to listen again."; };
            utterance.onerror = () => { status.textContent = "Russian voice playback unavailable."; };
            status.textContent = "Playing letter name…";
            window.speechSynthesis.speak(utterance);
        });
        panel.querySelector(".alphabet-sound").addEventListener("click", (event) => {
            stopAudio();
            playAlphabetExamples(event.currentTarget.dataset.examples.split("|"), status);
        });
        panel.querySelectorAll(".alphabet-repetitions button").forEach((button, position) => {
            button.addEventListener("click", () => {
                const marks = new Set(Array.isArray(repetitions[index]) ? repetitions[index] : []);
                if (marks.has(position)) {
                    marks.delete(position);
                } else {
                    marks.add(position);
                }
                repetitions[index] = [...marks];
                updateProgress();
            });
        });
        panel.querySelector(".alphabet-reset").addEventListener("click", () => {
            repetitions[index] = [];
            updateProgress();
        });
    });
    updateProgress();
})();


// LESSON 3 — WORD DISCOVERY AND UNDERSTANDING
(() => {
    const section = document.querySelector("#lesson-3 .alphabet-word-section");
    const status = document.getElementById("alphabet-b3-word-status");
    section.querySelectorAll(".alphabet-word-listen").forEach((button) => {
        button.addEventListener("click", () => {
            if (!("speechSynthesis" in window)) {
                status.textContent = "Russian speech synthesis is unavailable.";
                return;
            }
            window.speechSynthesis.cancel();
            const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (!voice) {
                status.textContent = "No Russian voice is available in this browser.";
                return;
            }
            const utterance = new SpeechSynthesisUtterance(button.dataset.word);
            utterance.lang = "ru-RU";
            utterance.voice = voice;
            utterance.rate = 0.85;
            utterance.onend = () => { status.textContent = "Ready to listen again."; };
            utterance.onerror = () => { status.textContent = "Word audio could not play."; };
            status.textContent = "Playing Russian word…";
            window.speechSynthesis.speak(utterance);
        });
    });
    section.querySelectorAll(".alphabet-word-reveal").forEach((button) => {
        button.addEventListener("click", () => {
            const meaning = document.getElementById(button.getAttribute("aria-controls"));
            meaning.hidden = !meaning.hidden;
            button.setAttribute("aria-expanded", String(!meaning.hidden));
            button.textContent = meaning.hidden ? "Reveal English" : "Hide English";
        });
    });
    section.querySelectorAll(".alphabet-word-question").forEach((row) => {
        const select = row.querySelector("select");
        const feedback = row.querySelector(".alphabet-word-feedback");
        select.addEventListener("change", () => { feedback.textContent = ""; });
        row.querySelector("button").addEventListener("click", () => {
            const correct = select.value === select.dataset.answer;
            feedback.textContent = correct ? "✓ Correct!" : "Try again.";
            feedback.style.color = correct ? "#1d7b3a" : "#8c2334";
        });
    });
    document.getElementById("alphabet-b3-word-reset").addEventListener("click", () => {
        section.querySelectorAll("select").forEach((select) => { select.selectedIndex = 0; });
        section.querySelectorAll(".alphabet-word-feedback").forEach((feedback) => { feedback.textContent = ""; });
    });
})();

// LESSON 4 — LETTER DISCOVERY
// All interactive controls are authored in HTML.
// ============================================================
(() => {
    const block = document.getElementById("lesson-4");
    const tiles = [...block.querySelectorAll(".alphabet-tile")];
    const panels = [...block.querySelectorAll(".alphabet-discovery")];
    const progress = document.getElementById("alphabet-b4-discovery-progress");
    const storageKey = "michaels-foundations-alphabet-block4-repetitions-v1";
    let repetitions = {};
    let activeAudio = null;

    try {
        repetitions = JSON.parse(localStorage.getItem(storageKey) || "{}");
    } catch (error) {
        repetitions = {};
    }
    if (!repetitions || typeof repetitions !== "object") {
        repetitions = {};
    }

    function stopAudio() {
        window.speechSynthesis?.cancel();
        if (activeAudio) {
            activeAudio.pause();
            activeAudio = null;
        }
    }

    function updateProgress() {
        let completed = 0;
        panels.forEach((panel, index) => {
            const marks = Array.isArray(repetitions[index]) ? repetitions[index] : [];
            const buttons = [...panel.querySelectorAll(".alphabet-repetitions button")];
            buttons.forEach((button, position) => {
                button.setAttribute("aria-pressed", String(marks.includes(position)));
            });
            const complete = buttons.every((button) => button.getAttribute("aria-pressed") === "true");
            const star = tiles[index].querySelector(".alphabet-star");
            star.textContent = complete ? "★" : "☆";
            star.setAttribute("aria-label", complete ? "Completed" : "Not completed");
            if (complete) {
                completed += 1;
            }
        });
        progress.textContent = `${completed} of ${tiles.length} letters discovered`;
        try {
            localStorage.setItem(storageKey, JSON.stringify(repetitions));
        } catch (error) {
            console.warn("Letter progress could not be saved.", error);
        }
    }

    function selectLetter(index) {
        stopAudio();
        panels.forEach((panel, position) => {
            panel.hidden = position !== index;
            tiles[position].setAttribute("aria-expanded", String(position === index));
            panel.querySelector(".alphabet-audio-status").textContent = "";
        });
    }

    tiles.forEach((tile, index) => {
        tile.addEventListener("click", () => {
            selectLetter(panels[index].hidden ? index : -1);
        });
    });

    panels.forEach((panel, index) => {
        const status = panel.querySelector(".alphabet-audio-status");
        panel.querySelectorAll(".alphabet-close").forEach((button) => {
            button.addEventListener("click", () => {
                selectLetter(-1);
                tiles[index].focus();
            });
        });
        panel.querySelector(".alphabet-name").addEventListener("click", (event) => {
            stopAudio();
            if (!("speechSynthesis" in window)) {
                status.textContent = "Russian speech synthesis is unavailable in this browser.";
                return;
            }
            const utterance = new SpeechSynthesisUtterance(event.currentTarget.dataset.name);
            utterance.lang = "ru-RU";
            utterance.rate = 0.85;
            const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (voice) {
                utterance.voice = voice;
            }
            utterance.onend = () => { status.textContent = "Ready to listen again."; };
            utterance.onerror = () => { status.textContent = "Russian voice playback unavailable."; };
            status.textContent = "Playing letter name…";
            window.speechSynthesis.speak(utterance);
        });
        panel.querySelector(".alphabet-sound").addEventListener("click", (event) => {
            stopAudio();
            playAlphabetExamples(event.currentTarget.dataset.examples.split("|"), status);
        });
        panel.querySelectorAll(".alphabet-repetitions button").forEach((button, position) => {
            button.addEventListener("click", () => {
                const marks = new Set(Array.isArray(repetitions[index]) ? repetitions[index] : []);
                if (marks.has(position)) {
                    marks.delete(position);
                } else {
                    marks.add(position);
                }
                repetitions[index] = [...marks];
                updateProgress();
            });
        });
        panel.querySelector(".alphabet-reset").addEventListener("click", () => {
            repetitions[index] = [];
            updateProgress();
        });
    });
    updateProgress();
})();


// LESSON 4 — WORD DISCOVERY AND UNDERSTANDING
(() => {
    const section = document.querySelector("#lesson-4 .alphabet-word-section");
    const status = document.getElementById("alphabet-b4-word-status");
    section.querySelectorAll(".alphabet-word-listen").forEach((button) => {
        button.addEventListener("click", () => {
            if (!("speechSynthesis" in window)) {
                status.textContent = "Russian speech synthesis is unavailable.";
                return;
            }
            window.speechSynthesis.cancel();
            const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (!voice) {
                status.textContent = "No Russian voice is available in this browser.";
                return;
            }
            const utterance = new SpeechSynthesisUtterance(button.dataset.word);
            utterance.lang = "ru-RU";
            utterance.voice = voice;
            utterance.rate = 0.85;
            utterance.onend = () => { status.textContent = "Ready to listen again."; };
            utterance.onerror = () => { status.textContent = "Word audio could not play."; };
            status.textContent = "Playing Russian word…";
            window.speechSynthesis.speak(utterance);
        });
    });
    section.querySelectorAll(".alphabet-word-reveal").forEach((button) => {
        button.addEventListener("click", () => {
            const meaning = document.getElementById(button.getAttribute("aria-controls"));
            meaning.hidden = !meaning.hidden;
            button.setAttribute("aria-expanded", String(!meaning.hidden));
            button.textContent = meaning.hidden ? "Reveal English" : "Hide English";
        });
    });
    section.querySelectorAll(".alphabet-word-question").forEach((row) => {
        const select = row.querySelector("select");
        const feedback = row.querySelector(".alphabet-word-feedback");
        select.addEventListener("change", () => { feedback.textContent = ""; });
        row.querySelector("button").addEventListener("click", () => {
            const correct = select.value === select.dataset.answer;
            feedback.textContent = correct ? "✓ Correct!" : "Try again.";
            feedback.style.color = correct ? "#1d7b3a" : "#8c2334";
        });
    });
    document.getElementById("alphabet-b4-word-reset").addEventListener("click", () => {
        section.querySelectorAll("select").forEach((select) => { select.selectedIndex = 0; });
        section.querySelectorAll(".alphabet-word-feedback").forEach((feedback) => { feedback.textContent = ""; });
    });
})();

// LESSON 5 — LETTER DISCOVERY
// All interactive controls are authored in HTML.
// ============================================================
(() => {
    const block = document.getElementById("lesson-5");
    const tiles = [...block.querySelectorAll(".alphabet-tile")];
    const panels = [...block.querySelectorAll(".alphabet-discovery")];
    const progress = document.getElementById("alphabet-b5-discovery-progress");
    const storageKey = "michaels-foundations-alphabet-block5-repetitions-v1";
    let repetitions = {};
    let activeAudio = null;

    try {
        repetitions = JSON.parse(localStorage.getItem(storageKey) || "{}");
    } catch (error) {
        repetitions = {};
    }
    if (!repetitions || typeof repetitions !== "object") {
        repetitions = {};
    }

    function stopAudio() {
        window.speechSynthesis?.cancel();
        if (activeAudio) {
            activeAudio.pause();
            activeAudio = null;
        }
    }

    function updateProgress() {
        let completed = 0;
        panels.forEach((panel, index) => {
            const marks = Array.isArray(repetitions[index]) ? repetitions[index] : [];
            const buttons = [...panel.querySelectorAll(".alphabet-repetitions button")];
            buttons.forEach((button, position) => {
                button.setAttribute("aria-pressed", String(marks.includes(position)));
            });
            const complete = buttons.every((button) => button.getAttribute("aria-pressed") === "true");
            const star = tiles[index].querySelector(".alphabet-star");
            star.textContent = complete ? "★" : "☆";
            star.setAttribute("aria-label", complete ? "Completed" : "Not completed");
            if (complete) {
                completed += 1;
            }
        });
        progress.textContent = `${completed} of ${tiles.length} letters discovered`;
        try {
            localStorage.setItem(storageKey, JSON.stringify(repetitions));
        } catch (error) {
            console.warn("Letter progress could not be saved.", error);
        }
    }

    function selectLetter(index) {
        stopAudio();
        panels.forEach((panel, position) => {
            panel.hidden = position !== index;
            tiles[position].setAttribute("aria-expanded", String(position === index));
            panel.querySelector(".alphabet-audio-status").textContent = "";
        });
    }

    tiles.forEach((tile, index) => {
        tile.addEventListener("click", () => {
            selectLetter(panels[index].hidden ? index : -1);
        });
    });

    panels.forEach((panel, index) => {
        const status = panel.querySelector(".alphabet-audio-status");
        panel.querySelectorAll(".alphabet-close").forEach((button) => {
            button.addEventListener("click", () => {
                selectLetter(-1);
                tiles[index].focus();
            });
        });
        panel.querySelector(".alphabet-name").addEventListener("click", (event) => {
            stopAudio();
            if (!("speechSynthesis" in window)) {
                status.textContent = "Russian speech synthesis is unavailable in this browser.";
                return;
            }
            const utterance = new SpeechSynthesisUtterance(event.currentTarget.dataset.name);
            utterance.lang = "ru-RU";
            utterance.rate = 0.85;
            const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (voice) {
                utterance.voice = voice;
            }
            utterance.onend = () => { status.textContent = "Ready to listen again."; };
            utterance.onerror = () => { status.textContent = "Russian voice playback unavailable."; };
            status.textContent = "Playing letter name…";
            window.speechSynthesis.speak(utterance);
        });
        panel.querySelector(".alphabet-sound").addEventListener("click", (event) => {
            stopAudio();
            playAlphabetExamples(event.currentTarget.dataset.examples.split("|"), status);
        });
        panel.querySelectorAll(".alphabet-repetitions button").forEach((button, position) => {
            button.addEventListener("click", () => {
                const marks = new Set(Array.isArray(repetitions[index]) ? repetitions[index] : []);
                if (marks.has(position)) {
                    marks.delete(position);
                } else {
                    marks.add(position);
                }
                repetitions[index] = [...marks];
                updateProgress();
            });
        });
        panel.querySelector(".alphabet-reset").addEventListener("click", () => {
            repetitions[index] = [];
            updateProgress();
        });
    });
    updateProgress();
})();


// LESSON 5 — WORD DISCOVERY AND UNDERSTANDING
(() => {
    const section = document.querySelector("#lesson-5 .alphabet-word-section");
    const status = document.getElementById("alphabet-b5-word-status");
    section.querySelectorAll(".alphabet-word-listen").forEach((button) => {
        button.addEventListener("click", () => {
            if (!("speechSynthesis" in window)) {
                status.textContent = "Russian speech synthesis is unavailable.";
                return;
            }
            window.speechSynthesis.cancel();
            const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (!voice) {
                status.textContent = "No Russian voice is available in this browser.";
                return;
            }
            const utterance = new SpeechSynthesisUtterance(button.dataset.word);
            utterance.lang = "ru-RU";
            utterance.voice = voice;
            utterance.rate = 0.85;
            utterance.onend = () => { status.textContent = "Ready to listen again."; };
            utterance.onerror = () => { status.textContent = "Word audio could not play."; };
            status.textContent = "Playing Russian word…";
            window.speechSynthesis.speak(utterance);
        });
    });
    section.querySelectorAll(".alphabet-word-reveal").forEach((button) => {
        button.addEventListener("click", () => {
            const meaning = document.getElementById(button.getAttribute("aria-controls"));
            meaning.hidden = !meaning.hidden;
            button.setAttribute("aria-expanded", String(!meaning.hidden));
            button.textContent = meaning.hidden ? "Reveal English" : "Hide English";
        });
    });
    section.querySelectorAll(".alphabet-word-question").forEach((row) => {
        const select = row.querySelector("select");
        const feedback = row.querySelector(".alphabet-word-feedback");
        select.addEventListener("change", () => { feedback.textContent = ""; });
        row.querySelector("button").addEventListener("click", () => {
            const correct = select.value === select.dataset.answer;
            feedback.textContent = correct ? "✓ Correct!" : "Try again.";
            feedback.style.color = correct ? "#1d7b3a" : "#8c2334";
        });
    });
    document.getElementById("alphabet-b5-word-reset").addEventListener("click", () => {
        section.querySelectorAll("select").forEach((select) => { select.selectedIndex = 0; });
        section.querySelectorAll(".alphabet-word-feedback").forEach((feedback) => { feedback.textContent = ""; });
    });
})();


// HEAR IT IN ACTION — contextual pronunciation for all five blocks.
function playAlphabetExamples(examples, status) {
    if (!("speechSynthesis" in window)) {
        status.textContent = "Russian speech synthesis is unavailable in this browser.";
        return;
    }

    const synthesis = window.speechSynthesis;
    const voice = synthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
    if (!voice) {
        status.textContent = "No Russian voice is available in this browser.";
        return;
    }

    status.textContent = "Listen and repeat each example.";
    examples.forEach((example, index) => {
        // Punctuation adds a natural pause between queued examples.
        const utterance = new SpeechSynthesisUtterance(example + ".");
        utterance.lang = "ru-RU";
        utterance.voice = voice;
        utterance.rate = 0.78;
        utterance.onstart = () => {
            status.textContent = `Listening: ${example.toUpperCase()} (${index + 1} of ${examples.length})`;
        };
        utterance.onend = () => {
            if (index === examples.length - 1) {
                status.textContent = "Ready to listen again.";
            }
        };
        utterance.onerror = (event) => {
            if (event.error !== "canceled" && event.error !== "interrupted") {
                status.textContent = "Russian example audio could not play.";
            }
        };
        synthesis.speak(utterance);
    });
}

// Lesson 6 — alphabet review and independent word reading.
(function initializeAlphabetLessonSix() {
    const section = document.getElementById("lesson-6");
    const status = section.querySelector(".six-status");
    section.querySelectorAll("[data-say]").forEach((button) => {
        button.addEventListener("click", () => {
            if (!("speechSynthesis" in window)) {
                status.textContent = "Speech synthesis is unavailable in this browser.";
                return;
            }
            window.speechSynthesis.cancel();
            playAlphabetExamples([button.dataset.say], status);
        });
    });
    function setReveal(button, visible) {
        const meaning = document.getElementById(button.getAttribute("aria-controls"));
        meaning.hidden = !visible;
        button.setAttribute("aria-expanded", String(visible));
        button.textContent = visible ? "Hide English" : "Reveal English";
    }
    section.querySelectorAll(".six-reveal").forEach((button) => {
        button.addEventListener("click", () => {
            setReveal(button, button.getAttribute("aria-expanded") !== "true");
        });
    });
    section.querySelector(".six-reset").addEventListener("click", () => {
        section.querySelectorAll(".six-reveal").forEach((button) => {
            setReveal(button, false);
        });
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }
        status.textContent = "Ready to listen.";
    });
})();

// BUILD Activity 1: static HTML matching controls and independent saved sets.
(() => {
    const root = document.querySelector(".alphabet-match");
    if (!root) {
        return;
    }
    const key = "michaels-foundations-alphabet-matching-v1";
    let state = {};
    try {
        state = JSON.parse(localStorage.getItem(key) || "{}");
    } catch (error) {
        state = {};
    }
    const tabs = [...root.querySelectorAll("[data-match-tab]")];
    const panels = [...root.querySelectorAll("[data-match-set]")];
    const completion = root.querySelector(".mark-complete");
    let selected = null;

    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(state));
        } catch (error) {
            console.warn("Matching progress could not be saved.", error);
        }
    }

    function clearSelection() {
        selected = null;
        root.querySelectorAll(".match-tile").forEach((tile) => {
            tile.setAttribute("aria-pressed", "false");
        });
    }

    function render(panel) {
        const id = panel.dataset.matchSet;
        const targets = [...panel.querySelectorAll(".match-drop")];
        const matches = targets.map((target) => target.dataset.matchTarget)
            .filter((letter) => (state[id] || []).includes(letter));
        targets.forEach((target) => {
            const matched = matches.includes(target.dataset.matchTarget);
            target.classList.toggle("is-matched", matched);
            target.textContent = matched ? target.dataset.matchTarget : "Drop here";
            target.disabled = matched;
        });
        panel.querySelectorAll(".match-tile").forEach((tile) => {
            tile.hidden = matches.includes(tile.dataset.matchLetter);
        });
        panel.querySelector(".match-count").textContent = `Matched: ${matches.length} of 11`;
        tabs.find((tab) => tab.dataset.matchTab === id).querySelector(".match-star").textContent = matches.length === 11 ? "★" : "";
    }

    function attempt(panel, target, letter) {
        if (!letter || target.disabled || !panel.querySelector(`.match-tile[data-match-letter="${letter}"]:not([hidden])`)) {
            return;
        }
        const feedback = panel.querySelector(".match-feedback");
        if (letter !== target.dataset.matchTarget) {
            feedback.textContent = "Not quite. Try another letter.";
            return;
        }
        const id = panel.dataset.matchSet;
        state[id] = [...new Set([...(state[id] || []), letter])];
        clearSelection();
        save();
        render(panel);
        feedback.textContent = state[id].length === 11 ? "Excellent! Set complete!" : "Correct! Say the letter name aloud.";
    }

    tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            clearSelection();
            tabs.forEach((item) => item.setAttribute("aria-pressed", String(item === tab)));
            panels.forEach((panel) => {
                panel.hidden = panel.dataset.matchSet !== tab.dataset.matchTab;
            });
        });
    });
    panels.forEach((panel) => {
        panel.querySelectorAll(".match-tile").forEach((tile) => {
            tile.addEventListener("click", () => {
                clearSelection();
                selected = tile.dataset.matchLetter;
                tile.setAttribute("aria-pressed", "true");
            });
            tile.addEventListener("dragstart", (event) => {
                clearSelection();
                selected = tile.dataset.matchLetter;
                event.dataTransfer.setData("text/plain", selected);
                event.dataTransfer.effectAllowed = "move";
            });
        });
        panel.querySelectorAll(".match-drop").forEach((target) => {
            target.addEventListener("click", () => attempt(panel, target, selected));
            target.addEventListener("dragover", (event) => event.preventDefault());
            target.addEventListener("drop", (event) => {
                event.preventDefault();
                attempt(panel, target, selected);
            });
        });
        panel.querySelector(".match-reset").addEventListener("click", () => {
            state[panel.dataset.matchSet] = [];
            clearSelection();
            save();
            render(panel);
            panel.querySelector(".match-feedback").textContent = "Set reset. Try again!";
            if (completion.checked) {
                completion.checked = false;
                completion.dispatchEvent(new Event("change"));
            }
        });
        render(panel);
    });
})();

// BUILD — Syllable builder
(() => {
    const root = document.getElementById("exercise-2");
    const key = "alphabet-syllable-progress-v1";
    let state = {};
    try {
        state = JSON.parse(localStorage.getItem(key) || "{}");
    } catch (error) {
        state = {};
    }
    const tabs = [...root.querySelectorAll("[data-syll-tab]")];
    const panels = [...root.querySelectorAll("[data-syll-set]")];
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(state));
        } catch (error) {
            console.warn("Syllable progress could not be saved.", error);
        }
    }
    function render(panel) {
        const done = state[panel.dataset.syllSet] || [];
        panel.querySelectorAll(".syll-card").forEach((card) => {
            const complete = done.includes(card.dataset.item);
            card.classList.toggle("is-complete", complete);
            card.querySelectorAll("[data-syll-letter], .syll-clear, .syll-check").forEach((button) => {
                button.disabled = complete;
            });
            const discovery = card.querySelector(".syll-discovery");
            if (discovery) {
                discovery.hidden = !complete;
            }
            if (complete) {
                card.querySelector(".syll-output").textContent = card.dataset.stressed || card.dataset.answer.toUpperCase();
                card.querySelector(".syll-feedback").textContent = "Correct! Say it aloud.";
            }
        });
        const total = panel.querySelectorAll(".syll-card").length;
        panel.querySelector(".syll-count").textContent = `${done.length} of ${total} completed`;
        tabs.find((tab) => tab.dataset.syllTab === panel.dataset.syllSet).querySelector(".syll-star").textContent = done.length === total ? "★" : "";
    }
    tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            tabs.forEach((item) => item.setAttribute("aria-pressed", String(item === tab)));
            panels.forEach((panel) => {
                panel.hidden = panel.dataset.syllSet !== tab.dataset.syllTab;
            });
        });
    });
    panels.forEach((panel) => {
        const id = panel.dataset.syllSet;
        panel.querySelectorAll(".syll-card").forEach((card) => {
            let answer = "";
            const output = card.querySelector(".syll-output");
            const feedback = card.querySelector(".syll-feedback");
            function clear() {
                answer = "";
                output.textContent = "—";
                feedback.textContent = "";
                if (id === "3") {
                    card.querySelectorAll("[data-syll-letter]").forEach((button) => {
                        button.disabled = false;
                    });
                    card.querySelector(".syll-meaning").hidden = true;
                    const reveal = card.querySelector(".syll-reveal");
                    reveal.textContent = "Reveal English";
                    reveal.setAttribute("aria-expanded", "false");
                }
            }
            card.querySelectorAll("[data-syll-letter]").forEach((button) => {
                button.addEventListener("click", () => {
                    if (answer.length < card.dataset.answer.length) {
                        answer += button.dataset.syllLetter;
                        if (id === "3") {
                            button.disabled = true;
                        }
                        output.textContent = answer.toUpperCase();
                    }
                });
            });
            card.querySelector(".syll-clear").addEventListener("click", clear);
            card.querySelector(".syll-check").addEventListener("click", () => {
                if (answer !== card.dataset.answer) {
                    clear();
                    feedback.textContent = "Not quite. Try again.";
                    return;
                }
                state[id] = [...new Set([...(state[id] || []), card.dataset.item])];
                save();
                render(panel);
            });
            const reveal = card.querySelector(".syll-reveal");
            if (reveal) {
                reveal.addEventListener("click", () => {
                    const meaning = card.querySelector(".syll-meaning");
                    meaning.hidden = !meaning.hidden;
                    reveal.textContent = meaning.hidden ? "Reveal English" : "Hide English";
                    reveal.setAttribute("aria-expanded", String(!meaning.hidden));
                });
            }
            card.querySelector(".syll-hear").addEventListener("click", (event) => {
                if (!("speechSynthesis" in window)) {
                    feedback.textContent = "Audio is unavailable in this browser.";
                    return;
                }
                window.speechSynthesis.cancel();
                const utterance = new SpeechSynthesisUtterance(event.currentTarget.dataset.word);
                utterance.lang = "ru-RU";
                utterance.rate = 0.78;
                const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
                if (voice) {
                    utterance.voice = voice;
                }
                window.speechSynthesis.speak(utterance);
            });
            panel.querySelector(".syll-reset").addEventListener("click", clear);
        });
        panel.querySelector(".syll-reset").addEventListener("click", () => {
            state[id] = [];
            save();
            render(panel);
            const completion = root.querySelector(".mark-complete");
            completion.checked = false;
            completion.dispatchEvent(new Event("change"));
        });
        render(panel);
    });
})();

// ACTIVITY 3 — POSSESSIVE PHRASES: one task at a time
(() => {
    const root = document.getElementById("exercise-3");
    const key = "michaels-foundations-alphabet-possessives-v1";
    const forms = [["мой", "моя", "моё"], ["твой", "твоя", "твоё"], ["наш", "наша", "наше"], ["ваш", "ваша", "ваше"]];
    const owners = ["My", "Your (informal)", "Our", "Your (formal / plural)"];
    const genders = ["Masculine", "Feminine", "Neuter"];
    const tabs = [...root.querySelectorAll("[data-poss-tab]")];
    const panels = [...root.querySelectorAll(".poss-panel")];
    const nouns = [...root.querySelectorAll(".poss-noun option")];
    let progress = [[], [], [], []];
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (Array.isArray(saved) && saved.length === 4 && saved.every(Array.isArray)) progress = saved;
    } catch (error) { console.warn(error); }
    function speak(text, rate) {
        if (!text || !window.speechSynthesis) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "ru-RU";
        utterance.rate = rate;
        const voice = speechSynthesis.getVoices().find(v => v.lang.startsWith("ru"));
        if (voice) utterance.voice = voice;
        speechSynthesis.speak(utterance);
    }
    panels.forEach((panel, index) => {
        const q = selector => panel.querySelector(selector);
        const required = q(".poss-required");
        const finished = q(".poss-finished");
        const bonus = q(".poss-bonus-panel");
        const tracker = q(".poss-tracker");
        const phrase = q(".poss-phrase");
        const speaking = q(".poss-speaking");
        const answer = q(".poss-answer");
        const choice = required.querySelector(".poss-choice");
        const regs = index === 1 ? [1, 3] : index === 3 ? [0, 1, 3, 2] : [index];
        const items = regs.flatMap(reg => genders.flatMap((gender, g) => {
            const options = index === 3 ? nouns.filter(n => Number(n.dataset.gender) === g) : [...panel.querySelectorAll(`[data-poss-group="${g}"] option`)];
            return options.map((option, k) => {
                const word = index === 3 ? option.value : option.dataset.phrase.split(" ").slice(1).join(" ");
                const english = index === 3 ? option.dataset.english : option.dataset.english.replace(/^\S+ /, "");
                const id = index === 3 ? `${reg}:${word}` : `${index === 1 && reg === 3 ? "3:" : ""}${g}:${option.value}`;
                return {reg, g, word, english, id, k};
            });
        }));
        let current = null;
        let bonusItems = [];
        let bonusIndex = 0;
        const quota = index === 3 ? 1 : 2;
        const target = regs.length * 3 * quota;
        function count(reg, g) {
            return Math.min(quota, items.filter(x => x.reg === reg && x.g === g && progress[index].includes(x.id)).length);
        }
        function save() {
            try { localStorage.setItem(key, JSON.stringify(progress)); } catch (error) { console.warn(error); }
        }
        function updateTracker() {
            let total = 0;
            regs.forEach(reg => genders.forEach((_, g) => { total += count(reg, g); }));
            tracker.querySelectorAll("[data-guided-track], [data-track]").forEach(cell => {
                const [reg, g, slot = 0] = (cell.dataset.guidedTrack || cell.dataset.track).split(":").map(Number);
                const done = count(reg, g) > slot;
                cell.textContent = done ? "✓" : "●";
                cell.classList.toggle("track-done", done);
                cell.classList.toggle("track-active", !done && current?.reg === reg && current?.g === g && count(reg, g) === slot);
            });
            q(".poss-count").textContent = `${total} of ${target} completed`;
            const star = tabs[index].querySelector(".poss-star");
            star.textContent = total === target ? "★" : "☆";
            star.classList.toggle("is-complete", total === target);
            return total;
        }
        function filterChoice(select, reg) {
            select.value = "";
            [...select.options].forEach(option => {
                option.hidden = Boolean(option.value) && Number(option.dataset.owner) !== reg;
                option.disabled = option.hidden;
            });
        }
        function showNext() {
            bonus.hidden = true;
            tracker.hidden = false;
            q(".poss-count").hidden = false;
            current = items.find(x => count(x.reg, x.g) < quota && !progress[index].includes(x.id)) || null;
            updateTracker();
            required.hidden = !current;
            finished.hidden = Boolean(current);
            if (!current) return;
            q(".poss-current").textContent = `${owners[current.reg]} · ${genders[current.g]}`;
            const english = `${owners[current.reg].split(" (")[0]} ${current.english}`;
            q(".poss-prompt").textContent = index === 3 ? `How would you say “${english}”?` : "Say the phrase aloud. Listen if you wish, then select Next.";
            phrase.textContent = index === 3 ? current.word : `${forms[current.reg][current.g]} ${current.word}`;
            phrase.className = `poss-phrase poss-g${current.g}`;
            q(".poss-english").textContent = index === 3 ? `${current.english} · ${genders[current.g]}` : english;
            speaking.hidden = index === 3;
            answer.hidden = index !== 3;
            if (choice) {
                filterChoice(choice, current.reg);
                q(".poss-feedback").textContent = "";
            }
        }
        function record() {
            if (current && !progress[index].includes(current.id)) progress[index].push(current.id);
            save();
            showNext();
        }
        q(".poss-next").addEventListener("click", record);
        q(".poss-hear").addEventListener("click", () => speak(phrase.textContent, 0.95));
        q(".poss-slow").addEventListener("click", () => speak(phrase.textContent, 0.65));
        if (index === 3) choice.addEventListener("change", () => {
            if (choice.value !== forms[current.reg][current.g]) {
                q(".poss-feedback").textContent = `Try again. This noun is ${genders[current.g].toLowerCase()}.`;
                return;
            }
            phrase.textContent = `${choice.value} ${current.word}`;
            q(".poss-prompt").textContent = "Correct! Say it aloud, then select Next.";
            answer.hidden = true;
            speaking.hidden = false;
            if (!progress[index].includes(current.id)) progress[index].push(current.id);
            save();
            updateTracker();
        });
        function showBonusItem() {
            const item = bonusItems[bonusIndex];
            q(".poss-bonus-phrase").textContent = `${forms[item.reg][item.g]} ${item.word}`;
            q(".poss-bonus-english").textContent = `${owners[item.reg]} ${item.english}`;
        }
        q(".poss-more").addEventListener("click", () => {
            finished.hidden = true;
            required.hidden = true;
            tracker.hidden = true;
            q(".poss-count").hidden = true;
            bonus.hidden = false;
            bonusItems = items.filter(x => !progress[index].includes(x.id));
            if (!bonusItems.length) {
                bonusItems = items;
            }
            bonusIndex = 0;
            showBonusItem();
        });
        q(".poss-bonus-return").addEventListener("click", showNext);
        q(".poss-bonus-hear").addEventListener("click", () => speak(q(".poss-bonus-phrase").textContent, 0.95));
        q(".poss-bonus-slow").addEventListener("click", () => speak(q(".poss-bonus-phrase").textContent, 0.65));
        q(".poss-bonus-next").addEventListener("click", () => {
            bonusIndex = (bonusIndex + 1) % bonusItems.length;
            showBonusItem();
        });
        q(".poss-reset").addEventListener("click", () => {
            progress[index] = [];
            save();
            const checkbox = root.querySelector(".mark-complete");
            checkbox.checked = false;
            checkbox.dispatchEvent(new Event("change"));
            showNext();
        });
        showNext();
    });
    tabs.forEach((tab, index) => tab.addEventListener("click", () => {
        window.speechSynthesis?.cancel();
        tabs.forEach((item, i) => item.setAttribute("aria-pressed", String(i === index)));
        panels.forEach((panel, i) => { panel.hidden = i !== index; });
    }));
})();


// Activity 1 — Letter Sort and Find the Intruder
(() => {
    const root = document.getElementById("practice-1");
    const q = (selector) => root.querySelector(selector);
    const qa = (selector) => [...root.querySelectorAll(selector)];
    const tiles = qa("[data-detective-letter]");
    const buckets = qa("[data-bucket]");
    const cases = qa("[data-case]");
    const key = "alphabet-detective-v1";
    const categories = {
        friendly: "АЕКМОТ",
        deceptive: "ВНРСУХ",
        new: "БГДЁЖЗИЙЛПФЦЧШЩЫЭЮЯЪЬ"
    };
    let state = { sorted: [], solved: [] };
    try {
        const saved = JSON.parse(localStorage.getItem(key) || "null");
        if (saved && Array.isArray(saved.sorted) && Array.isArray(saved.solved)) {
            state = saved;
        }
    } catch (error) {
        console.warn("Detective progress unavailable.", error);
    }
    let selected = null;
    let index = cases.findIndex((item, i) => !state.solved.includes(i));
    if (index < 0) {
        index = cases.length - 1;
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(state));
        } catch (error) {
            console.warn("Detective progress could not be saved.", error);
        }
        const checkbox = q(".mark-complete");
        const complete = state.sorted.length === tiles.length && state.solved.length === cases.length;
        q("[data-detective-finish]").hidden = !complete;
        q("[data-detective-finish-button]").disabled = checkbox.checked && complete;
        q("[data-detective-finish-button]").textContent = checkbox.checked && complete
            ? "✓ Activity marked complete" : "Mark Complete";
        if (!complete && checkbox.checked) {
            checkbox.checked = false;
            checkbox.dispatchEvent(new Event("change"));
        }
    }
    function tab(name) {
        qa("[data-detective-tab]").forEach((button) => {
            button.setAttribute("aria-pressed", String(button.dataset.detectiveTab === name));
        });
        qa("[data-detective-panel]").forEach((panel) => {
            panel.hidden = panel.dataset.detectivePanel !== name;
        });
    }
    function renderSort() {
        tiles.forEach((tile) => {
            const letter = tile.dataset.detectiveLetter;
            tile.disabled = state.sorted.includes(letter);
            tile.setAttribute("aria-pressed", String(selected === letter));
        });
        buckets.forEach((bucket) => {
            const category = bucket.dataset.bucket;
            const letters = state.sorted.filter((letter) => categories[category].includes(letter));
            bucket.querySelectorAll(".detective-sorted-tile").forEach((slot, index) => {
                slot.textContent = letters[index] || "";
                slot.hidden = index >= letters.length;
            });
        });
        q("[data-sort-progress]").textContent = `${state.sorted.length} / ${tiles.length} letters sorted`;
        q("[data-sort-next]").hidden = state.sorted.length !== tiles.length;
    }
    function sort(letter, category) {
        if (!letter || state.sorted.includes(letter) || !tiles.some((tile) => tile.dataset.detectiveLetter === letter)) {
            return;
        }
        if (!categories[category].includes(letter)) {
            q("[data-sort-feedback]").textContent = "Not quite. Check the detective clues and try another bucket.";
            return;
        }
        state.sorted.push(letter);
        selected = null;
        q("[data-sort-feedback]").textContent = state.sorted.length === tiles.length ? "Вот так! All letters sorted. Your next case awaits." : `Вот так! ${letter} belongs here. Say its Russian sound aloud.`;
        renderSort();
        save();
    }
    tiles.forEach((tile) => {
        tile.addEventListener("click", () => {
            selected = tile.dataset.detectiveLetter;
            renderSort();
        });
        tile.addEventListener("dragstart", (event) => {
            selected = tile.dataset.detectiveLetter;
            event.dataTransfer.setData("text/plain", selected);
            event.dataTransfer.effectAllowed = "move";
            renderSort();
        });
    });
    buckets.forEach((bucket) => {
        bucket.addEventListener("click", () => sort(selected, bucket.dataset.bucket));
        bucket.addEventListener("dragover", (event) => {
            event.preventDefault();
            bucket.classList.add("drag-over");
        });
        bucket.addEventListener("dragleave", () => bucket.classList.remove("drag-over"));
        bucket.addEventListener("drop", (event) => {
            event.preventDefault();
            bucket.classList.remove("drag-over");
            sort(event.dataTransfer.getData("text/plain"), bucket.dataset.bucket);
        });
    });
    // Retain bucket progress, but retire the earlier superficial cases once.
    if (state.investigationVersion !== 3) {
        state.solved = [];
        state.investigationVersion = 3;
        index = 0;
    }
    // Use the same browser Russian voice selection as LEARN and BUILD.
    let activeEvidenceAudio = null;
    function speakEvidence(word, status, onSuccess) {
        if (!window.speechSynthesis) {
            status.textContent = "Russian audio is unavailable in this browser.";
            return;
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(word.toLowerCase());
        activeEvidenceAudio = utterance;
        utterance.lang = "ru-RU";
        utterance.rate = 0.86;
        const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
        if (voice) {
            utterance.voice = voice;
        }
        status.textContent = "Listening…";
        utterance.onend = () => {
            if (activeEvidenceAudio !== utterance) return;
            status.textContent = "Audio complete.";
            if (onSuccess) onSuccess();
        };
        utterance.onerror = () => {
            if (activeEvidenceAudio === utterance) {
                status.textContent = "Audio could not play. Click again to retry.";
            }
        };
        window.speechSynthesis.speak(utterance);
    }
    function renderCase() {
        cases.forEach((item, i) => {
            item.hidden = i !== index;
            const done = state.solved.includes(i);
            item.querySelectorAll("[data-case-choice]").forEach((button) => {
                button.disabled = done;
                button.classList.toggle("correct", done && button.dataset.caseChoice === item.dataset.answer);
            });
            item.querySelector(".evidence-lab").hidden = !done;
            item.querySelector(".evidence-listen").hidden = !done;
            if (done) {
                item.querySelector(".evidence-round").textContent = "4 of 4 listening questions complete!";
                item.querySelectorAll("[data-evidence-answer]").forEach(button => { button.disabled = true; });
            }
        });
        q("[data-round-label]").textContent = `Investigation · Case ${index + 1} of ${cases.length}`;
        q("[data-case-feedback]").textContent = state.solved.includes(index) ? "Case solved! Click Next Case to continue." : "Follow Step 1 above.";
        q("[data-case-next]").hidden = !state.solved.includes(index) || index === cases.length - 1;
        if (state.solved.length === cases.length) {
            q("[data-case-feedback]").textContent = state.sorted.length === tiles.length ? "Вот так! All investigations solved! Mark Complete below." : "All investigations solved! Finish Task A to complete the activity.";
        }
    }
    cases.forEach((item, i) => {
        const lab = item.querySelector(".evidence-lab");
        const listen = item.querySelector(".evidence-listen");
        const evidence = [...item.querySelectorAll("[data-evidence]")];
        function checkEvidence() {
            let completed = 0;
            evidence.forEach((card) => {
                const letters = [...card.querySelectorAll("[data-evidence-letter]")];
                const remaining = letters.filter((button) =>
                    categories.deceptive.includes(button.dataset.evidenceLetter) &&
                    button.getAttribute("aria-pressed") !== "true").length;
                const status = card.querySelector(".evidence-status");
                const hear = card.querySelector("[data-evidence-hear]");
                const flip = card.querySelector(".evidence-flip");
                hear.disabled = remaining > 0;
                flip.disabled = remaining > 0 || card.dataset.heard !== "true";
                if (remaining > 0) {
                    status.textContent = `Find ${remaining} more deceptive letter(s).`;
                } else if (card.dataset.heard !== "true") {
                    status.textContent = "Letters checked. Click Hear & Repeat.";
                } else if (card.dataset.flipped !== "true") {
                    status.textContent = "Say the word aloud, then click the large card to flip it.";
                } else {
                    status.textContent = "✓ Evidence complete!";
                    completed += 1;
                }
            });
            lab.querySelector(".evidence-progress").textContent = completed === evidence.length
                ? "All four cards complete! Continue to Step 4 below."
                : `${completed} of ${evidence.length} cards complete. Follow the instruction beneath each card.`;
            listen.hidden = completed !== evidence.length;
        }
        item.querySelectorAll("[data-case-choice]").forEach((button) => {
            button.addEventListener("click", () => {
                if (button.dataset.caseChoice !== item.dataset.answer) {
                    q("[data-case-feedback]").textContent = "Not quite. Read the letters and try again.";
                    return;
                }
                item.querySelectorAll("[data-case-choice]").forEach((choice) => { choice.disabled = true; });
                button.classList.add("correct");
                lab.hidden = false;
                q("[data-case-feedback]").textContent = "Correct! Follow Steps 2 and 3 above, then complete Step 4.";
                checkEvidence();
            });
        });
        evidence.forEach((card) => {
            card.querySelectorAll("[data-evidence-letter]").forEach((button) => {
                button.addEventListener("click", () => {
                    const correct = categories.deceptive.includes(button.dataset.evidenceLetter);
                    if (correct) {
                        button.setAttribute("aria-pressed", "true");
                    }
                    card.querySelector(".evidence-status").textContent = correct ? "Disguise uncovered!" : "This letter is not wearing an English disguise.";
                    checkEvidence();
                });
            });
            const flip = card.querySelector(".evidence-flip");
            flip.addEventListener("click", () => {
                flip.setAttribute("aria-pressed", String(flip.getAttribute("aria-pressed") !== "true"));
                card.dataset.flipped = "true";
                checkEvidence();
            });
            card.querySelector("[data-evidence-hear]").addEventListener("click", () => {
                speakEvidence(card.dataset.evidence, card.querySelector(".evidence-status"), () => {
                    card.dataset.heard = "true";
                    checkEvidence();
                });
            });
        });
        const answers = [...item.querySelectorAll("[data-evidence-answer]")];
        const listeningStatus = listen.querySelector(".evidence-listen-status");
        const roundLabel = listen.querySelector(".evidence-round");
        let targets = [];
        let round = 0;
        let heard = false;
        function resetListening() {
            targets = answers.map(button => button.dataset.evidenceAnswer);
            for (let k = targets.length - 1; k > 0; k -= 1) {
                const r = Math.floor(Math.random() * (k + 1));
                [targets[k], targets[r]] = [targets[r], targets[k]];
            }
            round = 0;
            prepareRound();
        }
        function prepareRound() {
            heard = false;
            roundLabel.textContent = `Listening question ${round + 1} of ${targets.length}`;
            listeningStatus.textContent = "Click Hear the mystery word first.";
            answers.forEach(button => { button.disabled = true; });
        }
        resetListening();
        item.addEventListener("reset-listening", resetListening);
        item.querySelector("[data-evidence-play]").addEventListener("click", () => {
            if (round >= targets.length || state.solved.includes(i)) return;
            speakEvidence(targets[round], listeningStatus, () => {
                heard = true;
                answers.forEach(button => { button.disabled = false; });
                listeningStatus.textContent = "Select the Russian word you just heard.";
            });
        });
        answers.forEach(button => {
            button.addEventListener("click", () => {
                if (!heard || state.solved.includes(i)) return;
                if (button.dataset.evidenceAnswer !== targets[round]) {
                    listeningStatus.textContent = "Not quite. Listen again and try another word.";
                    return;
                }
                round += 1;
                if (round < targets.length) {
                    prepareRound();
                    listeningStatus.textContent = "Correct! Click Hear the mystery word for your next question.";
                    return;
                }
                heard = false;
                answers.forEach(choice => { choice.disabled = true; });
                roundLabel.textContent = "4 of 4 listening questions complete!";
                listeningStatus.textContent = "Excellent! Case solved.";
                state.solved.push(i);
                renderCase();
                save();
            });
        });
    });
    qa("[data-detective-tab]").forEach((button) => {
        button.addEventListener("click", () => tab(button.dataset.detectiveTab));
    });
    q("[data-sort-next]").addEventListener("click", () => tab("intruder"));
    q("[data-sort-reset]").addEventListener("click", () => {
        state.sorted = [];
        selected = null;
        q("[data-sort-feedback]").textContent = "Select your first letter.";
        renderSort();
        save();
    });
    q("[data-case-reset]").addEventListener("click", () => {
        state.solved = [];
        cases.forEach((item) => {
            item.dispatchEvent(new Event("reset-listening"));
            item.querySelectorAll("[data-evidence]").forEach((card) => {
                delete card.dataset.heard;
                delete card.dataset.flipped;
                card.querySelectorAll("[aria-pressed]").forEach((button) => button.setAttribute("aria-pressed", "false"));
                card.querySelector(".evidence-status").textContent = "";
            });
        });
        index = 0;
        renderCase();
        save();
    });
    q("[data-case-next]").addEventListener("click", () => {
        if (index < cases.length - 1 && state.solved.includes(index)) {
            index += 1;
            renderCase();
        }
    });
    q("[data-detective-finish-button]").addEventListener("click", () => {
        if (state.sorted.length !== tiles.length || state.solved.length !== cases.length) return;
        const checkbox = q(".mark-complete");
        checkbox.checked = true;
        checkbox.dispatchEvent(new Event("change"));
        save();
    });
    renderSort();
    renderCase();
    save();
})();

// PRACTICE 2 — Russian Phrase Builder
(() => {
    const root = document.querySelector('#practice-2');
    const q = (selector) => root.querySelector(selector);
    const all = (selector) => [...root.querySelectorAll(selector)];
    const key = 'alphabet-phrase-builder-v1';
    const totals = [12, 9, 9, 9];
    let state = { done: [[], [], [], []], tab: 0, rounds: [0, 0, 0, 0] };
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (saved) state = saved;
    } catch (error) {
        console.warn('Phrase builder progress could not be loaded.', error);
    }
    let pieces = [];
    let heard = false;
    let flipped = false;
    let activeAudio;
    const checkbox = q('.mark-complete');
    const status = q('.pb-status');
    const panel = () => q(`[data-pb-panel="${state.tab}"]`);
    const round = () => panel().querySelector(`[data-pb-round="${state.rounds[state.tab]}"]`);
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(state));
        } catch (error) {
            console.warn('Phrase builder progress could not be saved.', error);
        }
    }
    function mark(index) {
        if (!state.done[state.tab].includes(index)) state.done[state.tab].push(index);
        save();
        update();
    }
    function update() {
        all('[data-pb-tab]').forEach((button, index) => {
            button.setAttribute('aria-selected', String(index === state.tab));
            button.querySelector('span').textContent = state.done[index].length === totals[index] ? '★' : '☆';
        });
        all('[data-pb-word]').forEach((button, index) => {
            const done = state.done[0].includes(index);
            button.classList.toggle('is-done', done);
            button.querySelector('small').textContent = done ? '✓ Practiced' : 'Hear & repeat';
        });
        const complete = state.done[state.tab].length === totals[state.tab];
        q('.pb-count').textContent = `${state.done[state.tab].length} / ${totals[state.tab]} complete`;
        const next = q('[data-pb-next]');
        next.disabled = state.tab === 0 ? !complete : !state.done[state.tab].includes(state.rounds[state.tab]);
        const previous = q('[data-pb-prev]');
        previous.hidden = ![1, 3].includes(state.tab);
        previous.disabled = state.rounds[state.tab] === 0;
        const later = state.rounds[state.tab] < totals[state.tab] - 1;
        next.textContent = complete && !later ? (state.tab === 3 ? 'Finish →' : 'Next Tab →') : 'Next →';
        q('.pb-finish').hidden = !totals.every((total, index) => state.done[index].length === total);
        q('[data-pb-complete]').textContent = checkbox.checked ? '✓ Activity marked complete' : 'Mark Complete';
        q('[data-pb-complete]').disabled = checkbox.checked;
    }
    function render() {
        pieces = [];
        heard = false;
        flipped = false;
        status.textContent = '';
        all('[data-pb-panel]').forEach((item, index) => {
            item.hidden = index !== state.tab;
        });
        all('.pb-round').forEach((item) => {
            item.hidden = item.closest('.pb-panel') !== panel() || Number(item.dataset.pbRound) !== state.rounds[state.tab];
        });
        const current = round();
        if (current) {
            const done = state.done[state.tab].includes(state.rounds[state.tab]);
            const answer = current.querySelector('.pb-answer');
            const feedback = current.querySelector('.pb-feedback');
            const audio = current.querySelector('.pb-build-audio');
            const flip = current.querySelector('.pb-flip');
            const select = current.querySelector('select');
            if (answer) answer.textContent = done ? current.dataset.answer : 'Choose your first word';
            if (feedback) feedback.textContent = done ? '✓ Completed' : '';
            if (audio) audio.hidden = !done;
            if (flip) flip.setAttribute('aria-pressed', 'false');
            if (select) select.value = done ? current.dataset.answer : '';
            const hint = current.querySelector('.pb-hint');
            if (hint) hint.hidden = true;
            const reply = current.querySelector('[data-pb-reply]');
            if (reply) {
                reply.hidden = !done;
                current.querySelector('[data-pb-wait]').hidden = done;
            }
        }
        update();
        save();
    }
    function speak(text, slow, callback) {
        if (!window.speechSynthesis) {
            status.textContent = 'Russian audio is unavailable in this browser.';
            return;
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.toLowerCase());
        activeAudio = utterance;
        utterance.lang = 'ru-RU';
        utterance.rate = slow ? 0.68 : 0.86;
        const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith('ru'));
        if (voice) utterance.voice = voice;
        status.textContent = 'Listening…';
        utterance.onend = () => {
            if (activeAudio !== utterance) return;
            status.textContent = 'Now repeat it aloud.';
            if (callback) callback();
        };
        utterance.onerror = () => {
            if (activeAudio === utterance) status.textContent = 'Audio could not play. Click again to retry.';
        };
        window.speechSynthesis.speak(utterance);
    }
    all('[data-pb-tab]').forEach((button) => button.addEventListener('click', () => {
        activeAudio = null;
        window.speechSynthesis?.cancel();
        state.tab = Number(button.dataset.pbTab);
        render();
    }));
    all('[data-pb-word]').forEach((button, index) => button.addEventListener('click', () => {
        speak(button.dataset.pbWord, false, () => {
            if (state.tab === 0) mark(index);
        });
    }));
    all('[data-pb-audio]').forEach((button) => button.addEventListener('click', () => {
        speak(button.dataset.pbAudio, button.dataset.slow === 'true', () => {
            if (state.tab === 1) {
                heard = true;
                if (flipped) mark(state.rounds[1]);
                else status.textContent = 'Now flip the phrase card to discover its meaning.';
            }
        });
    }));
    all('[data-pb-flip]').forEach((button) => button.addEventListener('click', () => {
        const open = button.getAttribute('aria-pressed') !== 'true';
        button.setAttribute('aria-pressed', String(open));
        if (open) flipped = true;
        if (heard && flipped) mark(state.rounds[1]);
        else status.textContent = 'Listen to the phrase and repeat it aloud.';
    }));
    all('[data-pb-piece]').forEach((button) => button.addEventListener('click', () => {
        if (state.done[2].includes(state.rounds[2])) return;
        if (pieces.length >= 3) return;
        pieces.push(button.dataset.pbPiece);
        round().querySelector('.pb-answer').textContent = pieces.join(' ');
    }));
    all('[data-pb-undo]').forEach((button) => button.addEventListener('click', () => {
        if (state.done[2].includes(state.rounds[2])) return;
        pieces.pop();
        round().querySelector('.pb-answer').textContent = pieces.join(' ') || 'Choose your first word';
    }));
    all('[data-pb-check]').forEach((button) => button.addEventListener('click', () => {
        const current = round();
        const value = state.tab === 2 ? pieces.join(' ') : current.querySelector('select').value;
        if (state.done[state.tab].includes(state.rounds[state.tab])) return;
        const correct = value === current.dataset.answer;
        current.querySelector('.pb-feedback').textContent = correct ? 'Вот так! Correct. Listen and repeat, or click Next.' : 'Not quite. Try again.';
        if (correct) {
            current.querySelector('.pb-build-audio').hidden = false;
            const reply = current.querySelector('[data-pb-reply]');
            if (reply) {
                reply.hidden = false;
                current.querySelector('[data-pb-wait]').hidden = true;
            }
            mark(state.rounds[state.tab]);
        }
    }));
    all('[data-pb-preview]').forEach((button) => button.addEventListener('click', () => {
        speak(button.dataset.pbPreview, false);
    }));
    all('[data-pb-hint]').forEach((button) => button.addEventListener('click', () => {
        const hint = button.closest('.pb-round').querySelector('.pb-hint');
        hint.hidden = !hint.hidden;
    }));
    q('[data-pb-prev]').addEventListener('click', () => {
        if (state.rounds[state.tab] === 0) return;
        activeAudio = null;
        window.speechSynthesis?.cancel();
        state.rounds[state.tab] -= 1;
        render();
    });
    q('[data-pb-next]').addEventListener('click', () => {
        activeAudio = null;
        window.speechSynthesis?.cancel();
        if (state.tab > 0 && state.rounds[state.tab] < totals[state.tab] - 1) {
            state.rounds[state.tab] += 1;
        } else if (state.done[state.tab].length === totals[state.tab]) {
            if (state.tab < 3) state.tab += 1;
            else {
                q('.pb-finish').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                return;
            }
        } else {
            const next = Array.from({ length: totals[state.tab] }, (_, index) => index).find((index) => !state.done[state.tab].includes(index));
            state.rounds[state.tab] = next;
        }
        render();
    });
    q('[data-pb-reset]').addEventListener('click', () => {
        if (!confirm('Reset progress for this tab only?')) return;
        activeAudio = null;
        window.speechSynthesis?.cancel();
        state.done[state.tab] = [];
        state.rounds[state.tab] = 0;
        checkbox.checked = false;
        checkbox.dispatchEvent(new Event('change'));
        render();
    });
    q('[data-pb-complete]').addEventListener('click', () => {
        if (!totals.every((total, index) => state.done[index].length === total)) return;
        checkbox.checked = true;
        checkbox.dispatchEvent(new Event('change'));
        update();
    });
    render();
})();

// PRACTICE 3 — Sentence Construction Studio
(() => {
    const root = document.querySelector('#practice-3.sc-studio');
    if (!root) return;
    const q = (s) => root.querySelector(s);
    const all = (s) => [...root.querySelectorAll(s)];
    const key = 'alphabet-studio-v1';
    const totals = [all('[data-sc-discover]').length, 10, 8, 10];
    let state = { tab: 0, rounds: [0,0,0,0], done: [[],[],[],[]] };
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (saved && Array.isArray(saved.done) && saved.done.length === 4) state = saved;
    } catch (error) { console.warn(error); }
    let pieces = [];
    let activeAudio;
    const checkbox = q('.mark-complete');
    const status = q('.sc-status');
    const current = () => q(`[data-sc-panel="${state.tab}"] [data-sc-round="${state.rounds[state.tab]}"]`);
    function save() {
        try { localStorage.setItem(key, JSON.stringify(state)); } catch (error) { console.warn(error); }
    }
    function update() {
        all('[data-sc-tab]').forEach((button, i) => {
            button.setAttribute('aria-pressed', String(i === state.tab));
            button.querySelector('span').textContent = state.done[i].length === totals[i] ? '★' : '☆';
        });
        status.textContent = `${state.done[state.tab].length} of ${totals[state.tab]} completed` + (state.tab ? ` · Exercise ${state.rounds[state.tab]+1} of ${totals[state.tab]}` : '');
        q('.sc-finish').hidden = !totals.every((n,i) => state.done[i].length === n);
        q('[data-sc-prev]').disabled = state.tab === 0 ? q('[data-sc-collection]').selectedIndex === 0 : state.rounds[state.tab] === 0;
        save();
    }
    function mark(value) {
        if (!state.done[state.tab].includes(value)) state.done[state.tab].push(value);
        update();
    }
    function speak(text, slow = false) {
        if (!window.speechSynthesis) { status.textContent = 'Audio unavailable in this browser.'; return; }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        activeAudio = utterance;
        utterance.lang = 'ru-RU';
        utterance.rate = slow ? .68 : .86;
        const voice = window.speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith('ru'));
        if (voice) utterance.voice = voice;
        utterance.onerror = () => { if (activeAudio === utterance) status.textContent = 'Audio could not play. Try again.'; };
        window.speechSynthesis.speak(utterance);
    }
    function collection() {
        all('[data-sc-group]').forEach(group => { group.hidden = group.dataset.scGroup !== q('[data-sc-collection]').value; });
        update();
    }
    function render() {
        pieces = [];
        all('[data-sc-panel]').forEach(panel => { panel.hidden = Number(panel.dataset.scPanel) !== state.tab; });
        all('[data-sc-round]').forEach(round => { round.hidden = round !== current(); });
        all('[data-sc-discover]').forEach(button => {
            button.classList.toggle('is-done', state.done[0].includes(button.dataset.scDiscover));
            button.setAttribute('aria-pressed','false');
        });
        const round = current();
        if (round) {
            const done = state.done[state.tab].includes(state.rounds[state.tab]);
            round.querySelector('.sc-answer').textContent = done ? round.dataset.answer.split('|').join(' ') : 'Choose your first word';
            round.querySelector('[data-sc-result]').hidden = !done;
            round.querySelector('[data-sc-hintbox]').hidden = true;
            round.querySelector('.sc-feedback').textContent = done ? 'Вот так! Listen and repeat, or click Next.' : '';
            round.querySelectorAll('[data-sc-piece]').forEach(button => { button.disabled = done; button.classList.remove('is-used'); });
        }
        collection();
    }
    all('[data-sc-tab]').forEach(button => button.addEventListener('click', () => { state.tab = Number(button.dataset.scTab); render(); }));
    q('[data-sc-collection]').addEventListener('change', collection);
    all('[data-sc-discover]').forEach(button => button.addEventListener('click', () => {
        speak(button.dataset.scDiscover);
        button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
        button.classList.add('is-done');
        mark(button.dataset.scDiscover);
    }));
    all('[data-sc-audio]').forEach(button => button.addEventListener('click', () => speak(button.dataset.scAudio, button.hasAttribute('data-sc-slow'))));
    all('[data-sc-piece]').forEach(button => button.addEventListener('click', () => {
        pieces.push(button);
        button.disabled = true;
        button.classList.add('is-used');
        speak(button.dataset.scPiece);
        current().querySelector('.sc-answer').textContent = pieces.map(b => b.dataset.scPiece).join(' ');
    }));
    all('[data-sc-undo]').forEach(button => button.addEventListener('click', () => {
        const last = pieces.pop();
        if (!last) return;
        last.disabled = false;
        last.classList.remove('is-used');
        current().querySelector('.sc-answer').textContent = pieces.map(b => b.dataset.scPiece).join(' ') || 'Choose your first word';
    }));
    all('[data-sc-hint]').forEach(button => button.addEventListener('click', () => {
        const hint = current().querySelector('[data-sc-hintbox]');
        hint.hidden = !hint.hidden;
    }));
    all('[data-sc-check]').forEach(button => button.addEventListener('click', () => {
        const round = current();
        if (state.done[state.tab].includes(state.rounds[state.tab])) return;
        if (pieces.map(b => b.dataset.scPiece).join('|') !== round.dataset.answer) {
            round.querySelector('.sc-feedback').textContent = 'Not quite. Use Undo or Hint and try again.';
            return;
        }
        mark(state.rounds[state.tab]);
        render();
    }));
    q('[data-sc-prev]').addEventListener('click', () => {
        if (state.tab === 0) { q('[data-sc-collection]').selectedIndex--; collection(); }
        else if (state.rounds[state.tab] > 0) { state.rounds[state.tab]--; render(); }
    });
    q('[data-sc-next]').addEventListener('click', () => {
        if (state.tab === 0 && q('[data-sc-collection]').selectedIndex < 5) { q('[data-sc-collection]').selectedIndex++; collection(); return; }
        if (state.tab > 0 && state.rounds[state.tab] < totals[state.tab]-1) { state.rounds[state.tab]++; render(); return; }
        if (state.done[state.tab].length === totals[state.tab] && state.tab < 3) { state.tab++; render(); return; }
        if (state.done[state.tab].length < totals[state.tab]) { status.textContent = 'Finish the remaining cards or exercises before completing this tab.'; return; }
        q('.sc-finish').scrollIntoView({block:'nearest',behavior:'smooth'});
    });
    q('[data-sc-reset]').addEventListener('click', () => {
        if (!confirm('Reset this tab only?')) return;
        state.done[state.tab] = [];
        state.rounds[state.tab] = 0;
        checkbox.checked = false;
        checkbox.dispatchEvent(new Event('change'));
        render();
    });
    render();
})();

// Activity 4 — classroom vocabulary workshop.
(() => {
    const root = document.getElementById('practice-4');
    if (!root?.classList.contains('vc-classroom')) return;
    const q = selector => root.querySelector(selector);
    const all = selector => [...root.querySelectorAll(selector)];
    const key = 'alphabet-classroom-v1';
    const fresh = () => ({group: 0, tab: 0, round: 0, done: {}});
    let state = fresh();
    try {
        state = JSON.parse(localStorage.getItem(key)) || fresh();
    } catch (error) {
        console.warn('Vocabulary progress unavailable.', error);
    }
    const checkbox = q('.mark-complete');
    const totals = [12, 12, 12, 12];
    let audio;
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(state));
        } catch (error) {
            console.warn('Vocabulary progress could not be saved.', error);
        }
    }
    function done(group = state.group, tab = state.tab) {
        const id = `${group}-${tab}`;
        return state.done[id] ||= [];
    }
    function groupComplete(group) {
        return totals.every((total, tab) => done(group, tab).length === total);
    }
    function panel() {
        return q(`[data-vc-panel="${state.group}-${state.tab}"]`);
    }
    function round() {
        return panel().querySelector(`[data-vc-round="${state.round}"]`);
    }
    function speak(text, slow = false) {
        if (!window.speechSynthesis) {
            q('.vc-count').textContent = 'Russian audio is unavailable in this browser.';
            return;
        }
        window.speechSynthesis.cancel();
        audio = new SpeechSynthesisUtterance(text);
        audio.lang = 'ru-RU';
        audio.rate = slow ? .68 : .86;
        const voices = speechSynthesis.getVoices().filter(voice => voice.lang.toLowerCase().startsWith('ru'));
        const voice = voices.find(voice => /irina|milena|female|svetlana/i.test(voice.name)) || voices[0];
        if (voice) audio.voice = voice;
        audio.onerror = event => {
            if (event.error !== 'interrupted' && event.error !== 'canceled') q('.vc-count').textContent = 'Audio could not play. Try again.';
        };
        speechSynthesis.speak(audio);
    }
    function update() {
        all('[data-vc-group]').forEach(button => {
            const group = Number(button.dataset.vcGroup);
            button.setAttribute('aria-pressed', String(group === state.group));
            button.querySelector('.vc-star').textContent = groupComplete(group) ? '★' : '☆';
        });
        all('[data-vc-tab]').forEach(button => {
            const tab = Number(button.dataset.vcTab);
            button.setAttribute('aria-pressed', String(tab === state.tab));
            button.textContent = ['Discover','Match','Listen','Apply'][tab] + (done(state.group, tab).length === 12 ? ' ★' : '');
        });
        q('.vc-title').textContent = q(`[data-vc-group="${state.group}"] strong`).textContent;
        q('.vc-count').textContent = `${done().length}/12 completed · ${state.tab === 0 ? 'Set' : 'Question'} ${state.round + 1} of ${state.tab === 0 ? 2 : 12}`;
        q('[data-vc-prev]').disabled = state.group === 0 && state.tab === 0 && state.round === 0;
        q('.vc-finish').hidden = !Array.from({length: 6}, (_, i) => i).every(groupComplete);
        save();
    }
    function render() {
        all('[data-vc-panel]').forEach(item => { item.hidden = item !== panel(); });
        panel().querySelectorAll('[data-vc-round]').forEach(item => { item.hidden = item !== round(); });
        panel().querySelectorAll('[data-vc-flip]').forEach(button => {
            button.setAttribute('aria-pressed', 'false');
            button.classList.toggle('is-done', done().includes(Number(button.dataset.vcFlip)));
        });
        if (state.tab !== 0) {
            const current = round();
            const complete = done().includes(state.round);
            current.querySelectorAll('[data-vc-choice]').forEach(button => {
                button.disabled = complete;
                button.classList.toggle('is-done', complete && button.dataset.vcChoice === current.dataset.answer);
            });
            current.querySelector('[data-vc-result]').hidden = !complete;
            current.querySelector('[data-vc-hintbox]').hidden = true;
            current.querySelector('.vc-feedback').textContent = complete ? 'Вот так! Listen and repeat, then click Next.' : '';
        }
        update();
    }
    all('[data-vc-group]').forEach(button => button.addEventListener('click', () => {
        state.group = Number(button.dataset.vcGroup);
        state.tab = 0;
        state.round = 0;
        render();
    }));
    all('[data-vc-tab]').forEach(button => button.addEventListener('click', () => {
        state.tab = Number(button.dataset.vcTab);
        state.round = 0;
        render();
    }));
    all('[data-vc-flip]').forEach(button => button.addEventListener('click', () => {
        const index = Number(button.dataset.vcFlip);
        button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
        speak(button.dataset.word);
        if (!done().includes(index)) done().push(index);
        button.classList.add('is-done');
        update();
    }));
    all('[data-vc-choice]').forEach(button => button.addEventListener('click', () => {
        if (button.dataset.vcChoice !== round().dataset.answer) {
            round().querySelector('.vc-feedback').textContent = 'Not quite. Try again or use Hint.';
            return;
        }
        if (!done().includes(state.round)) done().push(state.round);
        render();
    }));
    all('[data-vc-audio]').forEach(button => button.addEventListener('click', () => speak(button.dataset.vcAudio, button.hasAttribute('data-slow'))));
    all('[data-vc-hint]').forEach(button => button.addEventListener('click', () => {
        const hint = round().querySelector('[data-vc-hintbox]');
        hint.hidden = !hint.hidden;
    }));
    q('[data-vc-next]').addEventListener('click', () => {
        const last = state.tab === 0 ? 1 : 11;
        if (state.round < last) state.round++;
        else if (done().length < 12) {
            q('.vc-count').textContent = 'Complete the remaining items in this tab first.';
            return;
        } else if (state.tab < 3) {
            state.tab++;
            state.round = 0;
        } else if (state.group < 5) {
            state.group++;
            state.tab = 0;
            state.round = 0;
        }
        render();
    });
    q('[data-vc-prev]').addEventListener('click', () => {
        if (state.round > 0) state.round--;
        else if (state.tab > 0) {
            state.tab--;
            state.round = state.tab === 0 ? 1 : 11;
        } else if (state.group > 0) {
            state.group--;
            state.tab = 3;
            state.round = 11;
        }
        render();
    });
    q('[data-vc-reset]').addEventListener('click', () => {
        if (!confirm('Reset all six vocabulary collections?')) return;
        state = fresh();
        checkbox.checked = false;
        checkbox.dispatchEvent(new Event('change'));
        render();
    });
    render();
})();

// Activity 5 — independent reading and response assessment.
(() => {
    const root = document.getElementById('practice-5');
    if (!root) return;
    const q = selector => root.querySelector(selector);
    const all = selector => [...root.querySelectorAll(selector)];
    const key = 'alphabet-independent-reading-v2';
    const fresh = () => ({ index: 0, completed: {}, assisted: {} });
    let state = fresh();
    try {
        const saved = JSON.parse(localStorage.getItem(key) || 'null');
        if (saved && Number.isInteger(saved.index) && saved.index >= 0 && saved.index < 50 && saved.completed && saved.assisted) state = saved;
    } catch (error) {
        console.warn('Reading progress could not be loaded.', error);
    }
    const questions = all('[data-a5-question]');
    const checkbox = q('.mark-complete');
    if (!questions.every((_, i) => state.completed[i]) && checkbox.checked) {
        checkbox.checked = false;
        checkbox.dispatchEvent(new Event('change'));
    }
    let selected = null;
    let audio;
    const current = () => questions[state.index];
    const save = () => {
        try {
            localStorage.setItem(key, JSON.stringify(state));
        } catch (error) {
            console.warn('Reading progress could not be saved.', error);
        }
    };
    const ranges = [[0, 10], [10, 30], [30, 40], [40, 50]];
    const intros = [
        'Here are some new Russian words you should be able to pronounce. Read aloud and discover their meanings!',
        'Now let’s mix those new words with familiar words. Choose the correct meaning.',
        'Now let’s combine our new and familiar words into phrases, statements and questions.',
        'Use everything you have learned to understand and respond in Russian.'
    ];
    const idsFor = tab => Array.from({ length: ranges[tab][1] - ranges[tab][0] }, (_, i) => ranges[tab][0] + i);
    function update() {
        const tab = ranges.findIndex(([start, end]) => state.index >= start && state.index < end);
        const ids = idsFor(tab);
        const done = ids.filter(i => state.completed[i]);
        const assisted = done.filter(i => state.assisted[i]).length;
        q('.a5-stage-intro').textContent = intros[tab];
        q('.a5-status').textContent = tab === 0
            ? `New word ${state.index + 1} of 10 · ${done.length}/10 explored`
            : `Challenge ${state.index - ranges[tab][0] + 1} of ${ids.length} · ${done.length}/${ids.length} completed · ${done.length - assisted} without help · ${assisted} with help`;
        all('[data-a5-tab]').forEach((button, i) => {
            button.setAttribute('aria-pressed', String(i === tab));
            button.disabled = i > 0 && !idsFor(0).every(n => state.completed[n]);
            button.querySelector('span').textContent = idsFor(i).every(n => state.completed[n]) ? '★' : '☆';
        });
        q('[data-a5-prev]').disabled = state.index === 0;
        q('[data-a5-next]').disabled = (state.index >= 10 && !state.completed[state.index]) || state.index === 49;
        q('.a5-finish').hidden = !questions.every((_, i) => state.completed[i]);
        save();
    }
    function render() {
        selected = null;
        questions.forEach((question, i) => {
            question.hidden = i !== state.index;
        });
        const item = current();
        // Keep the shared navigation beside the current answer-check button.
        item.querySelector(".a5-controls").appendChild(q(".a5-nav"));
        const complete = Boolean(state.completed[state.index]);
        item.querySelectorAll('[data-a5-choice]').forEach(button => {
            button.disabled = complete;
            button.setAttribute('aria-pressed', 'false');
            button.classList.toggle('is-correct', complete && button.dataset.a5Choice === item.dataset.answer);
        });
        item.querySelector('[data-a5-check]').disabled = true;
        if (item.querySelector('.a5-help')) {
            item.querySelector('.a5-help').hidden = true;
            item.querySelector('[data-a5-help]').setAttribute('aria-expanded', 'false');
        }
        item.querySelectorAll('[data-a5-detail]').forEach(detail => { detail.hidden = true; });
        item.querySelector('.a5-feedback').textContent = complete && state.index >= 10 ? 'Вот так! Correct.' : '';
        item.querySelector('.a5-result').hidden = !complete || state.index < 10;
        update();
    }
    function markAssisted() {
        if (state.index >= 10 && !state.completed[state.index]) {
            state.assisted[state.index] = true;
            save();
        }
    }
    all('[data-a5-choice]').forEach(button => button.addEventListener('click', () => {
        selected = button.dataset.a5Choice;
        current().querySelectorAll('[data-a5-choice]').forEach(choice => choice.setAttribute('aria-pressed', String(choice === button)));
        current().querySelector('[data-a5-check]').disabled = false;
        current().querySelector('.a5-feedback').textContent = '';
    }));
    all('[data-a5-check]').forEach(button => button.addEventListener('click', () => {
        if (selected === null) return;
        if (selected !== current().dataset.answer) {
            current().querySelector('.a5-feedback').textContent = 'Not quite. Read again and try another answer.';
            return;
        }
        state.completed[state.index] = true;
        render();
    }));
    all('[data-a5-help]').forEach(button => button.addEventListener('click', () => {
        const panel = current().querySelector('.a5-help');
        panel.hidden = !panel.hidden;
        button.setAttribute('aria-expanded', String(!panel.hidden));
    }));
    all('[data-a5-level]').forEach(button => button.addEventListener('click', () => {
        markAssisted();
        current().querySelectorAll('[data-a5-detail]').forEach(detail => {
            detail.hidden = detail.dataset.a5Detail !== button.dataset.a5Level;
        });
    }));
    all('[data-a5-audio]').forEach(button => button.addEventListener('click', () => {
        if (!window.speechSynthesis) {
            current().querySelector('.a5-feedback').textContent = 'Russian audio is unavailable in this browser.';
            return;
        }
        markAssisted();
        speechSynthesis.cancel();
        audio = new SpeechSynthesisUtterance(current().dataset.audio);
        audio.lang = 'ru-RU';
        audio.rate = button.dataset.a5Audio === 'slow' ? .68 : .86;
        const voices = speechSynthesis.getVoices().filter(voice => voice.lang.toLowerCase().startsWith('ru'));
        const voice = voices.find(voice => /irina|milena|female|svetlana/i.test(voice.name)) || voices[0];
        if (voice) audio.voice = voice;
        audio.onerror = event => {
            if (!['interrupted', 'canceled'].includes(event.error)) current().querySelector('.a5-feedback').textContent = 'Audio could not play. Try again.';
        };
        speechSynthesis.speak(audio);
    }));
    all('[data-a5-tab]').forEach(button => button.addEventListener('click', () => {
        const tab = Number(button.dataset.a5Tab);
        const start = ranges[tab][0];
        const unfinished = idsFor(tab).find(i => !state.completed[i]);
        state.index = unfinished ?? start;
        render();
    }));
    q('[data-a5-prev]').addEventListener('click', () => {
        if (state.index > 0) state.index--;
        render();
    });
    q('[data-a5-next]').addEventListener('click', () => {
        if (state.index < 10) state.completed[state.index] = true;
        if (state.completed[state.index] && state.index < 49) state.index++;
        render();
    });
    q('[data-a5-reset]').addEventListener('click', () => {
        if (!confirm('Reset all four reading challenges?')) return;
        state = fresh();
        checkbox.checked = false;
        checkbox.dispatchEvent(new Event('change'));
        render();
    });
    render();
})();
