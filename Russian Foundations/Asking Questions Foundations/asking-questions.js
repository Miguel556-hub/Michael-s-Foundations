// ============================================================
// ASKING QUESTIONS FOUNDATION — REUSABLE LEARNING SHELL
// Navigation and completion tracking only; no lesson content.
// ============================================================

const foundationSections = [...document.querySelectorAll(".learning-stage")];
const foundationTabs = [...document.querySelectorAll(".stage-tab")];
const foundationRailSections = [...document.querySelectorAll(".journey-rail__section[data-stage]")];
const foundationProgressKey = "michaels-foundations-asking-questions-progress-v1";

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
        learn: { complete: 0, total: document.querySelectorAll('[data-progress-item="learn"]').length, id: "lesson-progress-count" },
        build: { complete: 0, total: document.querySelectorAll('[data-progress-item="build"]').length, id: "exercise-progress-count" },
        practice: { complete: 0, total: 6, id: "practice-progress-count" },
        use: { complete: 0, total: 4, id: "use-progress-count" }
    };

    document.querySelectorAll("[data-progress-item]").forEach((section) => {
        const phase = section.dataset.progressItem;
        const checkbox = section.querySelector(".mark-complete");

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

// Phase gateways preserve the existing content and completion state.
function setPhaseGateway(stage, open) {
    const panel = document.getElementById(`${stage}-content`);
    const toggle = document.querySelector(`#${stage}-phase .phase-gateway-toggle`);
    if (!panel || !toggle) {
        return;
    }
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Close Phase" : "Enter Phase";
    if (open) {
        setFoundationActiveStage(stage);
    }
}

document.querySelectorAll(".phase-gateway-toggle").forEach((toggle) => {
    toggle.addEventListener("click", () => {
        const stage = toggle.closest(".learning-stage").dataset.stage;
        setPhaseGateway(stage, toggle.getAttribute("aria-expanded") !== "true");
    });
});

document.querySelectorAll(".phase-gateway-close").forEach((button) => {
    button.addEventListener("click", () => {
        const stage = button.dataset.closePhase;
        setPhaseGateway(stage, false);
        const gateway = document.querySelector(`#${stage}-phase .phase-gateway-toggle`);
        gateway.focus({ preventScroll: true });
        gateway.closest(".phase-gateway").scrollIntoView({ behavior: "smooth", block: "center" });
    });
});

function openPhaseForTarget(target) {
    const stage = target?.closest(".learning-stage")?.dataset.stage;
    if (stage) {
        setPhaseGateway(stage, true);
    }
}

document.querySelectorAll('.journey-rail a[href^="#"]').forEach((link) => {
    link.addEventListener("click", () => {
        openPhaseForTarget(document.getElementById(link.hash.slice(1)));
    });
});

function openLinkedPhase() {
    if (location.hash) {
        const target = document.getElementById(location.hash.slice(1));
        openPhaseForTarget(target);
        target?.scrollIntoView();
    }
}
window.addEventListener("hashchange", openLinkedPhase);
openLinkedPhase();

foundationTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
        const stage = tab.dataset.stage;
        setPhaseGateway(stage, true);
        document.getElementById(`${stage}-phase`)?.scrollIntoView({ behavior: "smooth" });
        setFoundationActiveStage(stage);
    });
});

