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

function showPracticeCompletion(button, complete) {
    if (button.matches("#practice-4 [data-vc-group]")) {
        button.classList.toggle("practice-section-done", complete);
    }
}

function isListeningRoomComplete() {
    try {
        return Array.from({ length: 6 }, (_, index) => index + 1).every((number) => {
            const saved = JSON.parse(localStorage.getItem(`alphabet-listening-encounter-${number}-v1`) || "[]");
            return Array.isArray(saved) && Array.from({ length: 10 }, (_, index) => index).every((index) => saved.includes(index));
        });
    } catch (error) {
        return false;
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
        const complete = section.id === "listening-room" ? isListeningRoomComplete() : Boolean(checkbox?.checked);

        if (counts[phase]) {
            counts[phase].total += 1;
        }

        if (complete && counts[phase]) {
            counts[phase].complete += 1;
        }

        const railLink = document.querySelector(`.journey-rail a[href="#${section.id}"]`);
        const check = railLink?.querySelector(".journey-check");

        if (check) {
            check.textContent = complete ? "✓" : "";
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
    if (!open) {
        window.speechSynthesis?.cancel();
        panel.querySelectorAll("audio, video").forEach((media) => {
            if (!media.paused) {
                media.pause();
            }
        });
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
// LISTENING ROOM — SIX ENCOUNTERS
// ==================================================
(() => {
    const room = document.getElementById("listening-room");
    const get = (id) => document.getElementById(id);
    const allTasks = [...room.querySelectorAll(".lr-task")];
    let encounter = 0;
    let tasks = allTasks.filter((task) => !task.dataset.encounter);
    let key = "alphabet-listening-encounter-1-v1";
    let done = new Set();
    let index = 0;
    let audioPlayback = 0;
    let preparedTask = null;
    let displayedTask = null;
    try {
        const saved = JSON.parse(localStorage.getItem(key) || "[]");
        done = new Set(saved.filter((n) => Number.isInteger(n) && n >= 0 && n < tasks.length));
    } catch (error) {
        done = new Set();
    }

    function save() {
        try {
            localStorage.setItem(key, JSON.stringify([...done]));
        } catch (error) {
            console.warn("Listening progress could not be saved.", error);
        }
        updateFoundationProgress();
    }

    function render() {
        allTasks.forEach((task) => {
            task.hidden = true;
        });
        tasks.forEach((task, n) => {
            task.hidden = n !== index;
            if (done.has(n)) {
                task.querySelectorAll(".lr-question").forEach((question) => {
                    question.dataset.solved = "true";
                    question.querySelectorAll("button").forEach((button) => {
                        button.disabled = true;
                        button.classList.toggle("lr-correct", button.dataset.correct === "true");
                    });
                    question.querySelector("[role=status]").textContent = "Correct!";
                });
            }
            task.querySelector(".lr-reveal").hidden = !done.has(n);
        });
        get("moveLabel").textContent = `Encounter ${encounter + 1} · Exercise ${index + 1} of ${tasks.length}`;
        get("encounterNavigatorStatus").textContent = `${done.size} of ${tasks.length} exercises completed.`;
        room.querySelector(`[data-encounter-index="${encounter}"] .encounter-nav-button__state`).textContent =
            done.size === tasks.length ? "★ Complete" : done.size ? "In progress" : "Not started";
        room.querySelector(`[data-encounter-index="${encounter}"]`).dataset.earnedStar = String(done.size === tasks.length);
        get("movePrompt").textContent = tasks[index].dataset.spelling ? "Listen — Spell — Understand!" : "Listen and Understand";
        room.querySelector(".encounter-purpose").textContent = tasks[index].dataset.spelling
            ? "I am going to spell a Russian word. Listen carefully and write down each letter as it is said."
            : "Listen as often as you need. Answer both questions correctly to continue.";
        const activeTask = tasks[index];
        if (displayedTask !== activeTask) {
            preparedTask = null;
            displayedTask = activeTask;
            get("audioStatus").textContent = "Ready when you are.";
        }
        const spelling = Boolean(activeTask.dataset.spelling);
        const prepared = preparedTask === activeTask;
        get("lrPreparation").hidden = !spelling;
        get("lrPrepareInstructions").hidden = !spelling || !prepared;
        if (spelling) {
            const letterCount = activeTask.dataset.spelling.split("|").length;
            const numberWords = ["zero", "one", "two", "three", "four", "five", "six", "seven"];
            get("lrLetterCount").textContent = `This word contains ${numberWords[letterCount] || letterCount} letters.`;
            get("lrLetterBoxes").querySelectorAll("span").forEach((box, position) => {
                box.hidden = position >= letterCount;
            });
        }
        get("lrPrepareButton").setAttribute("aria-expanded", String(prepared));
        get("lrPrepareButton").classList.toggle("lr-awaiting-preparation", spelling && !prepared);
        get("listenButton").disabled = spelling && !prepared;
        get("slowerButton").disabled = spelling && !prepared;
        if (spelling && !prepared) {
            get("audioStatus").textContent = "Press This First! to prepare.";
        }
        get("lrPrevious").disabled = index === 0;
        get("nextMoveButton").disabled = !done.has(index);
        get("nextMoveButton").textContent = index === tasks.length - 1 ? "Return to Landing" : "Next";
    }

    get("lrPrepareButton").addEventListener("click", () => {
        preparedTask = tasks[index];
        get("audioStatus").textContent = "Ready when you are.";
        render();
    });

    function speak(rate, wholeWord = false) {
        if (!wholeWord && tasks[index].dataset.spelling && preparedTask !== tasks[index]) {
            return;
        }
        if (!window.speechSynthesis) {
            get("audioStatus").textContent = "Audio is unavailable in this browser.";
            return;
        }
        window.speechSynthesis.cancel();
        const task = tasks[index];
        const parts = !wholeWord && task.dataset.spelling
            ? task.dataset.spelling.split("|")
            : [task.dataset.russian];
        const voices = speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith("ru"));
        const voice = voices.find((v) => /female|irina|svetlana|milena/i.test(v.name)) || voices[0];
        const playback = ++audioPlayback;
        parts.forEach((part, position) => {
            const utterance = new SpeechSynthesisUtterance(part);
            utterance.lang = "ru-RU";
            utterance.rate = rate;
            if (voice) {
                utterance.voice = voice;
            }
            utterance.onstart = () => {
                if (playback === audioPlayback) {
                    get("audioStatus").textContent = "Listening…";
                }
            };
            utterance.onend = () => {
                if (playback === audioPlayback && position === parts.length - 1) {
                    get("audioStatus").textContent = "Listen again whenever you need.";
                }
            };
            utterance.onerror = () => {
                if (playback === audioPlayback) {
                    get("audioStatus").textContent = "Audio interrupted. Press Listen to try again.";
                }
            };
            speechSynthesis.speak(utterance);
        });
    }

    function landing() {
        window.speechSynthesis?.cancel();
        preparedTask = null;
        displayedTask = null;
        get("experienceScreen").hidden = true;
        get("landingScreen").hidden = false;
        get("enterButton").textContent = done.size === tasks.length ? `★ Encounter ${encounter + 1} complete — Review` : "Enter the Listening Room";
        room.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    allTasks.forEach((task) => {
        const n = Number(task.dataset.task);
        task.querySelector(".lr-word-audio")?.addEventListener("click", () => speak(0.95, true));
        task.querySelectorAll(".lr-question").forEach((question) => {
            question.querySelectorAll("button").forEach((button) => {
                button.addEventListener("click", () => {
                    const feedback = question.querySelector("[role=status]");
                    if (button.dataset.correct !== "true") {
                        feedback.textContent = "Not quite. Listen again and try once more.";
                        return;
                    }
                    question.dataset.solved = "true";
                    button.classList.add("lr-correct");
                    question.querySelectorAll("button").forEach((choice) => {
                        choice.disabled = true;
                    });
                    feedback.textContent = "Correct!";
                    if ([...task.querySelectorAll(".lr-question")].every((q) => q.dataset.solved === "true")) {
                        done.add(n);
                        save();
                        render();
                    }
                });
            });
        });
    });

    get("enterButton").addEventListener("click", () => {
        index = tasks.findIndex((task, n) => !done.has(n));
        if (index < 0) {
            index = 0;
        }
        get("landingScreen").hidden = true;
        get("experienceScreen").hidden = false;
        render();
        room.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    get("listenButton").addEventListener("click", () => speak(0.95));
    get("slowerButton").addEventListener("click", () => speak(0.65));
    get("lrBack").addEventListener("click", landing);
    get("lrPrevious").addEventListener("click", () => {
        if (index > 0) {
            window.speechSynthesis?.cancel();
            index -= 1;
            render();
        }
    });
    get("nextMoveButton").addEventListener("click", () => {
        if (!done.has(index)) {
            return;
        }
        window.speechSynthesis?.cancel();
        if (index === tasks.length - 1) {
            landing();
        } else {
            index += 1;
            render();
        }
    });
    function selectEncounter(number) {
        window.speechSynthesis?.cancel();
        preparedTask = null;
        displayedTask = null;
        encounter = number;
        tasks = allTasks.filter((task) => Number(task.dataset.encounter || 0) === encounter);
        key = `alphabet-listening-encounter-${encounter + 1}-v1`;
        try {
            done = new Set(JSON.parse(localStorage.getItem(key) || "[]").filter((n) => Number.isInteger(n) && n >= 0 && n < tasks.length));
        } catch (error) {
            done = new Set();
        }
        index = tasks.findIndex((task, n) => !done.has(n));
        if (index < 0) {
            index = 0;
        }
        get("audioStatus").textContent = "Ready when you are.";
        render();
    }

    room.querySelectorAll(".encounter-nav-button:not(:disabled)").forEach((button) => {
        const number = Number(button.dataset.encounterIndex);
        try {
            const saved = JSON.parse(localStorage.getItem(`alphabet-listening-encounter-${number + 1}-v1`) || "[]");
            button.dataset.earnedStar = String(saved.length === 10);
            button.querySelector(".encounter-nav-button__state").textContent = saved.length === 10 ? "★ Complete" : saved.length ? "In progress" : "Not started";
        } catch (error) {
            button.querySelector(".encounter-nav-button__state").textContent = "Not started";
        }
        button.addEventListener("click", () => selectEncounter(number));
    });
    get("resetButton").addEventListener("click", () => {
        if (!window.confirm(`Reset all ten exercises in Encounter ${encounter + 1}?`)) {
            return;
        }
        window.speechSynthesis?.cancel();
        preparedTask = null;
        displayedTask = null;
        done.clear();
        save();
        tasks.forEach((task) => {
            task.querySelectorAll(".lr-question").forEach((question) => {
                delete question.dataset.solved;
                question.querySelector("[role=status]").textContent = "";
                question.querySelectorAll("button").forEach((button) => {
                    button.disabled = false;
                    button.classList.remove("lr-correct");
                });
            });
        });
        index = 0;
        render();
    });
    render();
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

// Lesson 7 — alphabet review and independent word reading.
(function initializeAlphabetLessonSix() {
    const section = document.getElementById("lesson-7");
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
            const available = items.filter(x => count(x.reg, x.g) < quota && !progress[index].includes(x.id));
            if (index === 3 && available.length) {
                const first = available[0];
                const group = available.filter(x => x.reg === first.reg && x.g === first.g);
                const preferred = ["щенок", "юбка", "мыло", "сыр", "коза", "ухо", "подъезд", "щётка", "яйцо"];
                const word = preferred[(first.reg * 3 + first.g) % preferred.length];
                current = group.find(x => x.word === word) || first;
            } else {
                current = available[0] || null;
            }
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
        showPracticeCompletion(q('[data-detective-tab="sort"]'), state.sorted.length === tiles.length);
        showPracticeCompletion(q('[data-detective-tab="intruder"]'), state.solved.length === cases.length);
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
                status.parentElement.querySelector("[data-evidence-play], [data-evidence-hear]")?.classList.add("next-action");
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
                item.querySelector("[data-evidence-play]").classList.remove("next-action");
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
                hear.classList.toggle("next-action", remaining === 0 && card.dataset.heard !== "true");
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
        const play = item.querySelector("[data-evidence-play]");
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
            play.classList.add("next-action");
            roundLabel.textContent = `Listening question ${round + 1} of ${targets.length}`;
            listeningStatus.textContent = "Click Hear the mystery word first.";
            answers.forEach(button => { button.disabled = true; });
        }
        resetListening();
        item.addEventListener("reset-listening", resetListening);
        item.querySelector("[data-evidence-play]").addEventListener("click", () => {
            if (round >= targets.length || state.solved.includes(i)) return;
            play.classList.remove("next-action");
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
            showPracticeCompletion(button, state.done[index].length === totals[index]);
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
            showPracticeCompletion(button, state.done[i].length === totals[i]);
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
            const complete = groupComplete(group);
            button.querySelector('.vc-star').textContent = complete ? '★' : '☆';
            showPracticeCompletion(button, complete);
            button.querySelector('.vc-group-status').textContent = complete ? '4/4 stages complete' : `${totals.filter((total, tab) => done(group, tab).length === total).length}/4 stages complete`;
        });
        all('[data-vc-tab]').forEach(button => {
            const tab = Number(button.dataset.vcTab);
            button.setAttribute('aria-pressed', String(tab === state.tab));
            const complete = done(state.group, tab).length === 12;
            button.textContent = ['Discover','Match','Listen','Apply'][tab] + (complete ? ' ★' : ' ☆');
            showPracticeCompletion(button, complete);
        });
        q('.vc-title').textContent = q(`[data-vc-group="${state.group}"] strong`).textContent;
        q('.vc-count').textContent = `${done().length}/12 completed · ${state.tab === 0 ? 'Set' : 'Question'} ${state.round + 1} of ${state.tab === 0 ? 2 : 12}`;
        q('[data-vc-prev]').disabled = state.group === 0 && state.tab === 0 && state.round === 0;
        const completedGroups = Array.from({length: 6}, (_, i) => i).filter(groupComplete).length;
        q('.vc-overall-count').textContent = `${completedGroups} of 6 collections completed`;
        q('.vc-overall-progress').value = completedGroups;
        q('.vc-finish').hidden = completedGroups !== 6;
        if (completedGroups !== 6 && checkbox.checked) {
            checkbox.checked = false;
            checkbox.dispatchEvent(new Event('change'));
        }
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
            const missing = Array.from({length: 12}, (_, i) => i).find(i => !done().includes(i));
            state.round = state.tab === 0 ? Math.floor(missing / 6) : missing;
            render();
            q('.vc-count').textContent += ' · First unfinished item shown.';
            return;
        } else if (state.tab < 3) {
            state.tab++;
            state.round = 0;
        } else {
            const unfinished = Array.from({ length: 6 }, (_, i) => i).find(i => !groupComplete(i));
            if (unfinished !== undefined) {
                state.group = unfinished;
                state.tab = totals.findIndex((total, tab) => done(unfinished, tab).length < total);
                const missing = Array.from({ length: 12 }, (_, i) => i).find(i => !done().includes(i));
                state.round = state.tab === 0 ? Math.floor(missing / 6) : missing;
            }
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
            showPracticeCompletion(button, idsFor(i).every(n => state.completed[n]));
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


// SOUND LABORATORY — independent persistent progress.
(() => {
    const lab = document.getElementById("sound-lab");
    const open = document.getElementById("sound-lab-open");
    const q = selector => lab.querySelector(selector);
    const all = selector => [...lab.querySelectorAll(selector)];
    const stations = all("[data-lab-station]");
    const tabs = all("[data-lab-tab]");
    const items = all("[data-lab-item]");
    const names = ["The Sound Transformer", "The Mystery of Sounds", "The Twin Effect"];
    const colors = ["cyan", "violet", "amber"];
    const key = "alphabet-sound-laboratory-v2";
    let done = {};
    try {
        done = JSON.parse(localStorage.getItem(key) || "{}") || {};
    } catch (error) {
        console.warn(error);
    }
    let station = 0;
    let tab = 0;
    let index = 0;
    const group = () => items.filter(item => item.dataset.labItem.startsWith(`${station}-${tab}-`));
    const current = () => group()[index];
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(done));
        } catch (error) {
            console.warn(error);
        }
    }
    function render() {
        const item = current();
        items.forEach(card => {
            card.hidden = card !== item;
            if (card !== item) {
                card.querySelector(".lab-reveal").hidden = true;
            }
        });
        q(".sound-lab-workstation").dataset.color = colors[station];
        q("#sound-lab-number").textContent = `STATION 0${station + 1}`;
        q("#sound-lab-heading").textContent = names[station];
        q("#sound-lab-description").textContent = ["Discover the pattern. Listen, repeat and mark discovered.", "Use the guided rule to investigate the sound.", "Apply what you learned without the guide."][tab];
        stations.forEach((button, i) => {
            button.setAttribute("aria-pressed", String(i === station));
            const complete = items.filter(card => card.dataset.labItem.startsWith(`${i}-`)).every(card => done[card.dataset.labItem]);
            const star = button.querySelector(".sound-lab-star");
            star.textContent = complete ? "★" : "☆";
            star.setAttribute("aria-label", complete ? "Completed" : "Not completed");
        });
        tabs.forEach((button, i) => {
            button.setAttribute("aria-pressed", String(i === tab));
            const complete = items.filter(card => card.dataset.labItem.startsWith(`${station}-${i}-`)).every(card => done[card.dataset.labItem]);
            button.textContent = ["Discover", "Experiment", "Challenge"][i] + (complete ? " ★" : "");
        });
        const complete = Boolean(done[item.dataset.labItem]);
        item.querySelector(".lab-reveal").hidden = !complete && !item.querySelector(".lab-direct");
        item.classList.toggle("lab-reviewed", complete);
        item.querySelectorAll("[data-lab-choice]").forEach(button => {
            button.disabled = complete;
            button.classList.toggle("lab-correct", complete && button.dataset.labChoice === "true");
        });
        q("#sound-lab-previous").disabled = index === 0;
        q("#sound-lab-next").disabled = !complete || (index === group().length - 1 && tab === 2);
        q("#sound-lab-next").textContent = index === group().length - 1 && tab < 2 ? "Next tab →" : "Next →";
        q("#sound-lab-status").textContent = `${index + 1} of ${group().length} · ${group().filter(card => done[card.dataset.labItem]).length} completed`;
    }
    function select(s, t) {
        window.speechSynthesis?.cancel();
        station = s;
        tab = t;
        index = Math.max(0, group().findIndex(card => !done[card.dataset.labItem]));
        render();
    }
    function complete(item) {
        done[item.dataset.labItem] = true;
        save();
        render();
        item.querySelector(".lab-feedback").textContent = "Excellent! Discovery recorded.";
    }
    all("[data-lab-reveal]").forEach(button => button.addEventListener("click", () => complete(button.closest(".lab-item"))));
    all("[data-lab-choice]").forEach(button => button.addEventListener("click", () => {
        const item = button.closest(".lab-item");
        if (button.dataset.labChoice === "true") {
            complete(item);
        } else {
            item.querySelector(".lab-feedback").textContent = "Not quite. Listen again and try another answer.";
        }
    }));
    let utterance;
    all("[data-lab-audio]").forEach(button => button.addEventListener("click", () => {
        const item = button.closest(".lab-item");
        const feedback = item.querySelector(".lab-feedback");
        const voice = window.speechSynthesis?.getVoices().find(v => v.lang.toLowerCase().startsWith("ru"));
        if (!voice) {
            feedback.textContent = "A Russian system voice is required. Install or enable one in your device settings.";
            return;
        }
        speechSynthesis.cancel();
        utterance = new SpeechSynthesisUtterance(item.dataset.word);
        utterance.voice = voice;
        utterance.lang = "ru-RU";
        utterance.rate = button.dataset.labAudio === "slow" ? 0.65 : 0.9;
        utterance.onerror = event => {
            if (!["interrupted", "canceled"].includes(event.error)) feedback.textContent = "Audio could not play.";
        };
        speechSynthesis.speak(utterance);
    }));
    open.addEventListener("click", () => { render(); lab.showModal(); });
    ["#sound-lab-close", "#sound-lab-back"].forEach(id => q(id).addEventListener("click", () => lab.close()));
    stations.forEach((button, i) => button.addEventListener("click", () => select(i, 0)));
    tabs.forEach((button, i) => button.addEventListener("click", () => select(station, i)));
    q("#sound-lab-previous").addEventListener("click", () => { window.speechSynthesis?.cancel(); if (index > 0) index--; render(); });
    q("#sound-lab-next").addEventListener("click", () => {
        window.speechSynthesis?.cancel();
        if (!done[current().dataset.labItem]) return;
        if (index < group().length - 1) { index++; render(); }
        else if (tab < 2) select(station, tab + 1);
    });
    q("#sound-lab-reset").addEventListener("click", () => {
        if (!confirm("Reset this tab only?")) return;
        items.filter(item => item.dataset.labItem.startsWith(`${station}-${tab}-`)).forEach(item => {
            delete done[item.dataset.labItem];
            item.querySelector(".lab-feedback").textContent = "";
        });
        save();
        select(station, tab);
    });
    lab.addEventListener("close", () => { window.speechSynthesis?.cancel(); open.focus(); });
    render();
})();

// USE activities — all controls and vocabulary hotspots are authored in HTML.
(() => {
    document.querySelectorAll('.use-workshop').forEach(root => {
        const q = selector => root.querySelector(selector);
        const all = selector => [...root.querySelectorAll(selector)];
        const items = all('[data-use-item]');
        const spelling = root.id === 'reading-1';
        const storageKey = 'alphabet-use-v1-' + root.id;
        let saved = {};
        try {
            saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
        } catch (error) {
            saved = {};
        }
        let index = 0;
        let active = 0;
        let lensWord = '';
        let utterance;
        const current = () => items[index];
        const state = () => saved[current().dataset.useItem] || (saved[current().dataset.useItem] = { values: [], done: false });
        const required = items.filter(item => !spelling || item.dataset.group === '0');
        function persist() {
            try {
                localStorage.setItem(storageKey, JSON.stringify(saved));
            } catch (error) {
                console.warn('USE progress could not be saved.', error);
            }
        }
        function speak(text, slow) {
            if (!window.speechSynthesis || !text) {
                q('.use-feedback').textContent = 'Russian audio is unavailable.';
                return;
            }
            const voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith('ru'));
            if (!voice) {
                q('.use-feedback').textContent = 'Install or enable a Russian speech voice in your browser or system.';
                return;
            }
            speechSynthesis.cancel();
            utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'ru-RU';
            utterance.voice = voice;
            utterance.rate = slow ? 0.65 : 0.9;
            utterance.onerror = event => {
                if (!['canceled', 'interrupted'].includes(event.error)) {
                    q('.use-feedback').textContent = 'Russian audio could not play.';
                }
            };
            speechSynthesis.speak(utterance);
        }
        function render() {
            const item = current();
            const group = item.dataset.group;
            const peers = items.filter(x => x.dataset.group === group);
            items.forEach(x => { x.hidden = x !== item; });
            all('[data-use-tab]').forEach(button => {
                button.setAttribute('aria-pressed', String(button.dataset.useTab === group));
            });
            q('.use-counter').textContent = `Challenge ${peers.indexOf(item) + 1} of ${peers.length}`;
            const s = state();
            if (spelling && group === '1') {
                const hints = [...item.querySelectorAll('[data-spelling-hint]')];
                const count = Math.min(s.hints || 0, hints.length);
                hints.forEach((hint, i) => {
                    hint.hidden = i >= count;
                });
                const button = item.querySelector('[data-advanced-hint]');
                button.disabled = count >= hints.length;
                button.textContent = button.disabled ? 'All hints revealed' : `Reveal Hint ${count + 1}`;
                item.querySelector('[data-hint-count]').textContent = `${count} of ${hints.length} hints used`;
            }
            const blanks = [...item.querySelectorAll('[data-letter-slot], [data-blank]')].filter(x => !x.dataset.fixed);
            blanks.forEach((blank, i) => {
                blank.textContent = s.values[i] || '___';
                if (!spelling) {
                    blank.setAttribute('aria-pressed', String(i === active));
                }
            });
            item.querySelectorAll('[data-choice]').forEach(button => {
                button.setAttribute('aria-pressed', String(s.values.includes(button.dataset.choice)));
            });
            const done = required.filter(x => saved[x.dataset.useItem]?.done).length;
            q('.use-progress').textContent = `${done} of ${required.length} required challenges complete`;
            q('.use-meter').max = required.length;
            q('.use-meter').value = done;
            const checkbox = q('.mark-complete');
            if (checkbox.checked !== (done === required.length)) {
                checkbox.checked = done === required.length;
                checkbox.dispatchEvent(new Event('change'));
            }
            q('[data-use-prev]').disabled = index === 0;
            q('[data-use-next]').disabled = index === items.length - 1 || !s.done;
            q('.use-feedback').textContent = s.done ? '★ Отлично! Say it aloud.' : '';
            persist();
        }
        function move(next) {
            index = next;
            active = 0;
            lensWord = '';
            if (!spelling) {
                q('[data-lens]').textContent = 'Click any Russian word in the sentence.';
            }
            render();
        }
        all('.use-translation').forEach(x => { x.hidden = true; });
        root.addEventListener('click', event => {
            const button = event.target.closest('button');
            if (!button || !root.contains(button)) return;
            const d = button.dataset;
            const item = current();
            const s = state();
            const answer = item.dataset.answer;
            if ('useTab' in d) {
                move(items.findIndex(x => x.dataset.group === d.useTab));
            } else if ('usePrev' in d) {
                move(Math.max(0, index - 1));
            } else if ('useNext' in d) {
                move(Math.min(items.length - 1, index + 1));
            } else if ('useReset' in d) {
                if (!confirm('Reset this challenge only?')) return;
                delete saved[current().dataset.useItem];
                active = 0;
                const hint = item.querySelector('.use-hint');
                if (hint) hint.textContent = '';
                render();
            } else if ('speak' in d || 'slow' in d) {
                let text = item.dataset.audio;
                if (!spelling && text.includes('___')) {
                    s.values.forEach(value => { text = text.replace('___', value || '…'); });
                    text = text.replaceAll('___', '…');
                }
                speak(text, 'slow' in d);
            } else if ('advancedHint' in d && spelling && item.dataset.group === '1') {
                const maximum = item.querySelectorAll('[data-spelling-hint]').length;
                s.hints = Math.min((s.hints || 0) + 1, maximum);
                render();
            } else if ('hint' in d) {
                item.querySelector('.use-hint').textContent = item.querySelector('.use-hint').dataset.meaning;
                const missing = [...item.querySelectorAll('[data-letter-slot]')].filter(x => !x.dataset.fixed);
                const i = missing.findIndex((x, k) => !s.values[k]);
                if (i >= 0) s.values[i] = answer[Number(missing[i].dataset.letterSlot)];
                render();
            } else if ('key' in d && !s.done) {
                const missing = [...item.querySelectorAll('[data-letter-slot]')].filter(x => !x.dataset.fixed);
                if (d.key === 'Clear') s.values = [];
                else if (d.key === 'Backspace') s.values.pop();
                else if (s.values.length < missing.length) s.values.push(d.key);
                render();
            } else if ('blank' in d) {
                active = Number(d.blank);
                render();
            } else if ('choice' in d && !s.done) {
                s.values[active] = d.choice;
                if (item.querySelectorAll('[data-blank]').length === 2) active = 1 - active;
                render();
            } else if ('reveal' in d) {
                const translation = item.querySelector('.use-translation');
                translation.hidden = !translation.hidden;
                button.textContent = translation.hidden ? 'Reveal English' : 'Hide English';
            } else if ('vocab' in d) {
                lensWord = d.vocab;
                q('[data-lens]').textContent = `${d.vocab} — ${d.meaning}`;
                speak(lensWord, false);
            } else if ('lensAudio' in d || 'lensSlow' in d) {
                speak(lensWord, 'lensSlow' in d);
            } else if ('useCheck' in d) {
                let actual;
                if (spelling) {
                    let k = 0;
                    actual = [...item.querySelectorAll('[data-letter-slot]')].map(x => x.dataset.fixed || s.values[k++] || '_').join('');
                } else {
                    actual = s.values.join('|');
                }
                s.done = actual === answer;
                render();
                if (!s.done) {
                    q('.use-feedback').textContent = !spelling && answer.includes('|') ? answer.split('|').map((x, i) => `Connector ${i + 1}: ${s.values[i] === x ? 'Correct' : 'Try again'}`).join(' · ') : 'Not quite. Try again.';
                }
            }
        });
        render();
    });
})();

/* USE Activity 3 — compositional sentence workshop */
(() => {
    const root = document.querySelector('#writing-1.sw');
    if (!root) return;
    const q = selector => root.querySelector(selector);
    const all = selector => [...root.querySelectorAll(selector)];
    const key = 'alphabet-sentence-workshop-v2';
    let saved = { tab: 0, drafts: [[], [], []], collections: [[], [], []], guided: [0, 0, 0] };
    try {
        const previous = JSON.parse(localStorage.getItem(key));
        if (previous && previous.drafts && previous.collections && previous.guided) saved = previous;
    } catch (error) {
        console.warn('Workshop progress could not be loaded.', error);
    }
    const guides = [
    [
        "Мама здесь.",
        "Папа там.",
        "Он там.",
        "Она здесь."
    ],
    [
        "Моя книга здесь.",
        "Мой брат не там.",
        "Мама и папа здесь.",
        "Моя собака там."
    ],
    [
        "Мой кот здесь, а моя собака там.",
        "Моя мама и мой папа здесь.",
        "Мой брат здесь, но моя сестра там.",
        "Сегодня моя мама здесь, а мой папа там."
    ]
];
    const prompts = [
        [
            "Mom is here!",
            "Dad is there.",
            "He is there.",
            "She is here."
        ],
        [
            "My book is here.",
            "My brother is not there.",
            "Mom and Dad are here.",
            "My dog is there."
        ],
        [
            "My cat is here, and my dog is there.",
            "My mom and my dad are here.",
            "My brother is here, but my sister is there.",
            "Today my mom is here, and my dad is there."
        ]
    ];
    const lastAccepted = ['', '', ''];
    const limits = [[2, 2], [3, 5], [6, Infinity]];
    const words = () => saved.drafts[saved.tab];
    const feedback = message => { q('.sw-feedback').textContent = message; };
    const genders = {
        кот: 0, дом: 0, папа: 0, брат: 0, город: 0,
        собака: 1, книга: 1, мама: 1, сестра: 1, школа: 1,
        москва: 1, ручка: 1, сумка: 1, дверь: 1, окно: 2,
        жук: 0, зонт: 0, хлеб: 0, цирк: 0, сыр: 0, щенок: 0, подъезд: 0, экран: 0,
        жаба: 1, коза: 1, щётка: 1, юбка: 1,
        яйцо: 2, ухо: 2, мыло: 2, эхо: 2
    };
    const possessives = [ ['мой', 'моя', 'моё'], ['наш', 'наша', 'наше'], ['твой', 'твоя', 'твоё'], ['ваш', 'ваша', 'ваше'] ];
    const adjectives = [ ['хороший', 'хорошая', 'хорошее'], ['маленький', 'маленькая', 'маленькое'], ['большой', 'большая', 'большое'] ];
    const modifiers = [...possessives, ...adjectives];
    const pronouns = ['я', 'ты', 'вы', 'он', 'она', 'они', 'мы'];
    const places = ['здесь', 'там'];
    const times = ['сегодня', 'вчера', 'завтра'];
    const conjunctions = ['и', 'а', 'но'];
    function format(tokens) {
        let result = tokens.map((word, index) => index && ['а', 'но'].includes(word) ? ', ' + word : (index ? ' ' : '') + word).join('');
        return result ? result[0].toUpperCase() + result.slice(1) + '.' : '';
    }
    function validate(input) {
        const tokens = input.map(word => word.toLowerCase());
        if (tokens.length < 2) return { ok: false, message: 'Add more words to express a complete thought.' };
        for (let i = 0; i < tokens.length - 1; i++) {
            const group = modifiers.find(forms => forms.includes(tokens[i]));
            if (!group) continue;
            let j = i + 1;
            while (j < tokens.length && modifiers.some(forms => forms.includes(tokens[j]))) j++;
            if (Object.hasOwn(genders, tokens[j]) && group[genders[tokens[j]]] !== tokens[i]) {
                return { ok: false, message: `Check agreement: use ${group[genders[tokens[j]]]} with ${tokens[j]}.` };
            }
        }
        if (conjunctions.includes(tokens[0]) || conjunctions.includes(tokens.at(-1))) return { ok: false, message: 'A connector needs a thought or word on both sides.' };
        // Parse noun phrases, coordinated subjects, predicates and time/place phrases.
        // Unsupported constructions are not automatically declared incorrect.
        function nounPhrase(part) {
            if (part.length === 1 && (pronouns.includes(part[0]) || Object.hasOwn(genders, part[0]))) return true;
            const noun = part.at(-1);
            if (!Object.hasOwn(genders, noun)) return false;
            const before = part.slice(0, -1);
            return before.length > 0 && before.every(word => modifiers.some(forms => forms[genders[noun]] === word)) && new Set(before.map(word => modifiers.findIndex(forms => forms.includes(word)))).size === before.length && before.filter(word => possessives.some(forms => forms.includes(word))).length <= 1;
        }
        function subject(part) {
            const groups = [[]];
            for (const word of part) {
                if (word === 'и') groups.push([]);
                else groups.at(-1).push(word);
            }
            return groups.every(nounPhrase);
        }
        function predicate(part) {
            const core = part[0] === 'не' ? part.slice(1) : part;
            return (core.length === 1 && places.includes(core[0])) ||
                (core.length === 2 && core[0] === 'вон' && core[1] === 'там');
        }
        function clause(part) {
            if (!part.length) return false;
            const core = part.filter(word => !times.includes(word));
            if (core.length === 2 && core.some(word => ['можно', 'нельзя'].includes(word)) && core.some(word => places.includes(word))) return true;
            if (core.length === 2 && core.some(word => places.includes(word)) && core.some(word => possessives.some(forms => forms.includes(word)))) return true;
            if (core.length === 1 && ['можно', 'нельзя'].includes(core[0]) && core.length < part.length) return true;
            for (let i = 1; i < core.length; i++) {
                if ((subject(core.slice(0, i)) && predicate(core.slice(i))) || (predicate(core.slice(0, i)) && subject(core.slice(i)))) return true;
                const left = core.slice(0, i);
                const right = core.slice(i);
                const noun = left.at(-1);
                const gender = Object.hasOwn(genders, noun) ? genders[noun] : ({ он: 0, она: 1 })[noun];
                const adj = right[0] === 'не' ? right.slice(1) : right;
                if (subject(left) && adj.length === 1 && adjectives.some(forms => forms[gender] === adj[0])) return true;
                const rightGender = genders[right.at(-1)] ?? ({ он: 0, она: 1 })[right.at(-1)];
                if (subject(right) && left.length === 1 && adjectives.some(forms => forms[rightGender] === left[0])) return true;
                if (subject(left) && right.length === 1 && possessives.some(forms => forms[gender] === right[0])) return true;
                if (subject(right) && left.length === 1 && possessives.some(forms => forms[rightGender] === left[0])) return true;
                if (left.length === 1 && pronouns.includes(left[0]) && nounPhrase(right) && Object.hasOwn(genders, right.at(-1))) return true;
            }
            return false;
        }
        const memo = new Map();
        function sequence(start) {
            if (memo.has(start)) return memo.get(start);
            let valid = clause(tokens.slice(start));
            for (let i = start + 1; !valid && i < tokens.length - 1; i++) {
                if (conjunctions.includes(tokens[i]) && clause(tokens.slice(start, i)) && sequence(i + 1)) valid = true;
            }
            memo.set(start, valid);
            return valid;
        }
        if (sequence(0)) return { ok: true, message: '★ Correct! Hear your sentence and say it aloud.' };
        for (let i = 0; i < tokens.length - 2; i++) {
            const group = possessives.find(forms => forms.includes(tokens[i]));
            if (group && places.includes(tokens[i + 1]) && Object.hasOwn(genders, tokens[i + 2])) {
                return { ok: false, message: `Review word order. Try keeping ${tokens[i]} ${tokens[i + 2]} together.` };
            }
        }
        return { ok: false, uncertain: true, message: 'This construction is not recognized by the workshop yet. It may still be valid Russian. Try a different word order or a familiar sentence pattern.' };
    }
    function speak(text, slow) {
        if (!text || !window.speechSynthesis) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ru-RU';
        utterance.rate = slow ? 0.65 : 0.95;
        const voice = speechSynthesis.getVoices().find(item => item.lang.toLowerCase().startsWith('ru'));
        if (voice) utterance.voice = voice;
        speechSynthesis.speak(utterance);
    }
    function render() {
        all('[data-sw-tab]').forEach((button, i) => {
            button.setAttribute('aria-pressed', String(i === saved.tab));
            q(`[data-sw-count="${i}"]`).textContent = `${saved.guided[i] + Math.min(4, saved.collections[i].length)}/8`;
        });
        const step = saved.guided[saved.tab];
        const guided = step < 4;
        q('.sw-guided').hidden = !guided;
        const independentCount = saved.collections[saved.tab].length;
        q('.sw-stage-title').textContent = guided
            ? `Guided Challenge ${step + 1} of 4`
            : independentCount < 4
                ? `Your Turn — Sentence ${independentCount + 1} of 4`
                : 'Tab complete — keep creating!';
        const range = ['exactly 2 words', '3–5 words', '6 or more words (no maximum)'][saved.tab];
        q('.sw-instruction').textContent = guided ? `Construct the English sentence below in Russian using ${range}.` : `You Are the Author! — Вы — автор! Construct your own different sentences using ${range}.` ;
        q('.sw-example-text').textContent = guided ? prompts[saved.tab][step] : '';
        q('.sw-word-count').textContent = `${words().length} words · Target: ${range}`;
        const build = q('.sw-build');
        build.replaceChildren();
        words().forEach((word, i) => {
            // These are learner-created sentence tokens, not authored navigation hotspots.
            const token = document.createElement('span');
            token.textContent = word;
            token.draggable = true;
            token.dataset.swIndex = i;
            token.tabIndex = 0;
            token.title = 'Drag to rearrange or click to remove';
            build.append(token);
        });
        const collection = q('.sw-collection');
        collection.replaceChildren();
        saved.collections[saved.tab].forEach(sentence => {
            const item = document.createElement('li');
            item.textContent = sentence;
            collection.append(item);
        });
        const count = saved.collections.reduce((sum, list, i) => sum + saved.guided[i] + Math.min(4, list.length), 0);
        q('.sw-progress').textContent = `${'★'.repeat(count)}${'☆'.repeat(24 - count)} · ${count}/24 constructions`;
        q('.sw-meter').value = count;
        const checkbox = q('.mark-complete');
        if (checkbox.checked !== (count === 24)) {
            checkbox.checked = count === 24;
            checkbox.dispatchEvent(new Event('change'));
        }
        q('[data-sw-action="prev"]').disabled = saved.tab === 0;
        q('[data-sw-action="next"]').disabled = saved.tab === 2;
        try {
            localStorage.setItem(key, JSON.stringify(saved));
        } catch (error) {
            console.warn('Workshop progress could not be saved.', error);
        }
    }
    function edit() {
        feedback('');
        render();
    }
    root.addEventListener('click', event => {
        const token = event.target.closest('[data-sw-index]');
        if (token) {
            words().splice(Number(token.dataset.swIndex), 1);
            edit();
            return;
        }
        const button = event.target.closest('button');
        if (!button) return;
        const d = button.dataset;
        if ('swWord' in d) {
            words().push(d.swWord);
            edit();
        } else if ('swTab' in d) {
            saved.tab = Number(d.swTab);
            edit();
        } else if (d.swAction === 'check') {
            const [minimum, maximum] = limits[saved.tab];
            if (words().length < minimum || words().length > maximum) {
                feedback(`You have ${words().length} words. This tab requires ${minimum === maximum ? `exactly ${minimum}` : maximum === Infinity ? `at least ${minimum}` : `${minimum}–${maximum}`} words in Russian. Try again.`);
                return;
            }
            const sentence = format(words());
            const step = saved.guided[saved.tab];
            if (step < 4) {
                if (sentence.toLowerCase() !== guides[saved.tab][step].toLowerCase()) {
                    feedback('Not quite. Check your Russian word choices and word order against the English meaning.');
                    return;
                }
                lastAccepted[saved.tab] = sentence;
                saved.guided[saved.tab]++;
                saved.drafts[saved.tab] = [];
                render();
                speak(sentence, false);
                feedback(`★ Correct! ${sentence} Say it aloud. ${step === 3 ? 'Now it is your turn to create four original sentences.' : 'The next guided challenge is ready.'}`);
                return;
            }
            const result = validate(words());
            if (result.ok) {
                if (saved.collections.flat().includes(sentence) || guides.flat().includes(sentence)) {
                    feedback('Correct! Now create a different sentence of your own.');
                    return;
                }
                lastAccepted[saved.tab] = sentence;
                saved.collections[saved.tab].push(sentence);
                saved.drafts[saved.tab] = [];
                render();
                speak(sentence, false);
            }
            feedback(result.ok ? `★ Correct! ${sentence} Say it aloud. ${saved.collections[saved.tab].length === 4 ? 'Tab complete! Continue to the next tab or keep creating.' : 'Build your next original sentence.'}` : result.message);
        } else if (['hear', 'slow'].includes(d.swAction)) {
            speak(format(words()) || lastAccepted[saved.tab], d.swAction === 'slow');
        } else if (d.swAction === 'undo') {
            words().pop();
            edit();
        } else if (d.swAction === 'clear') {
            saved.drafts[saved.tab] = [];
            edit();
        } else if (d.swAction === 'reset') {
            if (!confirm('Reset this tab and its saved sentences?')) return;
            saved.drafts[saved.tab] = [];
            saved.collections[saved.tab] = [];
            saved.guided[saved.tab] = 0;
            edit();
        } else if (['prev', 'next'].includes(d.swAction)) {
            saved.tab = Math.max(0, Math.min(2, saved.tab + (d.swAction === 'next' ? 1 : -1)));
            edit();
        }
    });
    root.addEventListener('keydown', event => {
        const token = event.target.closest('[data-sw-index]');
        if (token && ['Enter', 'Delete', 'Backspace'].includes(event.key)) {
            event.preventDefault();
            words().splice(Number(token.dataset.swIndex), 1);
            edit();
        }
    });
    root.addEventListener('dragstart', event => {
        const tile = event.target.closest('[data-sw-word], [data-sw-index]');
        if (!tile) return;
        event.dataTransfer.setData('application/x-workshop', JSON.stringify(tile.dataset));
        event.dataTransfer.effectAllowed = 'copyMove';
    });
    const build = q('.sw-build');
    build.addEventListener('dragover', event => event.preventDefault());
    build.addEventListener('drop', event => {
        event.preventDefault();
        let data;
        try {
            data = JSON.parse(event.dataTransfer.getData('application/x-workshop'));
        } catch (error) {
            return;
        }
        const target = event.target.closest('[data-sw-index]');
        let index = target ? Number(target.dataset.swIndex) : words().length;
        if ('swIndex' in data) {
            const old = Number(data.swIndex);
            if (!Number.isInteger(old) || old < 0 || old >= words().length) return;
            const word = words().splice(old, 1)[0];
            if (old < index) index--;
            words().splice(index, 0, word);
        } else if (all('[data-sw-word]').some(button => button.dataset.swWord === data.swWord)) {
            words().splice(index, 0, data.swWord);
        }
        edit();
    });
    render();
})();

// Lesson 6 — forgotten letters, using the Lesson 5 discovery controller.
(() => {
    const block = document.getElementById("lesson-6");
    const tiles = [...block.querySelectorAll(".alphabet-tile")];
    const panels = [...block.querySelectorAll(".alphabet-discovery")];
    const progress = document.getElementById("alphabet-b6-discovery-progress");
    const storageKey = "michaels-foundations-alphabet-block6-forgotten-repetitions-v1";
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



(() => {
    const section = document.getElementById("lesson-6");
    section.querySelectorAll(".forgotten-say").forEach((button) => {
        button.addEventListener("click", () => {
            const status = button.closest(".alphabet-discovery").querySelector(".alphabet-audio-status");
            if (!("speechSynthesis" in window)) {
                status.textContent = "Speech synthesis is unavailable.";
                return;
            }
            const synthesis = window.speechSynthesis;
            synthesis.cancel();
            const voice = synthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (!voice) {
                status.textContent = "No Russian voice is available in this browser.";
                return;
            }
            const utterance = new SpeechSynthesisUtterance(button.dataset.word);
            utterance.lang = "ru-RU";
            utterance.voice = voice;
            utterance.rate = Number(button.dataset.rate);
            status.textContent = "Listen and repeat aloud.";
            utterance.onerror = () => {
                status.textContent = "Word audio could not play.";
            };
            synthesis.speak(utterance);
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
})();

// ============================================================
// EXPLORE — DOOR I: THE ENCHANTED LIBRARY NAVIGATION
// ============================================================
(() => {
    const doors = document.getElementById("alphabet-four-doors");
    const library = document.getElementById("alphabet-library");
    const entrance = document.getElementById("alphabet-door-one");
    const screens = [...library.querySelectorAll(".alphabet-library-screen")];

    function showLibraryScreen(targetId) {
        const returningToDoors = targetId === doors.id;
        doors.hidden = !returningToDoors;
        library.hidden = returningToDoors;

        screens.forEach((screen) => {
            screen.hidden = screen.id !== targetId;
        });

        const target = returningToDoors ? doors : library;
        setFoundationActiveStage("explore");
        target.scrollIntoView({ behavior: "smooth", block: "start" });

        if (returningToDoors) {
            entrance.focus({ preventScroll: true });
        } else {
            const screen = document.getElementById(targetId);
            screen.querySelector("button")?.focus({ preventScroll: true });
        }
    }

    entrance.addEventListener("click", () => {
        showLibraryScreen("alphabet-library-menu");
    });

    library.querySelectorAll("[data-library-target]").forEach((button) => {
        button.addEventListener("click", () => {
            showLibraryScreen(button.dataset.libraryTarget);
        });
    });

    document.querySelector('.journey-rail a[href="#alphabet-four-doors"]').addEventListener("click", () => {
        if (doors.hidden) {
            showLibraryScreen(doors.id);
        }
    });
})();


// Door I — Fragmented Manuscript tabs. All controls are authored in HTML.
(() => {
    const screen = document.getElementById("alphabet-library-fragmented");
    const tabs = [...screen.querySelectorAll(".manuscript-tabs [role=tab]")];

    function selectTab(selected) {
        tabs.forEach((tab) => {
            const active = tab === selected;
            tab.setAttribute("aria-selected", String(active));
            tab.tabIndex = active ? 0 : -1;
            document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
        });
    }

    tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => selectTab(tab));
        tab.addEventListener("keydown", (event) => {
            let next = index;
            if (event.key === "ArrowRight") {
                next = (index + 1) % tabs.length;
            } else if (event.key === "ArrowLeft") {
                next = (index + tabs.length - 1) % tabs.length;
            } else if (event.key === "Home") {
                next = 0;
            } else if (event.key === "End") {
                next = tabs.length - 1;
            } else {
                return;
            }
            event.preventDefault();
            selectTab(tabs[next]);
            tabs[next].focus();
        });
    });
})();

// Door I — Restore the Words. All interactive controls exist in HTML.
(() => {
    const panel = document.getElementById("manuscript-panel-words");
    const work = document.getElementById("mw-work");
    const clues = [...panel.querySelectorAll(".mw-clue")];
    const tiles = [...work.querySelectorAll(".mw-tile")];
    const slots = [...work.querySelectorAll(".mw-slot")];
    const feedback = document.getElementById("mw-feedback");
    const key = "alphabet-manuscript-words-v1";
    let done = new Set();
    let index = 0;
    let placed = [];
    let letters = [];
    let solved = false;
    try {
        done = new Set(JSON.parse(localStorage.getItem(key) || "[]"));
    } catch (error) {
        done = new Set();
    }
    function answer() {
        return clues[index].dataset.answer.toUpperCase().replaceAll(" ", "");
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify([...done]));
        } catch (error) {
            console.warn("Manuscript progress could not be saved.", error);
        }
    }
    function draw() {
        tiles.forEach((tile, n) => {
            tile.hidden = n >= letters.length;
            tile.textContent = letters[n] || "";
            tile.disabled = solved || placed.includes(n);
        });
        slots.forEach((slot, n) => {
            slot.hidden = n >= letters.length;
            slot.textContent = letters[placed[n]] || "";
            slot.disabled = solved;
        });
        document.getElementById("mw-progress").textContent = `${index + 1}/6 · ${done.size}/6 restored${done.size === 6 ? " ★" : ""}`;
        document.getElementById("mw-prev").disabled = index === 0;
        document.getElementById("mw-next").disabled = !solved || index === clues.length - 1;
    }
    function start() {
        clues.forEach((clue, n) => {
            clue.hidden = n !== index;
        });
        letters = [...answer()];
        for (let n = letters.length - 1; n > 0; n -= 1) {
            const k = Math.floor(Math.random() * (n + 1));
            [letters[n], letters[k]] = [letters[k], letters[n]];
        }
        if (letters.join("") === answer()) {
            letters.push(letters.shift());
        }
        placed = Array(letters.length).fill(null);
        solved = false;
        feedback.textContent = "";
        if (done.has(index)) {
            [...answer()].forEach((letter, n) => {
                placed[n] = letters.findIndex((value, k) => value === letter && !placed.includes(k));
            });
            check();
        }
        draw();
    }
    function check() {
        if (placed.every((n) => n !== null)) {
            if (placed.map((n) => letters[n]).join("") === answer()) {
                solved = true;
                done.add(index);
                save();
                const phrase = clues[index].dataset.answer;
                feedback.textContent = `Correct! ${phrase} — ${phrase.split(" ")[0]} agrees with the ${clues[index].dataset.gender} noun. Say it aloud!`;
            } else {
                feedback.textContent = "Not quite. Click a placed letter to return it, then try again.";
            }
        } else {
            feedback.textContent = "";
        }
        draw();
    }
    function place(tile, position) {
        if (solved || placed.includes(tile) || position < 0 || position >= letters.length || tile >= letters.length) {
            return;
        }
        placed[position] = tile;
        check();
    }
    tiles.forEach((tile, n) => {
        tile.addEventListener("click", () => place(n, placed.indexOf(null)));
        tile.addEventListener("dragstart", (event) => {
            event.dataTransfer.setData("text/manuscript-tile", String(n));
        });
    });
    slots.forEach((slot, n) => {
        slot.addEventListener("click", () => {
            if (!solved) {
                placed[n] = null;
                check();
            }
        });
        slot.addEventListener("dragover", (event) => event.preventDefault());
        slot.addEventListener("drop", (event) => {
            event.preventDefault();
            const value = event.dataTransfer.getData("text/manuscript-tile");
            if (/^[0-6]$/.test(value)) {
                place(Number(value), n);
            }
        });
    });
    panel.querySelectorAll("[data-mw-audio]").forEach((button) => {
        button.addEventListener("click", () => {
            if (!window.speechSynthesis) {
                feedback.textContent = "Russian audio is unavailable in this browser.";
                return;
            }
            speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(clues[index].dataset.answer);
            utterance.lang = "ru-RU";
            utterance.rate = Number(button.dataset.mwAudio);
            const voices = speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith("ru"));
            const voice = voices.find((voice) => /female|irina|svetlana|milena/i.test(voice.name)) || voices[0];
            if (voice) {
                utterance.voice = voice;
            }
            speechSynthesis.speak(utterance);
        });
    });
    document.getElementById("mw-prev").addEventListener("click", () => {
        if (index > 0) {
            index -= 1;
            start();
        }
    });
    document.getElementById("mw-next").addEventListener("click", () => {
        if (solved && index < clues.length - 1) {
            index += 1;
            start();
        }
    });
    document.getElementById("mw-reset").addEventListener("click", () => {
        if (window.confirm("Reset all six Restore the Words exercises?")) {
            done.clear();
            save();
            index = 0;
            start();
        }
    });
    const observer = new MutationObserver(() => {
        work.hidden = panel.hidden;
    });
    observer.observe(panel, { attributes: true, attributeFilter: ["hidden"] });
    const first = clues.findIndex((clue, n) => !done.has(n));
    index = first < 0 ? 0 : first;
    start();
})();

// Door I — Restore the Phrases. All interactive controls exist in HTML.
(() => {
    const panel = document.getElementById("manuscript-panel-phrases");
    const work = document.getElementById("mp-work");
    const clues = [...panel.querySelectorAll(".mp-clue")];
    const tiles = [...work.querySelectorAll(".mp-tile")];
    const slots = [...work.querySelectorAll(".mp-slot")];
    const feedback = document.getElementById("mp-feedback");
    const key = "alphabet-manuscript-phrases-v1";
    let done = new Set();
    let index = 0;
    let placed = [];
    let letters = [];
    let solved = false;
    try {
        done = new Set(JSON.parse(localStorage.getItem(key) || "[]"));
    } catch (error) {
        done = new Set();
    }
    function answer() {
        return clues[index].dataset.answer.toUpperCase().replaceAll(" ", "");
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify([...done]));
        } catch (error) {
            console.warn("Manuscript progress could not be saved.", error);
        }
    }
    function draw() {
        tiles.forEach((tile, n) => {
            tile.hidden = n >= letters.length;
            tile.textContent = letters[n] || "";
            tile.disabled = solved || placed.includes(n);
        });
        slots.forEach((slot, n) => {
            slot.hidden = n >= letters.length;
            const words = clues[index].dataset.answer.split(" ");
            slot.classList.toggle("mp-gap", n === words[0].length || n === words[0].length + words[1].length);
            slot.textContent = letters[placed[n]] || "";
            slot.disabled = solved;
        });
        document.getElementById("mp-progress").textContent = `${index + 1}/6 · ${done.size}/6 restored${done.size === 6 ? " ★" : ""}`;
        document.getElementById("mp-prev").disabled = index === 0;
        document.getElementById("mp-next").disabled = !solved || index === clues.length - 1;
    }
    function start() {
        clues.forEach((clue, n) => {
            clue.hidden = n !== index;
            clue.querySelectorAll("details").forEach((detail) => {
                detail.open = false;
            });
            clue.dataset.hintLevel = "0";
            clue.querySelector(".mp-spelling-output").textContent = "";
            clue.querySelector(".mp-spelling").textContent = "Spelling hint";
        });
        letters = [...answer()];
        for (let n = letters.length - 1; n > 0; n -= 1) {
            const k = Math.floor(Math.random() * (n + 1));
            [letters[n], letters[k]] = [letters[k], letters[n]];
        }
        if (letters.join("") === answer()) {
            letters.push(letters.shift());
        }
        placed = Array(letters.length).fill(null);
        solved = false;
        feedback.textContent = "";
        if (done.has(index)) {
            [...answer()].forEach((letter, n) => {
                placed[n] = letters.findIndex((value, k) => value === letter && !placed.includes(k));
            });
            check();
        }
        draw();
    }
    function check() {
        if (placed.every((n) => n !== null)) {
            if (placed.map((n) => letters[n]).join("") === answer()) {
                solved = true;
                done.add(index);
                save();
                const phrase = clues[index].dataset.answer;
                feedback.textContent = `Correct! ${phrase} — The possessive and adjective agree with the ${clues[index].dataset.gender} noun. Say it aloud!`;
            } else {
                feedback.textContent = "Not quite. Click a placed letter to return it, then try again.";
            }
        } else {
            feedback.textContent = "";
        }
        draw();
    }
    function place(tile, position) {
        if (solved || placed.includes(tile) || position < 0 || position >= letters.length || tile < 0 || tile >= letters.length) {
            return;
        }
        placed[position] = tile;
        check();
    }
    tiles.forEach((tile, n) => {
        tile.addEventListener("click", () => place(n, placed.indexOf(null)));
        tile.addEventListener("dragstart", (event) => {
            event.dataTransfer.setData("text/manuscript-phrase-tile", String(n));
        });
    });
    slots.forEach((slot, n) => {
        slot.addEventListener("click", () => {
            if (!solved) {
                placed[n] = null;
                check();
            }
        });
        slot.addEventListener("dragover", (event) => event.preventDefault());
        slot.addEventListener("drop", (event) => {
            event.preventDefault();
            const value = event.dataTransfer.getData("text/manuscript-phrase-tile");
            if (/^\d+$/.test(value)) {
                place(Number(value), n);
            }
        });
    });
    clues.forEach((clue) => {
        const details = [...clue.querySelectorAll("details")];
        const output = clue.querySelector(".mp-spelling-output");
        const button = clue.querySelector(".mp-spelling");
        details.forEach((detail) => {
            detail.addEventListener("toggle", () => {
                if (detail.open) {
                    details.forEach((other) => {
                        if (other !== detail) {
                            other.open = false;
                        }
                    });
                    output.textContent = "";
                }
            });
        });
        button.addEventListener("click", () => {
            details.forEach((detail) => {
                detail.open = false;
            });
            const level = Number(clue.dataset.hintLevel || 0) % 3 + 1;
            clue.dataset.hintLevel = String(level);
            output.textContent = clue.dataset.answer.toUpperCase().split(" ").map((word) => {
                return [...word].map((letter, n) => {
                    const reveal = n === 0 || (level >= 2 && /[АЕЁИОУЫЭЮЯ]/.test(letter)) || (level >= 3 && n === word.length - 1);
                    return reveal ? letter : "_";
                }).join("");
            }).join(" · ");
            button.textContent = level === 3 ? "Spelling hint (start over)" : `More spelling help (${level}/3)`;
        });
    });
    panel.querySelectorAll("[data-mp-audio]").forEach((button) => {
        button.addEventListener("click", () => {
            if (!window.speechSynthesis) {
                feedback.textContent = "Russian audio is unavailable in this browser.";
                return;
            }
            speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(button.dataset.mpWord || clues[index].dataset.answer);
            utterance.lang = "ru-RU";
            utterance.rate = Number(button.dataset.mpAudio);
            const voices = speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith("ru"));
            const voice = voices.find((voice) => /female|irina|svetlana|milena/i.test(voice.name)) || voices[0];
            if (voice) {
                utterance.voice = voice;
            }
            speechSynthesis.speak(utterance);
        });
    });
    document.getElementById("mp-prev").addEventListener("click", () => {
        if (index > 0) {
            index -= 1;
            start();
        }
    });
    document.getElementById("mp-next").addEventListener("click", () => {
        if (solved && index < clues.length - 1) {
            index += 1;
            start();
        }
    });
    document.getElementById("mp-reset").addEventListener("click", () => {
        if (window.confirm("Reset all six Restore the Phrases exercises?")) {
            done.clear();
            save();
            index = 0;
            start();
        }
    });
    const observer = new MutationObserver(() => {
        work.hidden = panel.hidden;
    });
    observer.observe(panel, { attributes: true, attributeFilter: ["hidden"] });
    const first = clues.findIndex((clue, n) => !done.has(n));
    index = first < 0 ? 0 : first;
    start();
})();

// Door I — Restore the Sentences. All interactive controls exist in HTML.
(() => {
    const panel = document.getElementById("manuscript-panel-sentences");
    const work = document.getElementById("ms-work");
    const clues = [...panel.querySelectorAll(".ms-clue")];
    const tiles = [...work.querySelectorAll(".ms-tile")];
    const slots = [...work.querySelectorAll(".ms-slot")];
    const feedback = document.getElementById("ms-feedback");
    const key = "alphabet-manuscript-sentences-v1";
    let done = new Set();
    let index = 0;
    let placed = [];
    let letters = [];
    let solved = false;
    try {
        done = new Set(JSON.parse(localStorage.getItem(key) || "[]"));
    } catch (error) {
        done = new Set();
    }
    function answer() {
        return clues[index].dataset.answer.toUpperCase().replace(/[^А-ЯЁ]/g, "");
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify([...done]));
        } catch (error) {
            console.warn("Manuscript progress could not be saved.", error);
        }
    }
    function draw() {
        tiles.forEach((tile, n) => {
            tile.hidden = n >= letters.length;
            tile.textContent = letters[n] || "";
            tile.disabled = solved || placed.includes(n);
        });
        slots.forEach((slot, n) => {
            slot.hidden = n >= letters.length;
            const words = clues[index].dataset.answer.split(" ");
            let boundary = 0;
            const boundaries = words.slice(0, -1).map((word) => {
                boundary += word.length;
                return boundary;
            });
            slot.classList.toggle("ms-gap", boundaries.includes(n));
            slot.textContent = letters[placed[n]] || "";
            slot.disabled = solved;
        });
        document.getElementById("ms-progress").textContent = `${index + 1}/6 · ${done.size}/6 restored${done.size === 6 ? " ★" : ""}`;
        document.getElementById("ms-prev").disabled = index === 0;
        document.getElementById("ms-next").disabled = !solved || index === clues.length - 1;
    }
    function start() {
        clues.forEach((clue, n) => {
            clue.hidden = n !== index;
            clue.querySelectorAll("details").forEach((detail) => {
                detail.open = false;
            });
            clue.dataset.hintLevel = "0";
            clue.querySelector(".ms-spelling-output").textContent = "";
            clue.querySelector(".ms-spelling").textContent = "Spelling hint";
        });
        letters = [...answer()];
        for (let n = letters.length - 1; n > 0; n -= 1) {
            const k = Math.floor(Math.random() * (n + 1));
            [letters[n], letters[k]] = [letters[k], letters[n]];
        }
        if (letters.join("") === answer()) {
            letters.push(letters.shift());
        }
        placed = Array(letters.length).fill(null);
        solved = false;
        feedback.textContent = "";
        if (done.has(index)) {
            [...answer()].forEach((letter, n) => {
                placed[n] = letters.findIndex((value, k) => value === letter && !placed.includes(k));
            });
            check();
        }
        draw();
    }
    function check() {
        if (placed.every((n) => n !== null)) {
            if (placed.map((n) => letters[n]).join("") === answer()) {
                solved = true;
                done.add(index);
                save();
                const phrase = clues[index].dataset.answer;
                feedback.textContent = `Correct! ${phrase} — ${clues[index].dataset.grammar} Say it aloud!`;
            } else {
                feedback.textContent = "Not quite. Click a placed letter to return it, then try again.";
            }
        } else {
            feedback.textContent = "";
        }
        draw();
    }
    function place(tile, position) {
        if (solved || placed.includes(tile) || position < 0 || position >= letters.length || tile < 0 || tile >= letters.length) {
            return;
        }
        placed[position] = tile;
        check();
    }
    tiles.forEach((tile, n) => {
        tile.addEventListener("click", () => place(n, placed.indexOf(null)));
        tile.addEventListener("dragstart", (event) => {
            event.dataTransfer.setData("text/manuscript-sentences-tile", String(n));
        });
    });
    slots.forEach((slot, n) => {
        slot.addEventListener("click", () => {
            if (!solved) {
                placed[n] = null;
                check();
            }
        });
        slot.addEventListener("dragover", (event) => event.preventDefault());
        slot.addEventListener("drop", (event) => {
            event.preventDefault();
            const value = event.dataTransfer.getData("text/manuscript-sentences-tile");
            if (/^\d+$/.test(value)) {
                place(Number(value), n);
            }
        });
    });
    clues.forEach((clue) => {
        const details = [...clue.querySelectorAll("details")];
        const output = clue.querySelector(".ms-spelling-output");
        const button = clue.querySelector(".ms-spelling");
        details.forEach((detail) => {
            detail.addEventListener("toggle", () => {
                if (detail.open) {
                    details.forEach((other) => {
                        if (other !== detail) {
                            other.open = false;
                        }
                    });
                    output.textContent = "";
                }
            });
        });
        button.addEventListener("click", () => {
            details.forEach((detail) => {
                detail.open = false;
            });
            const level = Number(clue.dataset.hintLevel || 0) % 3 + 1;
            clue.dataset.hintLevel = String(level);
            output.textContent = clue.dataset.answer.toUpperCase().split(" ").map((word) => {
                return [...word].map((letter, n) => {
                    const reveal = n === 0 || (level >= 2 && /[АЕЁИОУЫЭЮЯ]/.test(letter)) || (level >= 3 && n === word.length - 1);
                    return reveal || /[.?]/.test(letter) ? letter : "_";
                }).join("");
            }).join(" · ");
            button.textContent = level === 3 ? "Spelling hint (start over)" : `More spelling help (${level}/3)`;
        });
    });
    panel.querySelectorAll("[data-ms-audio]").forEach((button) => {
        button.addEventListener("click", () => {
            if (!window.speechSynthesis) {
                feedback.textContent = "Russian audio is unavailable in this browser.";
                return;
            }
            speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(button.dataset.msWord || clues[index].dataset.answer);
            utterance.lang = "ru-RU";
            utterance.rate = Number(button.dataset.msAudio);
            const voices = speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith("ru"));
            const voice = voices.find((voice) => /female|irina|svetlana|milena/i.test(voice.name)) || voices[0];
            if (voice) {
                utterance.voice = voice;
            }
            speechSynthesis.speak(utterance);
        });
    });
    document.getElementById("ms-prev").addEventListener("click", () => {
        if (index > 0) {
            index -= 1;
            start();
        }
    });
    document.getElementById("ms-next").addEventListener("click", () => {
        if (solved && index < clues.length - 1) {
            index += 1;
            start();
        }
    });
    document.getElementById("ms-reset").addEventListener("click", () => {
        if (window.confirm("Reset all six Restore the Sentences exercises?")) {
            done.clear();
            save();
            index = 0;
            start();
        }
    });
    const observer = new MutationObserver(() => {
        work.hidden = panel.hidden;
    });
    observer.observe(panel, { attributes: true, attributeFilter: ["hidden"] });
    const first = clues.findIndex((clue, n) => !done.has(n));
    index = first < 0 ? 0 : first;
    start();
})();

