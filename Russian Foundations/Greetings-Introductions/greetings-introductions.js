// ==================================================
// MICHAEL'S FOUNDATIONS
// Russian Foundations
// Greetings & Introductions
// ==================================================

console.log("Greetings & Introductions connected!");


// ==================================================
// TEXT NORMALIZATION
// ==================================================

const normalize = (s) =>
    (s || "")
        .toLowerCase()
        .replace(/[.,!?;:«»"']/g, "")
        .replace(/\s+/g, " ")
        .trim();


// ==================================================
// RUSSIAN AUDIO — LISTEN BUTTONS
// ==================================================

function speakRussian(text) {

    if (!("speechSynthesis" in window)) {
        return;
    }

    stopInformalIntroduction();
    speechSynthesis.cancel();

    const u = new SpeechSynthesisUtterance(text);

    u.lang = "ru-RU";
    u.rate = 0.86;

    const voices = speechSynthesis.getVoices();

    const ru = voices.find(
        (v) =>
            v.lang &&
            v.lang.toLowerCase().startsWith("ru")
    );

    if (ru) {
        u.voice = ru;
    }

    speechSynthesis.speak(u);
}


// Any button with class="listen" uses its data-speak value.
document.addEventListener("click", (e) => {

    const b = e.target.closest(".listen");

    if (b) {
        speakRussian(b.dataset.speak);
    }

});


// ==================================================
// LESSON 2 — INFORMAL INTRODUCTION CONVERSATION
// ==================================================

const stopInformalIntroduction = (() => {
    const panel = document.getElementById("gi-informal-exchange");
    if (!panel) {
        return () => {};
    }

    const speakers = Array.from(panel.querySelectorAll("[data-gi-intro-line]"));
    const listen = panel.querySelector("[data-gi-intro-play]");
    const status = panel.querySelector("[data-gi-intro-status]");
    let generation = 0;
    let playing = false;
    let utterance = null;

    function setActive(speaker) {
        speakers.forEach((item) => {
            item.classList.toggle("is-speaking", item === speaker);
        });
    }

    function setPlaying(active) {
        playing = active;
        listen.textContent = active ? "■ Stop" : "🔊 Listen";
        listen.setAttribute("aria-pressed", String(active));
        listen.setAttribute(
            "aria-label",
            active ? "Stop conversation audio" : "Listen to the full conversation"
        );
    }

    function setStatus(message = "") {
        status.textContent = message;
        status.hidden = !message;
    }

    function reset() {
        generation += 1;
        utterance = null;
        setActive(null);
        setPlaying(false);
        setStatus();
    }

    function stop() {
        const wasPlaying = playing;
        reset();
        if (wasPlaying && window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }
    }

    function play(sequence) {
        stop();

        const synth = window.speechSynthesis;
        if (!synth || typeof SpeechSynthesisUtterance !== "function") {
            setStatus("Russian speech playback is unavailable in this browser.");
            return;
        }

        synth.cancel();
        const run = generation;
        const voices = synth.getVoices();
        const russianVoice = voices.find((voice) =>
            voice.lang && voice.lang.toLowerCase().startsWith("ru")
        );
        setPlaying(true);

        function speakAt(index) {
            if (run !== generation) {
                return;
            }
            if (index >= sequence.length) {
                reset();
                return;
            }

            const speaker = sequence[index];
            const current = new SpeechSynthesisUtterance(speaker.dataset.speak);
            utterance = current;
            current.lang = "ru-RU";
            current.rate = 0.86;
            if (russianVoice) {
                current.voice = russianVoice;
            }

            current.onstart = () => {
                if (run === generation && utterance === current) {
                    setActive(speaker);
                }
            };

            current.onend = () => {
                if (run !== generation || utterance !== current) {
                    return;
                }
                setActive(null);
                speakAt(index + 1);
            };

            current.onerror = (event) => {
                if (run !== generation || utterance !== current) {
                    return;
                }

                reset();
                if (event.error !== "interrupted" && event.error !== "canceled") {
                    setStatus("Could not play the greeting. Please try again.");
                }
            };

            try {
                synth.speak(current);
            } catch {
                reset();
                setStatus("Could not play the greeting. Please try again.");
            }
        }

        speakAt(0);
    }

    listen.addEventListener("click", () => {
        if (playing) {
            stop();
        } else {
            play(speakers);
        }
    });

    speakers.forEach((speaker) => {
        speaker.addEventListener("click", () => play([speaker]));
    });

    // Stop speaking if the learner begins a microphone activity.
    document.addEventListener("click", (event) => {
        if (event.target.closest(".say") && playing) {
            stop();
        }
    }, true);

    return stop;
})();


// ==================================================
// SPEAKING PRACTICE — SAY IT BUTTONS
// ==================================================

const SR =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

document.querySelectorAll(".say").forEach((btn) => {

    btn.addEventListener("click", () => {

        const originalButtonText = btn.textContent.trim();

        const container =
            btn.closest(".phrase-card") ||
            btn.parentElement;

        const heardBox =
            container?.querySelector(".speech-heard");

        const fb =
            container?.querySelector(".speech-feedback");

        if (!SR) {

            if (fb) {
                fb.textContent =
                    "Speaking practice is not available in this browser.";

                fb.className =
                    "speech-feedback bad";
            }

            return;
        }

        const r = new SR();

        r.lang = "ru-RU";
        r.interimResults = false;
        r.maxAlternatives = 3;

        btn.disabled = true;
        btn.textContent = "🎙️ Listening…";

        r.onresult = (ev) => {

            const heard =
                [...ev.results[0]].map(
                    (x) => x.transcript
                );

            const target =
                normalize(btn.dataset.target);

            const isPersonalName =
                target === normalize("Меня зовут");

            const ok =
                heard.some((x) => {

                    const recognized =
                        normalize(x);

                    if (isPersonalName) {
                        return recognized.includes(
                            normalize("Меня зовут")
                        );
                    }

                    return (
                        recognized.includes(target) ||
                        target.includes(recognized)
                    );

                });

            if (heardBox) {
                heardBox.textContent =
                    `I heard: ${heard[0]}`;
            }

            if (fb) {
                fb.textContent =
                    ok
                        ? "Well done!"
                        : "Not quite — listen and try again.";

                fb.className =
                    "speech-feedback " +
                    (ok ? "good" : "bad");
            }

        };

        r.onerror = () => {

            if (fb) {

                fb.textContent =
                    "I couldn't hear that clearly. Check microphone permission and try again.";

                fb.className =
                    "speech-feedback bad";
            }

        };

        r.onend = () => {

            btn.disabled = false;

            btn.textContent = originalButtonText;

        };

        try {
            r.start();
        } catch { }

    });

});



// ==================================================
// CHOICE ACTIVITIES
// ==================================================

document.querySelectorAll(".choice-set").forEach((set) => {

    set.querySelectorAll("button").forEach((btn) => {

        btn.addEventListener("click", () => {

            set.querySelectorAll("button").forEach((x) => {
                x.classList.remove("selected");
            });

            btn.classList.add("selected");


            const fb =
                set.nextElementSibling;

            const ok =
                normalize(btn.textContent) ===
                normalize(set.dataset.answer);


            fb.textContent =
                ok
                    ? "Well done! That fits the situation."
                    : "Not quite. Think about what the situation is asking for.";

            fb.className =
                "feedback " +
                (ok ? "good" : "bad");

        });

    });

});


// ==================================================
// WORD BUILDERS
// ==================================================

document.querySelectorAll(".builder").forEach((builder) => {

    const answer =
        builder.querySelector(".builder__answer");

    const buttons =
        builder.querySelectorAll(".word-bank button");

    const selectedWords = [];

    const nameInput =
        builder.querySelector(".name-input");

    buttons.forEach((btn) => {

        btn.addEventListener("click", () => {

            const word =
                btn.textContent.trim();

            if (btn.classList.contains("selected")) {

                btn.classList.remove("selected");

                const wordIndex =
                    selectedWords.indexOf(word);

                if (wordIndex !== -1) {
                    selectedWords.splice(wordIndex, 1);
                }

            } else {

                btn.classList.add("selected");

                selectedWords.push(word);
            }

            const typedName =
                nameInput ? nameInput.value.trim() : "";

            answer.textContent =
                [selectedWords.join(" "), typedName]
                    .filter(Boolean)
                    .join(" ");

        });

    });

    // Drag and drop for the two introduction rounds.
    if (builder.closest("#build-4")) {
        let draggedButton = null;

        buttons.forEach((btn) => {
            btn.addEventListener("dragstart", (event) => {
                if (btn.classList.contains("selected")) {
                    event.preventDefault();
                    return;
                }

                draggedButton = btn;
                event.dataTransfer.effectAllowed = "copy";
                event.dataTransfer.setData("text/plain", btn.textContent.trim());
            });

            btn.addEventListener("dragend", () => {
                draggedButton = null;
                answer.classList.remove("gi-build-drop--active");
            });
        });

        answer.addEventListener("dragover", (event) => {
            if (!draggedButton) {
                return;
            }

            event.preventDefault();
            event.dataTransfer.dropEffect = "copy";
            answer.classList.add("gi-build-drop--active");
        });

        answer.addEventListener("dragleave", () => {
            answer.classList.remove("gi-build-drop--active");
        });

        answer.addEventListener("drop", (event) => {
            event.preventDefault();
            answer.classList.remove("gi-build-drop--active");

            if (draggedButton && !draggedButton.classList.contains("selected")) {
                const droppedButton = draggedButton;
                draggedButton = null;
                droppedButton.click();
            }
        });
    }

    if (nameInput) {

        nameInput.addEventListener("input", () => {

            const typedName =
                nameInput.value.trim();

            answer.textContent =
                [selectedWords.join(" "), typedName]
                    .filter(Boolean)
                    .join(" ");

        });

    }


    builder
        .querySelector(".check-builder")
        .addEventListener("click", () => {

            const fb =
                builder.querySelector(".feedback");

            const ok =
                builder.classList.contains("name-builder")
                    ? (
                        normalize(selectedWords.join(" ")) ===
                        normalize(builder.dataset.answer) &&
                        nameInput.value.trim() !== ""
                    )
                    : (
                        normalize(answer.textContent) ===
                        normalize(builder.dataset.answer)
                    );


            fb.textContent =
                ok
                    ? (
                        builder.classList.contains("name-builder")
                            ? "Excellent. Now add your own first name."
                            : "Excellent — you built it correctly."
                    )
                    : "Not quite. Look at the relationship and word order, then try again.";

            fb.className =
                "feedback " +
                (ok ? "good" : "bad");

        });

});


// ==================================================
// CONVERSATION BUILDERS
// ==================================================

document
    .querySelectorAll(".conversation-builder")
    .forEach((box) => {

        let active = null;

        const blanks =
            [...box.querySelectorAll(".blank")];

        const phrases =
            [...box.querySelectorAll(".phrase-bank button")];


        blanks.forEach((b) => {

            b.addEventListener("click", () => {

                active = b;

                blanks.forEach((x) => {
                    x.classList.remove("selected");
                });

                b.classList.add("selected");

            });

        });


        phrases.forEach((p) => {

            p.addEventListener("click", () => {

                if (!active) {

                    active =
                        blanks.find(
                            (b) =>
                                b.textContent.includes("_")
                        ) ||
                        blanks[0];

                }


                active.textContent =
                    p.textContent;

                active.classList.remove("selected");

                active = null;

            });

        });


        box
            .querySelector(".check-conversation")
            .addEventListener("click", () => {

                const expected =
                    box.dataset.answers
                        .split("|")
                        .map(normalize);

                const actual =
                    blanks.map(
                        (b) =>
                            normalize(b.textContent)
                    );

                const ok =
                    expected.every(
                        (x, i) =>
                            x === actual[i]
                    );

                const fb =
                    box.querySelector(".feedback");


                fb.textContent =
                    ok
                        ? "Excellent! The conversation fits together naturally."
                        : "Not quite. Check which phrase belongs in each turn.";

                fb.className =
                    "feedback " +
                    (ok ? "good" : "bad");

            });

    });


// ==================================================
// PRACTICE — CYRILLIC KEYBOARD
// ==================================================

// Activity 1: independent recall, hints and shared keyboard.
(() => {
    const activity = document.querySelector("#practice-1");
    if (!activity) {
        return;
    }

    const items = [...activity.querySelectorAll(".memory-item")];
    const count = activity.querySelector("#memory-count");
    const dots = [...activity.querySelectorAll(".memory-dots span")];
    const completion = activity.querySelector(".practice-complete");
    let target = null;

    function updateMemoryProgress() {
        const total = items.filter((item) => item.classList.contains("memory-correct")).length;
        count.textContent = `${total} of ${items.length} completed`;
        items.forEach((item, index) => {
            const correct = item.classList.contains("memory-correct");
            dots[index].classList.toggle("memory-done", correct);
            dots[index].textContent = correct ? "✓" : String(index + 1);
        });
        if (total === items.length && !completion.checked) {
            completion.checked = true;
            completion.dispatchEvent(new Event("change", { bubbles: true }));
        }
    }

    function selectInput(input) {
        target = input;
        items.forEach((item) => {
            item.querySelector("input").classList.toggle("memory-active", item.querySelector("input") === input);
        });
    }

    items.forEach((item) => {
        const input = item.querySelector("input");
        const feedback = item.querySelector(".memory-response__feedback");
        const hintButton = item.querySelector(".memory-hint");
        const hints = item.querySelector(".memory-hints");
        const hintSteps = [...hints.querySelectorAll("p")];
        let hintLevel = 0;

        function clearFeedback() {
            item.classList.remove("memory-correct", "memory-incorrect");
            feedback.textContent = "";
            feedback.className = "memory-response__feedback";
        }

        function checkAnswer() {
            const value = normalize(input.value);
            const correct = input.dataset.answer.split("|").some((answer) => normalize(answer) === value);
            item.classList.toggle("memory-correct", correct);
            item.classList.toggle("memory-incorrect", !correct);
            feedback.textContent = correct ? "✓ Correct! Well done!" : value ? "Not quite — check your spelling or use a hint." : "Type an answer first.";
            feedback.className = "memory-response__feedback " + (correct ? "memory-response__feedback--success" : "memory-response__feedback--try-again");
            updateMemoryProgress();
        }

        input.addEventListener("focus", () => selectInput(input));
        input.addEventListener("input", () => {
            clearFeedback();
            updateMemoryProgress();
        });
        input.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                checkAnswer();
            }
        });
        item.querySelector(".memory-check").addEventListener("click", checkAnswer);
        hintButton.addEventListener("click", () => {
            hintLevel = (hintLevel + 1) % (hintSteps.length + 1);
            hints.hidden = hintLevel === 0;
            hintSteps.forEach((step, index) => {
                step.hidden = index >= hintLevel;
            });
            hintButton.setAttribute("aria-expanded", String(hintLevel > 0));
            hintButton.textContent = hintLevel === 0 ? "💡 Need a Hint?" : hintLevel === hintSteps.length ? "Hide Hints" : "Another Hint?";
        });
        item.addEventListener("memory-reset", () => {
            input.value = "";
            clearFeedback();
            hintLevel = 0;
            hints.hidden = true;
            hintSteps.forEach((step) => {
                step.hidden = true;
            });
            hintButton.setAttribute("aria-expanded", "false");
            hintButton.textContent = "💡 Need a Hint?";
        });
    });

    activity.querySelectorAll("[data-memory-key]").forEach((button) => {
        button.addEventListener("mousedown", (event) => event.preventDefault());
        button.addEventListener("click", () => {
            if (!target) {
                selectInput(items[0].querySelector("input"));
            }
            const key = button.dataset.memoryKey;
            const start = target.selectionStart ?? target.value.length;
            const end = target.selectionEnd ?? start;
            if (key === "Clear") {
                target.value = "";
            } else if (key === "Back") {
                target.setRangeText("", start === end ? Math.max(0, start - 1) : start, end, "end");
            } else {
                target.setRangeText(key === "SPACE" ? " " : key, start, end, "end");
            }
            target.dispatchEvent(new Event("input", { bubbles: true }));
            target.focus();
        });
    });

    activity.querySelector("#memory-reset").addEventListener("click", () => {
        items.forEach((item) => item.dispatchEvent(new Event("memory-reset")));
        completion.checked = false;
        completion.dispatchEvent(new Event("change", { bubbles: true }));
        selectInput(items[0].querySelector("input"));
        updateMemoryProgress();
    });
    updateMemoryProgress();
})();


// ==================================================
// PRACTICE — MATCH WHAT YOU KNOW
// ==================================================

const pairs = [
    ["Как дела?", "How Are You?"],
    ["Здравствуйте!", "Hello"],
    ["Хорошо, спасибо", "I'm Fine, Thank You"],
    ["Привет", "Hi"],
    ["Отлично!", "Excellent! / Great!"],
    ["Нормально", "Fine / Okay"],
    ["Всё хорошо", "Everything is Good"],
    ["Неплохо", "Not Bad"]
];


const ru =
    document.querySelector(".match-col.russian");

const en =
    document.querySelector(".match-col.english");

let selected = null;
let matched = 0;


function shuffle(a) {

    return [...a].sort(
        () =>
            Math.random() - 0.5
    );

}


function buildMatch() {

    if (!ru) {
        return;
    }


    ru.innerHTML = "";
    en.innerHTML = "";

    selected = null;
    matched = 0;


    shuffle(pairs).forEach(([r]) => {

        const b =
            document.createElement("button");

        b.textContent = r;
        b.dataset.key = r;


        b.onclick = () => {

            if (
                b.classList.contains("matched")
            ) {
                return;
            }


            ru
                .querySelectorAll(".active")
                .forEach((x) => {

                    x.classList.remove("active");

                });


            b.classList.add("active");
            selected = b;

        };


        ru.appendChild(b);

    });


    shuffle(pairs).forEach(([r, e]) => {

        const b =
            document.createElement("button");

        b.textContent = e;
        b.dataset.key = r;


        b.onclick = () => {

            if (
                !selected ||
                b.classList.contains("matched")
            ) {
                return;
            }


            const fb =
                document.querySelector(
                    "#practice-2 .feedback"
                );


            if (
                selected.dataset.key ===
                b.dataset.key
            ) {

                selected.classList.add("matched");
                b.classList.add("matched");

                selected.classList.remove("active");

                selected = null;
                matched++;


                fb.textContent =
                    matched === pairs.length
                        ? "Excellent — every pair is matched!"
                        : "Correct match.";

                fb.className =
                    "feedback good";

            } else {

                fb.textContent =
                    "Not quite — try another meaning.";

                fb.className =
                    "feedback bad";

            }

        };


        en.appendChild(b);

    });

}


buildMatch();


document
    .querySelector(".reset-match")
    ?.addEventListener("click", () => {

        // Rebuild and reshuffle the matching activity.
        buildMatch();

        // Clear feedback from the previous attempt.
        const feedback =
            document.querySelector("#practice-2 .feedback");

        if (feedback) {
            feedback.textContent = "";
            feedback.className = "feedback";
        }

    });


// ==================================================
// JOURNEY RAIL — PROGRESS COUNTS
// ==================================================

function updateProgress() {

    const lessons =
        [
            ...document.querySelectorAll(
                ".lesson-complete"
            )
        ].filter(
            (x) => x.checked
        ).length;


    const practice =
        [
            ...document.querySelectorAll(
                ".practice-complete"
            )
        ].filter(
            (x) => x.checked
        ).length;


    document.querySelector(
        "#lesson-progress-count"
    ).textContent =
        `${lessons}/5`;


    document.querySelector(
        "#practice-progress-count"
    ).textContent =
        `${practice}/3`;

    // Show or remove Journey Rail completion checkmarks.
    document.querySelectorAll(".lesson-complete").forEach((box) => {

        const link = document.querySelector(
            `.journey-rail a[href="#lesson-${box.dataset.lesson}"]`
        );

        const check = link?.querySelector(".journey-check");

        if (check) {
            check.textContent = box.checked ? "✓" : "";
        }

    });

    document.querySelectorAll(".practice-complete").forEach((box) => {

        const link = document.querySelector(
            `.journey-rail a[href="#practice-${box.dataset.practice}"]`
        );

        const check = link?.querySelector(".journey-check");

        if (check) {
            check.textContent = box.checked ? "✓" : "";
        }

    });

    document.querySelectorAll(".variation-complete").forEach((box) => {

        const link = document.querySelector(
            `.journey-rail a[href="#variation-${box.dataset.variation}"]`
        );

        const check = link?.querySelector(".journey-check");

        if (check) {
            check.textContent = box.checked ? "✓" : "";
        }

    });

}

document
    .querySelectorAll(
        ".lesson-complete,.practice-complete,.variation-complete"
    )
    .forEach((x) => {

        x.addEventListener(
            "change",
            updateProgress
        );

    });


updateProgress();


// ==================================================
// STAGE TABS + JOURNEY RAIL — SCROLL TRACKING
// ==================================================

const banners =
    [
        ...document.querySelectorAll(
            ".phase-gateway, .phase-banner--explore"
        )
    ];

const tabs =
    [
        ...document.querySelectorAll(
            ".stage-tab"
        )
    ];

const rail =
    [
        ...document.querySelectorAll(
            ".journey-rail__section[data-stage]"
        )
    ];


function setStage(name) {

    tabs.forEach((t) => {

        t.classList.toggle(
            "stage-tab--active",
            t.dataset.stage === name
        );

    });


    rail.forEach((r) => {

        r.classList.toggle(
            "journey-rail__section--current",
            r.dataset.stage === name
        );

    });

}


function track() {

    const point =
        window.innerHeight * 0.35;

    let current =
        "learn";


    banners.forEach((b) => {

        if (
            b.getBoundingClientRect().top <=
            point
        ) {

            current =
                b
                    .closest(".learning-stage")
                    .dataset.stage;

        }

    });


    setStage(current);

}


window.addEventListener(
    "scroll",
    track,
    {
        passive: true
    }
);


track();


// ==================================================
// RIGHT-SIDE STAGE TABS — CLICK NAVIGATION
// ==================================================