const savedFoundationProgress = readFoundationProgress();
// Activity 2 is now Exploring Verbs, not the retired picture sorter.
if (!savedFoundationProgress["exploring-verbs-migration-v1"]) {
    delete savedFoundationProgress["exercise-2"];
    savedFoundationProgress["exploring-verbs-migration-v1"] = true;
    saveFoundationProgress(savedFoundationProgress);
}
// The original sorter is retired. Preserve completion saved for Building Conversations.
if (!savedFoundationProgress["build-dialogue-migration-v1"]) {
    delete savedFoundationProgress["exercise-1"];
    savedFoundationProgress["build-dialogue-migration-v1"] = true;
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
    // Replace these six objects with Asking Questions content later.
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
        support: "Asking Questions listening content will be added here.",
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
            purpose: "This time, listen for question words and important details."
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
// ASKING QUESTIONS — LESSON 1
// All activity buttons and reveal panels are authored in HTML.
// Browser speech synthesis provides normal and slower playback.
// Recognition checks the words, never the question melody.
// ============================================================
(() => {
    const lesson = document.getElementById("lesson-1");
    const lesson2 = document.getElementById("lesson-2");
    const buildConversation = document.getElementById("exercise-1");
    const exploringVerbs = document.getElementById("exercise-2");
    const newLessons = Array.from(document.querySelectorAll(".aq-new-lesson"));
    const finalPlaceReview = document.getElementById("aq-final-place-review");
    const audioSections = [lesson, lesson2, ...newLessons, finalPlaceReview, buildConversation, exploringVerbs].filter(Boolean);

    if (!lesson?.classList.contains("aq-lesson")) {
        return;
    }

    const synth = window.speechSynthesis;
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    let activeSpeech = null;
    let activeRecognition = null;

    function report(element, message = "", state = "") {
        if (!element) {
            return;
        }

        element.textContent = message;

        if (state) {
            element.dataset.state = state;
        } else {
            delete element.dataset.state;
        }
    }

    function getStatus(button) {
        return button.closest(
            ".aq-vocab-popup, .aq-dialogue-turn, .aq-phrase-tile, .aq-question-prompt, .aq-quiz-transcript, .aq-who-row, .aq-l2-sort-item, .aq-l2-object-card, .aq-new-discovery, .aq-time-panel, .aq-count-panel, .aq-place-compare, .aq-place-review"
        )?.querySelector(":scope > .aq-audio-status");
    }

    function clearSpeakingUI(session) {
        session.button.classList.remove("is-playing");
        session.button.removeAttribute("aria-busy");
    }

    function stopSpeech(message = "") {
        const session = activeSpeech;
        activeSpeech = null;

        if (session) {
            clearSpeakingUI(session);
            report(session.status, message);
            synth?.cancel();
        }
    }

    function clearRecordingUI(session) {
        session.button.classList.remove("is-recording");
        session.button.textContent = session.originalText;

        if (session.originalLabel) {
            session.button.setAttribute("aria-label", session.originalLabel);
        } else {
            session.button.removeAttribute("aria-label");
        }
    }

    function stopRecognition(message = "") {
        const session = activeRecognition;
        activeRecognition = null;

        if (session) {
            clearRecordingUI(session);

            if (message) {
                report(session.status, message);
            }

            try {
                session.recognition.abort();
            } catch (error) {
                // Recognition may already have ended.
            }
        }
    }

    function getRussianVoice() {
        if (!synth) {
            return { voice: null, unavailable: true };
        }

        const voices = synth.getVoices();
        const russian = voices.filter((voice) =>
            voice.lang?.toLowerCase().startsWith("ru")
        );

        // Prefer known female Russian voices when available.
        const preferred = russian.find((voice) =>
            /irina|anna|milena|tatyana|tatiana|ekaterina|svetlana|female|женск/i.test(voice.name)
        );

        return {
            voice: preferred || russian[0] || null,
            // If the browser lists other voices but no Russian voice,
            // do not silently substitute English pronunciation.
            unavailable: voices.length > 0 && russian.length === 0
        };
    }

    function speak(text, button, status, options = {}) {
        stopRecognition("Microphone stopped.");
        stopSpeech();

        if (!synth || typeof window.SpeechSynthesisUtterance !== "function") {
            report(status, "Russian audio is not available in this browser.", "retry");
            options.onFailure?.();
            return;
        }

        const { voice, unavailable } = getRussianVoice();

        if (unavailable) {
            report(status,
                "No Russian voice was found. Enable a Russian voice on your device to hear this example.",
                "retry"
            );
            options.onFailure?.();
            return;
        }

        const utterance = new window.SpeechSynthesisUtterance(text);
        utterance.lang = "ru-RU";
        utterance.rate = options.slow ? 0.68 : 0.92;

        if (voice) {
            utterance.voice = voice;
        }

        const session = { utterance, button, status };
        activeSpeech = session;

        button.classList.add("is-playing");
        button.setAttribute("aria-busy", "true");
        report(status, "Preparing Russian audio…");

        utterance.onstart = () => {
            if (activeSpeech === session) {
                report(status, options.playingMessage || "Listening…");
            }
        };

        utterance.onend = () => {
            if (activeSpeech !== session) {
                return;
            }

            activeSpeech = null;
            clearSpeakingUI(session);
            report(status, options.doneMessage || "Ready to listen again.");
            options.onSuccess?.();
        };

        utterance.onerror = (event) => {
            if (activeSpeech !== session) {
                return;
            }

            activeSpeech = null;
            clearSpeakingUI(session);

            const message = event.error === "interrupted" || event.error === "canceled"
                ? "Playback stopped. Select Listen to try again."
                : "Russian audio could not play. Check your browser's available Russian voices and try again.";

            report(status, message, "retry");
            options.onFailure?.();
        };

        try {
            // Cancel any prior synthesis from another activity before playing.
            synth.cancel();
            synth.speak(utterance);
        } catch (error) {
            if (activeSpeech === session) {
                activeSpeech = null;
                clearSpeakingUI(session);
                report(status, "Russian audio could not play. Try again.", "retry");
                options.onFailure?.();
            }
        }
    }

    function normalizeSpeech(text) {
        return text
            .toLocaleLowerCase("ru-RU")
            .replace(/ё/g, "е")
            .replace(/[^\p{L}\p{N}\s]/gu, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function startSpeechCheck(button) {
        const status = getStatus(button);
        const target = button.dataset.aqSay;

        if (activeRecognition?.button === button) {
            stopRecognition("Microphone stopped. Try again when you're ready.");
            return;
        }

        stopSpeech();
        stopRecognition("Microphone stopped.");

        if (!Recognition) {
            report(status,
                "Speech recognition is unavailable in this browser. Say the phrase aloud and compare it with Listen.",
                "retry"
            );
            return;
        }

        let recognition;

        try {
            recognition = new Recognition();
        } catch (error) {
            report(status,
                "The microphone could not start. You can still repeat the phrase aloud.",
                "retry"
            );
            return;
        }

        recognition.lang = "ru-RU";
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.maxAlternatives = 3;

        const session = {
            recognition,
            button,
            status,
            originalText: button.textContent,
            originalLabel: button.getAttribute("aria-label"),
            receivedResult: false,
            receivedError: false
        };

        activeRecognition = session;
        button.classList.add("is-recording");
        button.textContent = "■ Stop";
        button.setAttribute("aria-label", "Stop speaking practice");
        report(status, "Starting microphone…");

        recognition.onstart = () => {
            if (activeRecognition === session) {
                report(status, "Speak the Russian phrase now.");
            }
        };

        recognition.onresult = (event) => {
            if (activeRecognition !== session) {
                return;
            }

            session.receivedResult = true;

            const alternatives = Array.from(event.results[event.resultIndex] || []);
            const heard = alternatives[0]?.transcript || "";
            const matched = alternatives.some((alternative) =>
                normalizeSpeech(alternative.transcript) === normalizeSpeech(target)
            );

            if (matched) {
                report(status,
                    "Words recognized correctly! Compare your intonation with Listen.",
                    "good"
                );
            } else if (heard) {
                report(status,
                    `Heard: “${heard}”. Listen again and try the phrase once more.`,
                    "retry"
                );
            } else {
                report(status, "No words were recognized. Listen and try again.", "retry");
            }
        };

        recognition.onerror = (event) => {
            if (activeRecognition !== session) {
                return;
            }

            session.receivedError = true;

            if (event.error === "not-allowed" || event.error === "service-not-allowed") {
                report(status,
                    "The microphone was not permitted. Allow access in your browser, or practice aloud without checking.",
                    "retry"
                );
            } else if (event.error === "no-speech") {
                report(status, "No speech was detected. Try again when you're ready.", "retry");
            } else {
                report(status,
                    "The browser could not check your speech. Repeat aloud and compare with Listen.",
                    "retry"
                );
            }
        };

        recognition.onend = () => {
            if (activeRecognition !== session) {
                return;
            }

            activeRecognition = null;
            clearRecordingUI(session);

            if (!session.receivedResult && !session.receivedError) {
                report(status, "No words were recognized. Try again.", "retry");
            }
        };

        try {
            recognition.start();
        } catch (error) {
            activeRecognition = null;
            clearRecordingUI(session);
            report(status, "The microphone could not start. Try again or practice aloud.", "retry");
        }
    }

    audioSections.forEach((audioSection) => {
        // Standard phrase audio and Say It controls. No new interactive
        // buttons are created by JavaScript.
        audioSection.querySelectorAll("[data-aq-listen]").forEach((button) => {
            button.addEventListener("click", () => {
                speak(button.dataset.aqListen, button, getStatus(button), {
                    slow: button.dataset.aqSlow === "true"
                });
            });
        });

        audioSection.querySelectorAll("[data-aq-say]").forEach((button) => {
            button.addEventListener("click", () => startSpeechCheck(button));
        });

        // Play both turns of each complete, natural yes/no conversation.
        audioSection.querySelectorAll("[data-aq-exchange-question]").forEach((button) => {
            button.addEventListener("click", () => {
                const status = button.closest(".aq-exchange-controls")
                    .querySelector(".aq-exchange-status");

                speak(button.dataset.aqExchangeQuestion, button, status, {
                    playingMessage: "Person A — asking the question…",
                    onSuccess: () => {
                        speak(button.dataset.aqExchangeAnswer, button, status, {
                            playingMessage: "Person B — answering…",
                            doneMessage: "Conversation complete. Listen again or say the answer."
                        });
                    }
                });
            });
        });

    });

    // Inline vocabulary link.
    const vocabWord = lesson.querySelector('[aria-controls="aq-l1-vocab-friend"]');
    const vocabPopup = document.getElementById(vocabWord.getAttribute("aria-controls"));
    const vocabClose = vocabPopup.querySelector("[data-aq-vocab-close]");

    function setVocabPopup(open, restoreFocus = false) {
        vocabPopup.hidden = !open;
        vocabWord.setAttribute("aria-expanded", String(open));

        if (!open && activeSpeech?.button.closest(".aq-vocab-popup") === vocabPopup) {
            stopSpeech();
        }

        if (restoreFocus) {
            vocabWord.focus();
        }
    }

    vocabWord.addEventListener("click", () => setVocabPopup(vocabPopup.hidden));
    vocabClose.addEventListener("click", () => setVocabPopup(false, true));
    vocabPopup.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            setVocabPopup(false, true);
        }
    });

    // Expand the Conversation — inline vocabulary and optional grammar window.
    const exactlyWord = lesson.querySelector(".aq-who-exactly");
    const exactlyPopup = document.getElementById("aq-who-exactly-popup");

    function setExactlyPopup(open, restoreFocus = false) {
        exactlyPopup.hidden = !open;
        exactlyWord.setAttribute("aria-expanded", String(open));

        if (restoreFocus) {
            exactlyWord.focus();
        }
    }

    exactlyWord.addEventListener("click", () => {
        setExactlyPopup(exactlyPopup.hidden);
    });

    exactlyPopup.querySelector("[data-aq-exactly-close]").addEventListener("click", () => {
        setExactlyPopup(false, true);
    });

    [exactlyWord, exactlyPopup].forEach((element) => {
        element.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && !exactlyPopup.hidden) {
                setExactlyPopup(false, true);
            }
        });
    });

    // "Кто ещё?" — a natural follow-up asking about another person.
    const elseWord = lesson.querySelector(".aq-who-else");
    const elsePopup = document.getElementById("aq-who-else-popup");

    function setElsePopup(open, restoreFocus = false) {
        elsePopup.hidden = !open;
        elseWord.setAttribute("aria-expanded", String(open));

        if (restoreFocus) {
            elseWord.focus();
        }
    }

    elseWord.addEventListener("click", () => {
        setElsePopup(elsePopup.hidden);
    });

    elsePopup.querySelector("[data-aq-else-close]").addEventListener("click", () => {
        setElsePopup(false, true);
    });

    [elseWord, elsePopup].forEach((element) => {
        element.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && !elsePopup.hidden) {
                setElsePopup(false, true);
            }
        });
    });

    const whoDialog = document.getElementById("aq-who-grammar-dialog");
    const whoModeButtons = whoDialog.querySelectorAll("[data-aq-who-mode]");
    const whoVersions = whoDialog.querySelectorAll("[data-aq-who-version]");
    const whoParts = whoDialog.querySelectorAll("[data-aq-who-part]");
    const whoDetails = whoDialog.querySelectorAll("[data-aq-who-detail]");
    const whoSummary = whoDialog.querySelector(".aq-who-discovery-toggle");
    const whoLinks = lesson.querySelectorAll("[data-aq-who-open]");

    function showWhoPart(part) {
        whoParts.forEach((button) => {
            button.setAttribute("aria-pressed", String(button.dataset.aqWhoPart === part));
        });

        whoDetails.forEach((panel) => {
            panel.hidden = panel.dataset.aqWhoDetail !== part;
        });
    }

    function setWhoMode(mode) {
        whoModeButtons.forEach((button) => {
            button.setAttribute("aria-pressed", String(button.dataset.aqWhoMode === mode));
        });

        whoVersions.forEach((panel) => {
            panel.hidden = panel.dataset.aqWhoVersion !== mode;
        });

        showWhoPart("kogo");
    }

    whoModeButtons.forEach((button) => {
        button.addEventListener("click", () => setWhoMode(button.dataset.aqWhoMode));
    });

    whoParts.forEach((button) => {
        button.addEventListener("click", () => showWhoPart(button.dataset.aqWhoPart));
    });

    function syncWhoDisclosure() {
        whoLinks.forEach((button) => {
            button.setAttribute("aria-expanded", String(whoDialog.open));
        });
    }

    whoDialog.addEventListener("toggle", syncWhoDisclosure);

    whoLinks.forEach((button) => {
        button.addEventListener("click", () => {
            stopSpeech();
            stopRecognition("Microphone stopped.");
            setWhoMode(button.dataset.aqWhoOpen);
            whoDialog.open = true;
            syncWhoDisclosure();
            whoSummary.focus({ preventScroll: true });
            whoSummary.scrollIntoView({ block: "start", behavior: "smooth" });
        });
    });

    whoDialog.querySelectorAll("[data-aq-who-close]").forEach((button) => {
        button.addEventListener("click", () => {
            whoDialog.open = false;
            syncWhoDisclosure();
            whoSummary.focus();
        });
    });

    // Lesson 1 — the same reusable present-tense study guide for иметь в виду.
    const meanPanel = document.getElementById("aq-l1-mean-vocab");

    if (meanPanel) {
        const meanLinks = lesson.querySelectorAll("[data-aq-mean-open]");
        const meanTitle = document.getElementById("aq-l1-mean-vocab-title");
        let meanTrigger = null;

        function setMeanPanel(open) {
            if (!open && activeSpeech?.button.closest(".aq-vocab-popup") === meanPanel) {
                stopSpeech();
            }

            meanPanel.hidden = !open;
            meanLinks.forEach((link) => {
                link.setAttribute("aria-expanded", String(open));
            });

            if (open) {
                meanTitle.focus({ preventScroll: true });
                meanPanel.scrollIntoView({ block: "start", behavior: "smooth" });
            } else {
                meanTrigger?.focus();
                meanTrigger = null;
            }
        }

        meanLinks.forEach((link) => {
            link.addEventListener("click", () => {
                if (!meanPanel.hidden && meanTrigger === link) {
                    setMeanPanel(false);
                    return;
                }

                meanTrigger = link;
                setMeanPanel(true);
            });
        });

        meanPanel.querySelector("[data-aq-mean-close]").addEventListener("click", () => {
            setMeanPanel(false);
        });

        meanPanel.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                setMeanPanel(false);
            }
        });
    }

    // Follow-up question challenge — randomized situations, not audio scoring.
    const quizItems = Array.from(lesson.querySelectorAll("[data-aq-quiz-item]"));
    const quizProgress = document.getElementById("aq-l1-quiz-progress");
    const dots = Array.from(lesson.querySelectorAll(".aq-quiz-dot"));
    const finish = document.getElementById("aq-l1-quiz-finish");
    const result = document.getElementById("aq-l1-quiz-result");
    const reset = document.getElementById("aq-l1-quiz-reset");

    let rounds = [];
    let currentIndex = 0;
    let firstTryCorrect = 0;

    function shuffled(array) {
        const copy = [...array];

        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }

        return copy;
    }

    function updateQuizProgress() {
        quizProgress.textContent = currentIndex < rounds.length
            ? `Item ${currentIndex + 1} of ${rounds.length}`
            : `${rounds.length} of ${rounds.length} reviewed`;

        dots.forEach((dot, index) => {
            dot.classList.toggle("is-current", currentIndex === index);
            dot.classList.toggle("is-complete", Boolean(rounds[index]?.reviewed));
        });
    }

    function currentRound() {
        return rounds[currentIndex];
    }

    function getRound(button) {
        const round = currentRound();
        return round?.item === button.closest("[data-aq-quiz-item]") ? round : null;
    }

    function showCurrent(focus = false) {
        quizItems.forEach((item) => {
            item.hidden = true;
        });

        const round = currentRound();

        if (!round) {
            finish.hidden = false;
            result.textContent =
                `${firstTryCorrect} of ${rounds.length} correct on the first try. All three situations reviewed.`;

            if (focus) {
                reset.focus();
            }
        } else {
            finish.hidden = true;
            round.item.hidden = false;
            round.item.querySelectorAll("[data-aq-situation]").forEach((prompt) => {
                prompt.hidden = prompt.dataset.aqSituation !== round.kind;
            });

            if (focus) {
                round.item.querySelector("[data-aq-quiz-choice]").focus();
            }
        }

        updateQuizProgress();
    }

    function resetQuiz(focus = false) {
        stopSpeech();
        stopRecognition("Microphone stopped.");

        // Both answer variants can appear; each item takes one context per run.
        const types = shuffled([
            "a",
            "b",
            Math.random() < 0.5 ? "a" : "b"
        ]);

        rounds = shuffled(quizItems).map((item, index) => ({
            item,
            kind: types[index],
            attempts: 0,
            reviewed: false
        }));

        currentIndex = 0;
        firstTryCorrect = 0;

        quizItems.forEach((item) => {
            item.querySelectorAll("[data-aq-transcript]").forEach((panel) => {
                panel.hidden = true;
            });

            item.querySelectorAll("[data-aq-quiz-choice]").forEach((button) => {
                button.disabled = false;
                button.classList.remove("is-correct");
            });
            item.querySelectorAll("[data-aq-situation]").forEach((prompt) => {
                prompt.hidden = true;
            });

            item.querySelector("[data-aq-quiz-reveal]").hidden = false;
            item.querySelector("[data-aq-quiz-next]").hidden = true;
            item.querySelector("[data-aq-quiz-next]").textContent = "Next Item →";

            item.querySelectorAll(
                ".aq-quiz-feedback, .aq-quiz-audio-status, .aq-audio-status"
            ).forEach((status) => report(status));
        });

        result.textContent = "";
        showCurrent(focus);
    }

    function revealRound(round, correctChoice) {
        if (round !== currentRound() || round.reviewed) {
            return;
        }

        stopSpeech();
        stopRecognition("Microphone stopped.");
        round.reviewed = true;

        if (correctChoice && round.attempts === 1) {
            firstTryCorrect += 1;
        }

        const item = round.item;
        const feedback = item.querySelector(".aq-quiz-feedback");

        if (correctChoice) {
            report(feedback, "Correct! That question fits the situation. Listen and repeat.", "good");
        } else {
            report(feedback, "Here is the question that fits this situation. Read the explanation, then listen and repeat.");
        }

        item.querySelectorAll("[data-aq-quiz-choice]").forEach((button) => {
            button.disabled = true;
            button.classList.toggle("is-correct", button.dataset.aqQuizChoice === round.kind);
        });

        item.querySelector(`[data-aq-transcript="${round.kind}"]`).hidden = false;
        item.querySelector("[data-aq-quiz-reveal]").hidden = true;

        const next = item.querySelector("[data-aq-quiz-next]");
        next.hidden = false;
        next.textContent = currentIndex === rounds.length - 1
            ? "Finish Challenge →"
            : "Next Item →";

        updateQuizProgress();
        // The feedback is announced; move keyboard focus to the revealed
        // Listen button so the learner can listen and repeat the chosen sentence.
        item.querySelector(`[data-aq-transcript="${round.kind}"] [data-aq-listen]`)?.focus();
    }

    lesson.querySelectorAll("[data-aq-quiz-choice]").forEach((button) => {
        button.addEventListener("click", () => {
            const round = getRound(button);

            if (!round || round.reviewed) {
                return;
            }

            round.attempts += 1;

            if (button.dataset.aqQuizChoice === round.kind) {
                revealRound(round, true);
            } else {
                report(round.item.querySelector(".aq-quiz-feedback"),
                    "Not quite. Reread the situation and choose the question that asks for the specific information you need.",
                    "retry"
                );
            }
        });
    });

    lesson.querySelectorAll("[data-aq-quiz-reveal]").forEach((button) => {
        button.addEventListener("click", () => {
            const round = getRound(button);

            if (round) {
                revealRound(round, false);
            }
        });
    });

    lesson.querySelectorAll("[data-aq-quiz-next]").forEach((button) => {
        button.addEventListener("click", () => {
            const round = getRound(button);

            if (!round?.reviewed) {
                return;
            }

            stopSpeech();
            stopRecognition("Microphone stopped.");
            currentIndex += 1;
            showCurrent(true);
        });
    });

    reset.addEventListener("click", () => resetQuiz(true));
    resetQuiz();

    // LESSON 2 — ЧТО? (What?)
    // Object discovery and natural dialogue. The sorter now lives in BUILD.
    // All controls and content remain in the HTML; only state changes here.
    if (lesson2) {
        const objectQuestions = lesson2.querySelectorAll("[data-aq-l2-object]");

        const objectAnswers = {
            book: "Это книга.",
            phone: "Это телефон."
        };

        objectQuestions.forEach((button) => {
            button.addEventListener("click", () => {
                const panel = document.getElementById(button.getAttribute("aria-controls"));
                const status = getStatus(button);
                const caption = button.querySelector(".aq-l2-object-caption");
                const answer = objectAnswers[button.dataset.aqL2Object];

                panel.hidden = false;
                button.setAttribute("aria-expanded", "true");
                caption.textContent = "Hear again";
                speak("Что это?", button, status, {
                    playingMessage: "Person A — asking the question…",
                    onSuccess: () => {
                        speak(answer, button, status, {
                            playingMessage: "Person B — answering…",
                            doneMessage: "Now try saying the answer aloud."
                        });
                    }
                });
            });
        });

        lesson2.querySelector("[data-aq-l2-object-reset]").addEventListener("click", () => {
            stopSpeech();
            stopRecognition("Microphone stopped.");

            objectQuestions.forEach((button) => {
                document.getElementById(button.getAttribute("aria-controls")).hidden = true;
                button.setAttribute("aria-expanded", "false");
                button.querySelector(".aq-l2-object-caption").textContent = "Tap to discover";
                report(getStatus(button));
            });

            lesson2.querySelectorAll(".aq-l2-object-answer .aq-audio-status").forEach((status) => report(status));
        });

        // Click either verb to reveal its full present-tense conjugation.
        const vocabularyLinks = lesson2.querySelectorAll("[data-aq-l2-vocab]");

        function setLesson2Vocab(id, open, restoreFocus = false) {
            const panel = document.getElementById(id);
            const link = lesson2.querySelector('[data-aq-l2-vocab="' + id + '"]');

            // Only one full-width conjugation window opens at a time.
            vocabularyLinks.forEach((other) => {
                const otherPanel = document.getElementById(other.dataset.aqL2Vocab);
                const show = otherPanel === panel && open;

                if (!show && !otherPanel.hidden) {
                    if (activeSpeech?.button.closest(".aq-vocab-popup") === otherPanel) {
                        stopSpeech();
                    }
                }

                otherPanel.hidden = !show;
                other.setAttribute("aria-expanded", String(show));
            });

            if (restoreFocus) {
                link.focus();
            }
        }

        vocabularyLinks.forEach((button) => {
            button.addEventListener("click", () => {
                const id = button.dataset.aqL2Vocab;
                setLesson2Vocab(id, document.getElementById(id).hidden);
            });
        });

        lesson2.querySelectorAll("[data-aq-l2-vocab-close]").forEach((button) => {
            button.addEventListener("click", () => setLesson2Vocab(button.dataset.aqL2VocabClose, false, true));
        });

        lesson2.querySelectorAll(".aq-vocab-popup").forEach((panel) => {
            panel.addEventListener("keydown", (event) => {
                if (event.key === "Escape") {
                    setLesson2Vocab(panel.id, false, true);
                }
            });
        });

    }

    // LESSONS 3–9 — static HTML discoveries and full-width reference guides.
    // The audio engine and microphone checks above also bind to these lessons.
    newLessons.forEach((newLesson) => {
        const guideLinks = Array.from(newLesson.querySelectorAll("[data-aq-guide-open]"));
        const guides = Array.from(newLesson.querySelectorAll(".aq-conjugation-panel, .aq-new-grammar"));
        let lastGuideLink = null;

        function setGuide(target, open, focus = false) {
            guides.forEach((panel) => {
                const show = panel === target && open;
                if (!show && !panel.hidden && activeSpeech?.button.closest(".aq-vocab-popup") === panel) {
                    stopSpeech();
                }
                panel.hidden = !show;
            });

            guideLinks.forEach((link) => {
                link.setAttribute("aria-expanded", String(open && link.dataset.aqGuideOpen === target.id));
            });

            if (open && focus) {
                target.scrollIntoView({ block: "start", behavior: "smooth" });
                target.querySelector("h4")?.focus({ preventScroll: true });
            } else if (focus) {
                lastGuideLink?.focus();
            }
        }

        guideLinks.forEach((link) => {
            link.addEventListener("click", () => {
                const target = document.getElementById(link.dataset.aqGuideOpen);
                if (!target) {
                    return;
                }
                lastGuideLink = link;
                setGuide(target, target.hidden, true);
            });
        });

        newLesson.querySelectorAll("[data-aq-guide-close]").forEach((button) => {
            button.addEventListener("click", () => {
                const target = document.getElementById(button.dataset.aqGuideClose);
                if (target) {
                    setGuide(target, false, true);
                }
            });
        });

        guides.forEach((guide) => {
            guide.addEventListener("keydown", (event) => {
                if (event.key === "Escape") {
                    setGuide(guide, false, true);
                }
            });
        });

        // The choices, Russian questions and model replies already exist in
        // HTML. Selecting a cue reveals its appropriate conversation.
        newLesson.querySelectorAll("[data-aq-new-activity]").forEach((activity) => {
            const choices = Array.from(activity.querySelectorAll("[data-aq-new-reveal]"));
            const results = Array.from(activity.querySelectorAll(".aq-discovery-result"));
            const status = activity.querySelector(":scope > .aq-audio-status");

            function resetDiscovery() {
                if (activeSpeech?.button.closest("[data-aq-new-activity]") === activity) {
                    stopSpeech();
                }
                if (activeRecognition?.button.closest("[data-aq-new-activity]") === activity) {
                    stopRecognition("Microphone stopped.");
                }
                choices.forEach((choice) => {
                    choice.setAttribute("aria-expanded", "false");
                    choice.classList.remove("is-selected");
                });
                results.forEach((result) => {
                    result.hidden = true;
                    report(result.querySelector(":scope > .aq-audio-status"));
                    report(result.querySelector(".aq-exchange-status"));
                });
                report(status);
            }

            choices.forEach((choice) => {
                choice.addEventListener("click", () => {
                    resetDiscovery();
                    const result = document.getElementById(choice.dataset.aqNewReveal);
                    result.hidden = false;
                    choice.setAttribute("aria-expanded", "true");
                    choice.classList.add("is-selected");
                    const exchangeStatus = result.querySelector(".aq-exchange-status");
                    speak(choice.dataset.aqModelQuestion, choice, exchangeStatus, {
                        playingMessage: "Person A — asking the question…",
                        onSuccess: () => {
                            speak(choice.dataset.aqModelAnswer, choice, exchangeStatus, {
                                playingMessage: "Person B — answering…",
                                doneMessage: "Now try saying both turns aloud."
                            });
                        }
                    });
                });
            });

            activity.querySelector("[data-aq-new-reset]").addEventListener("click", resetDiscovery);
        });
    });

    // BUILD — nine interleaved conversation stations. All controls are authored in HTML.
    if (buildConversation) {
        const storageKey = "michaels-foundations-aq-build-conversations-v1";
        const tiles = Array.from(buildConversation.querySelectorAll("[data-aq-build-station]"));
        const panels = Array.from(buildConversation.querySelectorAll("[data-aq-build-panel]"));
        const dialog = document.getElementById("aq-build-verb-dialog");
        const guides = Array.from(dialog.querySelectorAll(".aq-conjugation-panel"));
        const total = buildConversation.querySelector("[data-aq-build-total]");
        let saved = {};
        try {
            saved = JSON.parse(window.localStorage.getItem(storageKey) || "{}") || {};
        } catch (error) {
            // Private browsing or storage restrictions do not prevent the activity.
        }

        const state = {};
        tiles.forEach((tile) => {
            const key = tile.dataset.aqBuildStation;
            const previous = saved.stations?.[key];
            const solved = Array.from({ length: 4 }, (_, index) => {
                const n = previous?.solved?.[index];
                return n === 1 || n === 2 ? n : 0;
            });
            const index = Number.isInteger(previous?.index)
                ? Math.max(0, Math.min(4, previous.index))
                : 0;
            state[key] = { solved, index: index === 4 && solved.some(n => n < 2) ? 0 : index };
        });
        let current = Object.prototype.hasOwnProperty.call(state, saved.current) ? saved.current : tiles[0].dataset.aqBuildStation;
        let guideTrigger = null;

        function persistBuild() {
            try {
                window.localStorage.setItem(storageKey, JSON.stringify({ current, stations: state }));
            } catch (error) {
                // The current session remains usable.
            }
        }

        function completedRounds(key) {
            return state[key].solved.filter(n => n === 2).length;
        }

        function renderBuild() {
            let finishedStations = 0;
            tiles.forEach((tile) => {
                const key = tile.dataset.aqBuildStation;
                const count = completedRounds(key);
                tile.setAttribute("aria-pressed", String(key === current));
                tile.classList.toggle("is-complete", count === 4);
                tile.querySelector("[data-aq-build-count]").textContent = count === 4 ? "✓ 4/4" : count + "/4";
                if (count === 4) {
                    finishedStations += 1;
                }
            });
            total.textContent = finishedStations + " of 9 stations complete";
            panels.forEach((panel) => {
                const key = panel.dataset.aqBuildPanel;
                const station = state[key];
                const active = key === current;
                panel.hidden = !active;
                if (!active) {
                    return;
                }
                const index = station.index;
                const progress = panel.querySelector("[data-aq-build-progress]");
                progress.textContent = index === 4 ? "4 of 4 conversations complete" : "Conversation " + (index + 1) + " of 4";
                Array.from(panel.querySelectorAll("[data-aq-build-dot]")).forEach((dot, n) => {
                    dot.classList.toggle("is-current", n === index);
                    dot.classList.toggle("is-complete", station.solved[n] === 2);
                });
                Array.from(panel.querySelectorAll("[data-aq-build-round]")).forEach((round, n) => {
                    round.hidden = n !== index;
                    const solved = station.solved[n];
                    Array.from(round.querySelectorAll("[data-aq-build-step]")).forEach((step, turn) => {
                        step.hidden = turn > solved;
                        step.querySelector("[data-aq-build-prompt]").hidden = solved > turn;
                        step.querySelector("[data-aq-build-reveal]").hidden = solved <= turn;
                        if (solved > turn) {
                            step.querySelectorAll("[data-aq-build-choice]").forEach(choice => choice.classList.remove("is-wrong"));
                            report(step.querySelector("[data-aq-build-feedback]"));
                        }
                    });
                    round.querySelector("[data-aq-build-complete-exchange]").hidden = solved < 2;
                });
                panel.querySelector("[data-aq-build-finish]").hidden = index !== 4;
                panel.querySelector("[data-aq-build-prev]").disabled = index === 0;
                const next = panel.querySelector("[data-aq-build-next]");
                next.disabled = index === 4 || station.solved[index] !== 2;
                next.textContent = index === 3 ? "Finish Station →" : "Next Conversation →";
            });
            persistBuild();
        }

        function stopBuildAudio() {
            stopSpeech();
            stopRecognition("Microphone stopped.");
        }

        tiles.forEach((tile) => {
            tile.addEventListener("click", () => {
                stopBuildAudio();
                current = tile.dataset.aqBuildStation;
                renderBuild();
            });
        });

        panels.forEach((panel) => {
            const key = panel.dataset.aqBuildPanel;
            const station = state[key];
            panel.querySelectorAll("[data-aq-build-choice]").forEach((choice) => {
                choice.addEventListener("click", () => {
                    const step = choice.closest("[data-aq-build-step]");
                    const round = choice.closest("[data-aq-build-round]");
                    const index = Number(round.dataset.aqBuildRound);
                    const turn = Number(step.dataset.aqBuildStep);
                    if (key !== current || index !== station.index || station.solved[index] !== turn) {
                        return;
                    }
                    const feedback = step.querySelector("[data-aq-build-feedback]");
                    step.querySelectorAll("[data-aq-build-choice]").forEach(button => button.classList.remove("is-wrong"));
                    if (choice.dataset.aqBuildChoice !== step.dataset.aqBuildCorrect) {
                        choice.classList.add("is-wrong");
                        report(feedback, "Not quite. Read the situation again and choose the word that asks for that information.", "retry");
                        return;
                    }
                    station.solved[index] = turn + 1;
                    renderBuild();
                });
            });
            panel.querySelector("[data-aq-build-prev]").addEventListener("click", () => {
                if (station.index > 0) {
                    stopBuildAudio();
                    station.index -= 1;
                    renderBuild();
                }
            });
            panel.querySelector("[data-aq-build-next]").addEventListener("click", () => {
                if (station.index < 4 && station.solved[station.index] === 2) {
                    stopBuildAudio();
                    station.index += 1;
                    renderBuild();
                }
            });
            panel.querySelector("[data-aq-build-reset]").addEventListener("click", () => {
                stopBuildAudio();
                station.index = 0;
                station.solved = [0, 0, 0, 0];
                panel.querySelectorAll("[data-aq-build-feedback]").forEach(feedback => report(feedback));
                panel.querySelectorAll("[data-aq-build-choice]").forEach(choice => choice.classList.remove("is-wrong"));
                renderBuild();
            });
            panel.querySelectorAll("[data-aq-build-hear]").forEach((button) => {
                button.addEventListener("click", () => {
                    const s = button.parentElement || button.closest("[data-aq-build-complete-exchange]");
                    const status = s.querySelector(".aq-audio-status");
                    const phrases = [button.dataset.aqBuildQ1, button.dataset.aqBuildA1, button.dataset.aqBuildQ2, button.dataset.aqBuildA2];
                    function playPart(index) {
                        speak(phrases[index], button, status, {
                            playingMessage: index % 2 === 0 ? "Person A — asking…" : "Person B — answering…",
                            doneMessage: index === 3 ? "Now try saying the conversation aloud." : "Listening…",
                            onSuccess: index < 3 ? () => playPart(index + 1) : undefined
                        });
                    }
                    playPart(0);
                });
            });
        });

        buildConversation.querySelector("[data-aq-build-reset-all]").addEventListener("click", () => {
            stopBuildAudio();
            Object.values(state).forEach(station => {
                station.index = 0;
                station.solved = [0, 0, 0, 0];
            });
            buildConversation.querySelectorAll("[data-aq-build-feedback]").forEach(feedback => report(feedback));
            buildConversation.querySelectorAll("[data-aq-build-choice]").forEach(choice => choice.classList.remove("is-wrong"));
            current = tiles[0].dataset.aqBuildStation;
            renderBuild();
        });

        [...buildConversation.querySelectorAll("[data-aq-build-verb]"), ...(exploringVerbs?.querySelectorAll("[data-aq-build-verb]") || [])].forEach((button) => {
            button.addEventListener("click", () => {
                stopBuildAudio();
                const key = button.dataset.aqBuildVerb;
                const form = button.dataset.aqBuildVerbForm;
                const guide = document.getElementById("aq-build-verb-" + key);
                if (!guide) {
                    return;
                }
                guideTrigger = button;
                guides.forEach(other => other.hidden = other !== guide);
                guide.querySelectorAll("[data-aq-listen]").forEach((card) => {
                    const match = card.dataset.aqListen.replaceAll(",", " ").split(/\s+/).includes(form);
                    if (card.classList.contains("aq-conjugation-card")) {
                        card.classList.toggle("aq-conjugation-current", match);
                    } else if (card.classList.contains("aq-past-card")) {
                        card.classList.toggle("aq-past-current", match);
                    }
                });
                dialog.showModal();
                guide.querySelector("h4")?.focus();
            });
        });
        dialog.querySelectorAll("[data-aq-build-guide-close]").forEach(button => {
            button.addEventListener("click", () => dialog.close());
        });
        dialog.addEventListener("close", () => {
            stopBuildAudio();
            guides.forEach(guide => guide.hidden = true);
            guideTrigger?.focus();
            guideTrigger = null;
        });
        renderBuild();
    }

    // BUILD Part II — Exploring Verbs.
    // Interactions are authored in HTML; JavaScript manages learner selections,
    // checks agreement, updates the live model sentences and saves progress.
    if (exploringVerbs) {
        const evStorageKey = "michaels-foundations-aq-exploring-verbs-v1";
        const evPanels = Array.from(exploringVerbs.querySelectorAll("[data-ev-panel]"));
        const evGroups = Array.from(exploringVerbs.querySelectorAll("[data-ev-group]"));
        const evSubjects = ["Я", "Ты", "Он", "Она", "Мы", "Вы", "Они"];
        const evEnglish = ["I", "you", "he", "she", "we", "you", "they"];
        const evFormIndex = [0, 1, 2, 2, 3, 4, 5];
        const evSpecs = {};
        const evState = {};
        const evActiveTabs = {};
        let evSaved = {};
        try {
            evSaved = JSON.parse(window.localStorage.getItem(evStorageKey) || "{}") || {};
        } catch (error) {
            // The activity also works in a single browser session without storage.
        }

        function evNewState() {
            return {
                task: 0,
                person: 0,
                form: "",
                formVerified: false,
                detail: "",
                extra: "",
                second: "",
                secondVerified: false,
                buildCompleted: false,
                picked: [],
                questions: ["", "", ""],
                questionVerified: [false, false, false]
            };
        }

        function evRestore(spec) {
            const restored = evSaved.verbs?.[spec.key];
            const state = evNewState();
            if (!restored || typeof restored !== "object") {
                return state;
            }
            state.person = Number.isInteger(restored.person) && restored.person >= 0 && restored.person < evSubjects.length ? restored.person : 0;
            state.form = spec.forms.includes(restored.form) ? restored.form : "";
            state.formVerified = Boolean(restored.formVerified && state.form === spec.forms[evFormIndex[state.person]]);
            state.detail = spec.details.some(pair => pair[0] === restored.detail) ? restored.detail : "";
            state.extra = spec.extras.some(pair => pair[0] === restored.extra) ? restored.extra : "";
            state.second = spec.second.forms.includes(restored.second) ? restored.second : "";
            state.secondVerified = Boolean(restored.secondVerified && state.formVerified && state.detail && state.extra && state.second === spec.second.forms[evFormIndex[state.person]]);
            // An earned task stays complete while the learner experiments with
            // another subject. Only an explicit reset clears that achievement.
            state.buildCompleted = Boolean(restored.buildCompleted || evCurrentBuildComplete(state));
            state.picked = Array.isArray(restored.picked) ? [...new Set(restored.picked.filter(i => spec.validAnswers.includes(i)))] : [];
            spec.challenges.forEach((q, i) => {
                const chosen = restored.questions?.[i];
                if (q.options.includes(chosen)) {
                    state.questions[i] = chosen;
                    state.questionVerified[i] = Boolean(restored.questionVerified?.[i] && chosen === q.correct);
                }
            });
            state.task = Math.max(0, Math.min(2, Number.isInteger(restored.task) ? restored.task : 0));
            return state;
        }

        function evCurrentBuildComplete(state) {
            return Boolean(state.formVerified && state.detail && state.extra && state.secondVerified);
        }

        function evTaskComplete(spec, state, task) {
            if (task === 0) {
                return state.buildCompleted;
            }
            if (task === 1) {
                return spec.validAnswers.every(index => state.picked.includes(index));
            }
            return state.questionVerified.every(Boolean);
        }

        function evVerbDone(spec, state) {
            return [0, 1, 2].every(task => evTaskComplete(spec, state, task));
        }

        evPanels.forEach(panel => {
            const spec = JSON.parse(panel.dataset.evSpec);
            evSpecs[spec.key] = spec;
            evState[spec.key] = evRestore(spec);
        });

        evGroups.forEach(group => {
            const tabs = Array.from(group.querySelectorAll("[data-ev-tab]"));
            const key = group.dataset.evGroup;
            const prior = evSaved.activeTabs?.[key];
            evActiveTabs[key] = tabs.some(tab => tab.dataset.evTab === prior) ? prior : tabs[0].dataset.evTab;
        });

        function evPersist() {
            try {
                window.localStorage.setItem(evStorageKey, JSON.stringify({ verbs: evState, activeTabs: evActiveTabs }));
            } catch (error) {
                // Storage is optional; the live activity remains available.
            }
        }

        function evStopAudio() {
            stopSpeech();
            stopRecognition("Microphone stopped.");
        }

        function evSelectedOption(options, value) {
            return options.find(pair => pair[0] === value) || ["", ""];
        }

        function evJoin(parts) {
            return parts.filter(Boolean).join(" ");
        }

        function evCapitalize(value) {
            return value ? value.charAt(0).toUpperCase() + value.slice(1) : "";
        }

        // Generate only the text of a sentence; buttons/selects remain authored in HTML.
        function evSentence(spec, state, stage) {
            const subject = evSubjects[state.person];
            const enSubject = evEnglish[state.person];
            const third = state.person === 2 || state.person === 3;
            const detail = stage === "base"
                ? spec.base
                : evSelectedOption(spec.details, state.detail);
            const extra = stage === "extra" || stage === "compound"
                ? evSelectedOption(spec.extras, state.extra)
                : ["", ""];
            const mainRussian = evJoin([subject, extra[0], state.form, detail[0]]);
            const negative = extra[0] === "не";
            const mainVerb = negative
                ? (third ? "does not " : "do not ") + spec.english[0]
                : spec.english[third ? 1 : 0];
            const mainEnglish = evJoin([evCapitalize(enSubject), mainVerb, detail[1], negative ? "" : extra[1]]);
            if (stage !== "compound") {
                return [mainRussian + ".", mainEnglish + "."];
            }
            const second = spec.second;
            const secondRussian = evJoin([second.connector, second.adverb, subject.toLowerCase(), state.second, second.complement]);
            const secondEnglish = evJoin([second.connectorEn, second.adverbEn, enSubject === "I" ? "I" : enSubject, second.english[third ? 1 : 0], second.complementEn]);
            return [mainRussian + ", " + secondRussian + ".", mainEnglish + ", " + secondEnglish + "."];
        }

        function evShowModel(panel, name, visible, sentence) {
            const model = panel.querySelector('[data-ev-model="' + name + '"]');
            model.hidden = !visible;
            if (!visible) {
                return;
            }
            model.querySelector("[data-ev-russian]").textContent = sentence[0];
            model.querySelector("[data-ev-english]").textContent = sentence[1];
            model.querySelectorAll("[data-aq-listen]").forEach(button => {
                button.dataset.aqListen = sentence[0];
                button.setAttribute("data-aq-listen", sentence[0]);
            });
            model.querySelectorAll("[data-aq-say]").forEach(button => {
                button.dataset.aqSay = sentence[0];
                button.setAttribute("data-aq-say", sentence[0]);
            });
        }

        function evClearFeedback(panel) {
            [panel.querySelector("[data-ev-form-feedback]"), panel.querySelector("[data-ev-second-feedback]"), panel.querySelector(".aq-ev-feedback-row [data-ev-answer-feedback]")].forEach(element => report(element));
            panel.querySelectorAll("[data-ev-question-feedback]").forEach(element => report(element));
        }

        function evRenderPanel(panel) {
            const key = panel.dataset.evPanel;
            const spec = evSpecs[key];
            const state = evState[key];
            const done = evVerbDone(spec, state);
            const finishedTasks = [0, 1, 2].filter(task => evTaskComplete(spec, state, task)).length;
            panel.querySelector("[data-ev-task-count]").textContent = finishedTasks + " of 3 tasks complete";
            panel.querySelectorAll("[data-ev-task-nav]").forEach(button => {
                const task = Number(button.dataset.evTaskNav);
                button.disabled = false;
                button.classList.toggle("is-complete", evTaskComplete(spec, state, task));
                if (task === state.task) {
                    button.setAttribute("aria-current", "step");
                } else {
                    button.removeAttribute("aria-current");
                }
                button.querySelector("span").textContent = evTaskComplete(spec,state,task) ? "✓" : String(task + 1);
            });
            panel.querySelectorAll("[data-ev-task]").forEach(task => {
                task.hidden = Number(task.dataset.evTask) !== state.task;
            });
            panel.querySelectorAll("[data-ev-person]").forEach(button => {
                button.setAttribute("aria-pressed", String(Number(button.dataset.evPerson) === state.person));
            });
            panel.querySelector("[data-ev-subject]").textContent = evSubjects[state.person];
            panel.querySelector("[data-ev-subject-lower]").textContent = evSubjects[state.person].toLowerCase();

            ["form", "detail", "extra", "second"].forEach(name => {
                panel.querySelector('[data-ev-select="' + name + '"]').value = state[name];
            });
            panel.querySelector("[data-ev-check-form]").disabled = !state.form;
            panel.querySelector('[data-ev-step="1"]').hidden = !state.formVerified;
            panel.querySelector('[data-ev-step="2"]').hidden = !state.formVerified || !state.detail;
            panel.querySelector('[data-ev-step="3"]').hidden = !state.formVerified || !state.detail || !state.extra;
            panel.querySelector("[data-ev-check-second]").disabled = !state.second || !state.formVerified || !state.detail || !state.extra;

            evShowModel(panel, "base", state.formVerified, evSentence(spec, state, "base"));
            evShowModel(panel, "detail", Boolean(state.formVerified && state.detail), evSentence(spec, state, "detail"));
            evShowModel(panel, "extra", Boolean(state.formVerified && state.detail && state.extra), evSentence(spec, state, "extra"));
            evShowModel(panel, "compound", evCurrentBuildComplete(state), evSentence(spec, state, "compound"));
            panel.querySelector("[data-ev-first-clause]").textContent = evSentence(spec,state,"extra")[0].replace(/\.$/, ",");

            // Correct answers are independent discoveries. More than one can be valid.
            panel.querySelectorAll("[data-ev-answer-card]").forEach(card => {
                const index = Number(card.dataset.evAnswerCard);
                const selected = state.picked.includes(index);
                const button = card.querySelector("[data-ev-answer]");
                card.classList.toggle("is-correct", selected);
                button.disabled = selected;
                button.setAttribute("aria-pressed", String(selected));
                card.querySelector("[data-ev-answer-mark]").textContent = selected ? "✓" : card.classList.contains("is-wrong") ? "×" : "";
                card.querySelector("[data-ev-answer-reveal]").hidden = !selected;
            });
            panel.querySelector("[data-ev-answer-count]").textContent = state.picked.length + " of " + spec.validAnswers.length + " found";

            // All question challenges are available in any order.
            panel.querySelectorAll("[data-ev-challenge]").forEach((card, index) => {
                card.hidden = false;
                card.querySelector('[data-ev-select="question-' + index + '"]').value = state.questions[index];
                card.querySelector("[data-ev-check-question]").disabled = !state.questions[index] || state.questionVerified[index];
                card.querySelector("[data-ev-challenge-prompt]").hidden = state.questionVerified[index];
                card.querySelector("[data-ev-question-reveal]").hidden = !state.questionVerified[index];
            });
            panel.querySelector("[data-ev-finish]").hidden = !done;
            panel.querySelector("[data-ev-prev]").disabled = state.task === 0;
            const next = panel.querySelector("[data-ev-next]");
            const taskFinished = evTaskComplete(spec, state, state.task);
            next.disabled = false;
            next.classList.toggle("is-ready", taskFinished);
            if (state.task === 0) {
                next.textContent = (taskFinished ? "Continue to" : "Go to") + " Multiple Answers →";
            } else if (state.task === 1) {
                next.textContent = (taskFinished ? "Continue to" : "Go to") + " Different Questions →";
            } else {
                next.textContent = key === evPanels[evPanels.length - 1].dataset.evPanel ? "Return to First Verb →" : "Next Verb →";
            }
            const status = panel.querySelector("[data-ev-task-status]");
            status.classList.toggle("is-complete", taskFinished);
            if (taskFinished) {
                status.textContent = "✓ Task complete — you may revisit it or continue exploring.";
            } else if (state.task === 0) {
                status.textContent = !state.formVerified ? "Step 1 of 4 — Verify the conjugation."
                    : !state.detail ? "Step 2 of 4 — Choose a detail."
                    : !state.extra ? "Step 3 of 4 — Expand the sentence."
                    : "Step 4 of 4 — Verify the compound sentence.";
            } else if (state.task === 1) {
                status.textContent = state.picked.length + " of " + spec.validAnswers.length + " valid answers found. You may return anytime.";
            } else {
                status.textContent = state.questionVerified.filter(Boolean).length + " of 3 questions complete. You may return anytime.";
            }
        }

        function evRenderAll() {
            let overall = 0;
            evGroups.forEach(group => {
                const groupKey = group.dataset.evGroup;
                let count = 0;
                group.querySelectorAll("[data-ev-tab]").forEach(tab => {
                    const key = tab.dataset.evTab;
                    const spec = evSpecs[key];
                    const state = evState[key];
                    const completed = [0,1,2].filter(task => evTaskComplete(spec,state,task)).length;
                    const done = completed === 3;
                    tab.setAttribute("aria-pressed", String(key === evActiveTabs[groupKey]));
                    tab.classList.toggle("is-complete", done);
                    tab.querySelector("[data-ev-tab-status]").textContent = done ? "✓ 3/3" : completed + "/3";
                    count += Number(done);
                });
                group.querySelector("[data-ev-group-progress]").textContent = count + " of 3 verbs complete";
                overall += count;
                group.querySelectorAll("[data-ev-panel]").forEach(panel => {
                    panel.hidden = panel.dataset.evPanel !== evActiveTabs[groupKey];
                    // Render all tabs to make restored state and reset consistent.
                    evRenderPanel(panel);
                });
            });
            exploringVerbs.querySelector("[data-ev-total]").textContent = overall + " of 9 verbs complete";
            const completion = exploringVerbs.querySelector(".mark-complete");
            completion.disabled = overall !== 9;
            if (overall !== 9 && completion.checked) {
                completion.checked = false;
                completion.dispatchEvent(new Event("change", { bubbles: true }));
            }
            exploringVerbs.querySelector("[data-ev-completion-note]").textContent = overall === 9
                ? "✓ All nine verbs are complete. You may now mark Exploring Verbs complete."
                : "Complete all nine verb tabs to mark this experience complete.";
            evPersist();
        }

        function evOpenVerb(key, scroll = false) {
            const panel = evPanels.find(item => item.dataset.evPanel === key);
            if (!panel) {
                return;
            }
            evStopAudio();
            const group = panel.closest("[data-ev-group]");
            evActiveTabs[group.dataset.evGroup] = key;
            evRenderAll();
            if (scroll) {
                group.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        }

        evGroups.forEach(group => {
            group.querySelectorAll("[data-ev-tab]").forEach(tab => {
                tab.addEventListener("click", () => evOpenVerb(tab.dataset.evTab));
            });
        });

        evPanels.forEach(panel => {
            const key = panel.dataset.evPanel;
            const spec = evSpecs[key];
            const state = evState[key];

            panel.querySelectorAll("[data-ev-person]").forEach(button => {
                button.addEventListener("click", () => {
                    const person = Number(button.dataset.evPerson);
                    if (person === state.person) {
                        return;
                    }
                    evStopAudio();
                    state.person = person;
                    state.form = "";
                    state.formVerified = false;
                    state.second = "";
                    state.secondVerified = false;
                    // Retain selected details; reconstruct them with the new subject.
                    evClearFeedback(panel);
                    evRenderAll();
                });
            });

            ["form","detail","extra","second"].forEach(name => {
                const control = panel.querySelector('[data-ev-select="' + name + '"]');
                control.addEventListener("change", () => {
                    evStopAudio();
                    state[name] = control.value;
                    if (name === "form") {
                        state.formVerified = false;
                        state.secondVerified = false;
                        report(panel.querySelector("[data-ev-form-feedback]"));
                        report(panel.querySelector("[data-ev-second-feedback]"));
                    } else if (name === "second") {
                        state.secondVerified = false;
                        report(panel.querySelector("[data-ev-second-feedback]"));
                    }
                    // A cleared detail temporarily hides later construction, but
                    // a meaningful choice does not invalidate an agreed verb form.
                    evRenderAll();
                });
            });

            panel.querySelector("[data-ev-check-form]").addEventListener("click", () => {
                const correct = state.form === spec.forms[evFormIndex[state.person]];
                state.formVerified = correct;
                if (!correct) {
                    state.secondVerified = false;
                }
                report(panel.querySelector("[data-ev-form-feedback]"), correct
                    ? "Правильно! The form agrees with " + evSubjects[state.person] + "."
                    : "Not quite. Choose the form that agrees with " + evSubjects[state.person] + ", or open the Verb Showcase.", correct ? "good" : "retry");
                evRenderAll();
            });

            panel.querySelector("[data-ev-check-second]").addEventListener("click", () => {
                const correct = state.second === spec.second.forms[evFormIndex[state.person]];
                state.secondVerified = correct;
                if (evCurrentBuildComplete(state)) {
                    state.buildCompleted = true;
                }
                report(panel.querySelector("[data-ev-second-feedback]"), correct
                    ? "Молодец! You connected two complete ideas."
                    : "Try again. Both verbs must agree with the subject " + evSubjects[state.person] + ".", correct ? "good" : "retry");
                evRenderAll();
            });

            panel.querySelectorAll("[data-ev-answer]").forEach(button => {
                button.addEventListener("click", () => {
                    const index = Number(button.dataset.evAnswer);
                    const card = button.closest("[data-ev-answer-card]");
                    const feedback = panel.querySelector(".aq-ev-feedback-row [data-ev-answer-feedback]");
                    if (spec.validAnswers.includes(index)) {
                        if (!state.picked.includes(index)) {
                            state.picked.push(index);
                        }
                        report(feedback, evTaskComplete(spec,state,1)
                            ? "Excellent! All of these answers fit the same question."
                            : "Correct! Find another response that fits.", "good");
                    } else {
                        card.classList.add("is-wrong");
                        report(feedback, button.dataset.evAnswerFeedback, "retry");
                    }
                    evRenderAll();
                });
            });

            panel.querySelectorAll("[data-ev-challenge]").forEach((card, index) => {
                const select = card.querySelector('[data-ev-select="question-' + index + '"]');
                select.addEventListener("change", () => {
                    evStopAudio();
                    state.questions[index] = select.value;
                    report(card.querySelector("[data-ev-question-feedback]"));
                    evRenderAll();
                });
                card.querySelector("[data-ev-check-question]").addEventListener("click", () => {
                    const correct = state.questions[index] === spec.challenges[index].correct;
                    state.questionVerified[index] = correct;
                    report(card.querySelector("[data-ev-question-feedback]"), correct
                        ? "Correct!"
                        : "Read the response again. What information does it give you?", correct ? "good" : "retry");
                    evRenderAll();
                });
            });

            panel.querySelectorAll("[data-ev-task-nav]").forEach(button => {
                button.addEventListener("click", () => {
                    const task = Number(button.dataset.evTaskNav);
                    evStopAudio();
                    state.task = task;
                    evRenderAll();
                });
            });

            panel.querySelector("[data-ev-prev]").addEventListener("click", () => {
                evStopAudio();
                if (state.task > 0) {
                    state.task -= 1;
                    evRenderAll();
                    panel.querySelector(".aq-ev-task-nav").scrollIntoView({ behavior: "smooth", block: "start" });
                }
            });
            panel.querySelector("[data-ev-next]").addEventListener("click", () => {
                evStopAudio();
                if (state.task < 2) {
                    state.task += 1;
                    evRenderAll();
                    panel.querySelector(".aq-ev-task-nav").scrollIntoView({ behavior: "smooth", block: "start" });
                } else {
                    const next = (evPanels.indexOf(panel) + 1) % evPanels.length;
                    evOpenVerb(evPanels[next].dataset.evPanel, true);
                }
            });

            panel.querySelector("[data-ev-reset]").addEventListener("click", () => {
                evStopAudio();
                Object.assign(state, evNewState());
                evClearFeedback(panel);
                panel.querySelectorAll("[data-ev-answer-card]").forEach(card => card.classList.remove("is-wrong"));
                panel.querySelectorAll(".aq-audio-status").forEach(status => report(status));
                evRenderAll();
            });
        });

        exploringVerbs.querySelector("[data-ev-reset-all]").addEventListener("click", () => {
            evStopAudio();
            evPanels.forEach(panel => {
                Object.assign(evState[panel.dataset.evPanel], evNewState());
                evClearFeedback(panel);
                panel.querySelectorAll("[data-ev-answer-card]").forEach(card => card.classList.remove("is-wrong"));
                panel.querySelectorAll(".aq-audio-status").forEach(status => report(status));
            });
            evGroups.forEach(group => {
                evActiveTabs[group.dataset.evGroup] = group.querySelector("[data-ev-tab]").dataset.evTab;
            });
            evRenderAll();
        });

        evRenderAll();
    }

    // Stop in-progress audio/recognition when its own phase closes.
    ["learn", "build"].forEach((phase) => {
        document.querySelectorAll(
            "#" + phase + "-phase .phase-gateway-toggle, [data-close-phase=\"" + phase + "\"]"
        ).forEach((button) => {
            button.addEventListener("click", () => {
                const content = document.getElementById(phase + "-content");

                if (content?.hidden) {
                    if (activeSpeech && activeSpeech.button.closest("#" + phase + "-phase")) {
                        stopSpeech();
                    }

                    if (activeRecognition && activeRecognition.button.closest("#" + phase + "-phase")) {
                        stopRecognition("Microphone stopped.");
                    }
                }
            });
        });
    });
})();