// Door I — Restore the Questions. All interactive controls exist in HTML.
(() => {
    const panel = document.getElementById("manuscript-panel-questions");
    const work = document.getElementById("mq-work");
    const clues = [...panel.querySelectorAll(".mq-clue")];
    const tiles = [...work.querySelectorAll(".mq-tile")];
    const slots = [...work.querySelectorAll(".mq-slot")];
    const feedback = document.getElementById("mq-feedback");
    const key = "alphabet-manuscript-questions-v1";
    let done = new Set();
    let index = 0;
    let placed = [];
    let letters = [];
    let solved = false;
    try {
        done = new Set(JSON.parse(localStorage.getItem(key) || "[]"));
    } catch (error) {
        done = new Set();
    }
    function answer() {
        return clues[index].dataset.answer.toUpperCase().replace(/[^А-ЯЁ]/g, "");
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify([...done]));
        } catch (error) {
            console.warn("Manuscript progress could not be saved.", error);
        }
    }
    function draw() {
        tiles.forEach((tile, n) => {
            tile.hidden = n >= letters.length;
            tile.textContent = letters[n] || "";
            tile.disabled = solved || placed.includes(n);
        });
        slots.forEach((slot, n) => {
            slot.hidden = n >= letters.length;
            const words = clues[index].dataset.answer.split(" ");
            let boundary = 0;
            const boundaries = words.slice(0, -1).map((word) => {
                boundary += word.length;
                return boundary;
            });
            slot.classList.toggle("mq-gap", boundaries.includes(n));
            slot.textContent = letters[placed[n]] || "";
            slot.disabled = solved;
        });
        document.getElementById("mq-progress").textContent = `${index + 1}/6 · ${done.size}/6 restored${done.size === 6 ? " ★" : ""}`;
        document.getElementById("mq-prev").disabled = index === 0;
        document.getElementById("mq-next").disabled = !solved || index === clues.length - 1;
    }
    function start() {
        clues.forEach((clue, n) => {
            clue.hidden = n !== index;
            clue.querySelectorAll("details").forEach((detail) => {
                detail.open = false;
            });
            clue.dataset.hintLevel = "0";
            clue.querySelector(".mq-spelling-output").textContent = "";
            clue.querySelector(".mq-spelling").textContent = "Spelling hint";
        });
        letters = [...answer()];
        for (let n = letters.length - 1; n > 0; n -= 1) {
            const k = Math.floor(Math.random() * (n + 1));
            [letters[n], letters[k]] = [letters[k], letters[n]];
        }
        if (letters.join("") === answer()) {
            letters.push(letters.shift());
        }
        placed = Array(letters.length).fill(null);
        solved = false;
        feedback.textContent = "";
        if (done.has(index)) {
            [...answer()].forEach((letter, n) => {
                placed[n] = letters.findIndex((value, k) => value === letter && !placed.includes(k));
            });
            check();
        }
        draw();
    }
    function check() {
        if (placed.every((n) => n !== null)) {
            if (placed.map((n) => letters[n]).join("") === answer()) {
                solved = true;
                done.add(index);
                save();
                const phrase = clues[index].dataset.answer;
                feedback.textContent = `Correct! ${phrase} — ${clues[index].dataset.grammar} Say it aloud!`;
            } else {
                feedback.textContent = "Not quite. Click a placed letter to return it, then try again.";
            }
        } else {
            feedback.textContent = "";
        }
        draw();
    }
    function place(tile, position) {
        if (solved || placed.includes(tile) || position < 0 || position >= letters.length || tile < 0 || tile >= letters.length) {
            return;
        }
        placed[position] = tile;
        check();
    }
    tiles.forEach((tile, n) => {
        tile.addEventListener("click", () => place(n, placed.indexOf(null)));
        tile.addEventListener("dragstart", (event) => {
            event.dataTransfer.setData("text/manuscript-questions-tile", String(n));
        });
    });
    slots.forEach((slot, n) => {
        slot.addEventListener("click", () => {
            if (!solved) {
                placed[n] = null;
                check();
            }
        });
        slot.addEventListener("dragover", (event) => event.preventDefault());
        slot.addEventListener("drop", (event) => {
            event.preventDefault();
            const value = event.dataTransfer.getData("text/manuscript-questions-tile");
            if (/^\d+$/.test(value)) {
                place(Number(value), n);
            }
        });
    });
    clues.forEach((clue) => {
        const details = [...clue.querySelectorAll("details")];
        const output = clue.querySelector(".mq-spelling-output");
        const button = clue.querySelector(".mq-spelling");
        details.forEach((detail) => {
            detail.addEventListener("toggle", () => {
                if (detail.open) {
                    details.forEach((other) => {
                        if (other !== detail) {
                            other.open = false;
                        }
                    });
                    output.textContent = "";
                }
            });
        });
        button.addEventListener("click", () => {
            details.forEach((detail) => {
                detail.open = false;
            });
            const level = Number(clue.dataset.hintLevel || 0) % 3 + 1;
            clue.dataset.hintLevel = String(level);
            output.textContent = clue.dataset.answer.toUpperCase().split(" ").map((word) => {
                return [...word].map((letter, n) => {
                    const reveal = n === 0 || (level >= 2 && /[АЕЁИОУЫЭЮЯ]/.test(letter)) || (level >= 3 && n === word.length - 1);
                    return reveal || /[.?]/.test(letter) ? letter : "_";
                }).join("");
            }).join(" · ");
            button.textContent = level === 3 ? "Spelling hint (start over)" : `More spelling help (${level}/3)`;
        });
    });
    panel.querySelectorAll("[data-mq-audio]").forEach((button) => {
        button.addEventListener("click", () => {
            if (!window.speechSynthesis) {
                feedback.textContent = "Russian audio is unavailable in this browser.";
                return;
            }
            speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(button.dataset.mqWord || clues[index].dataset.answer);
            utterance.lang = "ru-RU";
            utterance.rate = Number(button.dataset.mqAudio);
            const voices = speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith("ru"));
            const voice = voices.find((voice) => /female|irina|svetlana|milena/i.test(voice.name)) || voices[0];
            if (voice) {
                utterance.voice = voice;
            }
            speechSynthesis.speak(utterance);
        });
    });
    document.getElementById("mq-prev").addEventListener("click", () => {
        if (index > 0) {
            index -= 1;
            start();
        }
    });
    document.getElementById("mq-next").addEventListener("click", () => {
        if (solved && index < clues.length - 1) {
            index += 1;
            start();
        }
    });
    document.getElementById("mq-reset").addEventListener("click", () => {
        if (window.confirm("Reset all six Restore the Questions exercises?")) {
            done.clear();
            save();
            index = 0;
            start();
        }
    });
    const observer = new MutationObserver(() => {
        work.hidden = panel.hidden;
    });
    observer.observe(panel, { attributes: true, attributeFilter: ["hidden"] });
    const first = clues.findIndex((clue, n) => !done.has(n));
    index = first < 0 ? 0 : first;
    start();
})();