// Phase gateways preserve the existing content and completion state.
function setPhaseGateway(stage, open) {
    const panel = document.getElementById(`${stage}-content`);
    const toggle = document.querySelector(`#${stage}-phase .phase-gateway-toggle`);
    if (!panel || !toggle) {
        return;
    }
    if (!open) {
        if (stage === "learn") {
            stopInformalIntroduction();
        }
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
        setStage(stage);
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

tabs.forEach((t) => {

    t.addEventListener("click", () => {

        const stage = t.dataset.stage;
        setPhaseGateway(stage, true);
        setStage(stage);

        document
            .querySelector(
                `#${stage}-phase .phase-gateway, #${stage}-banner`
            )
            ?.scrollIntoView(
                {
                    behavior: "smooth",
                    block: "start"
                }
            );

    });

});



// ==================================================
// USE — VARIATION 1: YOU MEET SOMEONE
// BUILD → CHECK → HEAR → BE MICHAEL → CHANGE
// ==================================================

(() => {

    const root =
        document.querySelector("#variation-1");

    if (!root) {
        return;
    }

    const blanks =
        [...root.querySelectorAll(".use-blank")];

    const bankButtons =
        [...root.querySelectorAll(".use-word-bank__buttons button")];

    const nameInput =
        root.querySelector("#use-learner-name");

    const nameOutputs =
        [...root.querySelectorAll("[data-name-output]")];

    const feedback =
        root.querySelector("#variation-1-feedback");

    const builderStep =
        root.querySelector("#variation-1-builder");

    const revealStep =
        root.querySelector("#variation-1-reveal");

    const finishedBox =
        root.querySelector("#use-finished-conversation");

    const roleplayStep =
        root.querySelector("#variation-1-roleplay");

    const roleplayStatus =
        root.querySelector("#use-roleplay-status");

    const roleplayLine =
        root.querySelector("#use-roleplay-line");

    const roleplayNext =
        root.querySelector(".use-roleplay-next");

    const roleplayStop =
        root.querySelector(".use-roleplay-stop");

    let activeBlank = null;
    let roleplayTurns = [];
    let roleplayIndex = 0;
    let roleplayRunning = false;


    // ------------------------------------------
    // PERSONAL NAME
    // ------------------------------------------

    function updatePersonalName() {

        const learnerName =
            nameInput.value.trim() || "Michael";

        nameOutputs.forEach((node) => {
            node.textContent = learnerName;
        });

    }

    nameInput.addEventListener(
        "input",
        updatePersonalName
    );

    updatePersonalName();


    // ------------------------------------------
    // BLANK SELECTION
    // ------------------------------------------

    function selectBlank(blank) {

        activeBlank = blank;

        blanks.forEach((b) => {
            b.classList.toggle(
                "is-active",
                b === blank
            );
        });

    }

    blanks.forEach((blank) => {

        blank.addEventListener("click", () => {
            selectBlank(blank);
        });

    });


    // ------------------------------------------
    // WORD BANK → ACTIVE BLANK
    // ------------------------------------------

    bankButtons.forEach((button) => {

        button.addEventListener("click", () => {

            if (!activeBlank) {

                feedback.textContent =
                    "Choose a blank in the conversation first.";

                feedback.className =
                    "use-feedback bad";

                return;
            }

            const value =
                button.dataset.value;

            const accepted =
                activeBlank.dataset.accept
                    .split("|")
                    .map((x) => normalize(x));

            // A bank item may only be placed where it can make sense.
            if (!accepted.includes(normalize(value))) {

                feedback.textContent =
                    "That word belongs somewhere else in the conversation. Try another blank.";

                feedback.className =
                    "use-feedback bad";

                activeBlank.classList.add("is-error");

                return;
            }

            activeBlank.textContent = value;
            activeBlank.dataset.value = value;

            activeBlank.classList.remove(
                "is-error",
                "is-good",
                "is-active"
            );

            activeBlank.classList.add("is-filled");

            feedback.textContent = "";
            feedback.className = "use-feedback";

            activeBlank = null;

        });

    });


    // ------------------------------------------
    // CLEAR ONE BLANK
    // ------------------------------------------

    root
        .querySelector(".use-clear-selection")
        .addEventListener("click", () => {

            if (!activeBlank) {

                feedback.textContent =
                    "Choose the blank you want to clear.";

                feedback.className =
                    "use-feedback bad";

                return;
            }

            activeBlank.textContent =
                activeBlank.dataset.optional === "true"
                    ? "optional"
                    : "__________";

            delete activeBlank.dataset.value;

            activeBlank.classList.remove(
                "is-filled",
                "is-error",
                "is-good",
                "is-active"
            );

            activeBlank = null;

            feedback.textContent = "";
            feedback.className = "use-feedback";

        });


    // ------------------------------------------
    // VALIDATION
    // ------------------------------------------

    function blankValue(slot) {

        const blank =
            root.querySelector(
                `.use-blank[data-slot="${slot}"]`
            );

        return blank?.dataset.value || "";

    }


    function validateConversation() {

        let ok = true;

        blanks.forEach((blank) => {

            blank.classList.remove(
                "is-error",
                "is-good"
            );

            const value =
                blank.dataset.value || "";

            const optional =
                blank.dataset.optional === "true";

            const accepted =
                blank.dataset.accept
                    .split("|")
                    .map((x) => normalize(x));

            if (!value && optional) {
                return;
            }

            const valid =
                value &&
                accepted.includes(
                    normalize(value)
                );

            blank.classList.add(
                valid ? "is-good" : "is-error"
            );

            if (!valid) {
                ok = false;
            }

        });


        // "Всё" must be completed as "Всё хорошо".
        const firstResponse =
            normalize(
                blankValue("how-response")
            );

        const secondResponse =
            normalize(
                blankValue("response-second")
            );

        const secondBlank =
            root.querySelector(
                '.use-blank[data-slot="response-second"]'
            );

        if (
            firstResponse === normalize("Всё") &&
            secondResponse !== normalize("хорошо")
        ) {

            secondBlank.classList.add("is-error");
            secondBlank.classList.remove("is-good");
            ok = false;

        }

        if (
            firstResponse !== normalize("Всё") &&
            secondResponse
        ) {

            secondBlank.classList.add("is-error");
            secondBlank.classList.remove("is-good");
            ok = false;

        }


        // Keep the fuller "с вами" introduction on the formal path.
        const register =
            normalize(
                blankValue("name-register")
            );

        const meetResponse =
            normalize(
                blankValue("meet-response")
            );

        const meetBlank =
            root.querySelector(
                '.use-blank[data-slot="meet-response"]'
            );

        if (
            register === normalize("тебя") &&
            meetResponse ===
            normalize("Приятно с вами познакомиться")
        ) {

            meetBlank.classList.add("is-error");
            meetBlank.classList.remove("is-good");
            ok = false;

        }


        if (!nameInput.value.trim()) {
            ok = false;
            nameInput.focus();
        }

        return ok;

    }


    // ------------------------------------------
    // CONVERSATION MODEL
    // The learner's stored choices drive reveal,
    // listening, role play, and later changes.
    // ------------------------------------------

    function buildConversationModel() {

        const learnerName =
            nameInput.value.trim() || "Michael";

        const response1 =
            blankValue("how-response");

        const response2 =
            blankValue("response-second");

        const thanks =
            blankValue("thanks");

        const responsePieces =
            [response1, response2]
                .filter(Boolean)
                .join(" ");

        const responseText =
            thanks
                ? `${responsePieces}, ${thanks}.`
                : `${responsePieces}.`;

        return [
            {
                speaker: "person",
                label: "Ваня",
                text:
                    `${blankValue("person-greeting")}!`
            },
            {
                speaker: "learner",
                label: "You",
                text:
                    `${blankValue("learner-greeting")}!`
            },
            {
                speaker: "person",
                label: "Ваня",
                text:
                    `Как ${blankValue("name-register")} зовут?`
            },
            {
                speaker: "learner",
                label: "You",
                text:
                    `Меня зовут ${learnerName}.`
            },
            {
                speaker: "person",
                label: "Ваня",
                text:
                    "Меня зовут Ваня."
            },
            {
                speaker: "person",
                label: "Ваня",
                text:
                    "Как дела?"
            },
            {
                speaker: "learner",
                label: "You",
                text:
                    responseText
            },
            {
                speaker: "person",
                label: "Ваня",
                text:
                    `${blankValue("meet-response")}!`
            },
            {
                speaker: "learner",
                label: "You",
                text:
                    `${blankValue("learner-meet-response")}!`
            },
            {
                speaker: "learner",
                label: "You",
                text:
                    `${blankValue("closing")}!`
            },
            {
                speaker: "person",
                label: "Ваня",
                text:
                    `${blankValue("person-closing")}!`
            }
        ];

    }


    function renderFinishedConversation(model) {

        finishedBox.innerHTML = "";

        model.forEach((turn) => {

            const row =
                document.createElement("div");

            row.className =
                "use-finished-line";

            row.dataset.speaker =
                turn.speaker;

            const who =
                document.createElement("strong");

            who.textContent =
                turn.label;

            const line =
                document.createElement("span");

            line.textContent =
                turn.text;

            row.append(
                who,
                line
            );

            finishedBox.appendChild(row);

        });

    }


    // ------------------------------------------
    // CHECK MY CONVERSATION
    // ------------------------------------------

    root
        .querySelector(".use-check-conversation")
        .addEventListener("click", () => {

            const ok =
                validateConversation();

            if (!ok) {

                feedback.textContent =
                    "Almost. The orange blanks need another look. Remember: if you choose Всё, build Всё хорошо. Also keep с вами on the polite/formal path.";

                feedback.className =
                    "use-feedback bad";

                return;
            }

            const model =
                buildConversationModel();

            renderFinishedConversation(model);

            feedback.textContent =
                "Your conversation works. You built a complete exchange that makes sense.";

            feedback.className =
                "use-feedback good";

            revealStep.hidden = false;

            revealStep.scrollIntoView(
                {
                    behavior: "smooth",
                    block: "start"
                }
            );

        });


    // ------------------------------------------
    // HEAR MY CONVERSATION
    // ------------------------------------------

    root
        .querySelector(".use-hear-conversation")
        .addEventListener("click", async () => {

            const model =
                buildConversationModel();

            if (!("speechSynthesis" in window)) {
                return;
            }

            speechSynthesis.cancel();

            const speakOne =
                (text) =>
                    new Promise((resolve) => {

                        const u =
                            new SpeechSynthesisUtterance(
                                text
                            );

                        u.lang = "ru-RU";
                        u.rate = 0.86;

                        const voices =
                            speechSynthesis.getVoices();

                        const russianVoice =
                            voices.find(
                                (voice) =>
                                    voice.lang &&
                                    voice.lang
                                        .toLowerCase()
                                        .startsWith("ru")
                            );

                        if (russianVoice) {
                            u.voice = russianVoice;
                        }

                        u.onend = resolve;
                        u.onerror = resolve;

                        speechSynthesis.speak(u);

                    });

            for (const turn of model) {

                await speakOne(
                    turn.text
                );

            }

        });


    // ------------------------------------------
    // CHANGE MY CONVERSATION
    // Keep the learner's current version visible
    // so they can deliberately revise it.
    // ------------------------------------------

    root
        .querySelector(".use-change-conversation")
        .addEventListener("click", () => {

            window.speechSynthesis?.cancel?.();

            roleplayRunning = false;
            roleplayStep.hidden = true;

            blanks.forEach((blank) => {
                blank.classList.remove(
                    "is-good",
                    "is-error"
                );
            });

            feedback.textContent =
                "Change any choices you want, then check your new conversation.";

            feedback.className =
                "use-feedback";

            builderStep.scrollIntoView(
                {
                    behavior: "smooth",
                    block: "start"
                }
            );

        });


    // ------------------------------------------
    // BE MICHAEL
    // Computer reads only Vanya's lines.
    // Learner speaks their own stored lines.
    // ------------------------------------------

    root
        .querySelector(".use-be-michael")
        .addEventListener("click", () => {

            roleplayTurns =
                buildConversationModel();

            roleplayIndex = 0;
            roleplayRunning = true;

            roleplayStep.hidden = false;

            roleplayStatus.textContent =
                "Ready. The computer is Ваня. You are yourself.";

            roleplayLine.textContent = "";
            roleplayLine.classList.remove(
                "is-your-turn"
            );

            roleplayNext.textContent =
                "Start Conversation";

            roleplayStep.scrollIntoView(
                {
                    behavior: "smooth",
                    block: "start"
                }
            );

        });


    roleplayNext.addEventListener(
        "click",
        () => {

            if (!roleplayRunning) {
                return;
            }

            if (
                roleplayIndex >=
                roleplayTurns.length
            ) {

                roleplayStatus.textContent =
                    "You just had the conversation you built. Change it and try another path.";

                roleplayLine.textContent =
                    "🏅 Conversation complete!";

                roleplayNext.textContent =
                    "Conversation Complete";

                roleplayRunning = false;

                return;
            }

            const turn =
                roleplayTurns[
                roleplayIndex
                ];

            roleplayLine.textContent =
                `${turn.label}: ${turn.text}`;

            if (
                turn.speaker === "person"
            ) {

                roleplayLine.classList.remove(
                    "is-your-turn"
                );

                roleplayStatus.textContent =
                    "Listen to Ваня.";

                speakRussian(
                    turn.text
                );

            } else {

                roleplayLine.classList.add(
                    "is-your-turn"
                );

                roleplayStatus.textContent =
                    "Your turn — say your line aloud.";

            }

            roleplayIndex++;

            roleplayNext.textContent =
                roleplayIndex <
                    roleplayTurns.length
                    ? "Continue"
                    : "Finish Conversation";

        }
    );


    roleplayStop.addEventListener(
        "click",
        () => {

            window.speechSynthesis?.cancel?.();

            roleplayRunning = false;

            roleplayStatus.textContent =
                "Conversation stopped. You can start again whenever you are ready.";

            roleplayLine.textContent = "";

            roleplayNext.textContent =
                "Start Conversation";

        }
    );

})();

// LISTENING ROOM — SIX ENCOUNTERS
(() => {
    const encounters = [
    {
        "title": "Recognizing Greetings",
        "primary": "Доброе утро!",
        "variation": "Привет!",
        "catch": [
            "доброе утро",
            "привет",
            "пока",
            "спасибо"
        ],
        "meaningQuestion": "Which greeting did you hear first?",
        "meaningChoices": [
            "Good morning",
            "Goodbye",
            "Thank you"
        ],
        "meaningAnswer": 0,
        "inferQuestion": "What greeting did you hear this time?",
        "inferChoices": [
            "Goodbye",
            "Hi",
            "Good morning"
        ],
        "inferAnswer": 1,
        "respondQuestion": "How could you greet a friend?",
        "respondChoices": [
            "Привет!",
            "До завтра!",
            "Спасибо!"
        ],
        "respondAnswer": 0,
        "support": "Listen for the time-of-day greeting in the first recording.",
        "transcript": "Доброе утро!"
    },
    {
        "title": "Formal or Informal?",
        "primary": "Здравствуйте! Как вас зовут?",
        "variation": "Привет! Как тебя зовут?",
        "catch": [
            "здравствуйте",
            "вас",
            "зовут",
            "тебя",
            "пока"
        ],
        "meaningQuestion": "Which relationship does the first greeting suggest?",
        "meaningChoices": [
            "Formal or polite",
            "Informal only",
            "A farewell"
        ],
        "meaningAnswer": 0,
        "inferQuestion": "What changed in the second recording?",
        "inferChoices": [
            "The question became informal",
            "The speaker said goodbye",
            "The speaker gave a name"
        ],
        "inferAnswer": 0,
        "respondQuestion": "Choose the polite greeting.",
        "respondChoices": [
            "Пока!",
            "Здравствуйте!",
            "Привет!"
        ],
        "respondAnswer": 1,
        "support": "Listen for вас versus тебя.",
        "transcript": "Здравствуйте! Как вас зовут?"
    },
    {
        "title": "Meeting Someone New",
        "primary": "Как вас зовут? — Меня зовут Анна.",
        "variation": "Как тебя зовут? — Меня зовут Иван.",
        "catch": [
            "как",
            "вас",
            "меня зовут",
            "Анна",
            "Иван"
        ],
        "meaningQuestion": "What is the first person answering called?",
        "meaningChoices": [
            "Ivan",
            "Anna",
            "Maria"
        ],
        "meaningAnswer": 1,
        "inferQuestion": "What name did you hear in the second exchange?",
        "inferChoices": [
            "Anna",
            "Maria",
            "Ivan"
        ],
        "inferAnswer": 2,
        "respondQuestion": "Which reply introduces you as Ivan?",
        "respondChoices": [
            "Меня зовут Иван.",
            "Как вас зовут?",
            "До свидания!"
        ],
        "respondAnswer": 0,
        "support": "Listen for the name after меня зовут.",
        "transcript": "Как вас зовут? — Меня зовут Анна."
    },
    {
        "title": "How Are You Feeling?",
        "primary": "Как дела? — Неплохо, спасибо.",
        "variation": "Как дела? — Отлично!",
        "catch": [
            "как дела",
            "неплохо",
            "спасибо",
            "отлично",
            "нормально"
        ],
        "meaningQuestion": "How is the first person feeling?",
        "meaningChoices": [
            "Great",
            "Not bad",
            "They did not answer"
        ],
        "meaningAnswer": 1,
        "inferQuestion": "How is the person feeling this time?",
        "inferChoices": [
            "Not bad",
            "Okay",
            "Great"
        ],
        "inferAnswer": 2,
        "respondQuestion": "Choose a reply meaning Not bad.",
        "respondChoices": [
            "До завтра!",
            "Неплохо.",
            "Как дела?"
        ],
        "respondAnswer": 1,
        "support": "Listen to the response after the question.",
        "transcript": "Как дела? — Неплохо, спасибо."
    },
    {
        "title": "Keeping the Conversation Going",
        "primary": "Как дела? — Хорошо, спасибо. А у тебя? — Тоже хорошо.",
        "variation": "Как дела? — Нормально. А у тебя? — Отлично!",
        "catch": [
            "хорошо",
            "спасибо",
            "а у тебя",
            "тоже",
            "отлично"
        ],
        "meaningQuestion": "What does the first respondent do after answering?",
        "meaningChoices": [
            "Says goodbye",
            "Asks how the other person is",
            "Asks for a name"
        ],
        "meaningAnswer": 1,
        "inferQuestion": "How does the last speaker feel in the second exchange?",
        "inferChoices": [
            "Great",
            "Not bad",
            "They do not answer"
        ],
        "inferAnswer": 0,
        "respondQuestion": "How can you ask And you? informally?",
        "respondChoices": [
            "Меня зовут…",
            "До свидания!",
            "А у тебя?"
        ],
        "respondAnswer": 2,
        "support": "Listen for the question that returns the conversation to the other speaker.",
        "transcript": "Как дела? — Хорошо, спасибо. А у тебя? — Тоже хорошо."
    },
    {
        "title": "From Hello to Goodbye",
        "primary": "Привет! Как дела? — Хорошо, спасибо. А у тебя? — Тоже хорошо. До завтра! — Пока!",
        "variation": "Здравствуйте! Как вас зовут? — Меня зовут Анна. До свидания! — До свидания!",
        "catch": [
            "привет",
            "как дела",
            "хорошо",
            "до завтра",
            "пока",
            "Анна"
        ],
        "meaningQuestion": "When do the friends expect to see each other?",
        "meaningChoices": [
            "Tomorrow",
            "Today",
            "No time is mentioned"
        ],
        "meaningAnswer": 0,
        "inferQuestion": "What information is exchanged in the second conversation?",
        "inferChoices": [
            "Feelings",
            "A name",
            "A time of day"
        ],
        "inferAnswer": 1,
        "respondQuestion": "Choose a polite farewell.",
        "respondChoices": [
            "Привет!",
            "Как дела?",
            "До свидания!"
        ],
        "respondAnswer": 2,
        "support": "Listen for the closing expressions and the name question.",
        "transcript": "Привет! Как дела? — Хорошо, спасибо. А у тебя? — Тоже хорошо. До завтра! — Пока!"
    }
];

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
            purpose: "Click Listen Again below to hear the original message once more. This time, listen for familiar expressions and their meaning."
        },
        {
            label: "BUILD MEANING",
            prompt: "Put the pieces together.",
            purpose: "Use what you understood to decide what the message means."
        },
        {
            label: "INFER",
            prompt: "Listen for what changed.",
            purpose: "Click Listen to the New Message below. Something has changed. Can you hear what is different?"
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
                : "Explore the Next Encounter →";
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
        window.speechSynthesis.speak(utterance);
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
        container.querySelectorAll("button").forEach((button) => {
            button.hidden = Number(button.dataset.roomItem) !== encounterIndex;
            button.disabled = false;
            const index = Number(button.dataset.choice);
            button.onclick = () => {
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
            };
        });
    }

    function renderCatch(encounter) {
        el.catchGrid.querySelectorAll("button").forEach((button) => {
            button.hidden = Number(button.dataset.roomItem) !== encounterIndex;
            button.setAttribute("aria-pressed", "false");
            button.onclick = () => {
                const pressed = button.getAttribute("aria-pressed") === "true";
                button.setAttribute("aria-pressed", String(!pressed));
            };
        });
    }

    function renderMove() {
        const encounter = encounters[encounterIndex];
        const move = moves[moveIndex];

        clearPanels();
        document.getElementById("encounterTitle").textContent = encounter.title;
        document.getElementById("roomVocabulary").hidden = true;
        document.getElementById("roomGloss").textContent = "";
        document.querySelectorAll("[data-vocab-item]").forEach((button) => {
            button.hidden = Number(button.dataset.vocabItem) !== encounterIndex;
            button.onclick = () => {
                document.getElementById("roomGloss").textContent = button.dataset.gloss;
                speak(button.textContent);
            };
        });

        updateEncounterNavigator();
        el.moveLabel.textContent = move.label;
        el.movePrompt.textContent = move.prompt;
        el.movePurpose.textContent = move.purpose;

        // Guide the learner toward the purpose of the next listening move.
        const transitionLabels = [
            "Let’s See What You Heard →",
            "Let’s Listen Again →",
            "Let’s Put It Together →",
            "Let’s Look a Little Deeper →",
            "Now It’s Your Turn →"
        ];
        el.nextMove.textContent = transitionLabels[moveIndex] || "Finish Listening Room";
        const audioLabels = [
            "▶ Listen", "▶ Listen Again", "▶ Listen Again",
            "▶ Replay the Original Message", "▶ Listen to the New Message",
            "▶ Replay the New Message"
        ];
        el.listen.textContent = audioLabels[moveIndex];
        el.audioStatus.textContent = moveIndex === 4
            ? "Press the gold button to hear what has changed."
            : moveIndex === 2
                ? "Press the gold button to hear the original message again."
                : "Ready when you are.";
        el.listen.classList.toggle("room-listen-pulse", moveIndex === 2 || moveIndex === 4);
        el.catchContinue.textContent = "Let’s Listen Again →";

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
        el.transcript.textContent = moveIndex >= 4 ? encounter.variation : encounter.primary;
        el.slower.hidden = false;
        el.slower.onclick = () => speak(moveIndex >= 4 ? encounter.variation : encounter.primary, 0.68);
        el.transcript.hidden = true;

        // Stop the visual cue when either audio control is selected.
        [el.listen, el.slower].forEach((button) => {
            const play = button.onclick;
            button.onclick = () => {
                el.listen.classList.remove("room-listen-pulse");
                play();
            };
        });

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
        document.getElementById("roomVocabulary").hidden = false;
    });

    el.reset.addEventListener("click", () => {
        if (window.confirm("Reset all six Listening Room encounters?")) {
            resetRoom();
        }
    });
    el.restart.addEventListener("click", resetRoom);


})();

// ==================================================
// EXPLORE — DOOR NAVIGATION
// ==================================================

const exploreHallway = document.querySelector("#explore-hallway");
const spyRooms = [...document.querySelectorAll(".spy-landing")];

function showSpyDestination(destination) {
    if (!destination || !exploreHallway) {
        return;
    }

    exploreHallway.hidden = destination !== exploreHallway;
    spyRooms.forEach((room) => {
        room.hidden = room !== destination;
    });

    destination.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

document.querySelectorAll(".explore-door[data-door]").forEach((button) => {
    button.addEventListener("click", () => {
        const door = button.dataset.door;
        showSpyDestination(document.getElementById(`explore-${door}`));
    });
});

document.querySelectorAll(".spy-landing .explore-return-hallway").forEach((button) => {
    button.addEventListener("click", () => {
        showSpyDestination(exploreHallway);
    });
});

// ==================================================
// LESSON 1 — ZERO POINT BACKWARDS PRONUNCIATION GUIDE
// ==================================================
(() => {
    const root = document.getElementById("gi-zero-guide");
    if (!root) {
        return;
    }
    const get = (id) => document.getElementById("gi-zero-" + id);
    const sounds = ["йте", "ву", "Здраст"];
    const builds = ["йте", "вуйте", "Здравствуйте"];
    const key = "gi-zero-point-pronunciation-v1";
    let phase = 0;
    let stage = 0;
    let counts = [0, 0, 0, 0, 0, 0];
    let finished = false;
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (saved && Array.isArray(saved.counts) && saved.counts.length === 6) {
            counts = saved.counts.map(value => Math.max(0, Number(value) || 0));
            phase = saved.phase === 1 ? 1 : 0;
            stage = Math.max(0, Math.min(2, Number(saved.stage) || 0));
            finished = saved.finished === true;
        }
    } catch (error) {
        // Practice remains available when storage is unavailable.
    }
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify({ phase, stage, counts, finished }));
        } catch (error) {
            // Storage is optional.
        }
    }
    function speak(rate) {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            get("status").textContent = "Audio is unavailable in this browser.";
            return;
        }
        speechSynthesis.cancel();
        // Use a pronounceable audio cue for the isolated ending.
        // The visible Russian spelling remains unchanged.
        const model = (phase ? builds : sounds)[stage];
        const audioText = model === "йте" ? "ите" : model;
        const utterance = new SpeechSynthesisUtterance(audioText);
        utterance.lang = "ru-RU";
        utterance.rate = rate;
        const voice = speechSynthesis.getVoices().find(item => /^ru/i.test(item.lang));
        if (voice) {
            utterance.voice = voice;
        }
        speechSynthesis.speak(utterance);
    }
    function render() {
        const count = counts[phase * 3 + stage];
        get("full-word").querySelectorAll("span").forEach((span, index) => {
            span.classList.toggle("active-unit", phase ? index >= 2 - stage : index === 2 - stage);
        });
        root.querySelectorAll(".gi-zero-units span").forEach((span, index) => {
            const active = phase ? index >= 2 - stage : index === 2 - stage;
            span.textContent = active ? sounds[2 - index] : "··";
            span.classList.toggle("new-unit", active);
        });
        root.querySelectorAll("[data-gi-phase]").forEach(button => {
            const target = Number(button.dataset.giPhase);
            button.disabled = false;
            button.setAttribute("aria-pressed", String(target === phase));
        });
        root.querySelectorAll(".gi-zero-reps span").forEach((span, index) => {
            span.classList.toggle("new-unit", count > index);
        });
        const paces = ["Very slowly", "Slowly", "A little faster", "Almost natural", "Natural and comfortable"];
        get("pace").textContent = `Repetitions: ${count} / 5 — ${paces[Math.min(count, 4)]}`;
        get("prev").disabled = phase === 0 && stage === 0;
        get("add").disabled = false;
        get("add").textContent = stage < 2 ? (phase ? "Add a unit →" : "Next Sound →") : (phase ? "Complete Practice" : "Begin Building →");
        get("status").textContent = count >= 5 ? "Keep practicing, or advance when you feel ready." : "Repeat aloud, then select I Said It!";
        get("final").hidden = !finished;
        save();
    }
    root.querySelectorAll("[data-gi-rate]").forEach(button => {
        button.addEventListener("click", () => speak(Number(button.dataset.giRate)));
    });
    root.querySelectorAll("[data-gi-phase]").forEach(button => {
        button.addEventListener("click", () => {
            phase = Number(button.dataset.giPhase);
            stage = 0;
            render();
            speak(1);
        });
    });
    get("said").addEventListener("click", () => {
        counts[phase * 3 + stage] += 1;
        render();
    });
    get("prev").addEventListener("click", () => {
        if (stage > 0) {
            stage -= 1;
        } else if (phase === 1) {
            phase = 0;
            stage = 2;
        }
        render();
        speak(1);
    });
    get("add").addEventListener("click", () => {
        if (stage < 2) {
            stage += 1;
        } else if (phase === 0) {
            phase = 1;
            stage = 0;
        } else {
            finished = true;
        }
        render();
        if (!(phase === 1 && stage === 2 && finished)) {
            speak(1);
        }
    });
    get("reset").addEventListener("click", () => {
        window.speechSynthesis?.cancel();
        phase = 0;
        stage = 0;
        counts = [0, 0, 0, 0, 0, 0];
        finished = false;
        get("final").querySelector(".speech-heard").textContent = "";
        get("final").querySelector(".speech-feedback").textContent = "";
        render();
    });
    render();
})();


// ==================================================
// FEEL — BACKWARDS PRONUNCIATION POP-UP
// ==================================================

(() => {
    const dialog = document.getElementById("gi-feel-dialog");
    if (!dialog) {
        return;
    }

    const chunks = ["чу́в", "ству", "ю"];
    // Keep written chunks separate from audio approximations.
    const audio = [
        ["ю", "ству", "чу"],
        ["ю", "ствую", "чувствую"]
    ];
    const counts = [[0, 0, 0], [0, 0, 0]];
    const positions = [0, 0];
    let phase = 0;
    const tiles = [...dialog.querySelectorAll(".gi-feel-tiles span")];
    const letters = [...dialog.querySelectorAll(".gi-feel-word span")];
    const circles = [...dialog.querySelectorAll(".gi-feel-reps span")];
    const phases = [...dialog.querySelectorAll("[data-feel-phase]")];
    const prev = dialog.querySelector("#gi-feel-prev");
    const next = dialog.querySelector("#gi-feel-next");
    const status = dialog.querySelector("#gi-feel-status");

    function render() {
        const step = positions[phase];
        const start = 2 - step;
        const count = counts[phase][step];
        tiles.forEach((tile, index) => {
            const visible = phase === 0 ? index === start : index >= start;
            tile.textContent = visible ? chunks[index] : "···";
            tile.classList.toggle("active", index === start);
            letters[index].classList.toggle("active", index === start);
        });
        circles.forEach((circle, index) => {
            circle.classList.toggle("active", index < count);
        });
        phases.forEach((button, index) => {
            button.setAttribute("aria-pressed", String(index === phase));
        });
        dialog.querySelector("#gi-feel-count").textContent =
            `Repetitions: ${count} — suggested: 5`;
        prev.disabled = step === 0;
        next.disabled = phase === 1 && step === 2;
        next.textContent = phase === 0 && step === 2 ? "Build It Backwards →" : "Next →";
        status.textContent = phase === 1 && step === 2
            ? "Now practice the full word until it feels natural."
            : "Repeat aloud, then select I Said It! Advance whenever ready.";
    }

    document.querySelectorAll(".gi-feel-trigger").forEach((button) => {
        button.addEventListener("click", () => {
            render();
            dialog.showModal();
        });
    });
    dialog.querySelector("#gi-feel-close").addEventListener("click", () => {
        dialog.close();
    });
    dialog.addEventListener("close", () => {
        if ("speechSynthesis" in window) {
            speechSynthesis.cancel();
        }
    });
    phases.forEach((button) => {
        button.addEventListener("click", () => {
            phase = Number(button.dataset.feelPhase);
            render();
        });
    });
    dialog.querySelectorAll("[data-feel-rate]").forEach((button) => {
        button.addEventListener("click", () => {
            if (!("speechSynthesis" in window)) {
                status.textContent = "Audio is not available in this browser.";
                return;
            }
            speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(audio[phase][positions[phase]]);
            utterance.lang = "ru-RU";
            utterance.rate = Number(button.dataset.feelRate);
            const voice = speechSynthesis.getVoices().find((item) =>
                item.lang.toLowerCase().startsWith("ru")
            );
            if (voice) {
                utterance.voice = voice;
            }
            speechSynthesis.speak(utterance);
        });
    });
    dialog.querySelector("#gi-feel-said").addEventListener("click", () => {
        counts[phase][positions[phase]] += 1;
        render();
    });
    prev.addEventListener("click", () => {
        positions[phase] = Math.max(0, positions[phase] - 1);
        render();
    });
    next.addEventListener("click", () => {
        if (positions[phase] < 2) {
            positions[phase] += 1;
        } else if (phase === 0) {
            phase = 1;
        }
        render();
    });
    dialog.querySelector("#gi-feel-reset").addEventListener("click", () => {
        counts.forEach((row) => row.fill(0));
        positions.fill(0);
        phase = 0;
        render();
    });
    render();
})();


// ==================================================
// CONVERSATION WORKSHOP — STATION NAVIGATION
// ==================================================

document.querySelectorAll(".gi-workshop-entry").forEach((entry) => {
    const station = document.getElementById(entry.dataset.workshopOpen);

    if (!station) {
        return;
    }

    entry.addEventListener("click", () => {
        if (!station.open) {
            station.showModal();
        }
    });

    station.querySelector(".gi-workshop-close").addEventListener("click", () => {
        station.close();
    });

    station.addEventListener("close", () => {
        entry.focus();
    });
});

// Conversation Workshop: independent, optional learning stations.
(() => {
    function speak(text, rate = 1) {
        if (!window.speechSynthesis) return;
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ru-RU';
        utterance.rate = rate;
        const voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith('ru'));
        if (voice) utterance.voice = voice;
        speechSynthesis.speak(utterance);
    }
    const normalize = text => text.toLowerCase().replace(/ё/g, 'е').replace(/[^а-я ]/g, '').replace(/\s+/g, ' ').trim();
    document.querySelectorAll('.gi-workshop-dialog').forEach(station => {
        const key = 'gi-workshop-v1-' + station.id;
        const fresh = set => ({set, index: 0, selections: [[], [], [], [], []], done: [false, false, false, false, false]});
        let state = fresh(0);
        try {
            const saved = JSON.parse(localStorage.getItem(key));
            if (saved && saved.set >= 0 && saved.set < 5 && saved.index >= 0 && saved.index < 5 && Array.isArray(saved.selections) && Array.isArray(saved.done)) state = saved;
        } catch (error) {
            // Storage may be disabled; the station still works for this visit.
        }
        const tasks = [...station.querySelectorAll('.gw-task')];
        const active = () => tasks.find(t => Number(t.dataset.set) === state.set && Number(t.dataset.index) === state.index);
        let recognition = null;
        function save() {
            try { localStorage.setItem(key, JSON.stringify(state)); } catch (error) { /* session only */ }
        }
        function stopAudio() {
            if (window.speechSynthesis) speechSynthesis.cancel();
            if (recognition) {
                recognition.abort();
                recognition = null;
            }
        }
        function render() {
            const task = active();
            tasks.forEach(t => { t.hidden = t !== task; });
            station.querySelector('.gw-set-label').textContent = `Set ${state.set + 1} of 5 · Opportunity ${state.index + 1} of 5`;
            station.querySelector('.gw-count').textContent = `${state.done.filter(Boolean).length} of 5 completed in this set — explore at your own pace.`;
            station.querySelectorAll('.gw-jump').forEach((button, index) => {
                button.classList.toggle('gw-done', state.done[index]);
                button.setAttribute('aria-current', index === state.index ? 'step' : 'false');
                button.setAttribute('aria-label', `Opportunity ${index + 1}${state.done[index] ? ', completed' : ''}`);
            });
            station.querySelector('.gw-prev').disabled = state.index === 0;
            station.querySelector('.gw-next').disabled = state.index === 4;
            const chosen = state.selections[state.index];
            const bank = task.querySelector('.gw-bank');
            const answer = task.querySelector('.gw-answer');
            const tiles = [...task.querySelectorAll('.gw-tile')].sort((a,b) => Number(a.dataset.tile) - Number(b.dataset.tile));
            tiles.forEach(tile => {
                if (!chosen.includes(Number(tile.dataset.tile))) bank.appendChild(tile);
            });
            chosen.forEach(id => {
                const tile = tiles.find(t => Number(t.dataset.tile) === id);
                if (tile) answer.appendChild(tile);
            });
            task.querySelector('.gw-audio').hidden = !state.done[state.index];
            task.querySelector('.gw-explanation').hidden = !state.done[state.index];
            task.querySelector('.gw-feedback').textContent = state.done[state.index] ? 'Correct construction! Listen and say it aloud if you wish.' : '';
            save();
        }
        function select(tile, forceAdd = false) {
            const task = active();
            if (!task.contains(tile)) return;
            const id = Number(tile.dataset.tile);
            const selected = state.selections[state.index];
            const at = selected.indexOf(id);
            if (at >= 0 && forceAdd) return;
            if (at >= 0) selected.splice(at, 1);
            else selected.push(id);
            state.done[state.index] = false;
            render();
            tile.focus();
        }
        function move(index) {
            stopAudio();
            state.index = Math.max(0, Math.min(4, index));
            render();
        }
        station.querySelectorAll('.gw-jump').forEach(button => button.addEventListener('click', () => move(Number(button.dataset.index))));
        station.querySelector('.gw-prev').addEventListener('click', () => move(state.index - 1));
        station.querySelector('.gw-next').addEventListener('click', () => move(state.index + 1));
        station.querySelector('.gw-reset').addEventListener('click', () => {
            if (!window.confirm('Reset this station? Your current selections and progress will be cleared and the next set of five opportunities will open. Other stations are unchanged.')) return;
            stopAudio();
            state = fresh((state.set + 1) % 5);
            tasks.forEach(task => {
                task.querySelector('.gw-speech').textContent = '';
                task.querySelector('.gw-meaning').textContent = '';
            });
            render();
        });
        tasks.forEach(task => {
            const answer = task.dataset.answer.split('|');
            const answerText = answer.join(' ');
            const drop = task.querySelector('.gw-answer');
            let dragged = null;
            task.querySelectorAll('.gw-tile').forEach(tile => {
                tile.addEventListener('click', () => select(tile));
                tile.addEventListener('dragstart', event => {
                    dragged = tile;
                    event.dataTransfer.setData('text/plain', tile.dataset.tile);
                    event.dataTransfer.effectAllowed = 'move';
                });
                tile.addEventListener('dragend', () => { dragged = null; });
            });
            drop.addEventListener('dragover', event => event.preventDefault());
            drop.addEventListener('drop', event => {
                event.preventDefault();
                if (dragged) select(dragged, true);
                dragged = null;
            });
            task.querySelector('.gw-clear').addEventListener('click', () => {
                state.selections[state.index] = [];
                state.done[state.index] = false;
                render();
            });
            task.querySelector('.gw-check').addEventListener('click', () => {
                const built = [...drop.querySelectorAll('.gw-tile')].map(tile => tile.textContent.trim());
                const correct = built.length === answer.length && built.every((tile, i) => tile === answer[i]);
                state.done[state.index] = correct;
                render();
                if (!correct) task.querySelector('.gw-feedback').textContent = 'Not quite the target construction. Try another order or use the hint. Other Russian word orders may also be possible.';
            });
            task.querySelector('.gw-hint').addEventListener('click', () => {
                const built = [...drop.querySelectorAll('.gw-tile')].map(tile => tile.textContent.trim());
                const mismatch = answer.findIndex((word, i) => built[i] !== word);
                task.querySelector('.gw-feedback').textContent = mismatch < 0 ? 'Your target sequence is ready to check.' : `Hint: tile ${mismatch + 1} should be «${answer[mismatch]}».`;
            });
            task.querySelectorAll('.gw-hear').forEach(button => button.addEventListener('click', () => speak(answerText, Number(button.dataset.rate))));
            task.querySelector('.gw-said').addEventListener('click', () => {
                task.querySelector('.gw-speech').textContent = 'Well done for practicing aloud! This is self-reported, not a pronunciation score.';
            });
            task.querySelector('.gw-say').addEventListener('click', () => {
                const output = task.querySelector('.gw-speech');
                const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
                if (!Recognition) {
                    output.textContent = 'Speech recognition is unavailable. Practice aloud and use I Said It!';
                    return;
                }
                stopAudio();
                const r = new Recognition();
                recognition = r;
                r.lang = 'ru-RU';
                r.interimResults = false;
                r.onresult = event => {
                    const heard = event.results[0][0].transcript;
                    output.textContent = `Heard: ${heard}. ${normalize(heard) === normalize(answerText) ? 'The words match!' : 'Listen again and try if you wish.'}`;
                };
                r.onerror = () => { output.textContent = 'Recognition could not finish. Try again or use I Said It!'; };
                r.onend = () => { if (recognition === r) recognition = null; };
                try {
                    r.start();
                    output.textContent = 'Listening…';
                } catch (error) {
                    output.textContent = 'Microphone unavailable. You can still practice aloud.';
                }
            });
            task.querySelectorAll('.gw-vocab').forEach(button => button.addEventListener('click', () => {
                task.querySelector('.gw-meaning').textContent = `${button.dataset.word} — ${button.dataset.meaning}`;
                speak(button.dataset.word, 0.85);
            }));
        });
        station.querySelectorAll('.gw-chunk').forEach(button => button.addEventListener('click', () => speak(button.dataset.word, 0.75)));
        station.addEventListener('close', stopAudio);
        render();
    });
})();


// Espionage prototype — switch existing HTML content panels.
document.querySelectorAll(".spy-prototype").forEach((prototype) => {
    const tabs = prototype.querySelectorAll("[data-spy-tab]");
    const panels = prototype.querySelectorAll("[data-spy-panel]");

    tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            tabs.forEach((item) => {
                item.setAttribute("aria-pressed", String(item === tab));
            });

            panels.forEach((panel) => {
                panel.hidden = panel.dataset.spyPanel !== tab.dataset.spyTab;
            });
        });
    });
});