// Door I — independent learning center shell navigation.
(() => {
    document.querySelectorAll(".library-center").forEach((screen) => {
        const tabs = [...screen.querySelectorAll(".center-tabs [role=tab]")];

        function selectTab(selected) {
            tabs.forEach((tab) => {
                const active = tab === selected;
                tab.setAttribute("aria-selected", String(active));
                tab.tabIndex = active ? 0 : -1;
                document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
            });
        }

        tabs.forEach((tab, index) => {
            tab.addEventListener("click", () => selectTab(tab));
            tab.addEventListener("keydown", (event) => {
                let next = index;
                if (event.key === "ArrowRight") {
                    next = (index + 1) % tabs.length;
                } else if (event.key === "ArrowLeft") {
                    next = (index + tabs.length - 1) % tabs.length;
                } else if (event.key === "Home") {
                    next = 0;
                } else if (event.key === "End") {
                    next = tabs.length - 1;
                } else {
                    return;
                }
                event.preventDefault();
                selectTab(tabs[next]);
                tabs[next].focus();
            });
        });
    });
})();

// Forgotten Words — all controls are authored in HTML.
(() => {
    const root = document.getElementById("alphabet-library-forgotten");
    const screens = [...root.querySelectorAll(".fw-exercise")];
    const tiles = [...root.querySelectorAll(".fw-tile")];
    const storageKey = "alphabet-forgotten-words-v1";
    let saved = {};
    let active = null;
    let index = 0;
    try {
        saved = JSON.parse(localStorage.getItem(storageKey) || "{}") || {};
    } catch (error) {
        saved = {};
    }
    // Exercise 4 has a new vocabulary set; migrate its old index-based progress once.
    if (saved.missingWordRevision !== 2) {
        delete saved["0-3"];
        saved.missingWordRevision = 2;
        try {
            localStorage.setItem(storageKey, JSON.stringify(saved));
        } catch (error) {
            console.warn("Missing Word progress migration could not be saved.", error);
        }
    }
    if (saved.masteryRevision !== 1) {
        delete saved["0-5"];
        saved.masteryRevision = 1;
        try {
            localStorage.setItem(storageKey, JSON.stringify(saved));
        } catch (error) {
            console.warn("Mastery migration could not be saved.", error);
        }
    }
    // New discovery activities replace the old Tab 2 questions.
    if (saved.recoverRevision !== 1) {
        for (let n = 0; n < 6; n += 1) {
            delete saved[`1-${n}`];
            delete saved[`2-${n}`];
        }
        saved.recoverRevision = 1;
        try {
            localStorage.setItem(storageKey, JSON.stringify(saved));
        } catch (error) {
            console.warn("Discovery progress migration could not be saved.", error);
        }
    }
    if (saved.dualDiscoveryRevision !== 1) {
        delete saved["1-0"];
        saved.dualDiscoveryRevision = 1;
        try {
            localStorage.setItem(storageKey, JSON.stringify(saved));
        } catch (error) {
            console.warn("Dual discovery progress could not be saved.", error);
        }
    }
    if (saved.rwTeachingRevision !== 1) {
        for (let n = 1; n <= 5; n += 1) delete saved[`1-${n}`];
        saved.rwTeachingRevision = 1;
        try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch (error) { console.warn(error); }
    }
    // Expanded assessments: retire only the three changed exercise records.
    if (saved.rwExpandedRevision !== 1) {
        for (let n = 2; n <= 4; n += 1) {
            delete saved[`1-${n}`];
        }
        saved.rwExpandedRevision = 1;
        try {
            localStorage.setItem(storageKey, JSON.stringify(saved));
        } catch (error) {
            console.warn("Expanded discovery progress could not be saved.", error);
        }
    }
    if (saved.shortStoryRevision !== 1) {
        delete saved["1-5"];
        saved.shortStoryRevision = 1;
        try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch (error) { console.warn(error); }
    }
    const story = root.querySelector(".story-discovery");
    const spreads = [...story.querySelectorAll(".story-spread")];
    let storyPage = -1;
    function storySpeak(text, rate = 0.95) {
        if (!window.speechSynthesis) return;
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "ru-RU";
        utterance.rate = rate;
        const voices = speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith("ru"));
        const voice = voices.find(v => /female|irina|svetlana|milena/i.test(v.name)) || voices[0];
        if (voice) utterance.voice = voice;
        speechSynthesis.speak(utterance);
    }
    function renderStory() {
        const answered = saved["1-5"] || [];
        story.querySelector(".story-landing").hidden = storyPage !== -1;
        story.querySelector(".story-reader").hidden = storyPage === -1;
        story.querySelector(".story-progress").textContent = `Pages ${storyPage * 2 + 1}–${storyPage * 2 + 2} · ${answered.length} of 14 questions answered`;
        spreads.forEach((spread, i) => {
            spread.hidden = i !== storyPage;
            spread.querySelectorAll(".story-question").forEach(question => {
                const solved = answered.includes(Number(question.dataset.storyQuestion));
                question.querySelectorAll("button").forEach(button => {
                    button.disabled = solved;
                    button.classList.toggle("story-correct", solved && button.dataset.storyCorrect === "true");
                });
                question.querySelector(".story-feedback").textContent = solved ? "Correct!" : "";
            });
            const next = spread.querySelector("[data-story-next]");
            next.disabled = !answered.includes(i * 2) || !answered.includes(i * 2 + 1);
            next.textContent = i === 6 ? "Finish Story" : "Next Page";
        });
    }
    story.querySelector(".story-open").addEventListener("click", () => {
        storyPage = 0;
        renderStory();
    });
    story.querySelectorAll(".story-word").forEach(button => {
        button.addEventListener("click", () => {
            const spread = button.closest(".story-spread");
            const panel = spread ? spread.querySelector(".story-note") : story.querySelector(".story-intro-note");
            panel.replaceChildren();
            const heading = document.createElement("h3");
            heading.textContent = button.dataset.word;
            const meaning = document.createElement("strong");
            meaning.textContent = button.dataset.meaning;
            const note = document.createElement("p");
            // Color every Russian word or expression without injecting HTML.
            const parts = button.dataset.note.split(/([А-Яа-яЁё]+(?:[ -][А-Яа-яЁё]+)*|-[А-Яа-яЁё]+)/g);
            parts.forEach((part) => {
                if (!part) return;
                if (/[А-Яа-яЁё]/.test(part)) {
                    const russian = document.createElement("span");
                    russian.className = "story-russian-gold";
                    russian.lang = "ru";
                    russian.textContent = part;
                    note.append(russian);
                } else {
                    note.append(document.createTextNode(part));
                }
            });
            panel.append(heading, meaning, note);
            story.querySelectorAll(".story-word").forEach(word => word.classList.toggle("story-selected", word === button));
            storySpeak(button.dataset.word);
        });
    });
    spreads.forEach((spread, i) => {
        spread.querySelectorAll("[data-story-rate]").forEach(button => {
            button.addEventListener("click", () => storySpeak(spread.dataset.audio, Number(button.dataset.storyRate)));
        });
        spread.querySelector("[data-story-prev]").addEventListener("click", () => {
            window.speechSynthesis?.cancel();
            storyPage = i - 1;
            renderStory();
        });
        spread.querySelector("[data-story-next]").addEventListener("click", () => {
            window.speechSynthesis?.cancel();
            if (i === 6) close();
            else { storyPage = i + 1; renderStory(); }
        });
        spread.querySelector("[data-story-reset]").addEventListener("click", () => {
            if (!window.confirm("Reset all fourteen story questions?")) return;
            saved["1-5"] = [];
            persist();
            storyPage = -1;
            renderStory();
        });
        spread.querySelectorAll("[data-story-correct]").forEach(button => {
            button.addEventListener("click", () => {
                const question = button.closest(".story-question");
                if (button.dataset.storyCorrect !== "true") {
                    question.querySelector(".story-feedback").textContent = "Not quite. Read again and try once more.";
                    return;
                }
                saved["1-5"] = [...new Set([...(saved["1-5"] || []), Number(question.dataset.storyQuestion)])];
                persist();
                renderStory();
            });
        });
    });
    const dualScreen = root.querySelector(".dual-exercise");
    let dualIntro = true;
    dualScreen.querySelector(".dual-start").addEventListener("click", () => {
        dualIntro = false;
        render();
    });
    dualScreen.querySelectorAll(".dual-word").forEach((button) => {
        button.addEventListener("click", () => {
            button.closest(".fw-task").querySelector(".dual-word-info").textContent = `${button.dataset.word} — ${button.dataset.meaning}`;
            if (!window.speechSynthesis) return;
            speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(button.dataset.word);
            utterance.lang = "ru-RU";
            const voices = speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith("ru"));
            const voice = voices.find((item) => /female|irina|svetlana|milena/i.test(item.name)) || voices[0];
            if (voice) utterance.voice = voice;
            speechSynthesis.speak(utterance);
        });
    });
    let masterySelected = null;
    const tasks = () => [...active.querySelectorAll(".fw-task")];
    const done = () => saved[active.dataset.fwScreen] || [];
    const normalize = (value) => value.toLowerCase().trim().replace(/ё/g, "е").replace(/[.!?]/g, "").replace(/\s+/g, " ");
    function updateStars() {
        tiles.forEach((tile) => {
            const screen = screens.find((item) => item.dataset.fwScreen === tile.dataset.fwOpen);
            const total = screen === story ? 14 : screen.dataset.fwScreen === "0-5" ? 20 : screen.querySelectorAll(".fw-task").length;
            const complete = (saved[tile.dataset.fwOpen] || []).length === total;
            const star = tile.querySelector(".fw-star");
            star.textContent = complete ? "★" : "☆";
            star.classList.toggle("earned", complete);
            star.setAttribute("aria-label", complete ? "Completed" : "Not completed");
        });
    }
    function persist() {
        try {
            localStorage.setItem(storageKey, JSON.stringify(saved));
        } catch (error) {
            console.warn("Forgotten Words progress could not be saved.", error);
        }
        updateStars();
    }
    function render() {
        if (active === story) {
            renderStory();
            return;
        }
        const list = tasks();
        if (active === dualScreen) {
            active.querySelector(".dual-intro").hidden = !dualIntro;
            active.querySelector(".fw-progress").hidden = dualIntro;
            active.querySelector(".fw-nav").hidden = dualIntro;
            if (dualIntro) {
                list.forEach((task) => { task.hidden = true; });
                return;
            }
        }
        if (active.dataset.fwScreen === "0-5") {
            masterySelected = null;
            list.forEach((task, n) => {
                task.hidden = n !== index;
                task.querySelectorAll(".fw-mastery-pair").forEach((button) => {
                    button.disabled = done().includes(Number(button.dataset.pair));
                    button.setAttribute("aria-pressed", "false");
                });
                task.querySelector(".fw-feedback").textContent = "Select a Russian word.";
            });
            const roundDone = done().filter((id) => Math.floor(id / 10) === index).length;
            active.querySelector(".fw-progress").textContent = `Round ${index + 1} of 2 · ${roundDone} of 10 matched · ${done().length} of 20 total`;
            active.querySelector(".fw-prev").disabled = index === 0;
            active.querySelector(".fw-next").disabled = roundDone !== 10;
            active.querySelector(".fw-next").textContent = index === 1 ? "Return to Book" : "Next";
            if (roundDone === 10) {
                list[index].querySelector(".fw-feedback").textContent = done().length === 20 ? "Excellent! Vocabulary Mastery complete!" : "Excellent! Round complete.";
            }
            return;
        }
        list.forEach((task, n) => {
            task.hidden = n !== index;
            const solved = done().includes(n);
            task.querySelector(".fw-feedback").textContent = task.dataset.rwTeach ? "" : solved ? "Correct! " + task.dataset.reveal + " — say it aloud." : "";
            task.querySelectorAll(".fw-choice, .fw-check, .fw-letter, .fw-key, .fw-clear, .fw-input").forEach((control) => {
                control.disabled = solved || (control.classList.contains("fw-letter") && control.dataset.used === "true");
            });
        });
        if (active.dataset.fwScreen === "0-1") {
            active.querySelectorAll("[data-fw-collected]").forEach((slot) => {
                const matched = done().includes(Number(slot.dataset.fwCollected));
                slot.querySelector(".fw-collected-word").hidden = !matched;
                slot.querySelector(".fw-collection-placeholder").hidden = matched;
            });
            active.querySelector(".fw-collection-count").textContent = `${done().length} of 6`;
        }
        active.querySelector(".fw-progress").textContent = `${active === dualScreen ? "Discovery" : "Question"} ${index + 1} of ${list.length} · ${done().length} completed`;
        active.querySelector(".fw-prev").disabled = index === 0 && active !== dualScreen;
        if (active.classList.contains("rw-revised")) {
            active.querySelector(".fw-progress").textContent = index < 6 ? `Discovery ${index + 1} of 6` : `Question ${index - 5} of ${list.length - 6} · ${done().filter(n => n >= 6).length} answered`;
        }
        active.querySelector(".fw-next").disabled = !list[index].dataset.rwTeach && !done().includes(index);
        active.querySelector(".fw-next").textContent = index === list.length - 1 ? "Return to Book" : "Next";
    }
    function close() {
        if (!active) return;
        window.speechSynthesis?.cancel();
        const tile = tiles.find((item) => item.dataset.fwOpen === active.dataset.fwScreen);
        active.hidden = true;
        active = null;
        tile?.focus();
    }
    function check(task, value) {
        if (normalize(value) !== normalize(task.dataset.answer)) {
            task.querySelector(".fw-feedback").textContent = "Not quite. Try again or use a hint.";
            return;
        }
        saved[active.dataset.fwScreen] = [...new Set([...done(), index])];
        persist();
        render();
    }
    tiles.forEach((tile) => {
        tile.addEventListener("click", () => {
            active = screens.find((screen) => screen.dataset.fwScreen === tile.dataset.fwOpen);
            if (active === story) storyPage = -1;
            index = tasks().findIndex((task, n) => !done().includes(n));
            if (active.dataset.fwScreen === "0-5") {
                index = done().filter((id) => id < 10).length === 10 && done().length < 20 ? 1 : 0;
            }
            if (index < 0) index = 0;
            if (active === dualScreen) dualIntro = true;
            active.hidden = false;
            render();
            active.querySelector(".fw-close").focus();
        });
    });
    root.querySelectorAll(".fw-collected-word").forEach((button) => {
        button.addEventListener("click", () => {
            if (!window.speechSynthesis) return;
            speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(button.dataset.word);
            utterance.lang = "ru-RU";
            utterance.rate = 0.95;
            const voices = speechSynthesis.getVoices().filter((voice) => voice.lang.startsWith("ru"));
            const voice = voices.find((item) => /female|irina|svetlana|milena/i.test(item.name)) || voices[0];
            if (voice) utterance.voice = voice;
            speechSynthesis.speak(utterance);
        });
    });
    screens.forEach((screen) => {
        screen.querySelector(".fw-close").addEventListener("click", close);
        if (screen === story) return;
        screen.querySelector(".fw-prev").addEventListener("click", () => {
            window.speechSynthesis?.cancel();
            if (active === dualScreen && index === 0) dualIntro = true;
            else index -= 1;
            render();
        });
        screen.querySelector(".fw-next").addEventListener("click", () => {
            window.speechSynthesis?.cancel();
            if (tasks()[index].dataset.rwTeach) {
                saved[active.dataset.fwScreen] = [...new Set([...done(), index])];
                persist();
            }
            if (index === tasks().length - 1) close();
            else {
                index += 1;
                render();
            }
        });
        screen.querySelector(".fw-reset").addEventListener("click", () => {
            if (!window.confirm("Reset only this exercise?")) return;
            saved[screen.dataset.fwScreen] = [];
            tasks().forEach((task) => {
                task.dataset.hints = "0";
                task.querySelector(".fw-hint-text").textContent = "";
                const input = task.querySelector(".fw-input");
                if (input) input.value = "";
                task.querySelector(".fw-clear")?.click();
                const assembled = task.querySelector(".fw-assembled");
                if (assembled) {
                    if (assembled.querySelector(".fw-answer-slot")) {
                        assembled.querySelectorAll(".fw-answer-slot").forEach((slot) => { slot.textContent = ""; });
                    } else {
                        assembled.textContent = "";
                    }
                }
                task.querySelectorAll(".fw-letter").forEach((letter) => {
                    delete letter.dataset.used;
                });
            });
            index = 0;
            persist();
            render();
        });
        screen.querySelectorAll(".fw-task").forEach((task) => {
            if (screen.dataset.fwScreen === "0-5") {
                task.querySelectorAll(".fw-mastery-pair").forEach((button) => {
                    button.addEventListener("click", () => {
                        const id = Number(button.dataset.pair);
                        const feedback = task.querySelector(".fw-feedback");
                        if (button.dataset.side === "0") {
                            if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
                                window.speechSynthesis.cancel();
                                const utterance = new SpeechSynthesisUtterance(button.textContent.trim());
                                utterance.lang = "ru-RU";
                                utterance.rate = 0.95;
                                const voices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith("ru"));
                                const voice = voices.find((item) => /female|irina|svetlana|milena/i.test(item.name)) || voices[0];
                                if (voice) {
                                    utterance.voice = voice;
                                }
                                window.speechSynthesis.speak(utterance);
                            }
                            masterySelected = id;
                            task.querySelectorAll("[data-side='0']").forEach((choice) => {
                                choice.setAttribute("aria-pressed", String(choice === button));
                            });
                            feedback.textContent = "Now select its English meaning.";
                        } else if (masterySelected === id) {
                            saved["0-5"] = [...new Set([...done(), id])];
                            persist();
                            render();
                            if (!active.querySelector(".fw-next").disabled) return;
                            feedback.textContent = "Correct! Select another word.";
                        } else {
                            feedback.textContent = masterySelected === null ? "Select a Russian word first." : "Not quite. Try another meaning.";
                        }
                    });
                });
                return;
            }
            task.querySelectorAll(".rw-word").forEach((button) => {
                button.addEventListener("click", () => {
                    task.querySelector(".rw-info").textContent = `${button.dataset.word} — ${button.dataset.meaning}`;
                    if (!window.speechSynthesis) return;
                    speechSynthesis.cancel();
                    const utterance = new SpeechSynthesisUtterance(button.dataset.word);
                    utterance.lang = "ru-RU";
                    const voices = speechSynthesis.getVoices().filter(v => v.lang.startsWith("ru"));
                    const voice = voices.find(v => /female|irina|svetlana|milena/i.test(v.name)) || voices[0];
                    if (voice) utterance.voice = voice;
                    speechSynthesis.speak(utterance);
                });
            });
            const input = task.querySelector(".fw-input");
            const assembled = task.querySelector(".fw-assembled");
            task.querySelectorAll(".fw-choice").forEach((button) => {
                button.addEventListener("click", () => {
                    if (screen.classList.contains("recover-exercise") && /[а-яё]/i.test(button.textContent) && window.speechSynthesis) {
                        speechSynthesis.cancel();
                        const utterance = new SpeechSynthesisUtterance(button.textContent.trim());
                        utterance.lang = "ru-RU";
                        const voices = speechSynthesis.getVoices().filter((voice) => voice.lang.startsWith("ru"));
                        const voice = voices.find((item) => /female|irina|svetlana|milena/i.test(item.name)) || voices[0];
                        if (voice) utterance.voice = voice;
                        speechSynthesis.speak(utterance);
                    }
                    check(task, button.dataset.answer);
                });
            });
            task.querySelectorAll(".fw-letter").forEach((button) => {
                button.addEventListener("click", () => {
                    const slots = assembled.querySelectorAll(".fw-answer-slot");
                    if (slots.length) {
                        const emptySlot = Array.from(slots).find((slot) => !slot.textContent);
                        if (!emptySlot) return;
                        emptySlot.textContent = button.textContent.trim();
                    } else {
                        assembled.textContent += button.textContent;
                    }
                    button.dataset.used = "true";
                    button.disabled = true;
                });
            });
            task.querySelector(".fw-clear")?.addEventListener("click", () => {
                const slots = assembled.querySelectorAll(".fw-answer-slot");
                if (slots.length) {
                    slots.forEach((slot) => {
                        slot.textContent = "";
                    });
                } else {
                    assembled.textContent = "";
                }
                task.querySelectorAll(".fw-letter").forEach((button) => {
                    delete button.dataset.used;
                    button.disabled = false;
                });
            });
            task.querySelectorAll(".fw-key").forEach((button) => {
                button.addEventListener("click", () => {
                    const key = button.dataset.key || button.textContent;
                    input.value = key === "back" ? input.value.slice(0, -1) : input.value + key;
                });
            });
            task.querySelector(".fw-check")?.addEventListener("click", () => check(task, input ? input.value : assembled.querySelector(".fw-answer-slot") ? Array.from(assembled.querySelectorAll(".fw-answer-slot"), (slot) => slot.textContent).join("") : assembled.textContent));
            input?.addEventListener("keydown", (event) => {
                if (event.key === "Enter") check(task, input.value);
            });
            task.querySelector(".fw-hint").addEventListener("click", () => {
                if (task.dataset.recoverHint) {
                    const level = Math.min(2, Number(task.dataset.hints || 0) + 1);
                    task.dataset.hints = String(level);
                    task.querySelector(".fw-hint-text").textContent = level === 1 ? task.dataset.recoverHint : task.dataset.reveal;
                    return;
                }
                const level = Math.min(3, Number(task.dataset.hints || 0) + 1);
                task.dataset.hints = String(level);
                const answer = task.dataset.answer;
                task.querySelector(".fw-hint-text").textContent = answer.split(" ").map((word) => [...word].map((letter, n) => n === 0 || (level >= 2 && /[аеёиоуыэюяaeiou]/i.test(letter)) || (level >= 3 && n === word.length - 1) ? letter : "＿").join(" ")).join(" / ");
            });
            task.querySelectorAll(".fw-audio").forEach((button) => {
                button.addEventListener("click", () => {
                    if (!window.speechSynthesis) {
                        task.querySelector(".fw-feedback").textContent = "Audio unavailable in this browser.";
                        return;
                    }
                    speechSynthesis.cancel();
                    const utterance = new SpeechSynthesisUtterance(task.dataset.audio);
                    utterance.lang = "ru-RU";
                    utterance.rate = Number(button.dataset.rate);
                    const voices = speechSynthesis.getVoices().filter((voice) => voice.lang.startsWith("ru"));
                    const voice = voices.find((item) => /female|irina|svetlana|milena/i.test(item.name)) || voices[0];
                    if (voice) utterance.voice = voice;
                    speechSynthesis.speak(utterance);
                });
            });
        });
    });
    root.querySelectorAll(".center-panel").forEach((panel) => {
        const help = panel.querySelector(".fw-help");
        const details = panel.querySelector(".fw-help-panel");
        function toggle(open) {
            details.hidden = !open;
            help.setAttribute("aria-expanded", String(open));
        }
        help.addEventListener("click", () => toggle(details.hidden));
        panel.querySelector(".fw-help-close").addEventListener("click", () => toggle(false));
        const tab = Number(panel.id.slice(-1));
        panel.querySelectorAll("[data-center-action]").forEach((button) => {
            const action = button.dataset.centerAction;
            button.disabled = action === "previous" ? tab === 0 : action === "next" ? tab === 1 : false;
            button.addEventListener("click", () => {
                if (action === "reset") {
                    if (!window.confirm("Reset all six exercises in this tab?")) return;
                    screens.filter((screen) => screen.dataset.fwScreen.startsWith(tab + "-")).forEach((screen) => {
                        delete saved[screen.dataset.fwScreen];
                        screen.querySelectorAll(".fw-task").forEach((task) => {
                            task.dataset.hints = "0";
                            task.querySelector(".fw-hint-text").textContent = "";
                            const input = task.querySelector(".fw-input");
                            if (input) input.value = "";
                            const assembled = task.querySelector(".fw-assembled");
                            if (assembled) {
                    if (assembled.querySelector(".fw-answer-slot")) {
                        assembled.querySelectorAll(".fw-answer-slot").forEach((slot) => { slot.textContent = ""; });
                    } else {
                        assembled.textContent = "";
                    }
                }
                            task.querySelectorAll(".fw-letter").forEach((letter) => delete letter.dataset.used);
                        });
                    });
                    persist();
                } else {
                    document.getElementById("forgotten-tab-" + (tab + (action === "next" ? 1 : -1))).click();
                }
            });
        });
    });
    root.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && active) close();
    });
    updateStars();
})();