// Intelligence Headquarters — identity and language support.
(() => {
    const room = document.querySelector("#explore-personal");
    const dictionary = {
        "Это": [
                "This is",
                "Introduces or identifies someone or something.",
                [
                        "э́",
                        "то"
                ]
        ],
        "я": [
                "I / me",
                "Subject pronoun: Это я means This is me.",
                [
                        "я́"
                ]
        ],
        "Меня": [
                "Me",
                "Accusative form of я in Меня зовут.",
                [
                        "ме",
                        "ня́"
                ]
        ],
        "зовут": [
                "are called / call",
                "Third-person plural of звать; Меня зовут literally means They call me.",
                [
                        "зо",
                        "ву́т"
                ]
        ],
        "Управление": [
                "Directorate",
                "A noun meaning administration or directorate.",
                [
                        "у",
                        "прав",
                        "ле́",
                        "ние"
                ]
        ],
        "специальных": [
                "Special",
                "Genitive plural adjective agreeing with операций.",
                [
                        "спе",
                        "ци",
                        "а́ль",
                        "ных"
                ]
        ],
        "операций": [
                "Operations",
                "Genitive plural of операция: directorate of operations.",
                [
                        "о",
                        "пе",
                        "ра́",
                        "ций"
                ]
        ],
        "Агент": [
                "Agent",
                "A role or occupation.",
                [
                        "а",
                        "ге́нт"
                ]
        ],
        "Директор": [
                "Director",
                "A role or occupation.",
                [
                        "ди",
                        "ре́к",
                        "тор"
                ]
        ],
        "Механик": [
                "Mechanic",
                "A role or occupation.",
                [
                        "ме",
                        "ха́",
                        "ник"
                ]
        ],
        "Наблюдение": [
                "Observation",
                "A noun describing a special skill.",
                [
                        "на",
                        "блю",
                        "де́",
                        "ние"
                ]
        ],
        "Память": [
                "Memory",
                "A noun describing a special skill.",
                [
                        "па́",
                        "мять"
                ]
        ],
        "Анализ": [
                "Analysis",
                "A noun describing a special skill.",
                [
                        "а",
                        "на́",
                        "лиз"
                ]
        ],
        "Внимание": [
                "Attention",
                "A noun describing a special skill.",
                [
                        "вни",
                        "ма́",
                        "ние"
                ]
        ],
        "Сила": [
                "Strength",
                "A noun describing a special skill.",
                [
                        "си́",
                        "ла"
                ]
        ],
        "Скорость": [
                "Speed",
                "A noun describing a special skill.",
                [
                        "ско́",
                        "рость"
                ]
        ],
        "Выносливость": [
                "Endurance",
                "A noun describing a special skill.",
                [
                        "вы",
                        "но́с",
                        "ли",
                        "вость"
                ]
        ],
        "Смелость": [
                "Courage",
                "A noun describing a special skill.",
                [
                        "сме́",
                        "лость"
                ]
        ],
        "Логика": [
                "Logic",
                "A noun describing a special skill.",
                [
                        "ло́",
                        "ги",
                        "ка"
                ]
        ],
        "Терпение": [
                "Patience",
                "A noun describing a special skill.",
                [
                        "тер",
                        "пе́",
                        "ние"
                ]
        ],
        "Опыт": [
                "Experience",
                "A noun describing a special skill.",
                [
                        "о́",
                        "пыт"
                ]
        ],
        "Интуиция": [
                "Intuition",
                "A noun describing a special skill.",
                [
                        "ин",
                        "ту",
                        "и́",
                        "ция"
                ]
        ],
        "Руководство": [
                "Leadership",
                "A noun describing a special skill.",
                [
                        "ру",
                        "ко",
                        "во́д",
                        "ство"
                ]
        ],
        "Планирование": [
                "Planning",
                "A noun describing a special skill.",
                [
                        "пла",
                        "ни́",
                        "ро",
                        "ва",
                        "ние"
                ]
        ],
        "Общение": [
                "Communication",
                "A noun describing a special skill.",
                [
                        "об",
                        "ще́",
                        "ние"
                ]
        ],
        "Организация": [
                "Organization",
                "A noun describing a special skill.",
                [
                        "ор",
                        "га",
                        "ни",
                        "за́",
                        "ция"
                ]
        ],
        "Ремонт": [
                "Repair",
                "A noun describing a special skill.",
                [
                        "ре",
                        "мо́нт"
                ]
        ],
        "Техника": [
                "Technology",
                "A noun describing a special skill.",
                [
                        "те́х",
                        "ни",
                        "ка"
                ]
        ],
        "Изобретение": [
                "Invention",
                "A noun describing a special skill.",
                [
                        "и",
                        "зо",
                        "бре",
                        "те́",
                        "ние"
                ]
        ],
        "Точность": [
                "Precision",
                "A noun describing a special skill.",
                [
                        "то́ч",
                        "ность"
                ]
        ],
        "Стратегия": [
                "Strategy",
                "Feminine noun: a plan for achieving a goal.",
                [
                        "стра",
                        "те́",
                        "ги",
                        "я"
                ]
        ],
        "Решительность": [
                "Determination",
                "Feminine noun describing decisiveness.",
                [
                        "ре",
                        "ши́",
                        "тель",
                        "ность"
                ]
        ],
        "Самоконтроль": [
                "Self-control",
                "Masculine noun describing control of oneself.",
                [
                        "са",
                        "мо",
                        "кон",
                        "тро́ль"
                ]
        ],
        "Расчёт": [
                "Calculation",
                "Masculine noun; ё carries the stress.",
                [
                        "рас",
                        "чёт"
                ]
        ],
        "Хитрость": [
                "Cunning",
                "Feminine noun describing cleverness or cunning.",
                [
                        "хи́",
                        "трость"
                ]
        ],
        "Убеждение": [
                "Persuasion",
                "Neuter noun meaning persuasion or conviction.",
                [
                        "у",
                        "беж",
                        "де́",
                        "ние"
                ]
        ],
        "Маскировка": [
                "Disguise",
                "Feminine noun describing disguise or camouflage.",
                [
                        "мас",
                        "ки",
                        "ро́в",
                        "ка"
                ]
        ],
        "Обаяние": [
                "Charm",
                "Neuter noun describing personal charm.",
                [
                        "о",
                        "ба",
                        "я́",
                        "ние"
                ]
        ]
};
    const entry = room.querySelector("#hq-entry");
    const tabs = room.querySelector("#hq-tabs");
    const back = room.querySelector("#hq-return");
    const hallway = room.querySelector(".explore-return-hallway");
    const name = room.querySelector("#hq-name");
    const agent = room.querySelector("#hq-agent");
    const grammar = room.querySelector("#hq-grammar");
    const pronunciation = room.querySelector("#hq-pronunciation-word");
    const controls = room.querySelector("#hq-pronunciation-controls");
    let steps = [];
    let step = 0;
    let phase = "build";
    try {
        name.value = localStorage.getItem("gi-hq-name") || "";
        const savedAgent = localStorage.getItem("gi-hq-agent") || "";
        agent.value = savedAgent === "x" ? "falcon" : savedAgent;
        if (agent.selectedIndex < 0) {
            agent.value = "";
        }
    } catch (error) {
        // Registration remains usable when storage is unavailable.
    }
    function updateIdentity() {
        room.querySelectorAll("[data-hq-name]").forEach((item) => {
            item.textContent = name.value.trim() || "________";
        });
        ["portrait", "profile", "vocab"].forEach((kind) => {
            room.querySelectorAll(`[data-hq-${kind}]`).forEach((item) => {
                item.hidden = item.getAttribute(`data-hq-${kind}`) !== agent.value;
            });
        });
        room.querySelector("#hq-portrait-placeholder").hidden = Boolean(agent.value);
        room.querySelector("#hq-profile-placeholder").hidden = Boolean(agent.value);
        try {
            localStorage.setItem("gi-hq-name", name.value);
            localStorage.setItem("gi-hq-agent", agent.value);
        } catch (error) {
            // No persistent storage available.
        }
    }
    name.addEventListener("input", updateIdentity);
    agent.addEventListener("change", updateIdentity);
    updateIdentity();
    function showEntry() {
        entry.hidden = false;
        tabs.hidden = true;
        back.hidden = true;
        hallway.hidden = false;
    }
    room.querySelectorAll("[data-hq-open]").forEach((button) => {
        button.addEventListener("click", () => {
            entry.hidden = true;
            tabs.hidden = false;
            back.hidden = false;
            hallway.hidden = false;
            tabs.querySelector(`[data-spy-tab="${button.dataset.hqOpen}"]`).click();
        });
    });
    back.addEventListener("click", showEntry);
    hallway.addEventListener("click", showEntry);
    function activeSound() {
        const index = steps.length - 1 - step;
        return phase === "single" ? steps[index] : steps.slice(index).join("");
    }
    function renderStep() {
        const index = steps.length - 1 - step;
        pronunciation.replaceChildren();
        steps.forEach((part, position) => {
            const span = document.createElement("span");
            span.textContent = part;
            span.className = (phase === "single" ? position === index : position >= index) ? "hq-pron-active" : "hq-pron-muted";
            pronunciation.appendChild(span);
        });
        room.querySelector("#hq-pron-status").textContent = `${activeSound()} (${step + 1}/${steps.length})`;
        room.querySelector("#hq-prev").disabled = step === 0;
        room.querySelector("#hq-next").disabled = step === steps.length - 1;
    }
    room.querySelectorAll("[data-hq-phase]").forEach((button) => {
        button.addEventListener("click", () => {
            phase = button.dataset.hqPhase;
            step = 0;
            room.querySelectorAll("[data-hq-phase]").forEach((item) => {
                item.setAttribute("aria-pressed", String(item === button));
            });
            renderStep();
        });
    });
    room.querySelectorAll("[data-hq-word]").forEach((button) => {
        button.addEventListener("click", () => {
            const word = button.dataset.hqWord;
            const [meaning, note, parts] = dictionary[word];
            grammar.textContent = `${word} — ${meaning}. ${note}`;
            steps = parts;
            step = 0;
            controls.hidden = false;
            renderStep();
            speakRussian(word);
        });
    });
    room.querySelector("#hq-prev").addEventListener("click", () => {
        if (step > 0) {
            step--;
            renderStep();
        }
    });
    room.querySelector("#hq-next").addEventListener("click", () => {
        if (step < steps.length - 1) {
            step++;
            renderStep();
        }
    });
    room.querySelectorAll("[data-hq-rate]").forEach((button) => {
        button.addEventListener("click", () => {
            if (!steps.length || !window.speechSynthesis) {
                return;
            }
            speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(activeSound());
            utterance.lang = "ru-RU";
            utterance.rate = Number(button.dataset.hqRate);
            const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (voice) {
                utterance.voice = voice;
            }
            speechSynthesis.speak(utterance);
        });
    });
})();

// Headquarters tab instruction and independent progress.
(() => {
    const root = document.querySelector("#hq-tabs");
    if (!root) {
        return;
    }
    const dictionary = {
    "кто": [
        "Who",
        "Asks about a person.",
        "кто́"
    ],
    "что": [
        "What",
        "Asks about a thing.",
        "что́"
    ],
    "как": [
        "How",
        "Used in questions about names and manner.",
        "ка́к"
    ],
    "где": [
        "Where",
        "Asks about location.",
        "где́"
    ],
    "куда": [
        "Where to",
        "Asks about destination.",
        "ку|да́"
    ],
    "откуда": [
        "From where",
        "Asks about origin.",
        "от|ку́|да"
    ],
    "когда": [
        "When",
        "Asks about time.",
        "ког|да́"
    ],
    "почему": [
        "Why",
        "Asks for a reason.",
        "по|че|му́"
    ],
    "сколько": [
        "How many / much",
        "Asks about quantity.",
        "ско́ль|ко"
    ],
    "это": [
        "this / it",
        "Identifies a person or thing.",
        "э́|то"
    ],
    "вас": [
        "you",
        "Polite singular or plural form in Как вас зовут?",
        "вас"
    ],
    "тебя": [
        "you",
        "Familiar singular form in Как тебя зовут?",
        "те|бя́"
    ],
    "зовут": [
        "call",
        "Third-person plural of звать; used to ask or give a name.",
        "зо|ву́т"
    ],
    "вы": [
        "you",
        "Polite singular or plural subject.",
        "вы"
    ],
    "живёте": [
        "live",
        "Verb form used with вы.",
        "жи|вё|те"
    ],
    "идёте": [
        "are going",
        "Verb form used with вы, for movement on foot.",
        "и|дё|те"
    ],
    "встреча": [
        "meeting",
        "Feminine noun.",
        "встре́|ча"
    ],
    "здесь": [
        "here",
        "Indicates location.",
        "здесь"
    ],
    "агентов": [
        "agents",
        "Genitive plural after сколько.",
        "а|ге́н|тов"
    ],
    "мне": [
        "to me",
        "Dative form of я, used with нравится.",
        "мне"
    ],
    "меня": [
        "me",
        "Accusative form in Меня зовут.",
        "ме|ня́"
    ],
    "очень": [
        "very / really",
        "Intensifies нравится.",
        "о́|чень"
    ],
    "нравится": [
        "is pleasing / like",
        "The thing liked is the grammatical subject.",
        "нра́|вит|ся"
    ],
    "ваше": [
        "your",
        "Polite possessive agreeing with neuter имя.",
        "ва́|ше"
    ],
    "твоё": [
        "your",
        "Familiar possessive agreeing with neuter имя.",
        "тво|ё"
    ],
    "имя": [
        "name",
        "Neuter noun.",
        "и́|мя"
    ],
    "русский": [
        "Russian",
        "Masculine adjective agreeing with язык.",
        "ру́с|ский"
    ],
    "язык": [
        "language",
        "Masculine noun.",
        "я|зы́к"
    ],
    "спасибо": [
        "Thank you",
        "A polite response.",
        "спа|си́|бо"
    ],
    "тоже": [
        "also / too",
        "Expresses a shared feeling.",
        "то́|же"
    ],
    "здравствуйте": [
        "hello (polite)",
        "Formal greeting.",
        "здра́в|ствуй|те"
    ],
    "привет": [
        "hi",
        "Informal greeting.",
        "при|ве́т"
    ],
    "ты": [
        "you",
        "Informal singular subject.",
        "ты"
    ],
    "я": [
        "I",
        "First-person subject pronoun.",
        "я"
    ],
    "агент": [
        "agent",
        "Nominative singular noun.",
        "а|ге́нт"
    ],
    "ваша": [
        "your",
        "Polite possessive, feminine singular.",
        "ва́|ша"
    ],
    "фамилия": [
        "surname",
        "Feminine noun.",
        "фа|ми́|ли|я"
    ],
    "моя": [
        "my",
        "Feminine singular possessive.",
        "мо|я́"
    ],
    "иванов": [
        "Ivanov",
        "Masculine surname.",
        "и|ва|но́в"
    ],
    "иванова": [
        "Ivanova",
        "Feminine surname.",
        "и|ва|но́|ва"
    ],
    "из": [
        "from",
        "Preposition requiring genitive.",
        "из"
    ],
    "россии": [
        "Russia",
        "Genitive after из.",
        "рос|си́|и"
    ],
    "русская": [
        "Russian",
        "Feminine nationality adjective.",
        "ру́с|ска|я"
    ],
    "да": [
        "yes",
        "Affirmative response.",
        "да"
    ],
    "говорите": [
        "speak",
        "Polite or plural form of говорить.",
        "го|во|ри́|те"
    ],
    "по-русски": [
        "in Russian",
        "Adverb describing language spoken.",
        "по-|ру́с|ски"
    ],
    "немного": [
        "a little",
        "Adverb of quantity.",
        "не|мно́|го"
    ],
    "говорю": [
        "I speak",
        "First-person singular of говорить.",
        "го|во|рю́"
    ],
    "по": [
        "for / on",
        "Here in по работе, for work.",
        "по"
    ],
    "работе": [
        "work",
        "Dative after по.",
        "ра|бо́|те"
    ],
    "живу": [
        "I live",
        "First-person singular of жить.",
        "жи|ву́"
    ],
    "в": [
        "in",
        "Preposition; location uses prepositional case.",
        "в"
    ],
    "москве": [
        "Moscow",
        "Prepositional case after в.",
        "мос|кве́"
    ],
    "каком": [
        "which",
        "Masculine prepositional form of какой.",
        "ка|ко́м"
    ],
    "городе": [
        "city",
        "Prepositional singular of город.",
        "го́|ро|де"
    ],
    "на": [
        "on / to",
        "Location or direction depending on case.",
        "на"
    ],
    "какой": [
        "which / what",
        "Interrogative adjective; agrees with noun.",
        "ка|ко́й"
    ],
    "улице": [
        "street",
        "Prepositional singular of улица.",
        "у́|ли|це"
    ],
    "лесной": [
        "Lesnaya",
        "Street name in prepositional case.",
        "лес|но́й"
    ],
    "ваш": [
        "your",
        "Polite masculine possessive.",
        "ваш"
    ],
    "адрес": [
        "address",
        "Masculine noun.",
        "а́д|рес"
    ],
    "мой": [
        "my",
        "Masculine possessive.",
        "мой"
    ],
    "секрет": [
        "secret",
        "Masculine noun.",
        "сек|ре́т"
    ],
    "доме": [
        "house",
        "Prepositional singular of дом.",
        "до́|ме"
    ],
    "или": [
        "or",
        "Conjunction offering alternatives.",
        "и́|ли"
    ],
    "квартире": [
        "apartment",
        "Prepositional singular of квартира.",
        "квар|ти́|ре"
    ],
    "один": [
        "alone / one",
        "Masculine form.",
        "о|ди́н"
    ],
    "одна": [
        "alone / one",
        "Feminine form.",
        "од|на́"
    ],
    "квартира": [
        "apartment",
        "Feminine noun.",
        "квар|ти́|ра"
    ],
    "центре": [
        "center",
        "Prepositional singular of центр.",
        "це́н|тре"
    ],
    "города": [
        "city",
        "Genitive singular, of the city.",
        "го́|ро|да"
    ],
    "секретный": [
        "secret / classified",
        "Masculine adjective agreeing with документ.",
        "сек|ре́т|ный"
    ],
    "документ": [
        "document",
        "Masculine noun.",
        "до|ку|ме́нт"
    ],
    "иду": [
        "I am going",
        "First-person singular of идти.",
        "и|ду́"
    ],
    "встречу": [
        "meeting",
        "Accusative after на indicating direction.",
        "встре́|чу"
    ],
    "завтра": [
        "tomorrow",
        "Time adverb.",
        "за́в|тра"
    ],
    "прислал": [
        "sent",
        "Masculine past tense of прислать.",
        "при|сла́л"
    ],
    "директор": [
        "director",
        "Masculine noun.",
        "ди|ре́к|тор"
    ],
    "знаете": [
        "know",
        "Polite or plural form of знать.",
        "зна́|е|те"
    ],
    "знаю": [
        "I know",
        "First-person singular of знать.",
        "зна́|ю"
    ],
    "шесть": [
        "six",
        "Cardinal numeral.",
        "шесть"
    ]
};
    const panels = [...root.querySelectorAll("[data-spy-panel]")];
    const states = panels.map(() => ({ index: 0, done: new Set(), vocab: new Set() }));
    let active = 0;
    let parts = [];
    let step = 0;
    let mode = "build";
    const guide = root.querySelector("#hqt-guide");
    const close = root.querySelector("#hqt-close");
    function closeGuide() {
        guide.hidden = true;
        close.hidden = true;
        root.querySelector("#hqt-grammar").textContent = "Click a Russian word for grammar and pronunciation.";
    }
    close.addEventListener("click", closeGuide);
    function render() {
        const panel = panels[active];
        const state = states[active];
        const cards = [...panel.querySelectorAll("[data-hqt-card]")];
        cards.forEach((card, i) => {
            card.hidden = i !== state.index;
        });
        cards[state.index].querySelectorAll("[data-hqt-word]").forEach((word) => state.vocab.add(word.dataset.hqtWord));
        root.querySelectorAll("[data-hqt-vocab]").forEach((row) => {
            row.hidden = !state.vocab.has(row.dataset.hqtVocab);
        });
        panel.querySelector("[data-hqt-prev]").disabled = state.index === 0;
        panel.querySelector("[data-hqt-next]").disabled = state.index === cards.length - 1;
    }
    function sound() {
        const index = parts.length - 1 - step;
        return mode === "single" ? parts[index] : parts.slice(index).join("");
    }
    function renderGuide() {
        const full = root.querySelector("#hqt-full");
        full.replaceChildren();
        const index = parts.length - 1 - step;
        parts.forEach((part, i) => {
            const span = document.createElement("span");
            span.textContent = part;
            span.className = (mode === "single" ? i === index : i >= index) ? "hq-pron-active" : "hq-pron-muted";
            full.appendChild(span);
        });
        root.querySelector("#hqt-step").textContent = `${sound()} (${step + 1}/${parts.length})`;
        root.querySelector("[data-hqt-back]").disabled = step === 0;
        root.querySelector("[data-hqt-forward]").disabled = step === parts.length - 1;
    }
    root.querySelectorAll("[data-spy-tab]").forEach((button) => {
        button.addEventListener("click", () => {
            active = Number(button.dataset.spyTab) - 1;
            closeGuide();
            render();
        });
    });
    root.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button) {
            return;
        }
        const state = states[active];
        const panel = panels[active];
        const card = panel.querySelector(`[data-hqt-card="${state.index}"]`);
        if (button.hasAttribute("data-hqt-word")) {
            const word = button.dataset.hqtWord;
            const [meaning, note, chunks] = dictionary[word];
            root.querySelector("#hqt-grammar").textContent = `${word} — ${meaning}. ${note}`;
            parts = chunks.split("|");
            step = 0;
            mode = "build";
            guide.hidden = false;
            close.hidden = false;
            renderGuide();
            speakRussian(word);
        } else if (button.hasAttribute("data-hqt-hear")) {
            const name = document.querySelector("#hq-name").value.trim();
            speakRussian(button.dataset.hqtHear.replace("{name}", name));
        } else if (button.hasAttribute("data-hqt-answer")) {
            const correct = button.dataset.hqtAnswer === "true";
            card.querySelector(".hqt-feedback").textContent = correct ? "Correct! Briefing complete." : "Try again. Read the briefing clue.";
            if (correct) {
                state.done.add(state.index);
            }
            render();
        } else if (button.hasAttribute("data-hqt-prev") || button.hasAttribute("data-hqt-next")) {
            state.index += button.hasAttribute("data-hqt-next") ? 1 : -1;
            closeGuide();
            render();
        } else if (button.hasAttribute("data-hqt-reset")) {
            if (!confirm("Reset this tab's practice?")) {
                return;
            }
            state.index = 0;
            state.done.clear();
            state.vocab.clear();
            panel.querySelectorAll(".hqt-feedback").forEach((item) => { item.textContent = ""; });
            closeGuide();
            render();
        } else if (button.hasAttribute("data-hqt-mode")) {
            mode = button.dataset.hqtMode;
            step = 0;
            renderGuide();
        } else if (button.hasAttribute("data-hqt-back") || button.hasAttribute("data-hqt-forward")) {
            step += button.hasAttribute("data-hqt-forward") ? 1 : -1;
            renderGuide();
        } else if (button.hasAttribute("data-hqt-rate") && parts.length && window.speechSynthesis) {
            speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(sound());
            utterance.lang = "ru-RU";
            utterance.rate = Number(button.dataset.hqtRate);
            const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ru"));
            if (voice) {
                utterance.voice = voice;
            }
            speechSynthesis.speak(utterance);
        }
    });
    render();
})();


// Safe House — fourteen telephone conversations.
(() => {
    const cases = [
    {
        "caller": "director",
        "title": "Mission briefing",
        "rows": [
            [
                "Как вас зовут?",
                "What is your name?",
                "Меня зовут {name}.",
                "Это агент {name}.",
                "Я агент {name}."
            ],
            [
                "Вы готовы к заданию?",
                "Are you ready for the assignment?",
                "Да, конечно.",
                "Почти готов.",
                "Мне нужно немного времени."
            ],
            [
                "Вы говорите по-русски?",
                "Do you speak Russian?",
                "Да, немного.",
                "Да, хорошо.",
                "Я учу русский язык."
            ],
            [
                "Когда мы можем поговорить?",
                "When can we talk?",
                "Сегодня.",
                "Завтра.",
                "Сейчас."
            ]
        ]
    },
    {
        "caller": "director",
        "title": "Progress report",
        "rows": [
            [
                "Как ваши дела?",
                "How are you?",
                "Хорошо, спасибо.",
                "Неплохо.",
                "Отлично!"
            ],
            [
                "Где вы сейчас?",
                "Where are you now?",
                "Я дома.",
                "Я в городе.",
                "Я в убежище."
            ],
            [
                "Вы понимаете задание?",
                "Do you understand the assignment?",
                "Да, понимаю.",
                "Не совсем.",
                "Повторите, пожалуйста."
            ],
            [
                "Всё в порядке?",
                "Is everything all right?",
                "Да, всё хорошо.",
                "Пока да.",
                "Есть проблема."
            ]
        ]
    },
    {
        "caller": "wolf",
        "title": "Arranging a meeting",
        "rows": [
            [
                "Где ты живёшь?",
                "Where do you live?",
                "Я живу в городе.",
                "Я живу в Финиксе.",
                "Я живу недалеко."
            ],
            [
                "Когда встретимся?",
                "When shall we meet?",
                "Сегодня.",
                "Завтра.",
                "Вечером."
            ],
            [
                "Где встретимся?",
                "Where shall we meet?",
                "В кафе.",
                "В парке.",
                "У входа."
            ],
            [
                "Ты знаешь это место?",
                "Do you know this place?",
                "Да, знаю.",
                "Нет, не знаю.",
                "Немного."
            ]
        ]
    },
    {
        "caller": "wolf",
        "title": "Asking for assistance",
        "rows": [
            [
                "Ты меня слышишь?",
                "Can you hear me?",
                "Да, хорошо.",
                "Плохо слышу.",
                "Повтори, пожалуйста."
            ],
            [
                "У тебя есть время?",
                "Do you have time?",
                "Да, есть.",
                "Немного.",
                "Не сейчас."
            ],
            [
                "Ты можешь помочь?",
                "Can you help?",
                "Да, конечно.",
                "Попробую.",
                "Мне нужно больше информации."
            ],
            [
                "Ты далеко?",
                "Are you far away?",
                "Нет, я рядом.",
                "Да, далеко.",
                "Я в городе."
            ]
        ]
    },
    {
        "caller": "raven",
        "title": "Gathering information",
        "rows": [
            [
                "Откуда ты?",
                "Where are you from?",
                "Из Америки.",
                "Из Финикса.",
                "Я из США."
            ],
            [
                "Ты знаешь директора?",
                "Do you know the Director?",
                "Да, знаю.",
                "Немного.",
                "Нет, не знаю."
            ],
            [
                "Кто сейчас рядом?",
                "Who is nearby now?",
                "Никого нет.",
                "Здесь механик.",
                "Здесь агент."
            ],
            [
                "Что ты знаешь?",
                "What do you know?",
                "Пока немного.",
                "Я знаю имя.",
                "Я знаю адрес."
            ]
        ]
    },
    {
        "caller": "raven",
        "title": "Identifying someone",
        "rows": [
            [
                "Кто это?",
                "Who is that?",
                "Это агент.",
                "Это директор.",
                "Я не знаю."
            ],
            [
                "Как его зовут?",
                "What is his name?",
                "Его зовут Иван.",
                "Его зовут Сергей.",
                "Не знаю."
            ],
            [
                "Он говорит по-русски?",
                "Does he speak Russian?",
                "Да, говорит.",
                "Нет, не говорит.",
                "Не знаю."
            ],
            [
                "Где он живёт?",
                "Where does he live?",
                "В Москве.",
                "В городе.",
                "Я не знаю."
            ]
        ]
    },
    {
        "caller": "falcon",
        "title": "A mysterious message",
        "rows": [
            [
                "Ты один или одна?",
                "Are you alone?",
                "Да.",
                "Нет.",
                "Почему ты спрашиваешь?"
            ],
            [
                "Ты получил сообщение?",
                "Did you receive the message?",
                "Да.",
                "Нет, пока нет.",
                "Какое сообщение?"
            ],
            [
                "Что там написано?",
                "What is written there?",
                "Там имя.",
                "Там адрес.",
                "Я не понимаю."
            ],
            [
                "Ты можешь прочитать?",
                "Can you read it?",
                "Да, могу.",
                "Попробую.",
                "Нет, не могу."
            ]
        ]
    },
    {
        "caller": "falcon",
        "title": "An unexpected discovery",
        "rows": [
            [
                "Что это за предмет?",
                "What kind of object is that?",
                "Это ключ.",
                "Это телефон.",
                "Я не знаю."
            ],
            [
                "Где он находится?",
                "Where is it located?",
                "На столе.",
                "В комнате.",
                "В сумке."
            ],
            [
                "Он новый?",
                "Is it new?",
                "Да, новый.",
                "Нет, старый.",
                "Не знаю."
            ],
            [
                "Что будем делать?",
                "What shall we do?",
                "Позвоним директору.",
                "Подождём.",
                "Посмотрим."
            ]
        ]
    },
    {
        "caller": "mechanic",
        "title": "New gadgets",
        "rows": [
            [
                "Вам нужен телефон?",
                "Do you need a telephone?",
                "Да, нужен.",
                "Нет, спасибо.",
                "Мне нужен другой предмет."
            ],
            [
                "Какой цвет вам нравится?",
                "What color do you like?",
                "Чёрный.",
                "Синий.",
                "Красный."
            ],
            [
                "Вы знаете, как это работает?",
                "Do you know how it works?",
                "Да, знаю.",
                "Нет, объясните.",
                "Не совсем."
            ],
            [
                "Когда вам это нужно?",
                "When do you need it?",
                "Сегодня.",
                "Завтра.",
                "Сейчас."
            ]
        ]
    },
    {
        "caller": "mechanic",
        "title": "Equipment problems",
        "rows": [
            [
                "Что не работает?",
                "What is not working?",
                "Телефон.",
                "Радио.",
                "Компьютер."
            ],
            [
                "Это новый прибор?",
                "Is this a new device?",
                "Да, новый.",
                "Нет, старый.",
                "Не знаю."
            ],
            [
                "Где он сейчас?",
                "Where is it now?",
                "На столе.",
                "В сумке.",
                "В комнате."
            ],
            [
                "Вы можете принести его?",
                "Can you bring it?",
                "Да, конечно.",
                "Завтра.",
                "Не сейчас."
            ]
        ]
    },
    {
        "caller": "scorpion",
        "title": "Suspicious questioning",
        "rows": [
            [
                "Кто вы?",
                "Who are you?",
                "Я агент.",
                "А кто вы?",
                "Это неважно."
            ],
            [
                "Почему вы здесь?",
                "Why are you here?",
                "У меня встреча.",
                "Я работаю здесь.",
                "Почему вы спрашиваете?"
            ],
            [
                "Кого вы ждёте?",
                "Whom are you waiting for?",
                "Директора.",
                "Друга.",
                "Никого."
            ],
            [
                "Вы знаете моё имя?",
                "Do you know my name?",
                "Да.",
                "Нет.",
                "Как вас зовут?"
            ]
        ]
    },
    {
        "caller": "scorpion",
        "title": "Mistaken identity",
        "rows": [
            [
                "Это агент Волк?",
                "Is this Agent Wolf?",
                "Нет, это другой агент.",
                "Меня зовут {name}.",
                "А кто говорит?"
            ],
            [
                "Вы знаете Волка?",
                "Do you know Wolf?",
                "Да, знаю.",
                "Немного.",
                "Нет."
            ],
            [
                "Где он сейчас?",
                "Where is he now?",
                "Не знаю.",
                "В городе.",
                "Спросите его."
            ],
            [
                "Можно ему позвонить?",
                "Can I call him?",
                "Попробуйте.",
                "Не знаю.",
                "Спросите директора."
            ]
        ]
    },
    {
        "caller": "nightshade",
        "title": "A deceptive introduction",
        "rows": [
            [
                "Как тебя зовут?",
                "What is your name?",
                "Меня зовут {name}.",
                "Я агент.",
                "А тебя?"
            ],
            [
                "Ты здесь работаешь?",
                "Do you work here?",
                "Да.",
                "Нет.",
                "Почему ты спрашиваешь?"
            ],
            [
                "Ты знаешь мой адрес?",
                "Do you know my address?",
                "Нет.",
                "Не знаю.",
                "А зачем?"
            ],
            [
                "Ты мне веришь?",
                "Do you believe me?",
                "Не знаю.",
                "Пока нет.",
                "Может быть."
            ]
        ]
    },
    {
        "caller": "nightshade",
        "title": "A mysterious invitation",
        "rows": [
            [
                "Ты любишь кофе?",
                "Do you like coffee?",
                "Да, люблю.",
                "Нет, я люблю чай.",
                "Иногда."
            ],
            [
                "Хочешь встретиться?",
                "Would you like to meet?",
                "Может быть.",
                "Когда?",
                "Нет, спасибо."
            ],
            [
                "Ты знаешь это кафе?",
                "Do you know this cafe?",
                "Да, знаю.",
                "Нет.",
                "Где оно?"
            ],
            [
                "Когда у тебя есть время?",
                "When do you have time?",
                "Завтра.",
                "Вечером.",
                "Не сегодня."
            ]
        ]
    }
];
    // Additional Directorate callers use the established conversation exercises.
    for (const [caller, source] of [["orion", "falcon"], ["hawk", "wolf"], ["ivy", "raven"]]) {
        const templates = cases.filter(scenario => scenario.caller === source);
        for (const template of templates) {
            cases.push({
                ...template,
                caller
            });
        }
    }
    const room = document.getElementById("explore-people");
    const el = id => document.getElementById("sh-" + id);
    const portraits = Object.fromEntries([...document.querySelectorAll("[data-hq-portrait]")].map(img => [img.dataset.hqPortrait, img.getAttribute("src")]));
    const names = {director:"Director",wolf:"Agent Wolf",raven:"Agent Raven",falcon:"Agent Falcon",ivy:"Agent Ivy",hawk:"Agent Hawk",orion:"Agent Orion",mechanic:"Mechanic",scorpion:"Agent Scorpion",nightshade:"Agent Nightshade"};
    const russianNames = {director:"директор",wolf:"агент Волк",raven:"агент Ворон",falcon:"агент Сокол",ivy:"агент Плющ",hawk:"агент Ястреб",orion:"агент Орион",mechanic:"механик",scorpion:"агент Скорпион",nightshade:"агент Белладонна"};
    let current = 0, step = 0, answers = [], active = false, visited = new Set([0]);
    let audio, tones = [], timer, generation = 0, units = [], unit = 0;
    const opening = ["Алло! Вы меня слышите?", "Hello! Can you hear me?", "Да, слышу.", "Да, хорошо слышу.", "Повторите, пожалуйста."];
    const closing = ["Спасибо за разговор. До свидания!", "Thank you for the conversation. Goodbye!", "До свидания!", "До встречи!", "Всего хорошего!"];
    const rows = () => [opening, ...cases[current].rows, closing];
    const name = () => document.getElementById("hq-name").value.trim() || "Миша";
    const fill = text => text.replaceAll("{name}", name());
    function stop() {
        generation++;
        clearTimeout(timer);
        tones.forEach(t => { try { t.stop(); } catch {} });
        tones = [];
        window.speechSynthesis?.cancel();
    }
    // Safe House voice casting: select by character, not conversation role.
    function speak(text, agent = false, done = null, rate = 0.86) {
        if (!window.speechSynthesis) {
            done?.();
            return;
        }
        const character = agent ? document.getElementById("hq-agent").value : cases[current].caller;
        const female = ["raven", "nightshade", "ivy"].includes(character);
        const director = character === "director";
        const voices = speechSynthesis.getVoices().filter(voice => /^ru(?:-|_|$)/i.test(voice.lang));
        const femalePattern = /irina|svetlana|tatiana|tatyana|anna|maria|milena|alena|alyona|dariya|daria|female|женск|ирина|светлана|татьяна|анна|мария|милена|алёна|дарья/i;
        const malePattern = /pavel|dmitry|dmitri|maxim|maksim|yuri|yury|alexander|aleksandr|male|мужск|павел|дмитрий|максим|юрий|александр/i;
        const women = voices.filter(voice => femalePattern.test(voice.name));
        const men = voices.filter(voice => !femalePattern.test(voice.name) && malePattern.test(voice.name));
        const unknown = voices.filter(voice => !women.includes(voice) && !men.includes(voice));
        const voice = female
            ? women[0] || unknown[0] || voices[0]
            : director
                ? men[0] || unknown[0] || voices[0]
                : men[1] || men[0] || unknown[0] || voices[0];
        const token = ++generation;
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "ru-RU";
        utterance.rate = director ? rate * 0.91 : rate;
        utterance.pitch = ({ director: 0.72, wolf: 0.96, falcon: 0.88, orion: 0.94, hawk: 0.79, ivy: 1.10, mechanic: 1.02, scorpion: 0.91, raven: 1.06, nightshade: 0.98 })[character] || 1;
        if (voice) {
            utterance.voice = voice;
        }
        utterance.onend = utterance.onerror = () => {
            if (token === generation) {
                done?.();
            }
        };
        speechSynthesis.speak(utterance);
    }
    function ring() {
        stop();
        try {
            audio ||= new (window.AudioContext || window.webkitAudioContext)();
            audio.resume();
            for (const offset of [0, 1.2, 2.4, 3.6]) {
                for (const hz of [440, 480]) {
                    const osc = audio.createOscillator(), gain = audio.createGain();
                    osc.frequency.value = hz;
                    gain.gain.value = 0.045;
                    osc.connect(gain).connect(audio.destination);
                    osc.start(audio.currentTime + offset);
                    osc.stop(audio.currentTime + offset + 0.65);
                    tones.push(osc);
                }
            }
        } catch {}
    }
    function render() {
        room.querySelectorAll(".sh-exchange").forEach(card => {
            const k = Number(card.dataset.shStep);
            card.hidden = !active || Number(card.dataset.shCase) !== current || k > step;
            const answer = card.querySelector(".sh-answer");
            answer.hidden = !answers[k];
            answer.textContent = answers[k] ? `${name()}: ${answers[k]}` : "";
            card.querySelector(".sh-phrase").dataset.speaker = names[cases[current].caller];
        });
        room.querySelectorAll("[data-sh-vocab]").forEach(b => {
            const [i,k] = b.dataset.shVocab.split("-").map(Number);
            b.hidden = !active || i !== current || k > step;
        });
        const select = el("response");
        select.value = "";
        rows()[step].slice(2).forEach((text,i) => select.options[i+1].textContent = fill(text));
        select.disabled = !active || !!answers[step];
        el("send").disabled = true;
        el("prev").disabled = !active || step === 0;
        el("next").disabled = !active || !answers[step] || step === 5;
        el("replay").disabled = !active;
        el("hint").disabled = !active;
        el("log").scrollTop = el("log").scrollHeight;
    }
    function eligibleCalls() {
        const agent = document.getElementById("hq-agent").value;
        return cases.map((scenario, index) => index).filter(index => cases[index].caller !== agent);
    }
    function prepare() {
        if (!eligibleCalls().includes(current)) {
            const eligible = eligibleCalls();
            current = eligible.find(index => !visited.has(index)) ?? eligible[0];
            visited.add(current);
        }
        active = false; step = 0; answers = [];
        el("caller").hidden = true;
        el("phone").hidden = true;
        el("help").textContent = "Answer the telephone to begin.";
        el("pron").hidden = true;
        el("status").textContent = "Waiting for an incoming call…";
        const agent = document.getElementById("hq-agent").value;
        el("agent").hidden = !portraits[agent];
        if (portraits[agent]) el("agent").src = portraits[agent];
        render();
        stop();
        // Unlock audio during the entry or reset click, before the delay.
        try {
            audio ||= new (window.AudioContext || window.webkitAudioContext)();
            audio.resume();
        } catch {}
        timer = setTimeout(() => {
            el("phone").hidden = false;
            el("status").textContent = "Incoming call — pick up the telephone.";
            ring();
        }, 5000);
    }
    function question() {
        el("status").textContent = `Exchange ${step+1} of 6 — choose your response.`;
        render();
        speak(rows()[step][0]);
    }
    el("phone").addEventListener("click", () => {
        stop(); active = true; el("phone").hidden = true;
        el("caller").src = portraits[cases[current].caller];
        el("caller").hidden = false;
        question();
    });
    el("response").addEventListener("change", () => el("send").disabled = el("response").value === "");
    el("send").addEventListener("click", () => {
        if (el("response").value === "") return;
        const choice = Number(el("response").value);
        answers[step] = fill(rows()[step][choice+2]);
        render(); el("next").disabled = true;
        speak(answers[step], true, () => {
            el("status").textContent = step === 5 ? "Conversation complete! Reset for a new caller." : "Response sent. Continue to the next exchange.";
            el("next").disabled = step === 5;
        });
    });
    el("next").addEventListener("click", () => { if (step < 5 && answers[step]) { step++; question(); } });
    el("prev").addEventListener("click", () => { if (step > 0) { step--; question(); } });
    el("replay").addEventListener("click", () => speak(rows()[step][0]));
    el("reset").addEventListener("click", () => {
        const eligible = eligibleCalls();
        let unseen = eligible.filter(i => !visited.has(i));
        if (!unseen.length) {
            visited.clear();
            unseen = eligible;
        }
        const different = unseen.filter(i => cases[i].caller !== cases[current].caller);
        const pool = different.length ? different : unseen;
        current = pool[Math.floor(Math.random() * pool.length)];
        visited.add(current);
        prepare();
    });
    // Full reset restores the first Director call without changing Headquarters identity.
    el("reset-entire").addEventListener("click", () => {
        if (!window.confirm("Reset the entire Safe House activity? Your conversation history will be cleared. The Director will call first unless you are playing the Director. Your Headquarters identity will remain unchanged.")) {
            return;
        }
        current = 0;
        visited = new Set([0]);
        units = [];
        unit = 0;
        prepare();
    });
    const phoneTeaching = {
    "Как вас зовут?": [
        [
            "зо",
            "ву́т"
        ],
        "Вас is the polite object form of вы. Зовут literally means “they call”; answer with Меня зовут + name."
    ],
    "Вы готовы к заданию?": [
        [
            "за",
            "да́",
            "ни",
            "ю"
        ],
        "К requires the dative: задание → к заданию. Готовы is the plural or polite form of ready."
    ],
    "Вы говорите по-русски?": [
        [
            "го",
            "во",
            "ри́",
            "те"
        ],
        "Говорить → вы говорите. По-русски describes the language in which you speak."
    ],
    "Когда мы можем поговорить?": [
        [
            "по",
            "го",
            "во",
            "ри́ть"
        ],
        "Можем is the мы form of мочь; the following verb stays in the infinitive."
    ],
    "Как ваши дела?": [
        [
            "де",
            "ла́"
        ],
        "Дело → дела (plural). Ваши agrees with the plural noun дела."
    ],
    "Где вы сейчас?": [
        [
            "сей",
            "ча́с"
        ],
        "Где asks about location, not direction. Сейчас means now; Russian normally omits “are” here."
    ],
    "Вы понимаете задание?": [
        [
            "по",
            "ни",
            "ма́",
            "е",
            "те"
        ],
        "Понимать → вы понимаете. Задание is the direct object; its neuter accusative matches the nominative."
    ],
    "Всё в порядке?": [
        [
            "по",
            "ря́д",
            "ке"
        ],
        "Порядок → в порядке: the prepositional ending -е follows в for location or state."
    ],
    "Где ты живёшь?": [
        [
            "жи",
            "вёшь"
        ],
        "Жить → ты живёшь; the ending -ёшь marks informal singular you."
    ],
    "Когда встретимся?": [
        [
            "встре́",
            "тим",
            "ся"
        ],
        "Встретимся is the first-person plural future of встретиться; -ся expresses meeting one another."
    ],
    "Где встретимся?": [
        [
            "встре́",
            "тим",
            "ся"
        ],
        "Где asks where the meeting will happen. Встретимся means we will meet each other."
    ],
    "Ты знаешь это место?": [
        [
            "зна́",
            "ешь"
        ],
        "Знать → ты знаешь. Это agrees with neuter место, the direct object."
    ],
    "Ты меня слышишь?": [
        [
            "слы́",
            "шишь"
        ],
        "Слышать → ты слышишь. Я becomes меня when it is the object of hearing."
    ],
    "У тебя есть время?": [
        [
            "вре́",
            "мя"
        ],
        "У тебя есть literally means “at you there is”; Russian uses this construction for possession."
    ],
    "Ты можешь помочь?": [
        [
            "по",
            "мо́чь"
        ],
        "Можешь is the ты form of мочь; помочь remains an infinitive after it."
    ],
    "Ты далеко?": [
        [
            "да",
            "ле",
            "ко́"
        ],
        "Далеко describes distance; the present-tense “are” is omitted."
    ],
    "Откуда ты?": [
        [
            "от",
            "ку́",
            "да"
        ],
        "Откуда asks about origin (from where), unlike где, which asks about location."
    ],
    "Ты знаешь директора?": [
        [
            "ди",
            "ре́к",
            "то",
            "ра"
        ],
        "Директор → директора: masculine animate nouns take the genitive-shaped accusative as direct objects."
    ],
    "Кто сейчас рядом?": [
        [
            "ря́",
            "дом"
        ],
        "Рядом means nearby. Кто asks who; no present-tense “is” is needed."
    ],
    "Что ты знаешь?": [
        [
            "зна́",
            "ешь"
        ],
        "Что asks what. Знаешь is the informal ты form of знать."
    ],
    "Кто это?": [
        [
            "э́",
            "то"
        ],
        "Кто это? identifies a person. Это is an identifying expression, not a gendered pronoun here."
    ],
    "Как его зовут?": [
        [
            "зо",
            "ву́т"
        ],
        "Он → его as the object of зовут: literally “what do they call him?”"
    ],
    "Он говорит по-русски?": [
        [
            "го",
            "во",
            "ри́т"
        ],
        "Говорить → он говорит; -ит marks third-person singular."
    ],
    "Где он живёт?": [
        [
            "жи",
            "вёт"
        ],
        "Жить → он живёт. Где asks about a location."
    ],
    "Ты один или одна?": [
        [
            "од",
            "на́"
        ],
        "Один is masculine and одна feminine; choose the form matching the person addressed."
    ],
    "Ты получил сообщение?": [
        [
            "со",
            "об",
            "ще́",
            "ни",
            "е"
        ],
        "Получил is masculine past tense; a woman would be addressed with получила. Сообщение is a neuter direct object."
    ],
    "Что там написано?": [
        [
            "на",
            "пи́",
            "са",
            "но"
        ],
        "Написано is a short neuter passive form: what is written there?"
    ],
    "Ты можешь прочитать?": [
        [
            "про",
            "чи",
            "та́ть"
        ],
        "Можешь takes an infinitive. Прочитать means to read through or finish reading."
    ],
    "Что это за предмет?": [
        [
            "пред",
            "ме́т"
        ],
        "Что это за + nominative noun asks what kind of thing something is."
    ],
    "Где он находится?": [
        [
            "на",
            "хо́",
            "дит",
            "ся"
        ],
        "Находиться means to be situated; находится is the он form."
    ],
    "Он новый?": [
        [
            "но́",
            "вый"
        ],
        "Новый is masculine singular, agreeing with он and the object it refers to."
    ],
    "Что будем делать?": [
        [
            "де́",
            "лать"
        ],
        "Будем + infinitive forms the imperfective future: what will we do?"
    ],
    "Вам нужен телефон?": [
        [
            "те",
            "ле",
            "фо́н"
        ],
        "Вам is dative (to you). Нужен agrees with masculine телефон, the thing needed."
    ],
    "Какой цвет вам нравится?": [
        [
            "нра́",
            "вит",
            "ся"
        ],
        "Вам is dative, the person experiencing liking. Цвет is the subject of нравится."
    ],
    "Вы знаете, как это работает?": [
        [
            "ра",
            "бо́",
            "та",
            "ет"
        ],
        "Знаете is the вы form of знать; как introduces an embedded question. Работает is third-person singular."
    ],
    "Когда вам это нужно?": [
        [
            "ну́ж",
            "но"
        ],
        "Вам is dative. Нужно expresses need; когда asks when."
    ],
    "Что не работает?": [
        [
            "ра",
            "бо́",
            "та",
            "ет"
        ],
        "Не precedes the verb to negate it: работает → не работает."
    ],
    "Это новый прибор?": [
        [
            "при",
            "бо́р"
        ],
        "Новый agrees with masculine прибор. Это introduces or identifies the object."
    ],
    "Где он сейчас?": [
        [
            "сей",
            "ча́с"
        ],
        "Где asks location, сейчас means now; no present-tense “is” is required."
    ],
    "Вы можете принести его?": [
        [
            "при",
            "не",
            "сти́"
        ],
        "Можете takes an infinitive. Его is the object pronoun corresponding to он."
    ],
    "Кто вы?": [
        [
            "вы́"
        ],
        "Кто asks identity. Вы is polite singular or plural; Russian omits “are” in the present tense."
    ],
    "Почему вы здесь?": [
        [
            "по",
            "че",
            "му́"
        ],
        "Почему asks for a reason, while здесь means here."
    ],
    "Кого вы ждёте?": [
        [
            "ждё",
            "те"
        ],
        "Кто → кого when asking about the person being waited for. Ждёте is the вы form of ждать."
    ],
    "Вы знаете моё имя?": [
        [
            "и́",
            "мя"
        ],
        "Моё agrees with neuter имя. The neuter accusative is unchanged here."
    ],
    "Это агент Волк?": [
        [
            "а",
            "ге́нт"
        ],
        "Это identifies someone; агент Волк remains in the nominative."
    ],
    "Вы знаете Волка?": [
        [
            "Во́л",
            "ка"
        ],
        "Волк → Волка: masculine animate direct objects use the genitive-shaped accusative."
    ],
    "Можно ему позвонить?": [
        [
            "по",
            "зво",
            "ни́ть"
        ],
        "Позвонить takes a dative recipient: он → ему. Можно expresses permission or possibility."
    ],
    "Как тебя зовут?": [
        [
            "зо",
            "ву́т"
        ],
        "Ты → тебя as the object of зовут; this is the informal version of Как вас зовут?"
    ],
    "Ты здесь работаешь?": [
        [
            "ра",
            "бо́",
            "та",
            "ешь"
        ],
        "Работать → ты работаешь. Здесь means here."
    ],
    "Ты знаешь мой адрес?": [
        [
            "а́д",
            "рес"
        ],
        "Мой agrees with masculine адрес; an inanimate masculine direct object keeps its nominative form."
    ],
    "Ты мне веришь?": [
        [
            "ве́",
            "ришь"
        ],
        "Верить takes the dative: я → мне. Веришь is the ты form."
    ],
    "Ты любишь кофе?": [
        [
            "лю́",
            "бишь"
        ],
        "Любить → ты любишь. Кофе is indeclinable, so its spelling stays the same as an object."
    ],
    "Хочешь встретиться?": [
        [
            "встре́",
            "тить",
            "ся"
        ],
        "Хочешь is the ты form of хотеть; встретиться remains an infinitive and expresses meeting each other."
    ],
    "Ты знаешь это кафе?": [
        [
            "ка",
            "фе́"
        ],
        "Кафе is indeclinable and neuter; это agrees with it."
    ],
    "Когда у тебя есть время?": [
        [
            "вре́",
            "мя"
        ],
        "У тебя есть expresses possession; когда asks when you have time."
    ],
    "Алло! Вы меня слышите?": [
        [
            "слы́",
            "ши",
            "те"
        ],
        "Слышать → вы слышите. Я becomes меня as the direct object. Алло is a telephone greeting."
    ],
    "Спасибо за разговор. До свидания!": [
        [
            "раз",
            "го",
            "во́р"
        ],
        "Спасибо за + accusative expresses thanks for something. До свидания literally means until the next meeting."
    ]
};
    let phoneBuild = false;
    let phoneReps = 0;
    function support(k) {
        const row = rows()[k];
        const entry = phoneTeaching[row[0]];
        el("help").replaceChildren();
        const translation = document.createElement("p");
        translation.textContent = row[0] + " — " + row[1];
        const explanation = document.createElement("p");
        explanation.textContent = entry[1];
        el("help").append(translation, explanation);
        units = entry[0];
        unit = 0;
        phoneBuild = false;
        phoneReps = 0;
        el("pron").hidden = false;
        showUnit();
    }
    function showUnit() {
        const index = units.length - 1 - unit;
        el("word").replaceChildren();
        units.forEach((part, i) => {
            const span = document.createElement("span");
            span.textContent = part;
            span.className = (phoneBuild ? i >= index : i === index) ? "ct-sound-active" : "";
            el("word").append(span);
        });
        el("unit").textContent = phoneBuild ? units.slice(index).join("") : units[index];
        el("mode").setAttribute("aria-pressed", String(!phoneBuild));
        el("build-mode").setAttribute("aria-pressed", String(phoneBuild));
        el("prev-sound").disabled = unit === 0;
        el("next-sound").disabled = unit === units.length - 1;
        el("reps").textContent = "● ".repeat(phoneReps) + "○ ".repeat(5 - phoneReps);
    }
    function phoneStep(build, step) {
        phoneBuild = build;
        unit = Math.max(0, Math.min(units.length - 1, step));
        phoneReps = 0;
        showUnit();
    }
    el("mode").addEventListener("click", () => phoneStep(false, 0));
    el("build-mode").addEventListener("click", () => phoneStep(true, 0));
    el("prev-sound").addEventListener("click", () => phoneStep(phoneBuild, unit - 1));
    el("next-sound").addEventListener("click", () => phoneStep(phoneBuild, unit + 1));
    el("said").addEventListener("click", () => {
        phoneReps = Math.min(5, phoneReps + 1);
        showUnit();
    });
    el("practice-reset").addEventListener("click", () => phoneStep(false, 0));
    room.querySelectorAll("[data-sh-rate]").forEach(button => {
        button.addEventListener("click", () => speak(el("unit").textContent.replace(/\u0301/g, ""), false, null, Number(button.dataset.shRate)));
    });
    el("hint").addEventListener("click", () => support(step));
    el("close").addEventListener("click", () => { el("help").textContent = "Click a Russian question or request a hint."; el("pron").hidden = true; });
    room.querySelectorAll(".sh-phrase").forEach(b => b.addEventListener("click", () => support(Number(b.closest(".sh-exchange").dataset.shStep))));
    room.querySelectorAll("[data-sh-vocab]").forEach(b => b.addEventListener("click", () => support(Number(b.dataset.shVocab.split("-")[1]))));
    const tabs = [...room.querySelectorAll("[data-spy-tab]")];
    tabs.forEach(b => b.addEventListener("click", () => {
        stop(); el("main").hidden = true; el("phone").hidden = true; el("caller").hidden = true; el("return").hidden = false;
    }));
    el("return").addEventListener("click", () => {
        tabs.forEach(b => b.setAttribute("aria-pressed","false"));
        room.querySelectorAll("[data-spy-panel]").forEach(p => p.hidden = true);
        el("return").hidden = true; el("main").hidden = false;
        if (active) { el("caller").hidden = false; render(); } else prepare();
    });
    document.querySelectorAll('.explore-door[data-door="people"]').forEach(b => b.addEventListener("click", () => {
        if (el("main").hidden) el("return").click(); else if (!active) prepare(); else render();
    }));
    room.querySelector(".explore-return-hallway").addEventListener("click", stop);
    render();
})();

// Classified Transmission — independent activity state and controls.
(() => {
    const room = document.getElementById("explore-people");
    const el = id => document.getElementById("ct-" + id);
    const messages = [...room.querySelectorAll("[data-ct-message]")];
    const questions = [...room.querySelectorAll("[data-ct-questions]")];
    const vocab = [...room.querySelectorAll("[data-ct-vocab]")];
    const key = "gi-classified-v1";
    let state = { index: 0, seen: [0], completed: [] };
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (saved && messages[saved.index] && Array.isArray(saved.seen) && Array.isArray(saved.completed)) state = saved;
    } catch {}
    let used = 0;
    let hint = 0;
    let token = 0;
    let timer;
    let fireFrame;
    let incomingTimer;
    const paper = el("paper");
    const canvas = el("fire-canvas");
    const ctx = canvas.getContext("2d");
    let units = [];
    let position = 0;
    let backwards = false;
    let opened = false;
    function save() {
        try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
    }
    function stop() {
        token++;
        clearTimeout(timer);
        if (window.speechSynthesis) speechSynthesis.cancel();
        clearTimeout(incomingTimer);
        cancelAnimationFrame(fireFrame);
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
        paper.style.opacity = "1";
        paper.style.clipPath = "none";
        el("fire-stage").hidden = true;
    }
    function audio(text, rate, done) {
        if (!window.speechSynthesis) {
            if (done) done();
            return;
        }
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "ru-RU";
        u.rate = rate;
        const voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith("ru"));
        if (voice) u.voice = voice;
        u.onend = () => { if (done) done(); };
        u.onerror = () => { if (done) done(); };
        speechSynthesis.speak(u);
    }
    function lights() {
        el("lights").textContent = "● ".repeat(3 - used) + "○ ".repeat(used);
        el("lights").setAttribute("aria-label", `${3-used} transmissions remaining`);
    }
    function prepare() {
        stop();
        used = 0;
        hint = 0;
        opened = false;
        messages.forEach((x,i) => x.hidden = i !== state.index);
        questions.forEach((x,i) => {
            x.hidden = i !== state.index;
            x.querySelectorAll("select").forEach(s => s.value = "");
        });
        vocab.forEach(x => x.hidden = true);
        el("progress").textContent = `${["Confidential","Secret","Top Secret"][Math.floor(state.index/5)]} · ${state.index+1}/15 · ${state.completed.length} complete`;
        el("open").hidden = true;
        ["paper","questions","replay","recovery","hint","pron"].forEach(id => el(id).hidden = true);
        el("feedback").textContent = "";
        el("help").textContent = "Click a Russian phrase for meaning and pronunciation.";
        el("status").textContent = "Waiting for a classified transmission…";
        if (room.classList.contains("ct-active")) scheduleIncoming();
        lights();
        save();
    }
    function scheduleIncoming() {
        clearTimeout(incomingTimer);
        el("open").hidden = true;
        el("status").textContent = "Waiting for a classified transmission…";
        incomingTimer = setTimeout(() => {
            if (!room.classList.contains("ct-active")) return;
            el("open").hidden = false;
            el("status").textContent = "Open the envelope to hear the message.";
        }, 5000);
    }
    function revealQuestions() {
        el("fire-stage").hidden = true;
        el("questions").hidden = false;
        el("hint").hidden = false;
        el("replay").hidden = used >= 3;
        el("recovery").hidden = used < 3;
        el("status").textContent = "Message destroyed. Recover the information below.";
    }
    function animateFire(currentToken) {
        const finish = () => {
            paper.hidden = true;
            if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
            revealQuestions();
        };
        if (!ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            finish();
            return;
        }
        const width = 520;
        const height = Math.max(100, Math.round(width * paper.offsetHeight / Math.max(1, paper.offsetWidth)));
        canvas.width = width;
        canvas.height = height;
        let particles = [];
        const start = performance.now();
        let last = start;
        function frame(now) {
            if (token !== currentToken) return;
            const t = (now - start) / 1000;
            const dt = Math.min(.04, (now - last) / 1000);
            last = now;
            const burn = Math.max(0, Math.min(1, (t - .6) / 4.1));
            const fade = Math.max(0, Math.min(1, (6 - t) / 1.3));
            const edge = 100 - burn * 100;
            const wave = Math.sin(burn * Math.PI);
            paper.style.clipPath = `polygon(0 0, 100% 0, 100% ${edge}%, 80% ${Math.max(0, edge - 3 * wave)}%, 60% ${edge}%, 40% ${Math.max(0, edge - 4 * wave)}%, 20% ${edge}%, 0 ${edge}%)`;
            paper.style.opacity = String(Math.max(0, 1 - Math.pow(burn, 3)));
            ctx.clearRect(0, 0, width, height);
            const base = height * (1 - burn);
            if (t < 4.9) {
                for (let i = 0; i < 15; i++) {
                    particles.push({
                        x: 15 + Math.random() * 490,
                        y: base + Math.random() * 15,
                        vx: (Math.random() - .5) * 35,
                        vy: -45 - Math.random() * 110,
                        life: .5 + Math.random() * .9,
                        age: 0,
                        r: 10 + Math.random() * 24
                    });
                }
            }
            ctx.globalCompositeOperation = "lighter";
            for (const p of particles) {
                p.age += dt;
                p.x += p.vx * dt + Math.sin(p.age * 8 + p.x) * dt * 12;
                p.y += p.vy * dt;
                const alpha = Math.max(0, 1 - p.age / p.life) * fade;
                if (alpha <= 0) continue;
                const r = p.r * (.7 + p.age * .8);
                const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
                gradient.addColorStop(0, `rgba(255,240,155,${alpha * .65})`);
                gradient.addColorStop(.3, `rgba(255,156,20,${alpha * .5})`);
                gradient.addColorStop(.7, `rgba(230,55,5,${alpha * .22})`);
                gradient.addColorStop(1, "rgba(180,20,0,0)");
                ctx.fillStyle = gradient;
                ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
            }
            particles = particles.filter(p => p.age < p.life);
            ctx.globalCompositeOperation = "source-over";
            el("status").textContent = t < 4.8 ? "Message self-destructing…" : "Transmission destroyed.";
            if (t < 6.2) {
                fireFrame = requestAnimationFrame(frame);
            } else {
                finish();
            }
        }
        fireFrame = requestAnimationFrame(frame);
    }
    function transmit() {
        if (used >= 3) return;
        stop();
        const currentToken = token;
        used++;
        opened = true;
        lights();
        el("open").hidden = true;
        el("fire-stage").hidden = false;
        el("paper").hidden = false;
        el("replay").hidden = true;
        el("questions").hidden = true;
        el("hint").hidden = true;
        vocab[state.index].hidden = false;
        el("status").textContent = "Listen carefully. The message will disappear after playback.";
        const phrase = messages[state.index].textContent.trim();
        let finished = false;
        function burn() {
            if (finished || token !== currentToken) return;
            finished = true;
            clearTimeout(timer);
            timer = setTimeout(() => {
                if (token !== currentToken) return;
                animateFire(currentToken);
            }, 0);
        }
        timer = setTimeout(burn, 35000);
        audio(phrase, .85, burn);
    }
    el("open").addEventListener("click", transmit);
    el("replay").addEventListener("click", transmit);
    el("recovery").addEventListener("click", () => {
        stop();
        el("fire-stage").hidden = false;
        el("paper").hidden = false;
        el("status").textContent = "Guided Recovery: study the message at your own pace.";
        audio(messages[state.index].textContent.trim(), .75);
    });
    el("check").addEventListener("click", () => {
        const selects = [...questions[state.index].querySelectorAll("select")];
        const count = selects.filter(s => s.value === s.dataset.ctAnswer).length;
        el("feedback").textContent = count === 3 ? "Mission complete! All three answers correct." : `${count}/3 correct. Try again or request help.`;
        if (count === 3 && !state.completed.includes(state.index)) {
            state.completed.push(state.index);
            save();
            el("progress").textContent = `${state.index+1}/15 · ${state.completed.length} complete`;
        }
    });
    el("reset").addEventListener("click", () => {
        let next = messages.map((_,i) => i).find(i => !state.seen.includes(i));
        if (next === undefined) {
            state.seen = [];
            next = state.index === 0 ? 1 : 0;
        }
        state.index = next;
        state.seen.push(next);
        prepare();
    });
    el("all").addEventListener("click", () => {
        if (!confirm("Reset all Classified Transmission progress?")) return;
        state = { index: 0, seen: [0], completed: [] };
        prepare();
    });
    const teaching = {
    "Агент Волк в Москве.": [
        [
            "Моск",
            "ве́"
        ],
        "Москв**а́** → в Москв**е́**. В describing location takes the prepositional case. Feminine -а changes to -е here."
    ],
    "Встреча завтра.": [
        [
            "встре́",
            "ча"
        ],
        "Russian omits present-tense “is”: Встреча завтра means the meeting is tomorrow. Завтра tells when."
    ],
    "Агент Ворон тоже там.": [
        [
            "то́",
            "же"
        ],
        "Тоже means also; там means there. Russian omits present-tense “is”."
    ],
    "Агент Ворон в кафе.": [
        [
            "ка",
            "фе́"
        ],
        "В indicates location. Кафе is an indeclinable borrowed noun: кафе → в кафе, with no ending change."
    ],
    "Она пьёт чай.": [
        [
            "пьёт"
        ],
        "Пить → она пьёт. The verb changes for third-person singular. Чай is the direct object; its form stays the same."
    ],
    "У неё всё хорошо.": [
        [
            "не",
            "ё"
        ],
        "Она → у неё. After у, the pronoun takes the genitive form неё. Literally, everything is well with her."
    ],
    "Это агент Сокол.": [
        [
            "а",
            "ге́нт"
        ],
        "Это introduces or identifies someone. It does not require a present-tense verb meaning “is”."
    ],
    "Он живёт в Лондоне.": [
        [
            "Ло́н",
            "до",
            "не"
        ],
        "Лондон → в Лондон**е**. Location with в takes the prepositional; this masculine noun adds -е."
    ],
    "Он говорит по-русски.": [
        [
            "го",
            "во",
            "ри́т"
        ],
        "Говорить → он говорит. The ending -ит marks third-person singular. По-русски means in Russian."
    ],
    "Скорпион дома.": [
        [
            "до́",
            "ма"
        ],
        "Дома means at home, unlike дом (house). No present-tense “is” is needed."
    ],
    "У него новый телефон.": [
        [
            "те",
            "ле",
            "фо́н"
        ],
        "Он → у него. У + genitive expresses possession. Новый agrees with masculine телефон."
    ],
    "Его телефон не работает.": [
        [
            "ра",
            "бо́",
            "та",
            "ет"
        ],
        "Работать → работает. Не before the verb makes it negative. Его means his and does not change here."
    ],
    "Механик здесь.": [
        [
            "ме",
            "ха́",
            "ник"
        ],
        "Здесь means here. Russian can omit “is” when stating a location in the present."
    ],
    "Он ждёт директора.": [
        [
            "ди",
            "ре́к",
            "то",
            "ра"
        ],
        "Директор → директора. Ждать can take an animate accusative object, which matches the genitive form here."
    ],
    "Встреча будет вечером.": [
        [
            "ве́",
            "че",
            "ром"
        ],
        "Вечер → вечером. The instrumental form functions as a time expression: in the evening. Будет means will be."
    ],
    "Агент Сокол получил письмо.": [
        [
            "по",
            "лу",
            "чи́л"
        ],
        "Получить → получил. The past-tense -л form agrees with a masculine subject. Письмо is the direct object."
    ],
    "Письмо от Анны.": [
        [
            "А́н",
            "ны"
        ],
        "Анн**а** → от Анн**ы**. От (from) requires the genitive case; the ending changes to -ы."
    ],
    "Она живёт в Париже.": [
        [
            "Па",
            "ри́",
            "же"
        ],
        "Париж → в Париж**е**. В expressing location takes the prepositional case, adding -е here."
    ],
    "Волк ждёт Ворона в кафе.": [
        [
            "Во́",
            "ро",
            "на"
        ],
        "Ворон → Ворона. The animate masculine accusative matches the genitive. Кафе does not decline."
    ],
    "Он знает Анну.": [
        [
            "А́н",
            "ну"
        ],
        "Анн**а** → Анн**у**. The feminine direct object takes the accusative ending -у."
    ],
    "Анна говорит по-английски.": [
        [
            "ан",
            "гли́й",
            "ски"
        ],
        "По-английски means in English. Compare по-русски. These adverbs describe the language spoken."
    ],
    "Сегодня директор работает дома.": [
        [
            "се",
            "го́д",
            "ня"
        ],
        "Сегодня means today. Работает is present tense; дома means at home, not to home."
    ],
    "Завтра он будет в офисе.": [
        [
            "о́",
            "фи",
            "се"
        ],
        "Офис → в офис**е**. В plus prepositional indicates location. Будет marks future time."
    ],
    "Встреча будет после обеда.": [
        [
            "о",
            "бе́",
            "да"
        ],
        "Обед → после обед**а**. После (after) requires genitive, adding -а to this masculine noun."
    ],
    "Белладонна знает новый адрес.": [
        [
            "а́д",
            "рес"
        ],
        "Новый agrees with masculine адрес. The inanimate masculine accusative has the same form as the nominative."
    ],
    "Это адрес директора.": [
        [
            "ди",
            "ре́к",
            "то",
            "ра"
        ],
        "Директор → директора. The genitive shows whose address it is: the Director’s."
    ],
    "Она хочет поговорить с ним.": [
        [
            "по",
            "го",
            "во",
            "ри́ть"
        ],
        "Хочет + infinitive expresses wanting to do something. Он → с ним: с meaning with takes instrumental."
    ],
    "Механик принесёт новый прибор.": [
        [
            "при",
            "не",
            "сё́т"
        ],
        "Принести → принесёт. This perfective verb describes a future completed action. Новый agrees with прибор."
    ],
    "Директор хочет посмотреть, как он работает.": [
        [
            "по",
            "смо",
            "тре́ть"
        ],
        "Хочет is followed by an infinitive. Как introduces the embedded question “how it works”."
    ],
    "Они встретятся завтра в мастерской.": [
        [
            "ма",
            "стер",
            "ско́й"
        ],
        "Мастерская → в мастерской. This feminine adjective-type noun takes -ой in the prepositional case of location."
    ],
    "Директор знает, что Волк в Москве.": [
        [
            "Моск",
            "ве́"
        ],
        "Что introduces what the Director knows. Москв**а́** → в Москв**е́**: location with в requires prepositional."
    ],
    "Но он не знает, где Ворон.": [
        [
            "зна́",
            "ет"
        ],
        "Не before знает negates the verb. Где introduces an embedded question about location."
    ],
    "Ворон позвонит завтра утром.": [
        [
            "по",
            "зво",
            "ни́т"
        ],
        "Позвонить → позвонит, a perfective future form. Утро → утром, an instrumental time expression."
    ],
    "Белладонна получила сообщение от Скорпиона.": [
        [
            "со",
            "об",
            "ще́",
            "ни",
            "е"
        ],
        "Получил → получила: feminine past tense adds -а. От Скорпиона uses genitive after от."
    ],
    "В сообщении написано, что встреча отменена.": [
        [
            "со",
            "об",
            "ще́",
            "ни",
            "и"
        ],
        "Сообщение → в сообщении. Nouns ending in -ие take -ии in the prepositional. Отменена agrees with feminine встреча."
    ],
    "Новая встреча будет в пятницу.": [
        [
            "пя́т",
            "ни",
            "цу"
        ],
        "Пятниц**а** → в пятниц**у**. В with a day of the week uses accusative here, unlike в for location."
    ],
    "Механик говорит, что новый прибор готов.": [
        [
            "при",
            "бо́р"
        ],
        "Что introduces reported information. Готов is the masculine short adjective agreeing with прибор."
    ],
    "Механик не дома, а в офисе.": [
        [
            "о́",
            "фи",
            "се"
        ],
        "Не … а … contrasts two alternatives. Офис → в офисе: prepositional after в for location."
    ],
    "Он просит помощи.": [
        [
            "по́",
            "мо",
            "щи"
        ],
        "Помощь → помощи. Просить can take genitive for what is requested, here help."
    ],
    "Ворон не может прийти сегодня.": [
        [
            "прий",
            "ти́"
        ],
        "Может + infinitive means can do something. Не может прийти means cannot come."
    ],
    "Она предлагает встретиться завтра.": [
        [
            "встре́",
            "тить",
            "ся"
        ],
        "Предлагает + infinitive means suggests doing something. Встретиться describes meeting one another."
    ],
    "Они встретятся в библиотеке.": [
        [
            "би",
            "бли",
            "о",
            "те́",
            "ке"
        ],
        "Библиотек**а** → в библиотек**е**. Feminine -а becomes -е in the prepositional of location."
    ],
    "Сокол говорит по-русски, а Скорпион по-английски.": [
        [
            "ан",
            "гли́й",
            "ски"
        ],
        "А contrasts the two agents. The second говорит is omitted because it is understood."
    ],
    "Она работает, потому что у неё много дел.": [
        [
            "ра",
            "бо́",
            "та",
            "ет"
        ],
        "Потому что introduces a reason. Много requires genitive plural: дело → дел."
    ],
    "Они будут говорить по-русски.": [
        [
            "го",
            "во",
            "ри́ть"
        ],
        "Будут + infinitive forms the imperfective future for они: they will speak."
    ]
};
    let repetitions = 0;
    function showUnit() {
        const index = units.length - 1 - position;
        el("word").replaceChildren();
        units.forEach((unit, i) => {
            const span = document.createElement("span");
            span.textContent = unit;
            span.className = (backwards ? i >= index : i === index) ? "ct-sound-active" : "";
            el("word").append(span);
        });
        el("unit").textContent = backwards ? units.slice(index).join("") : units[index];
        el("mode").setAttribute("aria-pressed", String(!backwards));
        el("build-mode").setAttribute("aria-pressed", String(backwards));
        el("prev").disabled = position === 0;
        el("next").disabled = position === units.length - 1;
        el("reps").textContent = "● ".repeat(repetitions) + "○ ".repeat(5 - repetitions);
    }
    room.querySelectorAll(".ct-phrase").forEach(button => {
        button.addEventListener("click", () => {
            const phrase = button.textContent.trim();
            const entry = teaching[phrase];
            if (!entry) return;
            el("help").replaceChildren();
            const translation = document.createElement("p");
            translation.textContent = button.dataset.meaning;
            el("help").append(translation);
            const explanation = document.createElement("p");
            entry[1].split("**").forEach((part, i) => {
                const span = document.createElement("span");
                span.textContent = part;
                if (i % 2) span.className = "ct-ending";
                explanation.append(span);
            });
            el("help").append(explanation);
            units = entry[0];
            position = 0;
            repetitions = 0;
            backwards = false;
            el("pron").hidden = false;
            showUnit();
        });
    });
    function changeStep(mode, step) {
        backwards = mode;
        position = Math.max(0, Math.min(units.length - 1, step));
        repetitions = 0;
        showUnit();
    }
    el("mode").addEventListener("click", () => changeStep(false, 0));
    el("build-mode").addEventListener("click", () => changeStep(true, 0));
    el("prev").addEventListener("click", () => changeStep(backwards, position - 1));
    el("next").addEventListener("click", () => changeStep(backwards, position + 1));
    el("said").addEventListener("click", () => {
        repetitions = Math.min(5, repetitions + 1);
        showUnit();
    });
    el("practice-reset").addEventListener("click", () => changeStep(false, 0));
    room.querySelectorAll("[data-ct-rate]").forEach(button => {
        button.addEventListener("click", () => audio(el("unit").textContent.replace(/\u0301/g, ""), Number(button.dataset.ctRate)));
    });
    el("hint").addEventListener("click", () => {
        const phrases = messages[state.index].querySelectorAll("button");
        const p = phrases[hint % phrases.length];
        el("help").textContent = `Hint ${hint%3+1}: ${p.dataset.meaning}`;
        hint++;
    });
    el("close").addEventListener("click", () => { el("pron").hidden = true; el("help").textContent = "Click a Russian phrase or request a hint."; });
    function switchTab(active) {
        room.classList.toggle("ct-active", active);
        el("support").hidden = !active;
        el("vocab").hidden = !active;
        el("phone-support").hidden = active;
        document.getElementById("sh-vocab").hidden = active;
        document.getElementById("sh-reset-entire").hidden = active;
        clearTimeout(incomingTimer);
        if (active && !opened) scheduleIncoming();
        if (!active && opened) {
            stop();
            el("paper").hidden = true;
            revealQuestions();
        }
    }
    room.querySelectorAll("[data-spy-tab]").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.spyTab === "1")));
    document.getElementById("sh-return").addEventListener("click", () => switchTab(false));
    room.querySelector(".explore-return-hallway").addEventListener("click", () => switchTab(false));
    prepare();
})();