// Door II & III — cinematic landings and read-only screenshot galleries.
// All interactive buttons, screenshots, and modal controls are authored in HTML.
(() => {
    "use strict";

    const doors = document.getElementById("alphabet-four-doors");
    const previews = [...document.querySelectorAll(".alphabet-door-preview")];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let entrance = null;

    function moveTo(element, focusTarget) {
        element.scrollIntoView({
            behavior: reducedMotion.matches ? "auto" : "smooth",
            block: "start"
        });
        focusTarget?.focus({ preventScroll: true });
    }

    function showLanding(preview, moveFocus = false) {
        const dialog = preview.querySelector("[data-preview-lightbox]");
        if (dialog.open) {
            dialog.close();
        }
        preview.classList.remove("preview-gallery-active");
        preview.querySelector("[data-preview-gallery]").hidden = true;
        preview.querySelector("[data-preview-landing]").hidden = false;
        preview.querySelector("[data-preview-show-gallery]").setAttribute("aria-expanded", "false");
        if (moveFocus) {
            moveTo(preview, preview.querySelector("[data-preview-show-gallery]"));
        }
    }

    function showGallery(preview) {
        preview.querySelector("[data-preview-landing]").hidden = true;
        preview.querySelector("[data-preview-gallery]").hidden = false;
        preview.classList.add("preview-gallery-active");
        preview.querySelector("[data-preview-show-gallery]").setAttribute("aria-expanded", "true");
        moveTo(preview, preview.querySelector("[data-preview-gallery-heading]"));
    }

    function closePreviews() {
        previews.forEach((preview) => {
            showLanding(preview);
            preview.hidden = true;
        });
        doors.hidden = false;
    }

    function returnToDoors() {
        closePreviews();
        moveTo(doors, entrance);
    }

    document.querySelectorAll(".alphabet-preview-entrance").forEach((button) => {
        button.addEventListener("click", () => {
            entrance = button;
            const target = document.getElementById(button.getAttribute("aria-controls"));
            if (!target) return;

            previews.forEach((preview) => {
                showLanding(preview);
                preview.hidden = preview !== target;
            });

            doors.hidden = true;
            setFoundationActiveStage("explore");
            moveTo(target, target.querySelector("[data-preview-show-gallery]"));
        });
    });

    previews.forEach((preview) => {
        const dialog = preview.querySelector("[data-preview-lightbox]");
        const fullImage = dialog.querySelector("[data-preview-full-image]");
        const title = dialog.querySelector("[data-preview-full-title]");
        let lastCard = null;

        preview.querySelector("[data-preview-show-gallery]").addEventListener("click", () => {
            showGallery(preview);
        });

        preview.querySelectorAll("[data-preview-gallery-back]").forEach((button) => {
            button.addEventListener("click", () => showLanding(preview, true));
        });

        preview.querySelectorAll("[data-preview-return]").forEach((button) => {
            button.addEventListener("click", returnToDoors);
        });

        preview.querySelectorAll("[data-preview-card]").forEach((button) => {
            button.addEventListener("click", () => {
                lastCard = button;
                const image = button.querySelector("img");
                fullImage.src = image.src;
                fullImage.alt = image.alt;
                title.textContent = button.querySelector(".preview-card-caption strong").textContent;
                dialog.showModal();
                dialog.querySelector("[data-preview-close-image]").focus();
            });
        });

        dialog.querySelector("[data-preview-close-image]").addEventListener("click", () => {
            dialog.close();
        });

        dialog.addEventListener("close", () => {
            fullImage.removeAttribute("src");
            fullImage.alt = "";
            if (!preview.hidden && !preview.querySelector("[data-preview-gallery]").hidden) {
                lastCard?.focus({ preventScroll: true });
            }
            lastCard = null;
        });

        dialog.addEventListener("click", (event) => {
            if (event.target !== dialog) return;
            const rect = dialog.getBoundingClientRect();
            if (
                event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom
            ) {
                dialog.close();
            }
        });

        dialog.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                // Native modal Escape closes just the screenshot, not the gallery.
                event.stopPropagation();
            }
        });

        preview.addEventListener("keydown", (event) => {
            if (event.key !== "Escape" || dialog.open) return;
            if (!preview.querySelector("[data-preview-gallery]").hidden) {
                showLanding(preview, true);
            } else {
                returnToDoors();
            }
        });
    });

    document.querySelector('.journey-rail a[href="#alphabet-four-doors"]').addEventListener("click", () => {
        if (previews.some((preview) => !preview.hidden)) {
            closePreviews();
        }
    });
})();