// Mechanic workshop — independent telephone collection.
(() => {
    const cases = [
    {
        "caller": "mechanic",
        "title": "secret briefcase",
        "rows": [
            [
                "Это секретный портфель. Что это?",
                "This is a secret briefcase. What is this?",
                "Это секретный портфель.",
                "Это новый предмет.",
                "Не знаю."
            ],
            [
                "Портфель большой?",
                "Is the briefcase large?",
                "Да, большой.",
                "Нет, маленький.",
                "Не знаю."
            ],
            [
                "Вам нужен портфель?",
                "Do you need the secret briefcase?",
                "Да, мне нужен портфель.",
                "Нет, спасибо.",
                "Пока не знаю."
            ],
            [
                "Вам нравится портфель?",
                "Do you like the secret briefcase?",
                "Да, мне нравится портфель.",
                "Да, очень!",
                "Не очень."
            ]
        ]
    },
    {
        "caller": "mechanic",
        "title": "spy camera",
        "rows": [
            [
                "Это шпионская камера. Что это?",
                "This is a spy camera. What is this?",
                "Это шпионская камера.",
                "Это новый предмет.",
                "Не знаю."
            ],
            [
                "Камера новая?",
                "Is the camera new?",
                "Да, новая.",
                "Нет, старая.",
                "Не знаю."
            ],
            [
                "Вам нужна камера?",
                "Do you need the spy camera?",
                "Да, мне нужна камера.",
                "Нет, спасибо.",
                "Пока не знаю."
            ],
            [
                "Вам нравится камера?",
                "Do you like the spy camera?",
                "Да, мне нравится камера.",
                "Да, очень!",
                "Не очень."
            ]
        ]
    },
    {
        "caller": "mechanic",
        "title": "electronic key",
        "rows": [
            [
                "Это электронный ключ. Что это?",
                "This is a electronic key. What is this?",
                "Это электронный ключ.",
                "Это новый предмет.",
                "Не знаю."
            ],
            [
                "Ключ электронный?",
                "Is the key electronic?",
                "Да, электронный.",
                "Нет, обычный.",
                "Не знаю."
            ],
            [
                "Вам нужен ключ?",
                "Do you need the electronic key?",
                "Да, мне нужен ключ.",
                "Нет, спасибо.",
                "Пока не знаю."
            ],
            [
                "Вам нравится ключ?",
                "Do you like the electronic key?",
                "Да, мне нравится ключ.",
                "Да, очень!",
                "Не очень."
            ]
        ]
    },
    {
        "caller": "mechanic",
        "title": "spy glasses",
        "rows": [
            [
                "Это шпионские очки. Что это?",
                "This is a spy glasses. What is this?",
                "Это шпионские очки.",
                "Это новый предмет.",
                "Не знаю."
            ],
            [
                "Очки удобные?",
                "Are the glasses comfortable?",
                "Да, удобные.",
                "Нет, неудобные.",
                "Не знаю."
            ],
            [
                "Вам нужны очки?",
                "Do you need the spy glasses?",
                "Да, мне нужны очки.",
                "Нет, спасибо.",
                "Пока не знаю."
            ],
            [
                "Вам нравятся очки?",
                "Do you like the spy glasses?",
                "Да, мне нравятся очки.",
                "Да, очень!",
                "Не очень."
            ]
        ]
    },
    {
        "caller": "mechanic",
        "title": "spy pen",
        "rows": [
            [
                "Это шпионская ручка. Что это?",
                "This is a spy pen. What is this?",
                "Это шпионская ручка.",
                "Это новый предмет.",
                "Не знаю."
            ],
            [
                "Ручка чёрная?",
                "Is the pen black?",
                "Да, чёрная.",
                "Нет, красная.",
                "Не знаю."
            ],
            [
                "Вам нужна ручка?",
                "Do you need the spy pen?",
                "Да, мне нужна ручка.",
                "Нет, спасибо.",
                "Пока не знаю."
            ],
            [
                "Вам нравится ручка?",
                "Do you like the spy pen?",
                "Да, мне нравится ручка.",
                "Да, очень!",
                "Не очень."
            ]
        ]
    },
    {
        "caller": "mechanic",
        "title": "secret telephone",
        "rows": [
            [
                "Это секретный телефон. Что это?",
                "This is a secret telephone. What is this?",
                "Это секретный телефон.",
                "Это новый предмет.",
                "Не знаю."
            ],
            [
                "Телефон работает?",
                "Does the telephone work?",
                "Да, работает.",
                "Нет, не работает.",
                "Не знаю."
            ],
            [
                "Вам нужен телефон?",
                "Do you need the secret telephone?",
                "Да, мне нужен телефон.",
                "Нет, спасибо.",
                "Пока не знаю."
            ],
            [
                "Вам нравится телефон?",
                "Do you like the secret telephone?",
                "Да, мне нравится телефон.",
                "Да, очень!",
                "Не очень."
            ]
        ]
    },
    {
        "caller": "mechanic",
        "title": "pocket scanner",
        "rows": [
            [
                "Это карманный сканер. Что это?",
                "This is a pocket scanner. What is this?",
                "Это карманный сканер.",
                "Это новый предмет.",
                "Не знаю."
            ],
            [
                "Сканер маленький?",
                "Is the scanner small?",
                "Да, маленький.",
                "Нет, большой.",
                "Не знаю."
            ],
            [
                "Вам нужен сканер?",
                "Do you need the pocket scanner?",
                "Да, мне нужен сканер.",
                "Нет, спасибо.",
                "Пока не знаю."
            ],
            [
                "Вам нравится сканер?",
                "Do you like the pocket scanner?",
                "Да, мне нравится сканер.",
                "Да, очень!",
                "Не очень."
            ]
        ]
    },
    {
        "caller": "mechanic",
        "title": "miniature robot",
        "rows": [
            [
                "Это миниатюрный робот. Что это?",
                "This is a miniature robot. What is this?",
                "Это миниатюрный робот.",
                "Это новый предмет.",
                "Не знаю."
            ],
            [
                "Робот интересный?",
                "Is the robot interesting?",
                "Да, интересный.",
                "Очень интересный.",
                "Не знаю."
            ],
            [
                "Вам нужен робот?",
                "Do you need the miniature robot?",
                "Да, мне нужен робот.",
                "Нет, спасибо.",
                "Пока не знаю."
            ],
            [
                "Вам нравится робот?",
                "Do you like the miniature robot?",
                "Да, мне нравится робот.",
                "Да, очень!",
                "Не очень."
            ]
        ]
    },
    {
        "caller": "mechanic",
        "title": "tracking device",
        "rows": [
            [
                "Это устройство слежения. Что это?",
                "This is a tracking device. What is this?",
                "Это устройство слежения.",
                "Это новый предмет.",
                "Не знаю."
            ],
            [
                "Устройство новое?",
                "Is the device new?",
                "Да, новое.",
                "Нет, старое.",
                "Не знаю."
            ],
            [
                "Вам нужно устройство?",
                "Do you need the tracking device?",
                "Да, мне нужно устройство.",
                "Нет, спасибо.",
                "Пока не знаю."
            ],
            [
                "Вам нравится устройство?",
                "Do you like the tracking device?",
                "Да, мне нравится устройство.",
                "Да, очень!",
                "Не очень."
            ]
        ]
    },
    {
        "caller": "mechanic",
        "title": "special watch",
        "rows": [
            [
                "Это специальные часы. Что это?",
                "This is a special watch. What is this?",
                "Это специальные часы.",
                "Это новый предмет.",
                "Не знаю."
            ],
            [
                "Часы красивые?",
                "Is the watch attractive?",
                "Да, красивые.",
                "Очень красивые.",
                "Не знаю."
            ],
            [
                "Вам нужны часы?",
                "Do you need the special watch?",
                "Да, мне нужны часы.",
                "Нет, спасибо.",
                "Пока не знаю."
            ],
            [
                "Вам нравятся часы?",
                "Do you like the special watch?",
                "Да, мне нравятся часы.",
                "Да, очень!",
                "Не очень."
            ]
        ]
    }
];
    const devicePaths = [
    "../../Images/greetings-introductions/device-spy-briefcase.png",
    "../../Images/greetings-introductions/device-spy-camera.png",
    "../../Images/greetings-introductions/device-spy-electric-key.png",
    "../../Images/greetings-introductions/device-spy-glasses.png",
    "../../Images/greetings-introductions/device-spy-pen.png",
    "../../Images/greetings-introductions/device-spy-phone.png",
    "../../Images/greetings-introductions/device-spy-pocket-scanner.png",
    "../../Images/greetings-introductions/device-spy-robot.png",
    "../../Images/greetings-introductions/device-spy-tracking-tool.png",
    "../../Images/greetings-introductions/device-spy-watch.png"
];
    const room = document.getElementById("explore-people");
    const el = id => document.getElementById("mw-" + id);
    const portraits = Object.fromEntries([...document.querySelectorAll("[data-hq-portrait]")].map(img => [img.dataset.hqPortrait, img.getAttribute("src")]));
    const names = {director:"Director",wolf:"Agent Wolf",raven:"Agent Raven",falcon:"Agent Falcon",ivy:"Agent Ivy",hawk:"Agent Hawk",orion:"Agent Orion",mechanic:"Mechanic",scorpion:"Agent Scorpion",nightshade:"Agent Nightshade"};
    const russianNames = {director:"директор",wolf:"агент Волк",raven:"агент Ворон",falcon:"агент Сокол",ivy:"агент Плющ",hawk:"агент Ястреб",orion:"агент Орион",mechanic:"механик",scorpion:"агент Скорпион",nightshade:"агент Белладонна"};
    let current = 0, step = 0, answers = [], active = false, visited = new Set([0]);
    let audio, tones = [], timer, generation = 0, units = [], unit = 0;
    const opening = ["Здравствуйте, {name}! Это механик. Вы меня слышите?", "Hello, {name}! This is the Mechanic. Can you hear me?", "Да, слышу.", "Здравствуйте!", "Повторите, пожалуйста."];
    const closing = ["Спасибо за разговор. До свидания!", "Thank you for the conversation. Goodbye!", "До свидания!", "До встречи!", "Всего хорошего!"];
    const rows = () => [opening, ...cases[current].rows, closing];
    const name = () => document.getElementById("hq-name").value.trim() || "Миша";
    const fill = text => text.replaceAll("{name}", name());
    function stop() {
        generation++;
        clearTimeout(timer);
        tones.forEach(t => { try { t.stop(); } catch {} });
        tones = [];
        window.speechSynthesis?.cancel();
    }
    // Safe House voice casting: select by character, not conversation role.
    function speak(text, agent = false, done = null, rate = 0.86) {
        if (!window.speechSynthesis) {
            done?.();
            return;
        }
        const character = agent ? document.getElementById("hq-agent").value : cases[current].caller;
        const female = ["raven", "nightshade", "ivy"].includes(character);
        const director = character === "director";
        const voices = speechSynthesis.getVoices().filter(voice => /^ru(?:-|_|$)/i.test(voice.lang));
        const femalePattern = /irina|svetlana|tatiana|tatyana|anna|maria|milena|alena|alyona|dariya|daria|female|женск|ирина|светлана|татьяна|анна|мария|милена|алёна|дарья/i;
        const malePattern = /pavel|dmitry|dmitri|maxim|maksim|yuri|yury|alexander|aleksandr|male|мужск|павел|дмитрий|максим|юрий|александр/i;
        const women = voices.filter(voice => femalePattern.test(voice.name));
        const men = voices.filter(voice => !femalePattern.test(voice.name) && malePattern.test(voice.name));
        const unknown = voices.filter(voice => !women.includes(voice) && !men.includes(voice));
        const voice = female
            ? women[0] || unknown[0] || voices[0]
            : director
                ? men[0] || unknown[0] || voices[0]
                : men[1] || men[0] || unknown[0] || voices[0];
        const token = ++generation;
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "ru-RU";
        utterance.rate = director ? rate * 0.91 : rate;
        utterance.pitch = ({ director: 0.72, wolf: 0.96, falcon: 0.88, orion: 0.94, hawk: 0.79, ivy: 1.10, mechanic: 1.02, scorpion: 0.91, raven: 1.06, nightshade: 0.98 })[character] || 1;
        if (voice) {
            utterance.voice = voice;
        }
        utterance.onend = utterance.onerror = () => {
            if (token === generation) {
                done?.();
            }
        };
        speechSynthesis.speak(utterance);
    }
    function ring() {
        stop();
        try {
            audio ||= new (window.AudioContext || window.webkitAudioContext)();
            audio.resume();
            for (const offset of [0, 1.2, 2.4, 3.6]) {
                for (const hz of [440, 480]) {
                    const osc = audio.createOscillator(), gain = audio.createGain();
                    osc.frequency.value = hz;
                    gain.gain.value = 0.045;
                    osc.connect(gain).connect(audio.destination);
                    osc.start(audio.currentTime + offset);
                    osc.stop(audio.currentTime + offset + 0.65);
                    tones.push(osc);
                }
            }
        } catch {}
    }
    function render() {
        room.querySelectorAll(".mw-exchange").forEach(card => {
            const k = Number(card.dataset.mwStep);
            card.hidden = !active || Number(card.dataset.mwCase) !== current || k > step;
            const answer = card.querySelector(".mw-answer");
            answer.hidden = !answers[k];
            answer.textContent = answers[k] ? `${name()}: ${answers[k]}` : "";
            card.querySelector(".mw-phrase").dataset.speaker = "Mechanic";
            if (k === 0) card.querySelector(".mw-phrase").textContent = fill(opening[0]);
        });
        room.querySelectorAll("[data-mw-vocab]").forEach(b => {
            const [i,k] = b.dataset.mwVocab.split("-").map(Number);
            b.hidden = !active || i !== current || k > step;
            if (k === 0) b.textContent = fill(opening[0]);
        });
        const select = el("response");
        select.value = "";
        rows()[step].slice(2).forEach((text,i) => select.options[i+1].textContent = fill(text));
        select.disabled = !active || !!answers[step];
        el("send").disabled = true;
        el("prev").disabled = !active || step === 0;
        el("next").disabled = !active || !answers[step] || step === 5;
        el("replay").disabled = !active;
        el("hint").disabled = !active;
        el("log").scrollTop = el("log").scrollHeight;
    }
    function eligibleCalls() {
        const agent = document.getElementById("hq-agent").value;
        return cases.map((scenario, index) => index);
    }
    function prepare() {
        if (!eligibleCalls().includes(current)) {
            const eligible = eligibleCalls();
            current = eligible.find(index => !visited.has(index)) ?? eligible[0];
            visited.add(current);
        }
        active = false; step = 0; answers = [];
        el("caller").hidden = true;
        el("device").hidden = true;
        el("gadget-caption").hidden = true;
        el("phone").hidden = true;
        el("teaching-dialog").close();
        el("hint-text").textContent = "Answer the telephone to begin.";
        el("pron").hidden = true;
        el("status").textContent = "Waiting for an incoming call…";
        const agent = document.getElementById("hq-agent").value;
        document.getElementById("sh-agent").hidden = !portraits[agent];
        if (portraits[agent]) document.getElementById("sh-agent").src = portraits[agent];
        render();
        stop();
        // Unlock audio during the entry or reset click, before the delay.
        try {
            audio ||= new (window.AudioContext || window.webkitAudioContext)();
            audio.resume();
        } catch {}
        timer = setTimeout(() => {
            el("phone").hidden = false;
            el("status").textContent = "Incoming call — pick up the telephone.";
            ring();
        }, 5000);
    }
    function question() {
        el("status").textContent = `Exchange ${step+1} of 6 — choose your response.`;
        el("hint-text").textContent = "Click Russian vocabulary for Grammar Candy and pronunciation, or request a hint.";
        render();
        speak(fill(rows()[step][0]));
    }
    el("phone").addEventListener("click", () => {
        stop(); active = true; el("phone").hidden = true;
        el("caller").src = portraits[cases[current].caller];
        el("caller").hidden = false;
        el("device").src = devicePaths[current];
        el("device").alt = cases[current].title;
        el("device").hidden = false;
        el("gadget-caption").hidden = false;
        question();
    });
    el("response").addEventListener("change", () => el("send").disabled = el("response").value === "");
    el("send").addEventListener("click", () => {
        if (el("response").value === "") return;
        const choice = Number(el("response").value);
        answers[step] = fill(rows()[step][choice+2]);
        render(); el("next").disabled = true;
        speak(answers[step], true, () => {
            el("status").textContent = step === 5 ? "Conversation complete! Reset for a new device." : "Response sent. Continue to the next exchange.";
            el("next").disabled = step === 5;
        });
    });
    el("next").addEventListener("click", () => { if (step < 5 && answers[step]) { step++; question(); } });
    el("prev").addEventListener("click", () => { if (step > 0) { step--; question(); } });
    el("replay").addEventListener("click", () => speak(fill(rows()[step][0])));
    el("reset").addEventListener("click", () => {
        const eligible = eligibleCalls();
        let unseen = eligible.filter(i => !visited.has(i));
        if (!unseen.length) {
            visited.clear();
            unseen = eligible.filter(i => i !== current);
        }
        const different = unseen.filter(i => i !== current);
        const pool = different.length ? different : unseen;
        current = pool[Math.floor(Math.random() * pool.length)];
        visited.add(current);
        prepare();
    });
    // Full reset restores the first Director call without changing Headquarters identity.
    el("reset-entire").addEventListener("click", () => {
        if (!window.confirm("Reset the entire Mechanic activity? Your Headquarters identity will remain unchanged.")) {
            return;
        }
        current = 0;
        visited = new Set([0]);
        units = [];
        unit = 0;
        prepare();
    });
    const phoneTeaching = {
    "Здравствуйте, {name}! Это механик. Вы меня слышите?": [
        [
            "слы́",
            "ши",
            "те"
        ],
        "Вы слышите is the polite form of слышать (to hear). Меня is the object form of я: you hear me."
    ],
    "Спасибо за разговор. До свидания!": [
        [
            "раз",
            "го",
            "во́р"
        ],
        "Спасибо за + accusative expresses thanks for something. До свидания is a polite farewell."
    ],
    "Это секретный портфель. Что это?": [
        [
            "порт",
            "фе́ль"
        ],
        "Это identifies an object. Секретный портфель is masculine; adjective endings agree with the noun. Typical ending: ый or ий. Compare новый ключ, новая камера, новое устройство, новые часы."
    ],
    "Портфель большой?": [
        [
            "боль",
            "шо́й"
        ],
        "Портфель большой? uses a descriptive predicate. The adjective agrees with the masculine noun портфель; Russian omits “is/are” in the present tense."
    ],
    "Вам нужен портфель?": [
        [
            "ну́",
            "жен"
        ],
        "Вам means “to you”; мне means “to me.” Нужен agrees with портфель (masculine), not the person who needs it. Compare нужен ключ / нужна камера / нужно устройство / нужны часы."
    ],
    "Вам нравится портфель?": [
        [
            "нра́",
            "вит",
            "ся"
        ],
        "Вам / мне are dative forms. Нравится agrees with the thing liked: портфель. Singular things use нравится; plural things use нравятся."
    ],
    "Это шпионская камера. Что это?": [
        [
            "ка́",
            "ме",
            "ра"
        ],
        "Это identifies an object. Шпионская камера is feminine; adjective endings agree with the noun. Typical ending: ая. Compare новый ключ, новая камера, новое устройство, новые часы."
    ],
    "Камера новая?": [
        [
            "но́",
            "ва",
            "я"
        ],
        "Камера новая? uses a descriptive predicate. The adjective agrees with the feminine noun камера; Russian omits “is/are” in the present tense."
    ],
    "Вам нужна камера?": [
        [
            "нуж",
            "на́"
        ],
        "Вам means “to you”; мне means “to me.” Нужна agrees with камера (feminine), not the person who needs it. Compare нужен ключ / нужна камера / нужно устройство / нужны часы."
    ],
    "Вам нравится камера?": [
        [
            "нра́",
            "вит",
            "ся"
        ],
        "Вам / мне are dative forms. Нравится agrees with the thing liked: камера. Singular things use нравится; plural things use нравятся."
    ],
    "Это электронный ключ. Что это?": [
        [
            "э",
            "лек",
            "тро́н",
            "ный"
        ],
        "Это identifies an object. Электронный ключ is masculine; adjective endings agree with the noun. Typical ending: ый or ий. Compare новый ключ, новая камера, новое устройство, новые часы."
    ],
    "Ключ электронный?": [
        [
            "э",
            "лек",
            "тро́н",
            "ный"
        ],
        "Ключ электронный? uses a descriptive predicate. The adjective agrees with the masculine noun ключ; Russian omits “is/are” in the present tense."
    ],
    "Вам нужен ключ?": [
        [
            "ну́",
            "жен"
        ],
        "Вам means “to you”; мне means “to me.” Нужен agrees with ключ (masculine), not the person who needs it. Compare нужен ключ / нужна камера / нужно устройство / нужны часы."
    ],
    "Вам нравится ключ?": [
        [
            "нра́",
            "вит",
            "ся"
        ],
        "Вам / мне are dative forms. Нравится agrees with the thing liked: ключ. Singular things use нравится; plural things use нравятся."
    ],
    "Это шпионские очки. Что это?": [
        [
            "оч",
            "ки́"
        ],
        "Это identifies an object. Шпионские очки is plural; adjective endings agree with the noun. Typical ending: ые or ие. Compare новый ключ, новая камера, новое устройство, новые часы."
    ],
    "Очки удобные?": [
        [
            "у",
            "до́б",
            "ны",
            "е"
        ],
        "Очки удобные? uses a descriptive predicate. The adjective agrees with the plural noun очки; Russian omits “is/are” in the present tense."
    ],
    "Вам нужны очки?": [
        [
            "нуж",
            "ны́"
        ],
        "Вам means “to you”; мне means “to me.” Нужны agrees with очки (plural), not the person who needs it. Compare нужен ключ / нужна камера / нужно устройство / нужны часы."
    ],
    "Вам нравятся очки?": [
        [
            "нра́",
            "вят",
            "ся"
        ],
        "Вам / мне are dative forms. Нравятся agrees with the thing liked: очки. Singular things use нравится; plural things use нравятся."
    ],
    "Это шпионская ручка. Что это?": [
        [
            "ру́ч",
            "ка"
        ],
        "Это identifies an object. Шпионская ручка is feminine; adjective endings agree with the noun. Typical ending: ая. Compare новый ключ, новая камера, новое устройство, новые часы."
    ],
    "Ручка чёрная?": [
        [
            "чёр",
            "на",
            "я"
        ],
        "Ручка чёрная? uses a descriptive predicate. The adjective agrees with the feminine noun ручка; Russian omits “is/are” in the present tense."
    ],
    "Вам нужна ручка?": [
        [
            "нуж",
            "на́"
        ],
        "Вам means “to you”; мне means “to me.” Нужна agrees with ручка (feminine), not the person who needs it. Compare нужен ключ / нужна камера / нужно устройство / нужны часы."
    ],
    "Вам нравится ручка?": [
        [
            "нра́",
            "вит",
            "ся"
        ],
        "Вам / мне are dative forms. Нравится agrees with the thing liked: ручка. Singular things use нравится; plural things use нравятся."
    ],
    "Это секретный телефон. Что это?": [
        [
            "те",
            "ле",
            "фо́н"
        ],
        "Это identifies an object. Секретный телефон is masculine; adjective endings agree with the noun. Typical ending: ый or ий. Compare новый ключ, новая камера, новое устройство, новые часы."
    ],
    "Телефон работает?": [
        [
            "ра",
            "бо́",
            "та",
            "ет"
        ],
        "Телефон работает? uses a descriptive predicate. Работает is the он/она form of работать."
    ],
    "Вам нужен телефон?": [
        [
            "ну́",
            "жен"
        ],
        "Вам means “to you”; мне means “to me.” Нужен agrees with телефон (masculine), not the person who needs it. Compare нужен ключ / нужна камера / нужно устройство / нужны часы."
    ],
    "Вам нравится телефон?": [
        [
            "нра́",
            "вит",
            "ся"
        ],
        "Вам / мне are dative forms. Нравится agrees with the thing liked: телефон. Singular things use нравится; plural things use нравятся."
    ],
    "Это карманный сканер. Что это?": [
        [
            "ска́",
            "нер"
        ],
        "Это identifies an object. Карманный сканер is masculine; adjective endings agree with the noun. Typical ending: ый or ий. Compare новый ключ, новая камера, новое устройство, новые часы."
    ],
    "Сканер маленький?": [
        [
            "ма́",
            "лень",
            "кий"
        ],
        "Сканер маленький? uses a descriptive predicate. The adjective agrees with the masculine noun сканер; Russian omits “is/are” in the present tense."
    ],
    "Вам нужен сканер?": [
        [
            "ну́",
            "жен"
        ],
        "Вам means “to you”; мне means “to me.” Нужен agrees with сканер (masculine), not the person who needs it. Compare нужен ключ / нужна камера / нужно устройство / нужны часы."
    ],
    "Вам нравится сканер?": [
        [
            "нра́",
            "вит",
            "ся"
        ],
        "Вам / мне are dative forms. Нравится agrees with the thing liked: сканер. Singular things use нравится; plural things use нравятся."
    ],
    "Это миниатюрный робот. Что это?": [
        [
            "ми",
            "ни",
            "а",
            "тю́р",
            "ный"
        ],
        "Это identifies an object. Миниатюрный робот is masculine; adjective endings agree with the noun. Typical ending: ый or ий. Compare новый ключ, новая камера, новое устройство, новые часы."
    ],
    "Робот интересный?": [
        [
            "ин",
            "те",
            "ре́с",
            "ный"
        ],
        "Робот интересный? uses a descriptive predicate. The adjective agrees with the masculine noun робот; Russian omits “is/are” in the present tense."
    ],
    "Вам нужен робот?": [
        [
            "ну́",
            "жен"
        ],
        "Вам means “to you”; мне means “to me.” Нужен agrees with робот (masculine), not the person who needs it. Compare нужен ключ / нужна камера / нужно устройство / нужны часы."
    ],
    "Вам нравится робот?": [
        [
            "нра́",
            "вит",
            "ся"
        ],
        "Вам / мне are dative forms. Нравится agrees with the thing liked: робот. Singular things use нравится; plural things use нравятся."
    ],
    "Это устройство слежения. Что это?": [
        [
            "у",
            "стро́й",
            "ство"
        ],
        "Это identifies an object. Устройство слежения is neuter; adjective endings agree with the noun. Typical ending: ое. Compare новый ключ, новая камера, новое устройство, новые часы."
    ],
    "Устройство новое?": [
        [
            "но́",
            "во",
            "е"
        ],
        "Устройство новое? uses a descriptive predicate. The adjective agrees with the neuter noun устройство; Russian omits “is/are” in the present tense."
    ],
    "Вам нужно устройство?": [
        [
            "ну́ж",
            "но"
        ],
        "Вам means “to you”; мне means “to me.” Нужно agrees with устройство (neuter), not the person who needs it. Compare нужен ключ / нужна камера / нужно устройство / нужны часы."
    ],
    "Вам нравится устройство?": [
        [
            "нра́",
            "вит",
            "ся"
        ],
        "Вам / мне are dative forms. Нравится agrees with the thing liked: устройство. Singular things use нравится; plural things use нравятся."
    ],
    "Это специальные часы. Что это?": [
        [
            "ча",
            "сы́"
        ],
        "Это identifies an object. Специальные часы is plural; adjective endings agree with the noun. Typical ending: ые or ие. Compare новый ключ, новая камера, новое устройство, новые часы."
    ],
    "Часы красивые?": [
        [
            "кра",
            "си́",
            "вы",
            "е"
        ],
        "Часы красивые? uses a descriptive predicate. The adjective agrees with the plural noun часы; Russian omits “is/are” in the present tense."
    ],
    "Вам нужны часы?": [
        [
            "нуж",
            "ны́"
        ],
        "Вам means “to you”; мне means “to me.” Нужны agrees with часы (plural), not the person who needs it. Compare нужен ключ / нужна камера / нужно устройство / нужны часы."
    ],
    "Вам нравятся часы?": [
        [
            "нра́",
            "вят",
            "ся"
        ],
        "Вам / мне are dative forms. Нравятся agrees with the thing liked: часы. Singular things use нравится; plural things use нравятся."
    ]
};
    let phoneBuild = false;
    let phoneReps = 0;
    function support(k) {
        const row = rows()[k];
        const entry = phoneTeaching[row[0]];
        el("help").replaceChildren();
        const translation = document.createElement("p");
        translation.textContent = fill(row[0]) + " — " + fill(row[1]);
        const explanation = document.createElement("p");
        explanation.textContent = entry[1];
        el("help").append(translation, explanation);
        units = entry[0];
        unit = 0;
        phoneBuild = false;
        phoneReps = 0;
        el("pron").hidden = false;
        showUnit();
        if (!el("teaching-dialog").open) el("teaching-dialog").showModal();
    }
    el("gadget-caption").addEventListener("click", () => {
        el("help").replaceChildren();
        const translation = document.createElement("p");
        translation.textContent = "Посмотрите, что я для вас сделал! — Look what I built for you!";
        const explanation = document.createElement("p");
        explanation.textContent = "Посмотрите is a polite command (look). Для requires the genitive: для вас means for you. Сделал is the masculine past tense of сделать, used because the Mechanic is speaking about himself. A female speaker would say сделала.";
        el("help").append(translation, explanation);
        units = ["по", "смо", "три́", "те"];
        unit = 0;
        phoneBuild = false;
        phoneReps = 0;
        el("pron").hidden = false;
        showUnit();
        el("teaching-dialog").showModal();
        speak("Посмотрите, что я для вас сделал!");
    });
    function showUnit() {
        const index = units.length - 1 - unit;
        el("word").replaceChildren();
        units.forEach((part, i) => {
            const span = document.createElement("span");
            span.textContent = part;
            span.className = (phoneBuild ? i >= index : i === index) ? "ct-sound-active" : "";
            el("word").append(span);
        });
        el("unit").textContent = phoneBuild ? units.slice(index).join("") : units[index];
        el("mode").setAttribute("aria-pressed", String(!phoneBuild));
        el("build-mode").setAttribute("aria-pressed", String(phoneBuild));
        el("prev-sound").disabled = unit === 0;
        el("next-sound").disabled = unit === units.length - 1;
        el("reps").textContent = "● ".repeat(phoneReps) + "○ ".repeat(5 - phoneReps);
    }
    function phoneStep(build, step) {
        phoneBuild = build;
        unit = Math.max(0, Math.min(units.length - 1, step));
        phoneReps = 0;
        showUnit();
    }
    el("mode").addEventListener("click", () => phoneStep(false, 0));
    el("build-mode").addEventListener("click", () => phoneStep(true, 0));
    el("prev-sound").addEventListener("click", () => phoneStep(phoneBuild, unit - 1));
    el("next-sound").addEventListener("click", () => phoneStep(phoneBuild, unit + 1));
    el("said").addEventListener("click", () => {
        phoneReps = Math.min(5, phoneReps + 1);
        showUnit();
    });
    el("practice-reset").addEventListener("click", () => phoneStep(false, 0));
    room.querySelectorAll("[data-mw-rate]").forEach(button => {
        button.addEventListener("click", () => speak(el("unit").textContent.replace(/\u0301/g, ""), false, null, Number(button.dataset.mwRate)));
    });
    el("hint").addEventListener("click", () => {
        el("hint-text").textContent = fill(rows()[step][1]);
    });
    el("close").addEventListener("click", () => el("teaching-dialog").close());
    room.querySelectorAll(".mw-phrase").forEach(b => b.addEventListener("click", () => support(Number(b.closest(".mw-exchange").dataset.mwStep))));
    room.querySelectorAll("[data-mw-vocab]").forEach(b => b.addEventListener("click", () => support(Number(b.dataset.mwVocab.split("-")[1]))));

    function leaveWorkshop() {
        el("teaching-dialog").close();
        stop();
        room.classList.remove("mw-active");
        ["phone", "caller", "device", "phone-support", "vocab", "reset-entire"].forEach(id => el(id).hidden = true);
    }
    room.querySelectorAll("[data-spy-tab]").forEach(button => button.addEventListener("click", () => {
        leaveWorkshop();
        if (button.dataset.spyTab !== "2") return;
        room.classList.add("mw-active");
        document.getElementById("sh-phone-support").hidden = true;
        document.getElementById("sh-vocab").hidden = true;
        document.getElementById("sh-reset-entire").hidden = true;
        el("phone-support").hidden = false;
        el("vocab").hidden = false;
        el("reset-entire").hidden = false;
        prepare();
    }));
    document.getElementById("sh-return").addEventListener("click", leaveWorkshop);
    room.querySelector(".explore-return-hallway").addEventListener("click", leaveWorkshop);
})();

// Door III — Secret Lair discovery navigation.
(() => {
    const room = document.getElementById("explore-conversation");
    if (!room) {
        return;
    }
    const hotspots = [...room.querySelectorAll("[data-lair-discovery]")];
    const clues = [...room.querySelectorAll("[data-lair-clue]")];
    const panels = [...room.querySelectorAll("[data-lair-panel]")];
    const welcome = room.querySelector(".lair-welcome");
    const navigation = room.querySelector(".spy-landing__navigation");
    let activeHotspot = null;

    function returnToLair() {
        panels.forEach((panel) => {
            panel.hidden = true;
        });
        hotspots.forEach((hotspot) => {
            hotspot.hidden = false;
        });
        clues.forEach((clue) => {
            clue.hidden = !room.classList.contains("is-authorized");
        });
        welcome.hidden = false;
        navigation.hidden = false;
        activeHotspot?.focus();
        activeHotspot = null;
    }

    hotspots.forEach((hotspot) => {
        hotspot.addEventListener("click", () => {
            if (hotspot.getAttribute("aria-disabled") === "true") {
                return;
            }
            const panel = panels.find((item) => item.dataset.lairPanel === hotspot.dataset.lairDiscovery);
            if (!panel) {
                return;
            }
            activeHotspot = hotspot;
            hotspots.forEach((item) => {
                item.hidden = true;
            });
            clues.forEach((clue) => {
                clue.hidden = true;
            });
            welcome.hidden = true;
            navigation.hidden = true;
            panel.hidden = false;
            panel.querySelector(".lair-return").focus();
        });
    });

    panels.forEach((panel) => {
        panel.querySelector(".lair-return").addEventListener("click", returnToLair);
    });
    room.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && activeHotspot) {
            returnToLair();
        }
    });
})();

// Door IV — Shadow Network discovery navigation.
(() => {
    const room = document.getElementById("explore-russian");
    if (!room) {
        return;
    }
    const landing = room.querySelector(".shadow-landing");
    const tabs = [...room.querySelectorAll("[data-shadow-tab]")];
    const panels = [...room.querySelectorAll("[data-shadow-content]")];
    let activeTab = null;

    function returnToShadowNetwork() {
        panels.forEach((panel) => {
            panel.hidden = true;
        });
        landing.hidden = false;
        if (activeTab) {
            activeTab.setAttribute("aria-expanded", "false");
            activeTab.focus();
            activeTab = null;
        }
    }

    tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            const panel = panels.find((item) => item.dataset.shadowContent === tab.dataset.shadowTab);
            if (!panel) {
                return;
            }
            activeTab = tab;
            tab.setAttribute("aria-expanded", "true");
            landing.hidden = true;
            panel.hidden = false;
            panel.querySelector(".shadow-return").focus();
        });
    });
    panels.forEach((panel) => {
        panel.querySelector(".shadow-return").addEventListener("click", returnToShadowNetwork);
    });
    room.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && activeTab) {
            returnToShadowNetwork();
        }
    });
})();

// Compass Rose — verb discovery data and behavior.
(()=> {
    const verbs = [
    [
        "де́лать",
        "To do / make",
        "First",
        [
            "де́ла|ю",
            "де́ла|ешь",
            "де́ла|ет",
            "де́ла|ем",
            "де́ла|ете",
            "де́ла|ют"
        ],
        "The present stem дела- stays stable. The endings -ешь, -ет, -ем, -ете, -ют identify the first pattern.",
        "де́|лать",
        [
            [
                "Что ты де́лаешь?",
                "What are you doing?"
            ],
            [
                "Я де́лаю чай.",
                "I am making tea."
            ],
            [
                "Мы де́лаем э́то.",
                "We are doing this."
            ]
        ]
    ],
    [
        "понима́ть",
        "To understand",
        "First",
        [
            "понима́|ю",
            "понима́|ешь",
            "понима́|ет",
            "понима́|ем",
            "понима́|ете",
            "понима́|ют"
        ],
        "Like делать, the stem понима- stays stable. Compare ты понимаешь and ты делаешь: both use -ешь.",
        "по|ни|ма́ть",
        [
            [
                "Я понима́ю.",
                "I understand."
            ],
            [
                "Вы понима́ете меня́?",
                "Do you understand me?"
            ],
            [
                "Они́ понима́ют.",
                "They understand."
            ]
        ]
    ],
    [
        "жить",
        "To live",
        "First",
        [
            "жив|у́",
            "жив|ёшь",
            "жив|ёт",
            "жив|ём",
            "жив|ёте",
            "жив|у́т"
        ],
        "The present stem is жив-, not жи-. Stressed ё appears in the middle four forms. These are first-conjugation endings.",
        "жить",
        [
            [
                "Я живу́ здесь.",
                "I live here."
            ],
            [
                "Мы живём там.",
                "We live there."
            ],
            [
                "Где вы живёте?",
                "Where do you live?"
            ]
        ]
    ],
    [
        "пить",
        "To drink",
        "First",
        [
            "пь|ю",
            "пь|ёшь",
            "пь|ёт",
            "пь|ём",
            "пь|ёте",
            "пь|ют"
        ],
        "The present stem пь- differs from the infinitive пи-. The soft sign remains before the endings. Compare пьёшь with живёшь.",
        "пить",
        [
            [
                "Я пью сок.",
                "I am drinking juice."
            ],
            [
                "Что вы пьёте?",
                "What are you drinking?"
            ],
            [
                "Мы пьём чай.",
                "We are drinking tea."
            ]
        ]
    ],
    [
        "говори́ть",
        "To speak",
        "Second",
        [
            "говор|ю́",
            "говор|и́шь",
            "говор|и́т",
            "говор|и́м",
            "говор|и́те",
            "говор|я́т"
        ],
        "The endings -ишь, -ит, -им, -ите, -ят distinguish the second pattern. Compare говоришь with делаешь.",
        "го|во|ри́ть",
        [
            [
                "Я говорю́ по-ру́сски.",
                "I speak Russian."
            ],
            [
                "Вы говори́те по-ру́сски?",
                "Do you speak Russian?"
            ],
            [
                "Мы говори́м по-англи́йски.",
                "We speak English."
            ]
        ]
    ],
    [
        "люби́ть",
        "To love",
        "Second",
        [
            "любл|ю́",
            "лю́б|ишь",
            "лю́б|ит",
            "лю́б|им",
            "лю́б|ите",
            "лю́б|ят"
        ],
        "The first-person stem adds л: люблю. Other forms use люб-. Stress moves to the first syllable outside я. The endings follow the second pattern.",
        "лю|би́ть",
        [
            [
                "Я люблю́ есть.",
                "I love to eat."
            ],
            [
                "Мы лю́бим пить сок.",
                "We love to drink juice."
            ],
            [
                "Она́ лю́бит ру́сский язы́к.",
                "She loves the Russian language."
            ]
        ]
    ],
    [
        "хоте́ть",
        "To want",
        "Mixed",
        [
            "хоч|у́",
            "хо́ч|ешь",
            "хо́ч|ет",
            "хот|и́м",
            "хот|и́те",
            "хот|я́т"
        ],
        "Singular forms use first-conjugation endings; plural forms use second-conjugation endings. Notice хоч- versus хот-. After хотеть, a second verb normally stays in the infinitive.",
        "хо|те́ть",
        [
            [
                "Я хочу́ есть.",
                "I want to eat."
            ],
            [
                "Мы хоти́м пить.",
                "We want to drink."
            ],
            [
                "Вы хоти́те жить здесь?",
                "Do you want to live here?"
            ]
        ]
    ],
    [
        "есть",
        "To eat",
        "Irregular",
        [
            "|ем",
            "|ешь",
            "|ест",
            "|еди́м",
            "|еди́те",
            "|едя́т"
        ],
        "These forms do not follow one regular pattern. Learn the singular forms ем, ешь, ест and the plural forms едим, едите, едят. Do not confuse this verb with есть meaning there is.",
        "есть",
        [
            [
                "Я ем пи́ццу.",
                "I am eating pizza."
            ],
            [
                "Мы еди́м.",
                "We are eating."
            ],
            [
                "Что вы еди́те?",
                "What are you eating?"
            ]
        ]
    ],
    [
        "быть",
        "To be",
        "Special / irregular",
        [
            "—",
            "—",
            "—",
            "—",
            "—",
            "—"
        ],
        "Russian usually omits the present-tense linking verb: Я агент means I am an agent. Есть is used in existential and possession constructions; it is not a regular six-person present-tense grid.",
        "быть",
        [
            [
                "Я аге́нт.",
                "I am an agent."
            ],
            [
                "Мы здесь.",
                "We are here."
            ],
            [
                "У меня́ есть друг.",
                "I have a friend."
            ]
        ]
    ]
];
    const room = document.querySelector('.compass-room');
    const cards = [...room.querySelectorAll('[data-compass-card]')];
    const q = (selector) => room.querySelector(selector);
    const key = 'gi-compass-verb-discovery-v1';
    function fresh() {
        const order = verbs.map((_, i) => i);
        for (let i = order.length - 1; i > 0; i--) {
            const n = Math.floor(Math.random() * (i + 1));
            [order[i], order[n]] = [order[n], order[i]];
        }
        return {order, seen: [], active: -1};
    }
    let state = fresh();
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (saved && saved.order.length === 9 && new Set(saved.order).size === 9) {
            state = saved;
        }
    } catch (error) {
        // Storage may be unavailable.
    }
    let tab = 0;
    let phase = 0;
    let step = 0;
    const current = () => verbs[state.order[state.active]];
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(state));
        } catch (error) {
            // Keep session progress even without storage.
        }
    }
    function face(el, verb) {
        el.querySelector('strong').textContent = verb[0];
        el.querySelector('small').textContent = verb[1];
    }
    let activeUtterance = null;
    function audio(text, rate = .86) {
        if (!text || text === '—') {
            return;
        }
        const status = q('[data-compass-audio-status]');
        if (!window.speechSynthesis) {
            status.textContent = 'Russian audio is unavailable in this browser.';
            return;
        }
        const engine = window.speechSynthesis;
        if (engine.speaking || engine.pending) {
            engine.cancel();
        }
        if (engine.paused) {
            engine.resume();
        }
        const utterance = new SpeechSynthesisUtterance(text.replace(/\u0301/g, ''));
        activeUtterance = utterance;
        utterance.lang = 'ru-RU';
        utterance.rate = rate;
        utterance.volume = 1;
        const voice = engine.getVoices().find((item) => /^ru(?:-|_|$)/i.test(item.lang));
        if (voice) {
            utterance.voice = voice;
        }
        status.textContent = 'Starting Russian audio…';
        utterance.onstart = () => {
            if (activeUtterance === utterance) status.textContent = 'Playing Russian audio…';
        };
        utterance.onend = () => {
            if (activeUtterance === utterance) status.textContent = '';
        };
        utterance.onerror = (event) => {
            if (activeUtterance === utterance) {
                status.textContent = 'Audio error: ' + event.error + '. Check your Russian speech voice.';
            }
        };
        try {
            engine.speak(utterance);
        } catch (error) {
            status.textContent = 'Audio could not start: ' + error.message;
        }
    }
    const basics = 'A verb expresses an action or state. An infinitive is the dictionary form (to do, to speak). Conjugation changes a verb to match who performs the action: I speak, she speaks; я говорю, она говорит. Declension changes nouns, pronouns or adjectives according to their role, not verbs.';
    const patterns = 'First and second conjugation are two families of present-tense endings, not two tenses. First: -у/-ю, -ешь/-ёшь, -ет/-ёт, -ем/-ём, -ете/-ёте, -ут/-ют. Second: -у/-ю, -ишь, -ит, -им, -ите, -ат/-ят. Compare делаешь / понимаешь with говоришь / любишь; делаем / понимаем with говорим / любим. Many -ить verbs are second conjugation, but exceptions exist; check actual endings.';
    function pronunciation() {
        const v = current();
        if (!v) return '';
        const parts = v[5].split('|');
        const index = parts.length - 1 - step;
        const target = phase ? parts.slice(index).join('') : parts[index];
        q('[data-compass-word]').innerHTML = parts.map((part, i) => (phase ? i >= index : i === index) ? '<span class="compass-ending">' + part + '</span>' : part).join('');
        room.querySelectorAll('[data-compass-phase]').forEach((button) => {
            button.setAttribute('aria-pressed', String(Number(button.dataset.compassPhase) === phase));
        });
        q('[data-compass-step="-1"]').disabled = step === 0;
        q('[data-compass-step="1"]').disabled = step === parts.length - 1;
        q('[data-compass-progress]').textContent = `Sound ${step + 1} of ${parts.length}`;
        return target;
    }
    const lair = room.closest('#explore-conversation');
    const dialog = q('.readiness-dialog');
    const authorizationKey = 'gi-lair-authorized-v1';
    const challengeKey = 'gi-lair-readiness-v1';
    let authorized = false;
    let challengeIndex = 0;
    try {
        authorized = localStorage.getItem(authorizationKey) === 'true';
        challengeIndex = Math.max(0, Math.min(17, Number(localStorage.getItem(challengeKey)) || 0));
    } catch (error) {
        // Session-only progress if storage is unavailable.
    }
    const pronouns = ['Я', 'Ты', 'Он / Она', 'Мы', 'Вы', 'Они'];
    const questions = verbs.flatMap((verb, i) => [0, 1].map((n) => ({verb, person: (i + n * 3) % 6, variant: n})));
    const answerButtons = [...dialog.querySelectorAll('[data-readiness-answer]')];
    let correctAnswer = '';
    function updateAuthorization() {
        lair.classList.toggle('is-authorized', authorized);
        lair.querySelectorAll('[data-readiness-lock]').forEach((button) => {
            button.setAttribute('aria-disabled', String(!authorized));
            button.disabled = !authorized;
            button.title = authorized ? '' : 'Complete the Compass Rose first';
        });
        lair.querySelectorAll('[data-lair-clue]').forEach((clue) => {
            clue.tabIndex = authorized ? 0 : -1;
            clue.hidden = !authorized || !room.hidden;
        });
        q('[data-readiness-count]').textContent = authorized ? 'Authorized — all Learning Centers unlocked' : `Verb Intelligence Acquired: ${state.seen.length} of 9`;
        q('[data-readiness-open]').hidden = authorized || state.seen.length !== 9;
    }
    function showQuestion() {
        const {verb, person, variant} = questions[challengeIndex];
        const special = verb[0] === 'быть';
        const forms = verb[3].map(form => form.replace('|', ''));
        const options = special ? (variant === 0 ? ['Я агент.', 'Я быть агент.', 'Я есть агент.'] : ['Мы здесь.', 'Мы быть здесь.', 'Мы есть здесь.']) : [forms[person], forms[(person + 1) % 6], forms[(person + 3) % 6]];
        correctAnswer = options[0];
        const offset = challengeIndex % 3;
        answerButtons.forEach((button, i) => {
            button.textContent = options[(i + offset) % 3];
            button.disabled = false;
        });
        q('[data-readiness-position]').textContent = `Challenge ${challengeIndex + 1} of 18`;
        q('[data-readiness-prompt]').textContent = special ? (variant === 0 ? 'Choose the ordinary Russian sentence: I am an agent.' : 'Choose the ordinary Russian sentence: We are here.') : `${pronouns[person]} + ${verb[0]} (${verb[1]}) — select the correct form.`;
        q('[data-readiness-guide]').textContent = special ? verb[4] : pronouns.map((pronoun, i) => `${pronoun} — ${forms[i]}`).join('\n');
        q('[data-readiness-guide]').hidden = true;
        q('[data-readiness-feedback]').textContent = '';
        q('[data-readiness-next]').disabled = true;
        q('[data-readiness-next]').textContent = challengeIndex === 17 ? 'Unlock Learning Centers' : 'Next Challenge';
    }
    q('[data-readiness-open]').addEventListener('click', () => {
        showQuestion();
        dialog.showModal();
    });
    q('[data-readiness-close]').addEventListener('click', () => dialog.close());
    q('[data-readiness-help]').addEventListener('click', () => {
        q('[data-readiness-guide]').hidden = !q('[data-readiness-guide]').hidden;
    });
    answerButtons.forEach(button => button.addEventListener('click', () => {
        if (button.textContent !== correctAnswer) {
            q('[data-readiness-feedback]').textContent = 'Not quite, Agent. Review the guide or try again.';
            return;
        }
        q('[data-readiness-feedback]').textContent = 'Correct!';
        audio(correctAnswer);
        answerButtons.forEach(option => option.disabled = true);
        q('[data-readiness-next]').disabled = false;
    }));
    q('[data-readiness-next]').addEventListener('click', () => {
        if (challengeIndex < 17) {
            challengeIndex++;
            try { localStorage.setItem(challengeKey, String(challengeIndex)); } catch (error) { /* Session progress retained. */ }
            showQuestion();
            return;
        }
        authorized = true;
        try { localStorage.setItem(authorizationKey, 'true'); } catch (error) { /* Session authorization retained. */ }
        updateAuthorization();
        dialog.classList.add('is-complete');
        q('[data-readiness-success]').hidden = false;
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const announcement = new SpeechSynthesisUtterance(q('[data-readiness-success] p').textContent);
            announcement.lang = 'en-US';
            window.speechSynthesis.speak(announcement);
        }
    });
    q('[data-readiness-finish]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('keydown', event => event.stopPropagation());
    function render() {
        updateAuthorization();
        const v = current();
        cards.forEach((card, i) => {
            face(card.querySelector('.compass-face'), verbs[state.order[i]]);
            card.classList.toggle('is-revealed', state.seen.includes(i));
            card.classList.toggle('is-dimmed', state.seen.includes(i) && state.active !== i);
            card.setAttribute('aria-pressed', String(state.active === i));
        });
        q('.compass-preview').hidden = !v;
        q('.compass-reset-card').disabled = !v;
        q('[data-compass-type]').textContent = v ? v[2] + (v[2] === 'First' || v[2] === 'Second' ? ' Conjugation' : '') : 'Choose an Agent';
        q('[data-compass-meaning]').textContent = v ? v[0] + ' — ' + v[1] : '';
        room.querySelectorAll('.compass-form').forEach((row, i) => {
            row.hidden = !v;
            if (v) {
                const parts = v[3][i].split('|');
                row.querySelector('button').innerHTML = parts.length === 2 ? parts[0] + '<span class="compass-ending">' + parts[1] + '</span>' : parts[0];
            }
        });
        if (v) face(q('.compass-preview'), v);
        room.querySelectorAll('[data-compass-tab]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.compassTab) === tab)));
        q('.compass-pron').hidden = !v || tab !== 3;
        q('.compass-examples').hidden = !v || tab !== 2;
        q('.compass-copy').textContent = tab === 0 ? basics + (v ? '\n' + v[0] + ' means ' + v[1].toLowerCase() + '.' : '') : tab === 1 ? patterns + (v ? '\n' + v[6-2] : '') : tab === 2 ? (v ? 'Click a Russian sentence to hear it.' : 'Select an Agent first.') : (v ? 'Listen to the highlighted sound, then connect sounds from right to left.' : 'Select an Agent first.');
        if (v) {
            room.querySelectorAll('[data-compass-example]').forEach((b, i) => {
                b.textContent = v[6][i][0];
                b.nextElementSibling.textContent = v[6][i][1];
            });
            pronunciation();
        }
    }
    cards.forEach((card, i) => card.addEventListener('click', () => {
        state.active = i;
        if (!state.seen.includes(i)) state.seen.push(i);
        step = 0;
        phase = 0;
        save();
        render();
    }));
    room.querySelectorAll('[data-compass-tab]').forEach(b => b.addEventListener('click', () => {
        tab = Number(b.dataset.compassTab);
        render();
    }));
    room.querySelectorAll('[data-compass-form]').forEach(b => b.addEventListener('click', () => audio(b.textContent)));
    room.querySelectorAll('[data-compass-example]').forEach(b => b.addEventListener('click', () => audio(b.textContent)));
    room.querySelectorAll('[data-compass-phase]').forEach(b => b.addEventListener('click', () => {
        phase = Number(b.dataset.compassPhase);
        step = 0;
        audio(pronunciation());
    }));
    room.querySelectorAll('[data-compass-step]').forEach(b => b.addEventListener('click', () => {
        if (!current()) return;
        step = Math.max(0, Math.min(current()[5].split('|').length - 1, step + Number(b.dataset.compassStep)));
        audio(pronunciation());
    }));
    room.querySelectorAll('[data-compass-rate]').forEach(b => b.addEventListener('click', () => audio(pronunciation(), Number(b.dataset.compassRate))));
    q('.compass-reset-card').addEventListener('click', () => {
        if (state.active < 0) {
            return;
        }
        state.seen = state.seen.filter((index) => index !== state.active);
        state.active = -1;
        tab = 0;
        step = 0;
        phase = 0;
        save();
        render();
    });
    q('.compass-reset').addEventListener('click', () => {
        if (!confirm('Reset all nine discoveries and reshuffle the verbs?')) return;
        state = fresh();
        tab = 0;
        step = 0;
        phase = 0;
        save();
        render();
    });
    render();
})();

// The Golden Key — optional, undisclosed Compass Rose discovery.
(() => {
    const room = document.querySelector('.compass-room');
    const dialog = room.querySelector('.golden-key');
    const trigger = room.querySelector('.compass-secret-trigger');
    const q = (selector) => dialog.querySelector(selector);
    let utterance = null;
    function speak(text, lang) {
        const status = q('[data-golden-status]');
        const engine = window.speechSynthesis;
        if (!engine) {
            status.textContent = 'Audio is unavailable in this browser.';
            return;
        }
        if (engine.speaking || engine.pending) engine.cancel();
        if (engine.paused) engine.resume();
        const next = new SpeechSynthesisUtterance(text.replace(/\u0301/g, ''));
        utterance = next;
        next.lang = lang;
        next.rate = .86;
        const voice = engine.getVoices().find(v => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
        if (voice) next.voice = voice;
        status.textContent = 'Starting audio…';
        next.onstart = () => { if (utterance === next) status.textContent = ''; };
        next.onend = () => { if (utterance === next) status.textContent = ''; };
        next.onerror = e => { if (utterance === next) status.textContent = 'Audio error: ' + e.error; };
        engine.speak(next);
    }
    function director() {
        speak('Congratulations, Agent! ' + q('[data-golden-message]').textContent, 'en-US');
    }
    const persons = ['Я', 'Ты', 'Она', 'Мы', 'Вы', 'Они'];
    const english = ['I', 'You', 'She', 'We', 'You', 'They'];
    const forms = {
        want: ['хочу́', 'хо́чешь', 'хо́чет', 'хоти́м', 'хоти́те', 'хотя́т'],
        love: ['люблю́', 'лю́бишь', 'лю́бит', 'лю́бим', 'лю́бите', 'лю́бят']
    };
    const actions = ['есть', 'пить', 'жить', 'говори́ть', 'понима́ть', 'де́лать'];
    const meanings = ['eat', 'drink', 'live', 'speak', 'understand', 'do things'];
    function update() {
        const i = Number(q('[data-golden-person]').value);
        const first = q('[data-golden-first]').value;
        const second = Number(q('[data-golden-second]').value);
        const result = q('[data-golden-result]');
        result.textContent = persons[i] + ' ' + forms[first][i] + ' ' + actions[second] + '.';
        q('[data-golden-chart-title]').textContent = first === 'want' ? 'хоте́ть — To want' : 'люби́ть — To love';
        dialog.querySelectorAll('[data-golden-form]').forEach(button => {
            const index = Number(button.dataset.goldenForm);
            button.textContent = forms[first][index];
            const row = button.closest('tr');
            row.classList.toggle('golden-key-current', index === i);
            if (index === i) {
                row.setAttribute('aria-current', 'true');
            } else {
                row.removeAttribute('aria-current');
            }
        });
        q('[data-golden-english]').textContent = english[i] + ' ' + first + (i === 2 ? 's' : '') + ' to ' + meanings[second] + '.';
    }
    trigger.addEventListener('click', () => {
        q('.golden-key-content').hidden = true;
        q('[data-golden-reveal]').hidden = false;
        dialog.showModal();
        director();
    });
    q('.golden-key-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        if (utterance && window.speechSynthesis) window.speechSynthesis.cancel();
        utterance = null;
        q('[data-golden-status]').textContent = '';
        trigger.focus();
    });
    q('[data-golden-replay]').addEventListener('click', director);
    q('[data-golden-reveal]').addEventListener('click', () => {
        q('.golden-key-content').hidden = false;
        q('[data-golden-reveal]').hidden = true;
        update();
    });
    dialog.querySelectorAll('[data-golden-ru]').forEach(button => {
        button.addEventListener('click', () => speak(button.dataset.goldenRu, 'ru-RU'));
    });
    dialog.querySelectorAll('select').forEach(select => select.addEventListener('change', update));
    dialog.querySelectorAll('[data-golden-form]').forEach(button => {
        button.addEventListener('click', () => speak(button.textContent, 'ru-RU'));
    });
    q('[data-golden-result]').addEventListener('click', () => speak(q('[data-golden-result]').textContent, 'ru-RU'));
    update();
})();