// DOOR IV — Landing and two discovery placeholders.
(() => {
    const doors = document.getElementById("alphabet-four-doors");
    const area = document.getElementById("alphabet-door-four-area");
    const entrance = document.getElementById("alphabet-door-four");
    const screens = [...area.querySelectorAll(".door-four-screen")];

    function show(targetId) {
        const returning = targetId === doors.id;
        area.hidden = returning;
        doors.hidden = !returning;
        screens.forEach((screen) => {
            screen.hidden = screen.id !== targetId;
        });
        setFoundationActiveStage("explore");
        const target = returning ? doors : area;
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        if (returning) {
            entrance.focus({ preventScroll: true });
        } else {
            document.getElementById(targetId).querySelector("button")?.focus({ preventScroll: true });
        }
    }

    entrance.addEventListener("click", () => show("door-four-menu"));
    area.querySelectorAll("[data-door-four-target]").forEach((button) => {
        button.addEventListener("click", () => show(button.dataset.doorFourTarget));
    });
    area.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && document.getElementById("door-four-menu").hidden) {
            show("door-four-menu");
        }
    });
    document.querySelector('.journey-rail a[href="#alphabet-four-doors"]').addEventListener("click", () => {
        if (!area.hidden) {
            show(doors.id);
        }
    });
})();