// Secret Lair — the Mechanic's three hidden colloquial discoveries.
(() => {
    const room = document.getElementById('explore-conversation');
    if (!room) {
        return;
    }
    let utterance = null;
    function play(panel, text, lang, rate) {
        const status = panel.querySelector('[data-secret-status]');
        const engine = window.speechSynthesis;
        if (!engine) {
            status.textContent = 'Audio is unavailable in this browser.';
            return;
        }
        if (engine.speaking || engine.pending) {
            engine.cancel();
        }
        if (engine.paused) {
            engine.resume();
        }
        const next = new SpeechSynthesisUtterance(text);
        utterance = next;
        next.lang = lang;
        next.rate = rate;
        const voice = engine.getVoices().find((item) => item.lang.toLowerCase().startsWith(lang.slice(0, 2)));
        if (voice) {
            next.voice = voice;
        }
        status.textContent = 'Starting audio…';
        next.onstart = () => {
            if (utterance === next) {
                status.textContent = '';
            }
        };
        next.onend = next.onstart;
        next.onerror = (event) => {
            if (utterance === next) {
                status.textContent = 'Audio error: ' + event.error;
            }
        };
        engine.speak(next);
    }
    room.querySelectorAll('.lair-secret-hotspot').forEach((trigger) => {
        const panel = room.querySelector('[data-lair-panel="' + trigger.dataset.lairDiscovery + '"]');
        const replay = () => play(panel, panel.querySelector('[data-secret-message]').textContent, 'en-US', 0.86);
        trigger.addEventListener('click', replay);
        panel.querySelector('[data-secret-replay]').addEventListener('click', replay);
        panel.querySelectorAll('[data-secret-speech]').forEach((button) => {
            button.addEventListener('click', () => {
                play(panel, button.dataset.secretSpeech, 'ru-RU', Number(button.dataset.secretRate));
            });
        });
        new MutationObserver(() => {
            if (panel.hidden && utterance) {
                utterance = null;
                window.speechSynthesis?.cancel();
                panel.querySelector('[data-secret-status]').textContent = '';
            }
        }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    });
})();

// Treasure Chest — independent verb and pronoun dice.
(() => {
    const room = document.querySelector('[data-lair-panel="chest"]');
    if (!room) {
        return;
    }
    const q = (selector) => room.querySelector(selector);
    const images = '../../Images/greetings-introductions/';
    const verbs = [
        ['жить', 'to live', 'to-live', ['живу', 'живёшь', 'живёт', 'живём', 'живёте', 'живут']],
        ['делать', 'to do', 'to-live', ['делаю', 'делаешь', 'делает', 'делаем', 'делаете', 'делают']],
        ['пить', 'to drink', 'to-live', ['пью', 'пьёшь', 'пьёт', 'пьём', 'пьёте', 'пьют']],
        ['говорить', 'to speak', 'to-speak', ['говорю', 'говоришь', 'говорит', 'говорим', 'говорите', 'говорят']],
        ['понимать', 'to understand', 'to-speak', ['понимаю', 'понимаешь', 'понимает', 'понимаем', 'понимаете', 'понимают']],
        ['любить', 'to love', 'to-speak', ['люблю', 'любишь', 'любит', 'любим', 'любите', 'любят']],
        ['хотеть', 'to want', 'to-want', ['хочу', 'хочешь', 'хочет', 'хотим', 'хотите', 'хотят']],
        ['есть', 'to eat', 'to-want', ['ем', 'ешь', 'ест', 'едим', 'едите', 'едят']],
        ['быть', 'to be', 'to-want', []]
    ];
    const people = ['Я', 'Ты', 'Он', 'Мы', 'Вы', 'Они'];
    const meanings = ['I', 'you (informal)', 'he', 'we', 'you (formal/plural)', 'they'];
    const dice = ['we', 'you', 'you', 'we', 'we', 'you'];
    const buttons = [...room.querySelectorAll('[data-dice-answer]')];
    const roll = q('[data-dice-roll]');
    const red = q('[data-dice-verb-image]');
    const blue = q('[data-dice-pronoun-image]');
    let score = 0;
    let deck = [];
    let pending = false;
    let rolling = false;
    const progress = q('.dice-progress');
    const segments = [...progress.querySelectorAll('span')];
    function refillDeck() {
        deck = [...verbs, ...verbs];
        for (let i = deck.length - 1; i > 0; i--) {
            const k = random(i + 1);
            [deck[i], deck[k]] = [deck[k], deck[i]];
        }
    }
    function updateMission() {
        progress.setAttribute('aria-valuenow', String(score));
        segments.forEach((segment, index) => {
            segment.classList.toggle('is-complete', index < score);
        });
        q('[data-dice-remaining]').textContent = score === 18
            ? 'Mission Complete!'
            : `${18 - score} successful ${score === 17 ? 'roll' : 'rolls'} remaining`;
        roll.disabled = rolling || pending || score === 18;
    }
    refillDeck();
    let correct = '';
    let spoken = '';
    let person = '';
    let timers = [];
    let utterance;
    function random(n) {
        return Math.floor(Math.random() * n);
    }
    function stopRolling() {
        timers.forEach(clearTimeout);
        timers = [];
        red.classList.remove('is-rolling');
        blue.classList.remove('is-rolling');
        rolling = false;
        updateMission();
    }
    function showQuestion(verb, index) {
        pending = true;
        updateMission();
        person = index === 2 && random(2) ? 'Она' : people[index];
        q('[data-dice-verb]').textContent = `${verb[0]} — ${verb[1]}`;
        q('[data-dice-pronoun]').textContent = `${person} — ${person === 'Она' ? 'she' : meanings[index]}`;
        const special = verb[0] === 'быть';
        correct = special ? `${person} здесь.` : verb[3][index];
        spoken = special ? correct : `${person} ${correct}`;
        const choices = special
            ? [correct, `${person} быть здесь.`, `${person} есть здесь.`]
            : [correct, verb[3][(index + 1) % 6], verb[3][(index + 3) % 6]];
        const offset = random(3);
        buttons.forEach((button, i) => {
            button.textContent = choices[(i + offset) % 3];
            button.disabled = false;
        });
        q('[data-dice-prompt]').textContent = special
            ? 'Choose the natural present-tense sentence meaning that this person is here.'
            : `${person} + ${verb[0]} — choose the correct form.`;
        q('[data-dice-question]').hidden = false;
    }
    roll.addEventListener('click', () => {
        if (pending || rolling || score === 18) {
            return;
        }
        rolling = true;
        updateMission();
        q('[data-dice-question]').hidden = true;
        q('[data-dice-audio]').hidden = true;
        q('[data-dice-feedback]').textContent = '';
        q('[data-dice-sentence]').textContent = '';
        q('[data-dice-verb]').textContent = 'Rolling…';
        q('[data-dice-pronoun]').textContent = 'Rolling…';
        const verb = deck[deck.length - 1];
        const index = random(6);
        red.classList.add('is-rolling');
        blue.classList.add('is-rolling');
        for (let i = 0; i < 12; i++) {
            timers.push(setTimeout(() => {
                red.src = `${images}dice-${verbs[random(9)][2]}.png`;
                if (i < 9) {
                    blue.src = `${images}dice-pronoun-${dice[random(6)]}.png`;
                }
            }, i * 230));
        }
        timers.push(setTimeout(() => {
            blue.src = `${images}dice-pronoun-${dice[index]}.png`;
            blue.classList.remove('is-rolling');
        }, 2200));
        timers.push(setTimeout(() => {
            red.src = `${images}dice-${verb[2]}.png`;
            stopRolling();
            showQuestion(verb, index);
        }, 3000));
    });
    buttons.forEach((button) => {
        button.addEventListener('click', () => {
            if (!pending || rolling) {
                return;
            }
            if (button.textContent !== correct) {
                q('[data-dice-feedback]').textContent = 'Not quite, Agent. Try again!';
                return;
            }
            pending = false;
            deck.pop();
            score++;
            buttons.forEach((item) => { item.disabled = true; });
            q('[data-dice-sentence]').textContent = spoken;
            q('[data-dice-feedback]').textContent = 'Correct!';
            updateMission();
            q('[data-dice-audio]').hidden = false;
        });
    });
    room.querySelectorAll('[data-dice-speak]').forEach((button) => {
        button.addEventListener('click', () => {
            if (!window.speechSynthesis) {
                return;
            }
            speechSynthesis.cancel();
            utterance = new SpeechSynthesisUtterance(spoken);
            utterance.lang = 'ru-RU';
            utterance.rate = button.dataset.diceSpeak === 'slow' ? 0.55 : 0.86;
            const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith('ru'));
            if (voice) {
                utterance.voice = voice;
            }
            speechSynthesis.speak(utterance);
        });
    });
    q('[data-dice-reset]').addEventListener('click', () => {
        if (!confirm('Reset the Verb Dice Challenge?')) {
            return;
        }
        stopRolling();
        score = 0;
        pending = false;
        refillDeck();
        updateMission();
        q('[data-dice-audio]').hidden = true;
        q('[data-dice-feedback]').textContent = '';
        q('[data-dice-sentence]').textContent = '';
        speechSynthesis?.cancel();
        q('[data-dice-question]').hidden = true;
        q('[data-dice-verb]').textContent = '—';
        q('[data-dice-pronoun]').textContent = '—';
    });
    new MutationObserver(() => {
        if (room.hidden && rolling) {
            stopRolling();
            q('[data-dice-verb]').textContent = '—';
            q('[data-dice-pronoun]').textContent = '—';
        }
    }).observe(room, { attributes: true, attributeFilter: ['hidden'] });
})();

// Microscope — sentence expansion and contextual grammar.
(() => {
    const room = document.querySelector('[data-lair-panel="microscope"]');
    if (!room) {
        return;
    }
    const verbs = [
    [
        "делать",
        "to do",
        "делаем",
        "делали",
        "do this",
        "did this",
        "doing this",
        "это"
    ],
    [
        "понимать",
        "to understand",
        "понимаем",
        "понимали",
        "understand the lesson",
        "understood the lesson",
        "understanding the lesson",
        "урок"
    ],
    [
        "жить",
        "to live",
        "живём",
        "жили",
        "live",
        "lived",
        "living",
        ""
    ],
    [
        "пить",
        "to drink",
        "пьём",
        "пили",
        "drink tea",
        "drank tea",
        "drinking tea",
        "чай"
    ],
    [
        "говорить",
        "to speak",
        "говорим",
        "говорили",
        "speak",
        "spoke",
        "speaking",
        ""
    ],
    [
        "любить",
        "to love",
        "любим",
        "любили",
        "love reading",
        "loved reading",
        "loving reading",
        "читать"
    ],
    [
        "хотеть",
        "to want",
        "хотим",
        "хотели",
        "want to work",
        "wanted to work",
        "wanting to work",
        "работать"
    ],
    [
        "есть",
        "to eat",
        "едим",
        "ели",
        "eat pizza",
        "ate pizza",
        "eating pizza",
        "пиццу"
    ],
    [
        "быть",
        "to be",
        "",
        "были",
        "are",
        "were",
        "being",
        ""
    ]
];
    const companions = [
    [
        "мама",
        "с мамой",
        "with Mom"
    ],
    [
        "папа",
        "с папой",
        "with Dad"
    ],
    [
        "брат",
        "с братом",
        "with a brother"
    ],
    [
        "сестра",
        "с сестрой",
        "with a sister"
    ],
    [
        "друг",
        "с другом",
        "with a friend"
    ],
    [
        "семья",
        "с семьёй",
        "with family"
    ],
    [
        "ты",
        "с тобой",
        "with you"
    ],
    [
        "вы",
        "с вами",
        "with you (formal or plural)"
    ],
    [
        "они",
        "с ними",
        "with them"
    ],
    [
        "коллега",
        "с коллегой",
        "with a colleague"
    ]
];
    const times = [
    [
        "сейчас",
        "now",
        "present"
    ],
    [
        "прямо сейчас",
        "right now",
        "present"
    ],
    [
        "сегодня",
        "today",
        "present"
    ],
    [
        "обычно",
        "usually",
        "present"
    ],
    [
        "каждый день",
        "every day",
        "present"
    ],
    [
        "иногда",
        "sometimes",
        "present"
    ],
    [
        "вчера",
        "yesterday",
        "past"
    ],
    [
        "завтра",
        "tomorrow",
        "future"
    ],
    [
        "позже",
        "later",
        "future"
    ],
    [
        "всегда",
        "always",
        "present"
    ]
];
    const q = selector => room.querySelector(selector);
    const verbSelect = q('[data-micro-verb]');
    const mode = q('[data-micro-mode]');
    const answer = q('[data-micro-answer]');
    const sentence = q('[data-micro-sentence]');
    const discovery = q('.micro-discovery');
    const states = new Map();
    let tab = 0;
    let current;
    let correctIndex;
    let utterance;
    function state() {
        const key = `${tab}-${verbSelect.value}-${mode.value}`;
        if (!states.has(key)) {
            states.set(key, {round: 0, index: 0, solved: []});
        }
        return states.get(key);
    }
    function render() {
        const s = state();
        const v = verbs[Number(verbSelect.value)];
        const n = (s.round * 5 + s.index + (mode.value === 'practice' ? 5 : 0)) % 100;
        const person = companions[n % 10];
        const time = times[(Math.floor(n / 10) + n % 10) % 10];
        const tense = tab === 0 ? 'present' : time[2];
        const withPerson = tab !== 1;
        const withTime = tab !== 0;
        const form = tense === 'past' ? v[3] : tense === 'future' ? (v[0] === 'быть' ? 'будем' : 'будем ' + v[0]) : v[2];
        const object = v[7];
        const tail = withPerson ? person[1] : v[0] === 'быть' ? 'дома' : '';
        const ru = ['Мы', withPerson && v[0] === 'понимать' ? tail : '', withTime ? time[0] : '', form, object, withPerson && v[0] === 'понимать' ? '' : tail].filter(Boolean).join(' ') + '.';
        let action = tense === 'past' ? v[5] : tense === 'future' ? 'will ' + (v[0] === 'быть' ? 'be' : v[4]) : v[4];
        if (tense === 'present' && ['делать','пить','говорить','есть'].includes(v[0]) && withTime && ['сейчас','прямо сейчас','сегодня'].includes(time[0])) {
            action = 'are ' + v[6];
        }
        const en = ['We', action, withPerson ? person[2] : v[0] === 'быть' ? 'at home' : '', withTime ? time[1] : ''].filter(Boolean).join(' ') + '.';
        const target = tab === 0 || (tab === 2 && s.index % 2 === 0) ? person[1] : time[0];
        const distractors = target === person[1] ? companions.filter(p => p[1] !== target).map(p => p[1]) : times.filter(t => t[0] !== target).map(t => t[0]);
        correctIndex = (n + tab) % 3;
        const choices = [distractors[n % distractors.length], distractors[(n + 1) % distractors.length]];
        choices.splice(correctIndex, 0, target);
        choices.forEach((choice, i) => {
            answer.options[i + 1].textContent = choice;
        });
        answer.value = '';
        current = ru;
        const practice = mode.value === 'practice';
        const solved = s.solved.includes(s.index);
        const masked = practice && !solved;
        sentence.textContent = masked ? ru.replace(target, '_____') : ru;
        discovery.classList.toggle('is-question', masked);
        discovery.classList.remove('is-open');
        sentence.setAttribute('aria-expanded', 'false');
        q('[data-micro-tip]').textContent = [withPerson ? `Why ${person[1]}? ${person[0]} → ${person[1]}. The preposition с means “with” here and requires the Instrumental Case. Notice the changed noun or pronoun form.` : '', withTime ? `${time[0]} means ${time[1]}. Here it establishes ${tense} time. ${tense === 'future' ? 'Будем + infinitive expresses future action; быть itself uses будем.' : tense === 'past' ? 'The plural past form ends in -ли.' : 'The present form can describe a current action or a habit, depending on context.'}` : '', v[0] === 'быть' && tense === 'present' ? 'Russian normally omits быть in present-tense statements of location or companionship.' : `${form} is the ${tense} form used with мы (we).`, ['любить','хотеть'].includes(v[0]) ? `The following infinitive ${object} names the activity loved or wanted. With these verbs, the second verb remains in the infinitive.` : ''].filter(Boolean).join('\n\n');
        q('[data-micro-english]').textContent = en;
        q('[data-micro-prompt]').textContent = masked ? 'Complete the Russian sentence using its English meaning.' : 'Hover over the sentence or select it to investigate.';
        q('[data-micro-practice]').hidden = !practice || solved;
        room.querySelectorAll('[data-micro-audio]').forEach(b => { b.disabled = masked; });
        q('[data-micro-count]').textContent = `${practice ? 'Practice' : 'Example'} ${s.index + 1} of 5`;
        q('[data-micro-feedback]').textContent = solved ? 'Correct!' : '';
        q('[data-micro-prev]').disabled = s.index === 0;
        q('[data-micro-next]').disabled = s.index === 4 || masked;
        q('[data-micro-next]').textContent = s.index === 4 ? 'Set Complete' : practice ? 'Next Challenge' : 'Next Example';
        if (s.index === 4 && !masked) {
            q('[data-micro-feedback]').textContent = 'Set complete! Reset for five new opportunities.';
        }
        room.querySelectorAll('[data-micro-tab]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.microTab) === tab)));
    }
    room.querySelectorAll('[data-micro-tab]').forEach(b => b.addEventListener('click', () => {
        tab = Number(b.dataset.microTab);
        render();
    }));
    verbSelect.addEventListener('change', render);
    mode.addEventListener('change', render);
    q('[data-micro-prev]').addEventListener('click', () => {
        state().index--;
        render();
    });
    q('[data-micro-next]').addEventListener('click', () => {
        state().index++;
        render();
    });
    q('[data-micro-reset]').addEventListener('click', () => {
        if (!confirm('Reset this set and receive five new sentences?')) {
            return;
        }
        const s = state();
        s.round++;
        s.index = 0;
        s.solved = [];
        render();
    });
    q('[data-micro-check]').addEventListener('click', () => {
        if (answer.value !== '' && Number(answer.value) === correctIndex) {
            state().solved.push(state().index);
            render();
        } else {
            q('[data-micro-feedback]').textContent = 'Not quite. Try another phrase.';
        }
    });
    sentence.addEventListener('click', () => {
        if (!discovery.classList.contains('is-question')) {
            sentence.setAttribute('aria-expanded', String(discovery.classList.toggle('is-open')));
        }
    });
    room.querySelectorAll('[data-micro-audio]').forEach(b => b.addEventListener('click', () => {
        if (!window.speechSynthesis) {
            return;
        }
        speechSynthesis.cancel();
        utterance = new SpeechSynthesisUtterance(current);
        utterance.lang = 'ru-RU';
        utterance.rate = Number(b.dataset.microAudio);
        const voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith('ru'));
        if (voice) {
            utterance.voice = voice;
        }
        speechSynthesis.speak(utterance);
    }));
    new MutationObserver(() => {
        if (room.hidden) {
            window.speechSynthesis?.cancel();
            discovery.classList.remove('is-open');
        }
    }).observe(room, {attributes: true, attributeFilter: ['hidden']});
    render();
})();


// Spy Emblem — sentence transformations.
(() => {
    const room = document.querySelector('[data-lair-panel="emblem"]');
    if (!room) {
        return;
    }
    const subjects = [
        ['Я', 'I', 0], ['Ты', 'you', 1], ['Он', 'he', 2],
        ['Она', 'she', 2], ['Мы', 'we', 3], ['Вы', 'you', 4], ['Они', 'they', 5]
    ];
    const verbs = [
        ['делать', ['делаю','делаешь','делает','делаем','делаете','делают'], 'do', 'does', [['это','this'],['уроки','homework'],['упражнения','exercises']]],
        ['понимать', ['понимаю','понимаешь','понимает','понимаем','понимаете','понимают'], 'understand', 'understands', [['это','this'],['русский язык','Russian'],['вопрос','the question']]],
        ['жить', ['живу','живёшь','живёт','живём','живёте','живут'], 'live', 'lives', [['здесь','here'],['там','there'],['в Москве','in Moscow']]],
        ['пить', ['пью','пьёшь','пьёт','пьём','пьёте','пьют'], 'drink', 'drinks', [['чай','tea'],['кофе','coffee'],['сок','juice']]],
        ['говорить', ['говорю','говоришь','говорит','говорим','говорите','говорят'], 'speak', 'speaks', [['по-русски','Russian'],['по-английски','English'],['тихо','quietly']]],
        ['любить', ['люблю','любишь','любит','любим','любите','любят'], 'love', 'loves', [['пить чай','drinking tea'],['говорить по-русски','speaking Russian'],['есть пиццу','eating pizza']]],
        ['хотеть', ['хочу','хочешь','хочет','хотим','хотите','хотят'], 'want', 'wants', [['пить чай','to drink tea'],['говорить по-русски','to speak Russian'],['есть пиццу','to eat pizza']]],
        ['есть', ['ем','ешь','ест','едим','едите','едят'], 'eat', 'eats', [['пиццу','pizza'],['суп','soup'],['яблоки','apples']]],
        ['быть', ['','','','','',''], 'be', 'be', [['дома','at home'],['здесь','here'],['на работе','at work']]]
    ];
    const companions = [
        ['с мамой','with Mom','мама'], ['с папой','with Dad','папа'],
        ['с братом','with a brother','брат'], ['с сестрой','with a sister','сестра'],
        ['с другом','with a friend','друг'], ['с семьёй','with family','семья']
    ];
    const future = ['буду','будешь','будет','будем','будете','будут'];
    const frequencies = [['часто','often'],['редко','rarely'],['иногда','sometimes'],['обычно','usually'],['всегда','always'],['никогда не','never']];
    const places = [['дома','at home'],['на работе','at work'],['здесь','here']];
    const capitalize = text => text.charAt(0).toUpperCase() + text.slice(1);
    const join = parts => parts.filter(Boolean).join(' ');
    const q = selector => room.querySelector(selector);
    const verbSelect = q('[data-spy-verb]');
    const mode = q('[data-spy-mode]');
    const answer = q('[data-spy-answer]');
    const sentence = q('[data-spy-sentence]');
    const discovery = q('.micro-discovery');
    const states = new Map();
    let tab = 0;
    let current;
    let correctIndex;
    let utterance;
    function state() {
        const key = `${tab}-${verbSelect.value}-${mode.value}`;
        if (!states.has(key)) {
            states.set(key, {round: 0, index: 0, solved: []});
        }
        return states.get(key);
    }
    function render() {
        const s = state();
        const v = verbs[Number(verbSelect.value)];
        const n = s.round * 5 + s.index + (mode.value === 'practice' ? 37 : 0);
        const subject = subjects[n % subjects.length];
        const [pr, enPr, personIndex] = subject;
        const third = personIndex === 2;
        const be = v[0] === 'быть';
        const obj = v[4][(n + Math.floor(n / 7)) % 3];
        const companion = companions[(n + Math.floor(n / 3)) % companions.length];
        const place = places[n % 3];
        const extra = ['жить','быть','понимать'].includes(v[0]) ? '' : companion[0];
        const extraEn = extra ? companion[1] : '';
        const location = ['делать','пить','есть','говорить'].includes(v[0]) ? place[0] : '';
        const locationEn = location ? place[1] : '';
        const am = personIndex === 0 ? 'am' : third ? 'is' : 'are';
        const form = v[1][personIndex];
        const englishForm = third ? v[3] : v[2];
        let ru, en, target, distractors, why;
        const grammar = be ? 'In present-tense location statements Russian normally omits быть; English still needs am, is or are.' : `${pr} uses ${form}, the matching present-tense form of ${v[0]}.`;
        const tail = join([obj[0],extra,location]);
        const tailEn = join([obj[1],extraEn,locationEn]);
        if (tab === 0) {
            const kind = n % 3;
            if (kind === 0) {
                target = 'не';
                ru = join(['Нет,',pr.toLowerCase() === 'я' ? 'я' : pr.toLowerCase(),'не',form,tail]) + '.';
                en = 'No, ' + join([enPr,be ? am + ' not' : (third ? 'does not ' : 'do not ') + v[2],tailEn]) + '.';
                distractors = ['очень','тоже'];
                why = 'Нет answers “no”; не negates the following verb or predicate. They have different jobs.';
            } else {
                target = kind === 1 ? 'действительно' : 'правда';
                ru = kind === 1 ? join([pr,target,form,tail]) + '?' : join(['Правда,',pr.toLowerCase(),form,tail]) + '?';
                if (kind === 2) {
                    target = 'Правда';
                }
                en = kind === 1 ? capitalize(join([be ? am : third ? 'does' : 'do',enPr,'really',be ? '' : v[2],tailEn])) + '?' : 'Really? ' + capitalize(join([be ? am : third ? 'does' : 'do',enPr,be ? '' : v[2],tailEn])) + '?';
                distractors = ['никогда не','редко'];
                why = 'A Russian yes/no question can retain statement word order. Intonation and the question mark signal the question. Действительно means really; правда asks whether something is true.';
            }
        } else if (tab === 1) {
            const frequency = frequencies[n % frequencies.length];
            const emphasis = ['любить','хотеть','понимать'].includes(v[0]) && n % 3 === 0;
            target = emphasis ? 'очень' : frequency[0];
            ru = join([pr,target,form,tail]) + '.';
            en = capitalize(join([enPr,be ? am : '',emphasis ? 'really' : frequency[1],be ? '' : englishForm,tailEn])) + '.';
            if (frequency[0] === 'никогда не' && !emphasis) {
                why = 'Никогда means never and requires не with the predicate. Russian uses negative concord.';
            } else {
                why = emphasis ? 'Очень intensifies a feeling or degree; with this verb it means really or very much.' : `${target} tells how often the action happens. Frequency adverbs normally precede the verb or predicate.`;
            }
            distractors = frequencies.map(f => f[0]).filter(f => f !== target);
        } else {
            const connector = [['и','and'],['но','but'],['или','or'],['потому что','because']][n % 4];
            target = connector[0];
            const later = n % 2 === 0 ? ['завтра','tomorrow'] : ['позже','later'];
            const second = join([later[0],future[personIndex], 'говорить по-русски']);
            const first = join([pr,'сегодня',form,tail]);
            const firstEn = join([enPr,be ? am : englishForm,tailEn,'today']);
            if (target === 'потому что') {
                ru = first + ', потому что ' + join([pr.toLowerCase(),verbs[6][1][personIndex],'говорить по-русски']) + '.';
                en = capitalize(firstEn + ' because ' + join([enPr,third ? 'wants' : 'want','to speak Russian'])) + '.';
            } else {
                ru = first + (target === 'но' ? ', ' : ' ') + target + ' ' + second + '.';
                en = capitalize(firstEn + ' ' + connector[1] + ' will speak Russian ' + later[1]) + '.';
            }
            distractors = ['и','но','или','потому что'].filter(x => x !== target);
            why = `${target} connects two thoughts (${connector[1]}). ` + (target === 'потому что' ? 'The second clause gives a reason; хотеть is conjugated and говорить stays infinitive.' : `${future[personIndex]} + говорить expresses a future action. The auxiliary agrees with ${pr}.`);
        }
        correctIndex = (n + tab) % 3;
        const choices = [distractors[n % distractors.length], distractors[(n + 1) % distractors.length]];
        choices.splice(correctIndex, 0, target);
        choices.forEach((choice, i) => {
            answer.options[i + 1].textContent = choice;
        });
        answer.value = '';
        current = ru;
        const practice = mode.value === 'practice';
        const solved = s.solved.includes(s.index);
        const masked = practice && !solved;
        sentence.textContent = masked ? ru.replace(target, '_____') : ru;
        discovery.classList.toggle('is-question', masked);
        discovery.classList.remove('is-open');
        sentence.setAttribute('aria-expanded', 'false');
        q('[data-spy-tip]').textContent = [why, grammar, extra ? `${companion[2]} → ${companion[0]}: с meaning with requires the Instrumental Case.` : '', ['любить','хотеть'].includes(v[0]) ? 'The second verb remains in the infinitive after the conjugated verb.' : '', location === 'на работе' ? 'На работе uses the Prepositional Case to express location.' : ''].filter(Boolean).join('\n\n');
        q('[data-spy-english]').textContent = en;
        q('[data-spy-prompt]').textContent = masked ? 'Complete the Russian sentence using its English meaning.' : 'Hover over the sentence or select it to investigate.';
        q('[data-spy-practice]').hidden = !practice || solved;
        room.querySelectorAll('[data-spy-audio]').forEach(b => { b.disabled = masked; });
        q('[data-spy-count]').textContent = `${practice ? 'Practice' : 'Example'} ${s.index + 1} of 5`;
        q('[data-spy-feedback]').textContent = solved ? 'Correct!' : '';
        q('[data-spy-prev]').disabled = s.index === 0;
        q('[data-spy-next]').disabled = s.index === 4 || masked;
        q('[data-spy-next]').textContent = s.index === 4 ? 'Set Complete' : practice ? 'Next Challenge' : 'Next Example';
        if (s.index === 4 && !masked) {
            q('[data-spy-feedback]').textContent = 'Set complete! Reset for five new opportunities.';
        }
        room.querySelectorAll('[data-spy-tab]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.spyTab) === tab)));
    }
    room.querySelectorAll('[data-spy-tab]').forEach(b => b.addEventListener('click', () => {
        tab = Number(b.dataset.spyTab);
        render();
    }));
    verbSelect.addEventListener('change', render);
    mode.addEventListener('change', render);
    q('[data-spy-prev]').addEventListener('click', () => {
        state().index--;
        render();
    });
    q('[data-spy-next]').addEventListener('click', () => {
        state().index++;
        render();
    });
    q('[data-spy-reset]').addEventListener('click', () => {
        if (!confirm('Reset this set and receive five new sentences?')) {
            return;
        }
        const s = state();
        s.round++;
        s.index = 0;
        s.solved = [];
        render();
    });
    q('[data-spy-check]').addEventListener('click', () => {
        if (answer.value !== '' && Number(answer.value) === correctIndex) {
            state().solved.push(state().index);
            render();
        } else {
            q('[data-spy-feedback]').textContent = 'Not quite. Try another phrase.';
        }
    });
    sentence.addEventListener('click', () => {
        if (!discovery.classList.contains('is-question')) {
            sentence.setAttribute('aria-expanded', String(discovery.classList.toggle('is-open')));
        }
    });
    room.querySelectorAll('[data-spy-audio]').forEach(b => b.addEventListener('click', () => {
        if (!window.speechSynthesis) {
            return;
        }
        speechSynthesis.cancel();
        utterance = new SpeechSynthesisUtterance(current);
        utterance.lang = 'ru-RU';
        utterance.rate = Number(b.dataset.spyAudio);
        const voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith('ru'));
        if (voice) {
            utterance.voice = voice;
        }
        speechSynthesis.speak(utterance);
    }));
    new MutationObserver(() => {
        if (room.hidden) {
            window.speechSynthesis?.cancel();
            discovery.classList.remove('is-open');
        }
    }).observe(room, {attributes: true, attributeFilter: ['hidden']});
    render();
})();

// Secret Lair — Daily Russian hidden gems. Opening a gem preserves room progress.
(() => {
    const room = document.getElementById("explore-conversation");
    if (!room) {
        return;
    }
    room.querySelectorAll("[data-gem-open]").forEach((trigger) => {
        const panel = room.querySelector(`[data-gem-panel="${trigger.dataset.gemOpen}"]`);
        if (!panel) {
            return;
        }
        const close = panel.querySelector("[data-gem-close]");
        function dismiss() {
            panel.hidden = true;
            trigger.focus();
        }
        trigger.addEventListener("click", () => {
            panel.hidden = false;
            close.focus();
        });
        close.addEventListener("click", dismiss);
        panel.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                event.stopPropagation();
                event.preventDefault();
                dismiss();
            }
            if (event.key === "Tab") {
                const focusable = [...panel.querySelectorAll("summary, button")].filter((element) => element.getClientRects().length > 0);
                const index = focusable.indexOf(document.activeElement);
                if (focusable.length) {
                    event.preventDefault();
                    const next = (index + (event.shiftKey ? -1 : 1) + focusable.length) % focusable.length;
                    focusable[next].focus();
                }
            }
        });
    });
})();

// The Vault — introduction to the future of быть.
(() => {
    const room = document.querySelector('[data-lair-panel="vault"]');
    if (!room) {
        return;
    }
    const q = (name) => room.querySelector(`[data-vault-${name}]`);
    const people = [
        ['Я', 'I', 'буду'],
        ['Ты', 'you', 'будешь'],
        ['Он', 'he', 'будет'],
        ['Она', 'she', 'будет'],
        ['Мы', 'we', 'будем'],
        ['Вы', 'you', 'будете'],
        ['Они', 'they', 'будут']
    ];
    const verbs = [
        ['делать', 'do', [['уроки', 'homework'], ['это', 'this'], ['работу', 'the work']]],
        ['понимать', 'understand', [['по-русски', 'Russian'], ['тебя', 'you'], ['вопросы', 'the questions']]],
        ['жить', 'live', [['здесь', 'here'], ['там', 'there'], ['в Москве', 'in Moscow']]],
        ['пить', 'drink', [['чай', 'tea'], ['кофе', 'coffee'], ['сок', 'juice']]],
        ['говорить', 'speak', [['по-русски', 'Russian'], ['с мамой', 'with Mom'], ['с друзьями', 'with friends']]],
        ['любить', 'love', [['тебя', 'you'], ['музыку', 'music'], ['эту страну', 'this country']]],
        ['хотеть', 'want', [['есть', 'to eat'], ['пить', 'to drink'], ['спать', 'to sleep']]],
        ['есть', 'eat', [['пиццу', 'pizza'], ['суп', 'soup'], ['яблоки', 'apples']]],
        ['быть', 'be', [['дома', 'at home'], ['здесь', 'here'], ['на работе', 'at work']]]
    ];
    const times = [['завтра', 'tomorrow'], ['позже', 'later'], ['вечером', 'this evening'], ['утром', 'in the morning'], ['скоро', 'soon']];
    const states = new Map();
    const sentence = q('sentence');
    const discovery = sentence.parentElement;
    let tab = 0;
    let current = '';
    let correct = 0;
    let utterance;
    function state() {
        const key = `${tab}:${tab === 0 ? 8 : q('verb').value}:${q('mode').value}`;
        if (!states.has(key)) {
            states.set(key, { index: 0, round: 0, solved: new Set() });
        }
        return states.get(key);
    }
    function render() {
        const s = state();
        const n = s.round * 5 + s.index;
        const person = people[n % people.length];
        const verb = verbs[tab === 0 ? 8 : Number(q('verb').value)];
        const tail = verb[2][n % 3];
        const time = times[(n + Math.floor(n / 7)) % times.length];
        const question = tab === 2;
        const infinitive = verb[0] === 'быть' ? '' : ` ${verb[0]}`;
        const suffix = `${infinitive} ${tail[0]} ${time[0]}${question ? '?' : '.'}`;
        current = `${person[0]} ${person[2]}${suffix}`;
        const subject = person[1];
        const english = question
            ? `Will ${subject} ${verb[1]} ${tail[1]} ${time[1]}?`
            : `${subject.charAt(0).toUpperCase() + subject.slice(1)} will ${verb[1]} ${tail[1]} ${time[1]}.`;
        const practice = q('mode').value === 'practice';
        const masked = practice && !s.solved.has(s.index);
        const alternatives = [...new Set(people.map(p => p[2]))].filter(form => form !== person[2]);
        const choices = [alternatives[n % alternatives.length], alternatives[(n + 1) % alternatives.length]];
        correct = n % 3;
        choices.splice(correct, 0, person[2]);
        choices.forEach((choice, i) => {
            q('answer').options[i + 1].textContent = choice;
        });
        q('answer').value = '';
        sentence.textContent = masked ? `${person[0]} _____${suffix}` : current;
        q('english').textContent = english;
        q('tip').textContent = `${person[0]} → ${person[2]}: this is the matching future form of быть.\n\n${infinitive ? `The second verb, ${verb[0]}, stays in the infinitive. Together they express a future action.` : 'Here быть is the main verb, meaning will be. No second verb is needed.'}\n\n${time[0]} means ${time[1]}.${question ? ' Russian can form a yes/no question using the same word order and question intonation.' : ''}`;
        discovery.classList.toggle('is-question', masked);
        discovery.classList.remove('is-open');
        sentence.setAttribute('aria-expanded', 'false');
        q('verb-label').hidden = tab === 0;
        q('prompt').textContent = masked ? 'Choose the future form that agrees with the subject.' : 'Hover over the Russian sentence or select it to discover why.';
        q('count').textContent = `${practice ? 'Practice' : 'Example'} ${s.index + 1} of 5`;
        q('practice').hidden = !masked;
        q('feedback').textContent = s.index === 4 && !masked ? 'Set complete! Reset for five new opportunities.' : practice && !masked ? 'Correct!' : '';
        q('prev').disabled = s.index === 0;
        q('next').disabled = masked || s.index === 4;
        q('next').textContent = s.index === 4 ? 'Set Complete' : practice ? 'Next Challenge' : 'Next Example';
        room.querySelectorAll('[data-vault-audio]').forEach(button => {
            button.disabled = masked;
        });
        room.querySelectorAll('[data-vault-tab]').forEach(button => {
            button.setAttribute('aria-pressed', String(Number(button.dataset.vaultTab) === tab));
        });
    }
    room.querySelectorAll('[data-vault-tab]').forEach(button => {
        button.addEventListener('click', () => {
            tab = Number(button.dataset.vaultTab);
            render();
        });
    });
    q('verb').addEventListener('change', render);
    q('mode').addEventListener('change', render);
    q('prev').addEventListener('click', () => {
        state().index--;
        render();
    });
    q('next').addEventListener('click', () => {
        state().index++;
        render();
    });
    q('reset').addEventListener('click', () => {
        if (confirm('Reset this set and receive five new opportunities?')) {
            const s = state();
            s.round++;
            s.index = 0;
            s.solved.clear();
            render();
        }
    });
    q('check').addEventListener('click', () => {
        if (q('answer').value !== '' && Number(q('answer').value) === correct) {
            state().solved.add(state().index);
            render();
        } else {
            q('feedback').textContent = 'Not quite. Match the future form to the pronoun.';
        }
    });
    sentence.addEventListener('click', () => {
        if (!discovery.classList.contains('is-question')) {
            sentence.setAttribute('aria-expanded', String(discovery.classList.toggle('is-open')));
        }
    });
    room.querySelectorAll('[data-vault-audio]').forEach(button => {
        button.addEventListener('click', () => {
            if (!window.speechSynthesis) {
                return;
            }
            speechSynthesis.cancel();
            utterance = new SpeechSynthesisUtterance(current);
            utterance.lang = 'ru-RU';
            utterance.rate = Number(button.dataset.vaultAudio);
            const voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith('ru'));
            if (voice) {
                utterance.voice = voice;
            }
            speechSynthesis.speak(utterance);
        });
    });
    new MutationObserver(() => {
        if (room.hidden) {
            window.speechSynthesis?.cancel();
            discovery.classList.remove('is-open');
        }
    }).observe(room, { attributes: true, attributeFilter: ['hidden'] });
    render();
})();

// The Vault — Spy House vocabulary discovery.
(() => {
    const room = document.querySelector('[data-lair-panel="vault"]');
    const trigger = room.querySelector('[data-house-open]');
    const dialog = room.querySelector('.vault-house-window');
    let utterance;

    trigger.addEventListener('click', () => {
        window.speechSynthesis?.cancel();
        dialog.showModal();
    });

    dialog.querySelector('[data-house-close]').addEventListener('click', () => {
        dialog.close();
    });

    dialog.addEventListener('cancel', (event) => {
        event.stopPropagation();
    });

    dialog.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            event.stopPropagation();
        }
    });

    dialog.addEventListener('close', () => {
        window.speechSynthesis?.cancel();
        if (!room.hidden) {
            trigger.focus();
        }
    });

    dialog.querySelectorAll('[data-house-speak]').forEach((button) => {
        button.addEventListener('click', () => {
            if (!window.speechSynthesis) {
                return;
            }
            speechSynthesis.cancel();
            utterance = new SpeechSynthesisUtterance(button.dataset.houseSpeak);
            utterance.lang = 'ru-RU';
            utterance.rate = 0.86;
            const voice = speechSynthesis.getVoices().find(
                (item) => item.lang.toLowerCase().startsWith('ru')
            );
            if (voice) {
                utterance.voice = voice;
            }
            speechSynthesis.speak(utterance);
        });
    });

    new MutationObserver(() => {
        if (room.hidden && dialog.open) {
            dialog.close();
        }
    }).observe(room, { attributes: true, attributeFilter: ['hidden'] });
})();

// Directorate — three intelligence operations.
(() => {
    const board = document.querySelector('.dir-board');
    if (!board) {
        return;
    }
    const tasks = [...board.querySelectorAll('[data-dir-task]')];
    const tabs = [...board.querySelectorAll('[data-dir-tab]')];
    const key = 'gi-directorate-progress-v1';
    let done = [];
    try {
        done = JSON.parse(localStorage.getItem(key) || '[]');
        if (!Array.isArray(done)) {
            done = [];
        }
    } catch {
        done = [];
    }
    let operation = 0;
    let order = [0, 1, 2].map(group => Array.from({length: 10}, (_, i) => group * 10 + i));
    let position = 0;
    let selected = null;
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(done));
        } catch {
            // Continue without persistence when storage is unavailable.
        }
    }
    function current() {
        return tasks[order[operation][position]];
    }
    function progress() {
        const counts = order.map(group => group.filter(i => done.includes(i)).length);
        board.querySelector('.dir-progress').textContent = `TASK ${position + 1} OF 10  •  MISSION PROGRESS ${counts[operation]}/10  •  TOTAL ${counts.reduce((a, b) => a + b, 0)}/30`;
    }
    function render() {
        selected = null;
        tasks.forEach(task => {
            task.hidden = task !== current();
        });
        tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === operation)));
        current().querySelectorAll('[data-dir-option]').forEach(button => button.setAttribute('aria-pressed', 'false'));
        current().querySelectorAll('[data-dir-help]').forEach(panel => {
            panel.hidden = panel.dataset.dirHelp === 'hint';
        });
        current().querySelector('.dir-feedback').textContent = done.includes(Number(current().dataset.dirTask)) ? '✓ Previously completed' : '';
        progress();
    }
    tabs.forEach((tab, i) => tab.addEventListener('click', () => {
        operation = i;
        position = 0;
        render();
    }));
    tasks.forEach(task => task.querySelectorAll('[data-dir-option]').forEach(button => button.addEventListener('click', () => {
        selected = button;
        task.querySelectorAll('[data-dir-option]').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
    })));
    board.querySelectorAll('[data-dir-action]').forEach(button => button.addEventListener('click', () => {
        const action = button.dataset.dirAction;
        const task = current();
        const feedback = task.querySelector('.dir-feedback');
        if (action === 'prev' || action === 'next') {
            position = Math.max(0, Math.min(9, position + (action === 'next' ? 1 : -1)));
            render();
        } else if (action === 'reset') {
            if (!window.confirm('Reset this operation and shuffle its ten tasks?')) {
                return;
            }
            done = done.filter(i => !order[operation].includes(i));
            for (let i = 9; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [order[operation][i], order[operation][j]] = [order[operation][j], order[operation][i]];
            }
            position = 0;
            save();
            render();
        } else if (action === 'check') {
            if (!selected) {
                feedback.textContent = 'Select an answer first.';
            } else if (selected.dataset.dirOption === 'true') {
                const id = Number(task.dataset.dirTask);
                if (!done.includes(id)) {
                    done.push(id);
                }
                save();
                feedback.textContent = '✓ Intelligence verified! ' + task.querySelector('[data-dir-help="grammar"]').textContent;
                progress();
            } else {
                feedback.textContent = 'Not quite. Review the intelligence or use a hint.';
            }
        } else if (action === 'audio' || action === 'slow') {
            if (!('speechSynthesis' in window)) {
                feedback.textContent = 'Audio is unavailable in this browser.';
                return;
            }
            const text = task.querySelector('.dir-source').textContent;
            speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'ru-RU';
            utterance.rate = action === 'slow' ? 0.6 : 0.86;
            const voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith('ru'));
            if (voice) {
                utterance.voice = voice;
            }
            speechSynthesis.speak(utterance);
        } else {
            const panel = task.querySelector(`[data-dir-help="${action}"]`);
            if (panel) {
                panel.hidden = !panel.hidden;
            }
        }
    }));
    const room = board.closest('.computer-room');
    const wifi = board.querySelector('.dir-wifi');
    const audio = board.querySelector('.dir-connection-audio');
    const alert = board.querySelector('.dir-connection-alert');
    const controls = [...board.querySelectorAll('[data-dir-action], [data-dir-tab], [data-dir-option]')];
    let connecting = false;
    let attempt = 0;
    let fallback = null;

    function setConnection(connected) {
        board.dataset.connected = String(connected);
        wifi.setAttribute('aria-pressed', String(connected));
        wifi.setAttribute('aria-label', connected ? 'Secure WiFi connected' : 'Connect to secure WiFi');
        controls.forEach(button => {
            button.disabled = !connected;
        });
        if (connected) {
            render();
        }
    }

    function finishConnection(id) {
        if (id !== attempt || !connecting || room.hidden) {
            return;
        }
        clearTimeout(fallback);
        connecting = false;
        wifi.disabled = false;
        setConnection(true);
    }

    function disconnect() {
        attempt++;
        connecting = false;
        clearTimeout(fallback);
        audio.pause();
        audio.currentTime = 0;
        wifi.disabled = false;
        alert.querySelector('strong').textContent = '⚠ CONNECTION REQUIRED';
        alert.querySelector('span').textContent = 'Agent, click WiFi to activate your terminals.';
        setConnection(false);
        if ('speechSynthesis' in window) {
            speechSynthesis.cancel();
        }
    }

    wifi.addEventListener('click', () => {
        if (connecting || board.dataset.connected === 'true') {
            return;
        }
        connecting = true;
        const id = ++attempt;
        wifi.disabled = true;
        alert.querySelector('strong').textContent = 'ESTABLISHING SECURE CONNECTION...';
        alert.querySelector('span').textContent = 'Please stand by, Agent.';
        audio.currentTime = 0;
        audio.onended = () => finishConnection(id);
        audio.onerror = () => {
            if (id === attempt && connecting) {
                clearTimeout(fallback);
                fallback = setTimeout(() => finishConnection(id), 6800);
            }
        };
        audio.play().catch(() => {
            if (id === attempt && connecting) {
                clearTimeout(fallback);
                fallback = setTimeout(() => finishConnection(id), 6800);
            }
        });
    });

    new MutationObserver(() => {
        if (room.hidden) {
            disconnect();
        }
    }).observe(room, { attributes: true, attributeFilter: ['hidden'] });

    render();
    disconnect();
})();

// Secret Lair — optional city practice and emblem dossiers.
(() => {
    const map = document.querySelector('.intelligence-map');
    if (!map) {
        return;
    }
    const cities = [...map.querySelectorAll('[data-map-city]')];
    const cityPanels = [...map.querySelectorAll('[data-map-city-panel]')];
    const welcome = map.querySelector('[data-map-welcome]');
    const overlay = map.querySelector('.map-dossiers');
    const dossiers = [...map.querySelectorAll('[data-map-dossier]')];
    let trigger = null;
    function closeDossier() {
        overlay.hidden = true;
        dossiers.forEach((panel) => {
            panel.hidden = true;
        });
        trigger?.focus();
    }
    cities.forEach((button) => {
        button.addEventListener('click', () => {
            welcome.hidden = true;
            cities.forEach((city) => {
                city.setAttribute('aria-pressed', String(city === button));
            });
            cityPanels.forEach((panel) => {
                panel.hidden = panel.dataset.mapCityPanel !== button.dataset.mapCity;
            });
        });
    });
    map.querySelectorAll('[data-map-badge]').forEach((button) => {
        button.addEventListener('click', () => {
            trigger = button;
            overlay.hidden = false;
            dossiers.forEach((panel) => {
                panel.hidden = panel.dataset.mapDossier !== button.dataset.mapBadge;
                if (!panel.hidden) {
                    panel.querySelector('[data-map-dossier-close]').focus();
                }
            });
        });
    });
    map.querySelectorAll('[data-map-dossier-close]').forEach((button) => {
        button.addEventListener('click', closeDossier);
    });
    map.querySelectorAll('[data-map-answer]').forEach((button) => {
        button.addEventListener('click', () => {
            const quiz = button.closest('.map-quiz');
            quiz.querySelector('.map-feedback').textContent = button.dataset.mapAnswer === 'true' ? 'Correct!' : 'Try again.';
        });
    });
    map.querySelector('[data-map-reset]').addEventListener('click', () => {
        cityPanels.forEach((panel) => {
            panel.hidden = true;
        });
        cities.forEach((button) => {
            button.setAttribute('aria-pressed', 'false');
        });
        map.querySelectorAll('.map-feedback').forEach((feedback) => {
            feedback.textContent = '';
        });
        welcome.hidden = false;
    });
    map.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !overlay.hidden) {
            event.stopPropagation();
            closeDossier();
        }
    });
    map.querySelector('.map-close').addEventListener('click', () => {
        overlay.hidden = true;
        dossiers.forEach((panel) => {
            panel.hidden = true;
        });
    });
})();

// Door IV — historical archive. All interactive controls are authored in HTML.
(() => {
    const archive = document.getElementById("shadow-content-3");
    if (!archive) {
        return;
    }
    const files = [...archive.querySelectorAll("[data-sn-file]")];
    const stories = [...archive.querySelectorAll("[data-sn-story]")];
    const quizzes = [...archive.querySelectorAll("[data-sn-quiz]")];
    const gloss = archive.querySelector(".sn-gloss");
    const prefix = "gi-shadow-history-";
    function read(key) {
        try {
            return localStorage.getItem(prefix + key);
        } catch {
            return null;
        }
    }
    function save(key, value) {
        try {
            localStorage.setItem(prefix + key, value);
        } catch {
            // The current session remains usable without storage.
        }
    }
    function openFile(key) {
        files.forEach((button) => {
            button.setAttribute("aria-pressed", String(button.dataset.snFile === key));
        });
        stories.forEach((story) => {
            story.hidden = story.dataset.snStory !== key;
        });
        quizzes.forEach((quiz) => {
            quiz.hidden = quiz.dataset.snQuiz !== key;
        });
        gloss.textContent = "Click a Russian word to hear it and see its meaning.";
        save("file", key);
    }
    files.forEach((button) => {
        button.addEventListener("click", () => openFile(button.dataset.snFile));
    });
    archive.querySelectorAll(".sn-word").forEach((word) => {
        word.addEventListener("click", () => {
            gloss.textContent = word.textContent + " — " + word.dataset.meaning;
            speakRussian(word.textContent);
        });
    });
    quizzes.forEach((quiz) => {
        const key = quiz.dataset.snQuiz;
        const feedback = quiz.querySelector(".sn-feedback");
        function show(value) {
            feedback.textContent = value === "yes" ? "Correct! Well done." : value === "no" ? "Not quite. Try again." : "";
        }
        show(read(key));
        quiz.querySelectorAll("[data-sn-answer]").forEach((button) => {
            button.addEventListener("click", () => {
                show(button.dataset.snAnswer);
                save(key, button.dataset.snAnswer);
            });
        });
        quiz.querySelector(".sn-reset").addEventListener("click", () => {
            show("");
            save(key, "");
        });
    });
    const previous = read("file");
    openFile(files.some((button) => button.dataset.snFile === previous) ? previous : "city");
})();


// Door IV — Putin dossier. Controls are authored in HTML.
(() => {
    const dossier = document.getElementById("shadow-content-4");
    if (!dossier) {
        return;
    }
    const files = [...dossier.querySelectorAll("[data-pd-file]")];
    const stories = [...dossier.querySelectorAll("[data-pd-story]")];
    const quizzes = [...dossier.querySelectorAll("[data-pd-quiz]")];
    const gloss = dossier.querySelector(".sn-gloss");
    const prefix = "gi-shadow-putin-";
    const memory = {};
    function read(key) {
        try {
            return localStorage.getItem(prefix + key) ?? memory[key];
        } catch {
            return memory[key];
        }
    }
    function save(key, value) {
        memory[key] = value;
        try {
            localStorage.setItem(prefix + key, value);
        } catch {
            // Preserve progress in the current session if storage is unavailable.
        }
    }
    function openFile(key) {
        files.forEach((button) => {
            button.setAttribute("aria-pressed", String(button.dataset.pdFile === key));
        });
        stories.forEach((story) => {
            story.hidden = story.dataset.pdStory !== key;
        });
        quizzes.forEach((quiz) => {
            quiz.hidden = quiz.dataset.pdQuiz !== key;
        });
        dossier.querySelector(".sn-main").scrollTop = 0;
        dossier.querySelector(".sn-lower").scrollTop = 0;
        gloss.textContent = "Click a Russian word for meaning and audio.";
        save("file", key);
    }
    files.forEach((button) => {
        button.addEventListener("click", () => openFile(button.dataset.pdFile));
    });
    dossier.querySelectorAll(".sn-word").forEach((word) => {
        word.addEventListener("click", () => {
            gloss.textContent = word.textContent + " — " + word.dataset.meaning;
            speakRussian(word.textContent);
        });
    });
    quizzes.forEach((quiz) => {
        const groups = [...quiz.querySelectorAll("[data-pd-group]")];
        groups.forEach((group) => {
            const key = quiz.dataset.pdQuiz + "-" + group.dataset.pdGroup;
            const buttons = [...group.querySelectorAll("[data-pd-answer]")];
            const feedback = quiz.querySelector(`[data-pd-feedback="${group.dataset.pdGroup}"]`);
            function show(value) {
                const selected = value === "" || value == null ? null : buttons[Number(value)];
                buttons.forEach((button) => {
                    button.setAttribute("aria-pressed", String(button === selected));
                });
                feedback.textContent = !selected ? "" : selected.dataset.pdAnswer === "true"
                    ? "Correct! " + (group.dataset.explanation || "Well done.")
                    : "Not quite. Try again.";
            }
            show(read(key));
            buttons.forEach((button, index) => {
                button.addEventListener("click", () => {
                    save(key, String(index));
                    show(String(index));
                });
            });
            quiz.querySelector(".sn-reset").addEventListener("click", () => {
                save(key, "");
                show("");
            });
        });
    });
    const dialog = dossier.querySelector(".pd-card-dialog");
    const opener = dossier.querySelector(".pd-card-open");
    opener.addEventListener("click", () => dialog.showModal());
    dialog.querySelector(".pd-card-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            event.stopPropagation();
        }
    });
    dialog.addEventListener("close", () => opener.focus());
    const previous = read("file");
    openFile(files.some((button) => button.dataset.pdFile === previous) ? previous : "1");
})();

// Door IV — Secret Files, independent persistent state.
(() => {
    const root = document.querySelector('#shadow-content-2');
    const $ = (s) => root.querySelector(s);
    const all = (s) => [...root.querySelectorAll(s)];
    const storageKey = 'gi-secret-files-v1';
    let state = {};
    try { state = JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; } catch (_) {}
    let active = 'raven';
    const save = () => { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch (_) {} };
    const count = () => Math.min(4, Number(state[active]) || 0);
    function shuffled(items) {
        const result = [...items];
        for (let i = result.length - 1; i > 0; i--) {
            const k = Math.floor(Math.random() * (i + 1));
            [result[i], result[k]] = [result[k], result[i]];
        }
        return result;
    }
    function questionSet() {
        const quiz = $(`[data-sf-quiz="${active}"]`);
        const questions = [...quiz.querySelectorAll('[data-sf-question]')];
        const key = active + '-question-set';
        if (!Array.isArray(state[key]) || state[key].length !== 4) {
            const previous = state[active + '-previous-set'] || [];
            const fresh = shuffled(questions.map((_, i) => i).filter(i => !previous.includes(i)));
            const repeat = shuffled(previous.filter(i => i < questions.length));
            state[key] = [...fresh, ...repeat].slice(0, 4).map(i => ({
                index: i,
                answers: shuffled([0, 1, 2])
            }));
            save();
        }
        return { questions, rounds: state[key] };
    }
    function render() {
        const n = count();
        const special = ['ghost', 'director-secret'].includes(active);
        $('#sf-agent').closest('label').hidden = special;
        $('#sf-reset').hidden = special;
        $('#sf-director-room').hidden = active !== 'director-secret';
        $('#sf-director-unlocked').hidden = active !== 'director-secret' || n !== 4;
        $('#sf-director-mask').style.opacity = String(1 - n / 4);
        $('#sf-director-photo').style.opacity = String(n / 4);
        $('#sf-director-name').textContent = n === 4 ? 'The Director — Директор' : 'Unknown agent';
        $('#sf-back-agent').hidden = !special;
        $('#sf-ghost-room').hidden = active !== 'ghost';
        $('#sf-ghost-unlocked').hidden = active !== 'ghost' || n !== 4;
        $('#sf-mode').hidden = !special;
        $('#sf-mode').textContent = active === 'ghost' ? 'Unknown agent — identity investigation' : 'Confidential investigation';
        $('#sf-instructions').textContent = special ? 'Answer four Russian questions to unlock this investigation.' : 'Choose a dossier. Answer four Russian questions to unlock the profile.';
        all('[data-sf-quiz]').forEach((el) => { el.hidden = el.dataset.sfQuiz !== active; });
        all('[data-sf-profile]').forEach((el) => { el.hidden = el.dataset.sfProfile !== active; });
        all('[data-sf-question]').forEach((el) => { el.hidden = true; });
        const { questions, rounds } = questionSet();
        if (n < 4) {
            const round = rounds[n];
            const question = questions[round.index];
            question.hidden = false;
            question.querySelector('.sf-step').textContent = `${n + 1}. `;
            const buttons = [...question.querySelectorAll('[data-sf-answer]')];
            buttons.forEach((button, index) => {
                if (!button.dataset.sfOriginal) {
                    button.dataset.sfOriginal = String(index + 1);
                }
            });
            round.answers.forEach(index => {
                question.appendChild(buttons.find(button => Number(button.dataset.sfOriginal) === index + 1));
            });
        }
        all('.sf-progress span').forEach((el, i) => { el.classList.toggle('done', i % 4 < n); });
        const cover = $('#sf-cover');
        cover.src = '../../Images/greetings-introductions/cover-sheet-top-secret-' + (active === 'director-secret' ? 'russian' : 'english') + '.png';
        cover.style.opacity = active === 'ghost' || n === 4 ? '0' : '1';
        $('#sf-ghost-mask').style.opacity = String(1 - n / 4);
        $('#sf-ghost-photo').style.opacity = String(n / 4);
        $('#sf-ghost-name').textContent = n === 4 ? 'The Ghost — the Director’s girlfriend' : 'Unknown agent';
        $('#shadow-title-2').textContent = active === 'ghost' ? 'The Ghost — Identity Investigation' : active === 'director-secret' ? 'The Director — Secret File' : 'The Secret Files';
        $('#sf-unlocked').hidden = n !== 4;
        $('#sf-reopen').hidden = n !== 4 || !['ghost', 'director-secret'].includes(active);
        $(active === 'ghost' ? '#sf-ghost-feedback' : active === 'director-secret' ? '#sf-director-feedback' : '#sf-feedback').textContent = '';
    }
    function openEvidence() {
        $('#sf-evidence').hidden = false;
        $('#sf-ghost-board').hidden = active !== 'ghost';
        $('#sf-director-board').hidden = active !== 'director-secret';
        $('#sf-detail').hidden = true;
        $('#sf-opinion-question').textContent = active === 'ghost' ? 'Как вы думаете, она двойной агент? — Is she a double agent?' : 'Have you changed your mind about The Ghost? Is she a double agent?';
        $('#sf-opinion-feedback').textContent = state[active + '-opinion'] || '';
    }
    function choose(key) {
        active = key;
        if (!['ghost', 'director-secret'].includes(key)) {
            $('#sf-agent').value = key;
        }
        $('#sf-evidence').hidden = true;
        render();
    }
    $('#sf-agent').addEventListener('change', (e) => choose(e.target.value));
    all('[data-sf-open]').forEach((b) => b.addEventListener('click', () => choose(b.dataset.sfOpen)));
    all('[data-sf-answer]').forEach((b) => b.addEventListener('click', () => {
        if (b.closest('[data-sf-quiz]').dataset.sfQuiz !== active || count() === 4 || b.closest('[data-sf-question]').hidden) {
            return;
        }
        if (b.dataset.sfAnswer !== '1') { $(active === 'ghost' ? '#sf-ghost-feedback' : active === 'director-secret' ? '#sf-director-feedback' : '#sf-feedback').textContent = 'Not quite — try again.'; return; }
        state[active] = count() + 1;
        save();
        render();
        $(active === 'ghost' ? '#sf-ghost-feedback' : active === 'director-secret' ? '#sf-director-feedback' : '#sf-feedback').textContent = 'Correct!';
    }));
    function resetFile() {
        state[active + '-previous-set'] = questionSet().rounds.map(round => round.index);
        delete state[active + '-question-set'];
        delete state[active];
        delete state[active + '-opinion'];
        if (active === 'director-secret') {
            delete state.weddingDiscovered;
        }
        save();
        $('#sf-evidence').hidden = true;
        $('#sf-detail').hidden = true;
        $(active === 'ghost' ? '#sf-ghost-vocab' : active === 'director-secret' ? '#sf-director-vocab' : '#sf-vocab').textContent = 'Select Russian vocabulary to hear its meaning.';
        $('#sf-opinion-feedback').textContent = '';
        render();
        $(active === 'ghost' ? '#sf-ghost-reset' : active === 'director-secret' ? '#sf-investigation-reset' : '#sf-reset').focus();
    }
    $('#sf-reset').addEventListener('click', resetFile);
    $('#sf-ghost-reset').addEventListener('click', resetFile);
    $('#sf-ghost-close').addEventListener('click', () => choose($('#sf-agent').value));
    $('#sf-ghost-evidence-open').addEventListener('click', openEvidence);
    $('#sf-director-evidence-open').addEventListener('click', openEvidence);
    $('#sf-director-close').addEventListener('click', () => choose($('#sf-agent').value));
    $('#sf-investigation-reset').addEventListener('click', resetFile);
    $('#sf-evidence-reset').addEventListener('click', resetFile);
    $('#sf-detail-reset').addEventListener('click', () => {
        $('#sf-detail').hidden = true;
    });
    $('#sf-detail-close').addEventListener('click', () => { $('#sf-detail').hidden = true; });
    all('.sf-word').forEach((b) => b.addEventListener('click', () => { $(active === 'ghost' ? '#sf-ghost-vocab' : active === 'director-secret' ? '#sf-director-vocab' : '#sf-vocab').textContent = b.textContent + ' — ' + b.dataset.sfMeaning; speakRussian(b.textContent); }));
    const evidence = [
    [
        "Dinner",
        "Она ужинает с офицером.",
        "She is having dinner with an officer."
    ],
    [
        "Embassy",
        "Она была в посольстве.",
        "She was at the embassy."
    ],
    [
        "Missing document",
        "Где документ?",
        "Where is the document?"
    ],
    [
        "Second passport",
        "У неё два паспорта.",
        "She has two passports."
    ],
    [
        "Bank account",
        "Откуда деньги?",
        "Where is the money from?"
    ],
    [
        "Conversation",
        "Он ничего не знает.",
        "He knows nothing."
    ],
    [
        "Old photograph",
        "Кто этот мужчина?",
        "Who is this man?"
    ],
    [
        "Fishing trip",
        "Они друзья.",
        "They are friends."
    ],
    [
        "Spy Academy",
        "Они учились вместе.",
        "They studied together."
    ],
    [
        "Secret wedding",
        "Она жена директора.",
        "She is the Director’s wife."
    ]
];
    all('[data-sf-evidence]').forEach((b) => b.addEventListener('click', () => {
        const i = Number(b.dataset.sfEvidence);
        const [title, russian, english] = evidence[i];
        if (i === 9) { state.weddingDiscovered = true; save(); }
        $('#sf-detail-title').textContent = title;
        $('#sf-chapel').hidden = i !== 2;
        $('#sf-caption').textContent = i === 2 ? (state.weddingDiscovered ? 'This photograph was taken one week before her wedding to the Director!' : 'This photograph was taken one week before a secret wedding.') : i === 9 ? 'The Russian officer was the best man. The Director knows about the evidence; she does not know that he knows.' : '';
        $('#sf-detail-russian').textContent = russian;
        $('#sf-detail-english').textContent = english;
        $('#sf-detail').hidden = false;
    }));
    $('#sf-detail-russian').addEventListener('click', (e) => speakRussian(e.target.textContent));
    all('[data-sf-opinion]').forEach((b) => b.addEventListener('click', () => {
        speakRussian(b.textContent);
        state[active + '-opinion'] = b.textContent + ' — Your assessment is recorded. The evidence is inconclusive. Продолжение следует… — To be continued…';
        save();
        $('#sf-opinion-feedback').textContent = state[active + '-opinion'];
    }));
    $('#sf-reopen').addEventListener('click', openEvidence);
    $('#sf-back-agent').addEventListener('click', () => choose($('#sf-agent').value));
    render();
})();

// Door IV — bilingual briefing/debrief cycle. All controls are authored in HTML.
(() => {
    const root = document.getElementById('shadow-content-1');
    if (!root) {
        return;
    }
    const get = (id) => document.getElementById(id);
    const pages = [...root.querySelectorAll('[data-ib-page]')];
    let page = 0;
    let language = 'en';
    try {
        page = Number(localStorage.getItem('gi-briefing-page')) || 0;
    } catch (error) {
        page = 0;
    }
    page = Math.max(0, Math.min(3, Math.floor(page)));
    function stopAudio() {
        if ('speechSynthesis' in window) {
            speechSynthesis.cancel();
        }
    }
    function render() {
        const debrief = page % 2 === 1;
        const label = debrief ? 'debrief' : 'briefing';
        get('ib-scene').classList.toggle('ib-debrief', debrief);
        get('shadow-title-1').textContent = debrief ? 'The Director’s Daily Debrief' : 'The Director’s Daily Briefing';
        get('ib-en').textContent = `See the ${label} in English`;
        get('ib-ru').textContent = `See the ${label} in Russian`;
        get('ib-en').setAttribute('aria-pressed', String(language === 'en'));
        get('ib-ru').setAttribute('aria-pressed', String(language === 'ru'));
        get('ib-next').textContent = debrief ? 'Go Back to the Briefing' : 'Go to the Debrief';
        pages.forEach((item, index) => {
            item.hidden = index !== page;
            item.querySelectorAll('[data-ib-lang]').forEach((block) => {
                block.hidden = block.dataset.ibLang !== language;
            });
        });
        get('ib-support').hidden = language !== 'ru';
        get('ib-gloss').textContent = 'Select any Russian word.';
        get('ib-reading').scrollTop = 0;
    }
    function speak(text, rate) {
        if (!('speechSynthesis' in window)) {
            get('ib-gloss').textContent += ' — Audio unavailable in this browser.';
            return;
        }
        stopAudio();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ru-RU';
        utterance.rate = rate;
        const voice = speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith('ru'));
        if (voice) {
            utterance.voice = voice;
        }
        speechSynthesis.speak(utterance);
    }
    get('ib-document').addEventListener('click', () => {
        get('ib-panel').hidden = false;
        render();
        get('ib-en').focus();
    });
    get('ib-close').addEventListener('click', () => {
        stopAudio();
        get('ib-panel').hidden = true;
        get('ib-document').focus();
    });
    root.querySelector('.shadow-return').addEventListener('click', () => {
        stopAudio();
        get('ib-panel').hidden = true;
    });
    ['en', 'ru'].forEach((lang) => {
        get(`ib-${lang}`).addEventListener('click', () => {
            stopAudio();
            language = lang;
            render();
        });
    });
    root.querySelectorAll('.ib-word').forEach((word) => {
        word.addEventListener('click', () => {
            get('ib-gloss').textContent = `${word.textContent} — ${word.dataset.meaning}`;
            speak(word.textContent, .86);
        });
    });
    function readAll(rate) {
        const words = [...pages[page].querySelectorAll('.ib-word')];
        speak(words.map((word) => word.textContent).join(' '), rate);
    }
    get('ib-listen').addEventListener('click', () => readAll(.9));
    get('ib-slow').addEventListener('click', () => readAll(.6));
    get('ib-next').addEventListener('click', () => {
        stopAudio();
        page = (page + 1) % pages.length;
        language = 'en';
        try {
            localStorage.setItem('gi-briefing-page', String(page));
        } catch (error) {
            // Navigation remains available when storage is blocked.
        }
        render();
    });
    const discussion = get('ib-discussion');
    const turns = [...discussion.querySelectorAll('.ib-turn')];
    let step = 0;
    let answered = false;
    function currentTurns() {
        return turns.filter((turn) => Number(turn.dataset.discPage) === page);
    }
    function showTurn() {
        stopAudio();
        answered = false;
        const active = currentTurns()[step];
        turns.forEach((turn) => {
            turn.hidden = turn !== active;
            turn.querySelector('.ib-dialogue-en').hidden = true;
        });
        get('ib-disc-english').textContent = 'Reveal English';
        get('ib-disc-note').textContent = 'Select a Russian word to explore its meaning and form.';
        get('ib-disc-prev').disabled = step === 0;
        get('ib-disc-next').disabled = Boolean(active.querySelector('.ib-response'));
        get('ib-disc-next').textContent = step === currentTurns().length - 1 ? 'Finish Discussion' : 'Next Speaker';
    }
    function closeDiscussion() {
        stopAudio();
        discussion.hidden = true;
        get('ib-document').hidden = false;
        get('ib-panel').hidden = false;
    }
    get('ib-disc-start').addEventListener('click', () => {
        step = 0;
        get('ib-panel').hidden = true;
        get('ib-document').hidden = true;
        discussion.hidden = false;
        showTurn();
    });
    get('ib-disc-close').addEventListener('click', closeDiscussion);
    get('ib-disc-prev').addEventListener('click', () => {
        if (step > 0) {
            step--;
            showTurn();
        }
    });
    get('ib-disc-next').addEventListener('click', () => {
        if (step === currentTurns().length - 1) {
            closeDiscussion();
        } else {
            step++;
            showTurn();
        }
    });
    get('ib-disc-english').addEventListener('click', () => {
        const english = currentTurns()[step].querySelector('.ib-dialogue-en');
        english.hidden = !english.hidden;
        get('ib-disc-english').textContent = english.hidden ? 'Reveal English' : 'Hide English';
    });
    function readTurn(rate) {
        const words = [...currentTurns()[step].querySelectorAll('.ib-dialogue-word')];
        speak(words.map((word) => word.textContent).join(' '), rate);
    }
    get('ib-disc-listen').addEventListener('click', () => readTurn(.9));
    get('ib-disc-slow').addEventListener('click', () => readTurn(.6));
    discussion.querySelectorAll('.ib-dialogue-word').forEach((word) => {
        word.addEventListener('click', () => {
            get('ib-disc-note').textContent = `${word.textContent} — ${word.dataset.note}`;
            speak(word.textContent, .86);
        });
    });
    discussion.querySelectorAll('[data-disc-answer]').forEach((button) => {
        button.addEventListener('click', () => {
            speak(button.textContent, .86);
            answered = button.dataset.discAnswer === 'true';
            get('ib-disc-note').textContent = answered ? 'Correct! Well done.' : 'Not quite. Listen again and try another response.';
            get('ib-disc-next').disabled = !answered;
        });
    });
    root.querySelector('.shadow-return').addEventListener('click', () => {
        discussion.hidden = true;
        get('ib-document').hidden = false;
    });
    render();
})();