// =====================================================
// DOOR IV — CULTURAL MOMENTS: Russia Through Its Monuments
// All buttons, tabs, vocabulary and questions are authored in HTML.
// =====================================================
(() => {
    "use strict";

    const museum = document.getElementById("door-four-culture");
    if (!museum) return;

    const gallery = document.getElementById("cm-gallery");
    const comparison = document.getElementById("cm-comparison");
    const exhibits = [...museum.querySelectorAll("[data-cm-exhibit]")];
    const exhibitById = new Map(exhibits.map((exhibit) => [exhibit.dataset.cmExhibit, exhibit]));
    const cards = [...museum.querySelectorAll(".cm-card")];
    const viewButtons = [...museum.querySelectorAll(".cm-navigation [data-cm-view]")];
    const progress = document.getElementById("cm-progress");
    const progressText = document.getElementById("cm-progress-text");
    const allComplete = document.getElementById("cm-all-complete");
    const storageKey = "alphabet-cultural-moments-v1";
    let activeExhibit = null;
    let selectedWord = "";
    let completed = new Set();

    try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
        if (Array.isArray(saved)) {
            completed = new Set(saved.filter((id) => exhibitById.has(id)));
        }
    } catch (error) {
        // Private browsing and blocked storage still allow the entire activity.
    }

    function persist() {
        try {
            localStorage.setItem(storageKey, JSON.stringify([...completed]));
        } catch (error) {
            // Progress remains available for the current session.
        }
    }

    function updateProgress() {
        progress.value = completed.size;
        progressText.textContent = `${completed.size} of ${exhibits.length} exhibits completed`;
        allComplete.hidden = completed.size !== exhibits.length;
        cards.forEach((card) => {
            const done = completed.has(card.dataset.cmOpen);
            card.querySelector(".cm-completion").hidden = !done;
            card.setAttribute("aria-label", card.querySelector(".cm-card-caption strong").textContent + (done ? " — completed" : ""));
        });
        exhibits.forEach((exhibit) => {
            exhibit.querySelector(".cm-exhibit-completed").hidden = !completed.has(exhibit.dataset.cmExhibit);
        });
    }

    function stopSpeech() {
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }
    }

    function setAudioStatus(message, exhibit = activeExhibit) {
        const status = exhibit?.querySelector(".cm-audio-status");
        if (status) status.textContent = message;
    }

    function speak(text, rate = 0.95) {
        if (!text) return;
        const exhibit = activeExhibit;
        if (!("speechSynthesis" in window)) {
            setAudioStatus("Russian speech is not available in this browser.", exhibit);
            return;
        }

        const voices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith("ru"));
        const preferred = voices.find((voice) => /female|irina|svetlana|milena|tatyana|anna/i.test(voice.name));
        if (!voices.length) {
            setAudioStatus("No Russian voice was found. Install or enable a Russian text-to-speech voice in your browser or system.", exhibit);
            return;
        }

        stopSpeech();
        const utterance = new SpeechSynthesisUtterance(text.normalize("NFD").replace(/\u0301/g, "").normalize("NFC"));
        utterance.lang = "ru-RU";
        utterance.rate = rate;
        utterance.voice = preferred || voices[0];
        setAudioStatus("", exhibit);
        utterance.onerror = (event) => {
            if (!["interrupted", "canceled"].includes(event.error)) {
                setAudioStatus("Unable to play this Russian audio. Please check your voice settings.", exhibit);
            }
        };
        window.speechSynthesis.speak(utterance);
    }

    // Request the voice list early; some browsers populate it asynchronously.
    if ("speechSynthesis" in window) window.speechSynthesis.getVoices();

    function chooseTab(exhibit, tabName, focusTab = false) {
        if (!exhibit) return;
        stopSpeech();
        const tabs = [...exhibit.querySelectorAll("[data-cm-tab]")];
        const target = tabs.find((button) => button.dataset.cmTab === tabName);
        if (!target) return;

        tabs.forEach((button) => {
            const selected = button === target;
            button.setAttribute("aria-selected", String(selected));
            button.tabIndex = selected ? 0 : -1;
        });
        exhibit.querySelectorAll("[data-cm-panel]").forEach((panel) => {
            panel.hidden = panel.dataset.cmPanel !== tabName;
        });
        if (focusTab) target.focus({ preventScroll: true });
    }

    function goToView(viewName, id = "", focus = true) {
        const target = viewName === "exhibit" ? exhibitById.get(id) : viewName === "comparison" ? comparison : gallery;
        if (!target) return;
        stopSpeech();
        selectedWord = "";
        gallery.hidden = target !== gallery;
        comparison.hidden = target !== comparison;
        exhibits.forEach((exhibit) => { exhibit.hidden = exhibit !== target; });
        activeExhibit = viewName === "exhibit" ? target : null;
        viewButtons.forEach((button) => {
            const active = button.dataset.cmView === (viewName === "exhibit" ? "gallery" : viewName);
            button.classList.toggle("cm-nav-active", active);
            if (active) button.setAttribute("aria-current", "page");
            else button.removeAttribute("aria-current");
        });
        if (activeExhibit) {
            hideTitleMeaning(activeExhibit);
            clearWord(activeExhibit);
            chooseTab(activeExhibit, "history");
        }
        if (focus && !museum.hidden) {
            museum.scrollIntoView({ behavior: "smooth", block: "start" });
            if (activeExhibit) {
                activeExhibit.querySelector(".cm-exhibit-top button")?.focus({ preventScroll: true });
            } else {
                viewButtons.find((button) => button.dataset.cmView === viewName)?.focus({ preventScroll: true });
            }
        }
    }

    function hideTitleMeaning(exhibit) {
        const button = exhibit.querySelector("[data-cm-title-meaning]");
        const meaning = exhibit.querySelector(".cm-title-meaning");
        if (!button || !meaning) return;
        meaning.hidden = true;
        button.setAttribute("aria-expanded", "false");
        button.textContent = "English Meaning";
    }

    function toggleTitleMeaning(button) {
        const exhibit = button.closest("[data-cm-exhibit]");
        if (!exhibit || exhibit !== activeExhibit) return;
        const meaning = exhibit.querySelector(".cm-title-meaning");
        if (!meaning) return;
        const show = meaning.hidden;
        meaning.hidden = !show;
        button.setAttribute("aria-expanded", String(show));
        button.textContent = show ? "Hide Meaning" : "English Meaning";
    }

    function clearWord(exhibit) {
        exhibit.querySelectorAll("[data-cm-word]").forEach((button) => {
            button.classList.remove("cm-selected");
            button.setAttribute("aria-pressed", "false");
        });
        const detail = exhibit.querySelector(".cm-word-detail");
        detail.querySelector("[data-cm-word-title]").textContent = "Select a Russian word";
        detail.querySelector("[data-cm-word-meaning]").textContent = "Its meaning will appear here.";
        detail.querySelector("[data-cm-word-explanation]").textContent = "";
        detail.querySelector("[data-cm-word-audio]").hidden = true;
        exhibit.querySelector(".cm-audio-status").textContent = "";
    }

    function openWord(button) {
        const exhibit = activeExhibit;
        if (!exhibit) return;
        selectedWord = button.dataset.cmWord;
        exhibit.querySelectorAll("[data-cm-word]").forEach((word) => {
            const selected = word === button;
            word.classList.toggle("cm-selected", selected);
            word.setAttribute("aria-pressed", String(selected));
        });
        const detail = exhibit.querySelector(".cm-word-detail");
        detail.querySelector("[data-cm-word-title]").textContent = selectedWord;
        detail.querySelector("[data-cm-word-meaning]").textContent = button.dataset.cmMeaning;
        detail.querySelector("[data-cm-word-explanation]").textContent = button.dataset.cmExplanation;
        detail.querySelector("[data-cm-word-audio]").hidden = false;
        speak(selectedWord);
    }

    function showAnswer(question, button) {
        if (question.dataset.answered === "true") return;
        const correct = button.dataset.cmAnswer === question.dataset.cmCorrect;
        const feedback = question.querySelector(".cm-feedback");
        question.querySelectorAll("[data-cm-answer]").forEach((answer) => {
            answer.classList.remove("cm-incorrect", "cm-correct");
            answer.setAttribute("aria-pressed", "false");
        });
        button.setAttribute("aria-pressed", "true");
        button.classList.add(correct ? "cm-correct" : "cm-incorrect");

        if (!correct) {
            feedback.textContent = "Not quite. Review the exhibit or try another answer.";
            return;
        }

        question.dataset.answered = "true";
        feedback.textContent = "Correct! " + question.dataset.cmFeedback;
        question.querySelectorAll("[data-cm-answer]").forEach((answer) => {
            if (answer !== button) answer.disabled = true;
        });

        const exhibit = question.closest("[data-cm-exhibit]");
        const finished = [...exhibit.querySelectorAll("[data-cm-question]")].every((item) => item.dataset.answered === "true");
        if (finished) {
            completed.add(exhibit.dataset.cmExhibit);
            exhibit.querySelector(".cm-quiz-done").hidden = false;
            persist();
            updateProgress();
        }
    }

    function resetExhibit(exhibit, removeProgress = true) {
        if (!exhibit) return;
        stopSpeech();
        selectedWord = "";
        exhibit.querySelectorAll("[data-cm-question]").forEach((question) => {
            delete question.dataset.answered;
            question.querySelector(".cm-feedback").textContent = "";
            question.querySelectorAll("[data-cm-answer]").forEach((answer) => {
                answer.disabled = false;
                answer.classList.remove("cm-correct", "cm-incorrect");
                answer.setAttribute("aria-pressed", "false");
            });
        });
        exhibit.querySelector(".cm-quiz-done").hidden = true;
        hideTitleMeaning(exhibit);
        clearWord(exhibit);
        exhibit.querySelector(".cm-sources").open = false;
        if (removeProgress) {
            completed.delete(exhibit.dataset.cmExhibit);
            persist();
            updateProgress();
        }
    }

    museum.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button || !museum.contains(button) || button.disabled) return;

        if (button.hasAttribute("data-door-four-target")) {
            stopSpeech();
            goToView("gallery", "", false);
            return;
        }
        if (button.hasAttribute("data-cm-view")) {
            goToView(button.dataset.cmView);
            return;
        }
        if (button.hasAttribute("data-cm-open")) {
            goToView("exhibit", button.dataset.cmOpen);
            return;
        }
        if (button.hasAttribute("data-cm-tab")) {
            chooseTab(activeExhibit, button.dataset.cmTab);
            return;
        }
        if (button.hasAttribute("data-cm-next-tab")) {
            chooseTab(activeExhibit, button.dataset.cmNextTab, true);
            return;
        }
        if (button.hasAttribute("data-cm-title-meaning")) {
            toggleTitleMeaning(button);
            return;
        }
        if (button.hasAttribute("data-cm-word")) {
            openWord(button);
            return;
        }
        if (button.hasAttribute("data-cm-say")) {
            speak(button.dataset.cmSay, Number(button.dataset.cmRate || 0.95));
            return;
        }
        if (button.hasAttribute("data-cm-selected-rate")) {
            speak(selectedWord, Number(button.dataset.cmSelectedRate));
            return;
        }
        if (button.hasAttribute("data-cm-answer")) {
            showAnswer(button.closest("[data-cm-question]"), button);
            return;
        }
        if (button.hasAttribute("data-cm-reset-exhibit")) {
            resetExhibit(activeExhibit);
            chooseTab(activeExhibit, "history", true);
            return;
        }
        if (button.id === "cm-reset-all") {
            if (!window.confirm("Reset all twelve exhibits and your museum progress?")) return;
            completed.clear();
            exhibits.forEach((exhibit) => resetExhibit(exhibit, false));
            persist();
            updateProgress();
        }
    });

    museum.addEventListener("keydown", (event) => {
        const tab = event.target.closest("[role='tab']");
        if (!tab || !activeExhibit) return;
        const tabs = [...activeExhibit.querySelectorAll("[data-cm-tab]")];
        let index = tabs.indexOf(tab);
        if (event.key === "ArrowRight") index = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft") index = (index + tabs.length - 1) % tabs.length;
        else if (event.key === "Home") index = 0;
        else if (event.key === "End") index = tabs.length - 1;
        else return;
        event.preventDefault();
        chooseTab(activeExhibit, tabs[index].dataset.cmTab, true);
    });

    // Stop speech and restore the gallery whenever Door IV is closed elsewhere.
    new MutationObserver(() => {
        if (museum.hidden || museum.closest(".alphabet-door-four-area")?.hidden) {
            stopSpeech();
            goToView("gallery", "", false);
        }
    }).observe(museum, { attributes: true, attributeFilter: ["hidden"] });

    const doorArea = museum.closest(".alphabet-door-four-area");
    if (doorArea) {
        new MutationObserver(() => {
            if (doorArea.hidden) {
                stopSpeech();
                goToView("gallery", "", false);
            }
        }).observe(doorArea, { attributes: true, attributeFilter: ["hidden"] });
    }

    // Restore correctly answered questions for completed exhibits on refresh.
    exhibits.forEach((exhibit) => {
        if (!completed.has(exhibit.dataset.cmExhibit)) return;
        exhibit.querySelectorAll("[data-cm-question]").forEach((question) => {
            const correct = question.querySelector(`[data-cm-answer="${question.dataset.cmCorrect}"]`);
            if (!correct) return;
            question.dataset.answered = "true";
            correct.classList.add("cm-correct");
            correct.setAttribute("aria-pressed", "true");
            question.querySelector(".cm-feedback").textContent = "Correct! " + question.dataset.cmFeedback;
            question.querySelectorAll("[data-cm-answer]").forEach((answer) => {
                if (answer !== correct) answer.disabled = true;
            });
        });
        exhibit.querySelector(".cm-quiz-done").hidden = false;
    });

    updateProgress();
    goToView("gallery", "", false);
})();

// =====================================================
// DOOR IV — HIDDEN TREASURES
// All buttons, figures, chapters and exercises are HTML-authored.
// =====================================================
(() => {
    "use strict";

    const museum = document.getElementById("door-four-treasures");
    if (!museum) return;

    const home = museum.querySelector("#ht-home");
    const exhibits = [...museum.querySelectorAll("[data-ht-exhibit]")];
    const lightbox = museum.querySelector("#ht-lightbox");
    const storageKey = "rf-alphabet-hidden-treasures-v1";
    let active = null;
    let photoTrigger = null;
    let completed = new Set();
    let answered = new Set();

    function readProgress() {
        try {
            const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
            const allowedExhibits = exhibits.map((exhibit) => exhibit.dataset.htExhibit);
            const allowedQuestions = [...museum.querySelectorAll("[data-ht-question]")].map((question) => question.dataset.htQuestion);
            completed = new Set(Array.isArray(saved.completed) ? saved.completed.filter((id) => allowedExhibits.includes(id)) : []);
            answered = new Set(Array.isArray(saved.answered) ? saved.answered.filter((id) => allowedQuestions.includes(id)) : []);
        } catch {
            completed = new Set();
            answered = new Set();
        }
    }

    function saveProgress() {
        try {
            localStorage.setItem(storageKey, JSON.stringify({
                completed: [...completed],
                answered: [...answered]
            }));
        } catch {
            // Activities remain usable when persistent storage is disabled.
        }
    }

    function stopSpeech() {
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
        museum.querySelectorAll(".ht-audio-status").forEach((status) => {
            status.textContent = "";
        });
    }

    function speak(button) {
        stopSpeech();
        const scope = button.closest(".ht-reveal") || button.closest(".ht-tab-panel") || home;
        const status = scope.querySelector(".ht-audio-status");
        const showStatus = (message) => {
            if (status) status.textContent = message;
        };
        if (!("speechSynthesis" in window)) {
            showStatus("Russian audio is unavailable in this browser.");
            return;
        }
        const voices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith("ru"));
        const preferred = voices.find((voice) => /female|irina|svetlana|milena|tatyana|anna/i.test(voice.name));
        if (!voices.length) {
            showStatus("Enable a Russian text-to-speech voice in your browser or system to hear this word.");
            return;
        }
        const word = button.dataset.htSay.normalize("NFD").replace(/\u0301/g, "").normalize("NFC");
        const utterance = new SpeechSynthesisUtterance(word);
        utterance.lang = "ru-RU";
        utterance.voice = preferred || voices[0];
        utterance.rate = Number(button.dataset.htRate || "0.95");
        utterance.onerror = (event) => {
            if (!["interrupted", "canceled"].includes(event.error)) {
                showStatus("Audio could not play. Check your Russian voice settings.");
            }
        };
        window.speechSynthesis.speak(utterance);
    }

    function scrollToHeading(element) {
        if (!element || museum.hidden) return;
        element.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
        element.focus({ preventScroll: true });
    }

    function showTab(exhibit, key, moveFocus = true) {
        if (!exhibit) return;
        stopSpeech();
        const panels = [...exhibit.querySelectorAll("[data-ht-panel]")];
        const panel = panels.find((candidate) => candidate.dataset.htPanel === key);
        if (!panel) return;
        panels.forEach((candidate) => {
            candidate.hidden = candidate !== panel;
        });
        exhibit.querySelectorAll(".ht-tabs [data-ht-tab]").forEach((button) => {
            button.setAttribute("aria-current", button.dataset.htTab === key ? "step" : "false");
        });
        if (moveFocus) scrollToHeading(panel.querySelector(".ht-panel-heading"));
    }

    function openTreasure(id) {
        const exhibit = exhibits.find((candidate) => candidate.dataset.htExhibit === id);
        if (!exhibit) return;
        stopSpeech();
        active = exhibit;
        home.hidden = true;
        exhibits.forEach((candidate) => {
            candidate.hidden = candidate !== exhibit;
        });
        showTab(exhibit, exhibit.querySelector("[data-ht-panel]").dataset.htPanel, false);
        scrollToHeading(exhibit.querySelector("[data-ht-home]"));
    }

    function showHome(moveFocus = true) {
        stopSpeech();
        if (lightbox.open) lightbox.close();
        const previousId = active?.dataset.htExhibit;
        active = null;
        home.hidden = false;
        exhibits.forEach((exhibit) => {
            exhibit.hidden = true;
        });
        if (moveFocus) {
            const button = previousId ? home.querySelector('[data-ht-open="' + previousId + '"]') : home.querySelector("[data-ht-open]");
            scrollToHeading(button);
        }
    }

    function syncQuestion(question) {
        const solved = answered.has(question.dataset.htQuestion);
        const correct = question.dataset.htCorrect;
        question.querySelectorAll("[data-ht-answer]").forEach((button) => {
            const right = solved && button.dataset.htAnswer === correct;
            button.classList.toggle("ht-correct", right);
            button.classList.remove("ht-wrong");
            button.disabled = solved && !right;
            button.setAttribute("aria-pressed", right ? "true" : "false");
        });
        question.querySelector(".ht-feedback").textContent = solved ? "Correct! " + question.dataset.htFeedback : "";
    }

    function updateProgress() {
        museum.querySelector("[data-ht-progress]").value = completed.size;
        museum.querySelector("[data-ht-progress-text]").textContent = completed.size + " of 3 treasures completed";
        exhibits.forEach((exhibit) => {
            const id = exhibit.dataset.htExhibit;
            const done = completed.has(id);
            const questions = [...exhibit.querySelectorAll("[data-ht-question]")];
            const count = questions.filter((question) => answered.has(question.dataset.htQuestion)).length;
            const canComplete = count === questions.length && questions.length > 0;
            const card = home.querySelector('[data-ht-open="' + id + '"]');
            card.querySelector(".ht-card-done").hidden = !done;
            exhibit.querySelector("[data-ht-exhibit-status]").textContent = done ? "✓ Complete" : "Not completed";
            const mark = exhibit.querySelector("[data-ht-complete]");
            mark.disabled = !canComplete || done;
            mark.textContent = done ? "✓ Completed" : "Mark Complete";
            exhibit.querySelector("[data-ht-quiz-status]").textContent = done
                ? "Treasure discovered! Your progress has been marked complete."
                : canComplete
                    ? "Excellent! Mark this treasure complete."
                    : count + " of " + questions.length + " questions answered correctly.";
        });
    }

    function chooseAnswer(button) {
        const question = button.closest("[data-ht-question]");
        if (answered.has(question.dataset.htQuestion)) return;
        question.querySelectorAll("[data-ht-answer]").forEach((choice) => {
            choice.classList.remove("ht-wrong");
            choice.setAttribute("aria-pressed", "false");
        });
        if (button.dataset.htAnswer === question.dataset.htCorrect) {
            answered.add(question.dataset.htQuestion);
            syncQuestion(question);
            saveProgress();
            updateProgress();
        } else {
            button.classList.add("ht-wrong");
            button.setAttribute("aria-pressed", "true");
            question.querySelector(".ht-feedback").textContent = "Not quite. Review the discovery and try again.";
        }
    }

    function resetExhibit(exhibit) {
        const id = exhibit.dataset.htExhibit;
        completed.delete(id);
        exhibit.querySelectorAll("[data-ht-question]").forEach((question) => {
            answered.delete(question.dataset.htQuestion);
            syncQuestion(question);
        });
        exhibit.querySelectorAll("details[open]").forEach((detail) => {
            detail.open = false;
        });
        saveProgress();
        updateProgress();
        showTab(exhibit, exhibit.querySelector("[data-ht-panel]").dataset.htPanel);
    }

    museum.querySelectorAll("[data-ht-open]").forEach((button) => {
        button.addEventListener("click", () => openTreasure(button.dataset.htOpen));
    });

    museum.querySelectorAll("[data-ht-home]").forEach((button) => {
        button.addEventListener("click", () => showHome());
    });

    exhibits.forEach((exhibit) => {
        exhibit.querySelectorAll("[data-ht-tab]").forEach((button) => {
            button.addEventListener("click", () => showTab(exhibit, button.dataset.htTab));
        });
        exhibit.querySelectorAll("[data-ht-answer]").forEach((button) => {
            button.addEventListener("click", () => chooseAnswer(button));
        });
        exhibit.querySelector("[data-ht-complete]").addEventListener("click", () => {
            if (exhibit.querySelector("[data-ht-complete]").disabled) return;
            completed.add(exhibit.dataset.htExhibit);
            saveProgress();
            updateProgress();
        });
        exhibit.querySelectorAll("[data-ht-reset]").forEach((button) => {
            button.addEventListener("click", () => {
                if (window.confirm("Reset this treasure’s activities and completion?")) resetExhibit(exhibit);
            });
        });
    });

    museum.querySelector("[data-ht-reset-all]").addEventListener("click", () => {
        if (!window.confirm("Reset all three Hidden Treasures?")) return;
        completed.clear();
        answered.clear();
        museum.querySelectorAll("[data-ht-question]").forEach(syncQuestion);
        museum.querySelectorAll("details[open]").forEach((detail) => {
            detail.open = false;
        });
        saveProgress();
        updateProgress();
        showHome();
    });

    museum.querySelectorAll("[data-ht-say]").forEach((button) => {
        button.addEventListener("click", () => speak(button));
    });

    museum.querySelectorAll("[data-ht-photo]").forEach((button) => {
        button.addEventListener("click", () => {
            const figure = button.closest("figure");
            const image = button.querySelector("img");
            photoTrigger = button;
            lightbox.querySelector("[data-ht-photo-full]").src = image.src;
            lightbox.querySelector("[data-ht-photo-full]").alt = image.alt;
            lightbox.querySelector("[data-ht-photo-title]").textContent = figure.querySelector("figcaption strong").textContent;
            lightbox.querySelector("[data-ht-photo-credit]").textContent = figure.querySelector("figcaption small").textContent;
            lightbox.showModal();
        });
    });
    lightbox.querySelector("[data-ht-close-photo]").addEventListener("click", () => lightbox.close());
    lightbox.addEventListener("click", (event) => {
        if (event.target === lightbox) {
            const rect = lightbox.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
                lightbox.close();
            }
        }
    });
    lightbox.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            event.stopPropagation();
        }
    });
    lightbox.addEventListener("close", () => {
        lightbox.querySelector("[data-ht-photo-full]").removeAttribute("src");
        if (!museum.hidden && photoTrigger) photoTrigger.focus({ preventScroll: true });
        photoTrigger = null;
    });

    new MutationObserver(() => {
        if (museum.hidden) showHome(false);
    }).observe(museum, { attributes: true, attributeFilter: ["hidden"] });

    const doorArea = document.getElementById("alphabet-door-four-area");
    if (doorArea) {
        new MutationObserver(() => {
            if (doorArea.hidden) showHome(false);
        }).observe(doorArea, { attributes: true, attributeFilter: ["hidden"] });
    }

    if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
    readProgress();
    museum.querySelectorAll("[data-ht-question]").forEach(syncQuestion);
    updateProgress();
    showHome(false);
})();
