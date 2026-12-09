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
            ".phase-banner"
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

tabs.forEach((t) => {

    t.addEventListener("click", () => {

        document
            .querySelector(
                `#${t.dataset.stage}-banner`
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

const exploreHallway =
    document.querySelector("#explore-hallway");

const explorePersonalRoom =
    document.querySelector("#explore-personal");


// Open Door 1 — Make It More Personal
document
    .querySelector('.explore-door[data-door="personal"]')
    ?.addEventListener("click", () => {

        if (exploreHallway) {
            exploreHallway.hidden = true;
        }

        if (explorePersonalRoom) {
            explorePersonalRoom.hidden = false;

            explorePersonalRoom.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }

    });


// Return from Door 1 to the EXPLORE hallway
document
    .querySelectorAll("#explore-personal .explore-return-hallway")
    .forEach((button) => {

        button.addEventListener("click", () => {

            if (explorePersonalRoom) {
                explorePersonalRoom.hidden = true;
            }

            if (exploreHallway) {
                exploreHallway.hidden = false;

                exploreHallway.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }

        });

    });

// ==================================================
// EXPLORE — DOOR 1 DISCOVERY ONE
// REVEAL THE MEANING
// ==================================================

const personalReveal1 =
    document.querySelector("#personal-reveal-1");

const personalMeaning1 =
    document.querySelector("#personal-meaning-1");

const personalExploreMore1 =
    document.querySelector("#personal-explore-more-1");

const personalQuestionWordsExplorer =
    document.querySelector("#personal-question-words-explorer");

const personalPrediction1 =
    document.querySelector("#personal-prediction-1");

personalReveal1?.addEventListener("click", () => {
    if (!personalMeaning1) return;
    personalMeaning1.hidden = false;
});

// ==================================================
// EXPLORE — DOOR 1
// EXPLORE MORE — QUESTION WORD FAMILY
// ==================================================

personalExploreMore1?.addEventListener("click", () => {
    if (!personalQuestionWordsExplorer) return;

    const willShow = personalQuestionWordsExplorer.hidden;
    personalQuestionWordsExplorer.hidden = !willShow;
    personalExploreMore1.textContent = willShow ? "Close Explore More" : "🍬 Explore More";

    if (willShow) {
        personalQuestionWordsExplorer.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
});

const personalQuestionWordDetails = {
    "что": { word: "Что?", meaning: "What?", example: "Что это?", english: "What is this?", note: "Use it when you are asking what something is." },
    "как": { word: "Как?", meaning: "How?", example: "Как вас зовут?", english: "What is your name?", note: "This is the featured question word in Door 1. You already know it from asking someone's name.", featured: true },
    "когда": { word: "Когда?", meaning: "When?", example: "Когда?", english: "When?", note: "Use it when you are asking about time." },
    "почему": { word: "Почему?", meaning: "Why?", example: "Почему?", english: "Why?", note: "Use it when you want to know the reason." },
    "откуда": { word: "Откуда?", meaning: "From where?", example: "Откуда вы?", english: "Where are you from?", note: "It points toward where someone or something comes from." },
    "кто": { word: "Кто?", meaning: "Who?", example: "Кто это?", english: "Who is this?", note: "Use it when you are asking about a person." },
    "куда": { word: "Куда?", meaning: "Where to?", example: "Куда?", english: "Where to?", note: "It points toward a destination or direction." },
    "где": { word: "Где?", meaning: "Where?", example: "Где вы живёте?", english: "Where do you live?", note: "Use it when you are asking where someone or something is." },
    "сколько": { word: "Сколько?", meaning: "How many / how much?", example: "Сколько?", english: "How many? / How much?", note: "Use it when you are asking about an amount or number." }
};

const personalQuestionWordInfo =
    document.querySelector("#personal-question-word-info");

const personalKakCandy =
    document.querySelector("#personal-kak-candy");

document
    .querySelectorAll("#personal-question-words-explorer .question-word-tile")
    .forEach((button) => {
        button.addEventListener("click", () => {
            document
                .querySelectorAll("#personal-question-words-explorer .question-word-tile")
                .forEach((tile) => tile.classList.remove("selected"));

            button.classList.add("selected");

            const detail =
                personalQuestionWordDetails[button.dataset.personalQuestionWord];

            if (!detail || !personalQuestionWordInfo) return;

            personalQuestionWordInfo.innerHTML = `
                <div class="question-word-info__detail">
                    <h5 lang="ru">${detail.word}</h5>
                    <p class="question-word-info__meaning">${detail.meaning}</p>
                    <div class="question-word-info__example">
                        <strong lang="ru">${detail.example}</strong>
                        <span>${detail.english}</span>
                    </div>
                    <p class="question-word-info__note">${detail.note}</p>
                    ${detail.featured ? '<button type="button" class="question-word-info__candy-button" id="open-personal-kak-candy">🍬 Unlock the Grammar Candy</button>' : ''}
                </div>`;

            document
                .querySelector("#open-personal-kak-candy")
                ?.addEventListener("click", () => {
                    if (!personalKakCandy) return;
                    personalKakCandy.hidden = false;
                    personalKakCandy.scrollIntoView({ behavior: "smooth", block: "nearest" });
                });
        });
    });

// ==================================================
// EXPLORE — DOOR 1
// КАК? GRAMMAR CANDY — INFORMAL / FORMAL SWITCH
// ==================================================

const personalKakGraphic =
    document.querySelector("#personal-kak-candy-graphic");

const personalKakListen =
    document.querySelector("#personal-kak-listen");

const personalKakStates = {
    informal: {
        src: "../../Images/grammar-candy-YOU-informal_explanation.svg",
        alt: "Informal Grammar Candy card explaining Как тебя зовут?",
        speak: "Как тебя зовут?"
    },
    formal: {
        src: "../../Images/grammar-candy-YOU-formal_explanation.svg",
        alt: "Formal Grammar Candy card explaining Как вас зовут?",
        speak: "Как вас зовут?"
    }
};

function setPersonalKakState(register, animate = true) {
    const state = personalKakStates[register];
    if (!state) return;

    document
        .querySelectorAll(".personal-kak-choice")
        .forEach((button) => {
            button.classList.toggle("selected", button.dataset.kakRegister === register);
        });

    if (personalKakListen) {
        personalKakListen.dataset.speak = state.speak;
    }

    if (!personalKakGraphic) return;

    const applyGraphic = () => {
        personalKakGraphic.src = state.src;
        personalKakGraphic.alt = state.alt;
        personalKakGraphic.classList.remove("is-changing");
    };

    if (animate) {
        personalKakGraphic.classList.add("is-changing");
        window.setTimeout(applyGraphic, 140);
    } else {
        applyGraphic();
    }
}

document.querySelectorAll(".personal-kak-choice").forEach((button) => {
    button.addEventListener("click", () => {
        setPersonalKakState(button.dataset.kakRegister, true);
    });
});

document.querySelector("#personal-kak-reset")?.addEventListener("click", () => {
    setPersonalKakState("informal", false);

    if (personalKakCandy) {
        personalKakCandy.hidden = true;
    }
});

// ==================================================
// EXPLORE — DOOR 1 - RESTORE THIS DOOR
// ==================================================

document
    .querySelectorAll("#explore-personal .explore-reset-room")
    .forEach((button) => {
        button.addEventListener("click", () => {
            if (personalPrediction1) {
                personalPrediction1.value = "";
            }

            if (personalMeaning1) {
                personalMeaning1.hidden = true;
            }

            if (personalQuestionWordsExplorer) {
                personalQuestionWordsExplorer.hidden = true;
            }

            if (personalExploreMore1) {
                personalExploreMore1.textContent = "🍬 Explore More";
            }

            if (personalQuestionWordInfo) {
                personalQuestionWordInfo.innerHTML = `
                    <div class="question-word-info__prompt">
                        <span class="question-word-info__icon">?</span>
                        <strong>Select a Question Word</strong>
                        <p>You'll see what it means, a short example, and how it's used.</p>
                    </div>`;
            }

            document
                .querySelectorAll("#personal-question-words-explorer .question-word-tile")
                .forEach((tile) => tile.classList.remove("selected"));

            setPersonalKakState("informal", false);

            if (personalKakCandy) {
                personalKakCandy.hidden = true;
            }
        });
    });


// ==================================================
// EXPLORE — DOOR 2 - MEET SOMEONE NEW
// ==================================================

const explorePeopleRoom =
    document.querySelector("#explore-people");


// Open Door 2 — Meet Someone New
document
    .querySelector('.explore-door[data-door="people"]')
    ?.addEventListener("click", () => {

        if (exploreHallway) {
            exploreHallway.hidden = true;
        }

        if (explorePeopleRoom) {
            explorePeopleRoom.hidden = false;

            explorePeopleRoom.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }

    });


// Return from Door 2 to the EXPLORE hallway
document
    .querySelectorAll("#explore-people .explore-return-hallway")
    .forEach((button) => {

        button.addEventListener("click", () => {

            if (explorePeopleRoom) {
                explorePeopleRoom.hidden = true;
            }

            if (exploreHallway) {
                exploreHallway.hidden = false;

                exploreHallway.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }

        });

    });

// ==================================================
// EXPLORE — DOOR 2
// DISCOVERY ONE — PREDICT AND REVEAL
// ==================================================

const peoplePatternPrediction1 =
    document.querySelector("#people-pattern-prediction-1");

const peoplePatternCheck1 =
    document.querySelector("#people-pattern-check-1");

const peoplePatternFeedback1 =
    document.querySelector("#people-pattern-feedback-1");

const peopleDiscoveryMeaning1 =
    document.querySelector("#people-discovery-meaning-1");

function revealPeoplePattern1() {

    if (!peoplePatternPrediction1 || !peopleDiscoveryMeaning1) {
        return;
    }

    const prediction =
        peoplePatternPrediction1.value.trim();

    if (!prediction) {

        if (peoplePatternFeedback1) {
            peoplePatternFeedback1.textContent =
                "Make a prediction first. There is no penalty for being unsure.";
        }

        peoplePatternPrediction1.focus();
        return;
    }

    if (peoplePatternFeedback1) {
        peoplePatternFeedback1.textContent =
            "Now compare your prediction with the pattern you discovered.";
    }

    peopleDiscoveryMeaning1.hidden = false;

    peopleDiscoveryMeaning1.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}

peoplePatternCheck1?.addEventListener(
    "click",
    revealPeoplePattern1
);

peoplePatternPrediction1?.addEventListener(
    "keydown",
    (event) => {

        if (event.key === "Enter") {
            event.preventDefault();
            revealPeoplePattern1();
        }

    }
);


// ==================================================
// EXPLORE — DOOR 2
// DISCOVERY TWO — PREDICT AND REVEAL
// ==================================================

const peoplePatternPrediction2 =
    document.querySelector("#people-pattern-prediction-2");

const peoplePatternCheck2 =
    document.querySelector("#people-pattern-check-2");

const peoplePatternFeedback2 =
    document.querySelector("#people-pattern-feedback-2");

const peopleDiscoveryMeaning2 =
    document.querySelector("#people-discovery-meaning-2");


function revealPeoplePattern2() {

    if (!peoplePatternPrediction2 || !peopleDiscoveryMeaning2) {
        return;
    }

    const prediction =
        peoplePatternPrediction2.value.trim();

    if (!prediction) {

        if (peoplePatternFeedback2) {
            peoplePatternFeedback2.textContent =
                "Make a prediction first. There is no penalty for being unsure.";
        }

        peoplePatternPrediction2.focus();
        return;
    }

    if (peoplePatternFeedback2) {
        peoplePatternFeedback2.textContent =
            "Now compare your prediction with the pattern you discovered.";
    }

    peopleDiscoveryMeaning2.hidden = false;

    peopleDiscoveryMeaning2.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}


peoplePatternCheck2?.addEventListener(
    "click",
    revealPeoplePattern2
);


peoplePatternPrediction2?.addEventListener(
    "keydown",
    (event) => {

        if (event.key === "Enter") {
            event.preventDefault();
            revealPeoplePattern2();
        }

    }
);

// ==================================================
// EXPLORE — DOOR 2
// DISCOVERY THREE — PREDICT AND REVEAL
// ==================================================

const peoplePrediction3 =
    document.querySelector("#people-prediction-3");

const peopleReveal3 =
    document.querySelector("#people-reveal-3");

const peopleMeaning3 =
    document.querySelector("#people-meaning-3");

const peopleGrammarCandy3 =
    document.querySelector("#people-grammar-candy-3");


function revealPeopleDiscovery3() {

    if (!peoplePrediction3 || !peopleMeaning3) {
        return;
    }

    const prediction =
        peoplePrediction3.value.trim();

    if (!prediction) {

        peoplePrediction3.placeholder =
            "Make a prediction first. There is no penalty for being unsure.";

        peoplePrediction3.focus();
        return;
    }

    peopleMeaning3.hidden = false;

    if (peopleGrammarCandy3) {
        peopleGrammarCandy3.hidden = false;
    }

    peopleMeaning3.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}


peopleReveal3?.addEventListener(
    "click",
    revealPeopleDiscovery3
);

// ==================================================
// EXPLORE — DOOR 2
// DISCOVERY THREE — GRAMMAR CANDY
// ==================================================

const peopleGrammarExplanation3 =
    document.querySelector("#people-grammar-explanation-3");


peopleGrammarCandy3?.addEventListener("click", () => {

    if (!peopleGrammarExplanation3) {
        return;
    }

    peopleGrammarExplanation3.hidden = false;

    peopleGrammarExplanation3.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });

});

// ==================================================
// EXPLORE — DOOR 2
// RESTORE THIS DOOR
// ==================================================

document
    .querySelectorAll("#explore-people .explore-reset-room")
    .forEach((button) => {

        button.addEventListener("click", () => {

            // Stop any Russian audio that may be playing.
            window.speechSynthesis?.cancel?.();


            // ------------------------------------------
            // DISCOVERY ONE
            // ------------------------------------------

            if (peoplePatternPrediction1) {
                peoplePatternPrediction1.value = "";
            }

            if (peoplePatternFeedback1) {
                peoplePatternFeedback1.textContent = "";
            }

            if (peopleDiscoveryMeaning1) {
                peopleDiscoveryMeaning1.hidden = true;
            }


            // ------------------------------------------
            // DISCOVERY TWO
            // ------------------------------------------

            if (peoplePatternPrediction2) {
                peoplePatternPrediction2.value = "";
            }

            if (peoplePatternFeedback2) {
                peoplePatternFeedback2.textContent = "";
            }

            if (peopleDiscoveryMeaning2) {
                peopleDiscoveryMeaning2.hidden = true;
            }


            // ------------------------------------------
            // DISCOVERY THREE
            // ------------------------------------------

            if (peoplePrediction3) {
                peoplePrediction3.value = "";
                peoplePrediction3.placeholder =
                    "Type your prediction here";
            }

            if (peopleMeaning3) {
                peopleMeaning3.hidden = true;
            }

            if (peopleGrammarCandy3) {
                peopleGrammarCandy3.hidden = true;
            }

            if (peopleGrammarExplanation3) {
                peopleGrammarExplanation3.hidden = true;
            }


            // ------------------------------------------
            // RETURN TO THE TOP OF DOOR 2
            // ------------------------------------------

            if (explorePeopleRoom) {

                explorePeopleRoom.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

            }

        });

    });

const exploreMoreIsButton = document.getElementById("people-explore-more-is");
const exploreMoreIsReveal = document.getElementById("people-explore-more-is-reveal");

if (exploreMoreIsButton && exploreMoreIsReveal) {
    exploreMoreIsButton.addEventListener("click", () => {
        const isHidden = exploreMoreIsReveal.hasAttribute("hidden");

        if (isHidden) {
            exploreMoreIsReveal.removeAttribute("hidden");
            exploreMoreIsButton.textContent = "🍬 Hide Grammar";
        } else {
            exploreMoreIsReveal.setAttribute("hidden", "");
            exploreMoreIsButton.textContent = "🍬 Explore More";
        }
    });
}


// ==================================================
// EXPLORE — DOOR 3
// WHERE COULD THE CONVERSATION GO?
// ==================================================

const exploreConversationRoom =
    document.querySelector("#explore-conversation");


// Open Door 3 — Where Could the Conversation Go?
document
    .querySelector('.explore-door[data-door="conversation"]')
    ?.addEventListener("click", () => {

        if (exploreHallway) {
            exploreHallway.hidden = true;
        }

        if (exploreConversationRoom) {
            exploreConversationRoom.hidden = false;

            exploreConversationRoom.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }

    });


// Return from Door 3 to the EXPLORE hallway
document
    .querySelectorAll("#explore-conversation .explore-return-hallway")
    .forEach((button) => {

        button.addEventListener("click", () => {

            if (exploreConversationRoom) {
                exploreConversationRoom.hidden = true;
            }

            if (exploreHallway) {
                exploreHallway.hidden = false;

                exploreHallway.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }

        });

    });


// ==================================================
// DOOR 3 — PREDICTION / REVEAL HELPER
// ==================================================

function wireConversationReveal(predictionId, revealId, meaningId) {

    const prediction =
        document.querySelector(`#${predictionId}`);

    const revealButton =
        document.querySelector(`#${revealId}`);

    const meaning =
        document.querySelector(`#${meaningId}`);

    revealButton?.addEventListener("click", () => {

        if (!prediction || !meaning) {
            return;
        }

        if (!prediction.value.trim()) {
            prediction.placeholder =
                "Make a prediction first — there is no penalty for being unsure.";

            prediction.focus();
            return;
        }

        meaning.hidden = false;

        meaning.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });

    });
}


wireConversationReveal(
    "conversation-prediction-1",
    "conversation-reveal-1",
    "conversation-meaning-1"
);

wireConversationReveal(
    "conversation-prediction-2",
    "conversation-reveal-2",
    "conversation-meaning-2"
);

wireConversationReveal(
    "conversation-prediction-3",
    "conversation-reveal-3",
    "conversation-meaning-3"
);


// ==================================================
// DOOR 3 — DISCOVERY ONE
// EXPLORE MORE — QUESTION-WORD FAMILY
// ==================================================

const conversationExploreMore1 =
    document.querySelector("#conversation-explore-more-1");

const conversationExploreMoreReveal1 =
    document.querySelector("#conversation-explore-more-reveal-1");

conversationExploreMore1?.addEventListener("click", () => {

    if (!conversationExploreMoreReveal1) return;

    const willShow = conversationExploreMoreReveal1.hidden;
    conversationExploreMoreReveal1.hidden = !willShow;
    conversationExploreMore1.textContent = willShow ? "Close Explore More" : "🍬 Explore More";

    if (willShow) {
        conversationExploreMoreReveal1.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
});

const questionWordDetails = {
    "что": { word: "Что?", meaning: "What?", example: "Что это?", english: "What is this?", note: "Use it when you are asking what something is." },
    "где": { word: "Где?", meaning: "Where?", example: "Где вы живёте?", english: "Where do you live?", note: "This is the featured question word in Door 3.", featured: true },
    "когда": { word: "Когда?", meaning: "When?", example: "Когда?", english: "When?", note: "Use it when you are asking about time." },
    "почему": { word: "Почему?", meaning: "Why?", example: "Почему?", english: "Why?", note: "Use it when you want to know the reason." },
    "откуда": { word: "Откуда?", meaning: "From where?", example: "Откуда вы?", english: "Where are you from?", note: "It points toward where someone or something comes from." },
    "кто": { word: "Кто?", meaning: "Who?", example: "Кто это?", english: "Who is this?", note: "Use it when you are asking about a person." },
    "куда": { word: "Куда?", meaning: "Where to?", example: "Куда?", english: "Where to?", note: "It points toward a destination or direction." },
    "как": { word: "Как?", meaning: "How?", example: "Как вас зовут?", english: "What is your name?", note: "You've already met this question word in the lesson." },
    "сколько": { word: "Сколько?", meaning: "How many / how much?", example: "Сколько?", english: "How many? / How much?", note: "Use it when you are asking about an amount or number." }
};

const questionWordInfo = document.querySelector("#conversation-question-word-info");
const whereCandy = document.querySelector("#conversation-where-candy");

document.querySelectorAll("#conversation-explore-more-reveal-1 .question-word-tile").forEach((button) => {
    button.addEventListener("click", () => {
        document.querySelectorAll("#conversation-explore-more-reveal-1 .question-word-tile").forEach((tile) => tile.classList.remove("selected"));
        button.classList.add("selected");
        const detail = questionWordDetails[button.dataset.questionWord];
        if (!detail || !questionWordInfo) return;
        questionWordInfo.innerHTML = `
            <div class="question-word-info__detail">
                <h5 lang="ru">${detail.word}</h5>
                <p class="question-word-info__meaning">${detail.meaning}</p>
                <div class="question-word-info__example">
                    <strong lang="ru">${detail.example}</strong>
                    <span>${detail.english}</span>
                </div>
                <p class="question-word-info__note">${detail.note}</p>
                ${detail.featured ? '<button type="button" class="question-word-info__candy-button" id="open-where-candy">🍬 Unlock the Grammar Candy</button>' : ''}
            </div>`;

        document.querySelector("#open-where-candy")?.addEventListener("click", () => {
            if (!whereCandy) return;
            whereCandy.hidden = false;
            whereCandy.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
    });
});

const wherePeople = {
    i: { pronoun: "Я", verb: "живу", en: "I" },
    we: { pronoun: "Мы", verb: "живём", en: "We" },
    they: { pronoun: "Они", verb: "живут", en: "They" }
};
const wherePlaces = {
    phoenix: { ru: "в Финиксе.", en: "Phoenix" },
    moscow: { ru: "в Москве.", en: "Moscow" },
    london: { ru: "в Лондоне.", en: "London" }
};
let wherePerson = "i";
let wherePlace = "phoenix";

function updateWhereCandy(animatePattern = false) {
    const person = wherePeople[wherePerson];
    const place = wherePlaces[wherePlace];
    const pronoun = document.querySelector("#where-live-pronoun");
    const verb = document.querySelector("#where-live-verb");
    const placeWord = document.querySelector("#where-live-place");
    const english = document.querySelector("#where-live-english");
    const result = document.querySelector("#where-live-result");
    const listen = document.querySelector("#where-live-listen");
    if (pronoun) pronoun.textContent = person.pronoun;
    if (verb) verb.textContent = person.verb;
    if (placeWord) placeWord.textContent = place.ru;
    if (english) english.textContent = `${person.en} live${wherePerson === "i" || wherePerson === "we" || wherePerson === "they" ? "" : "s"} in ${place.en}.`;
    const russian = `${person.pronoun} ${person.verb} ${place.ru}`;
    if (result) result.textContent = russian;
    if (listen) listen.dataset.speak = russian;
    if (animatePattern) {
        [pronoun, verb].forEach((el) => {
            if (!el) return;
            el.classList.remove("where-pattern-change");
            void el.offsetWidth;
            el.classList.add("where-pattern-change");
        });
    }
}

document.querySelectorAll(".where-person-choice").forEach((button) => {
    button.addEventListener("click", () => {
        wherePerson = button.dataset.person;
        document.querySelectorAll(".where-person-choice").forEach((b) => b.classList.remove("selected"));
        button.classList.add("selected");
        updateWhereCandy(true);
    });
});

document.querySelectorAll(".where-candy-place").forEach((button) => {
    button.addEventListener("click", () => {
        wherePlace = button.dataset.place;
        document.querySelectorAll(".where-candy-place").forEach((b) => b.classList.remove("selected"));
        button.classList.add("selected");
        updateWhereCandy(false);
    });
});

updateWhereCandy();

// Reset only the WHERE Grammar Candy.
document.querySelector("#where-candy-reset")?.addEventListener("click", () => {
    wherePerson = "i";
    wherePlace = "phoenix";
    document.querySelectorAll(".where-person-choice").forEach((button) => {
        button.classList.toggle("selected", button.dataset.person === "i");
    });
    document.querySelectorAll(".where-candy-place").forEach((button) => {
        button.classList.toggle("selected", button.dataset.place === "phoenix");
    });
    updateWhereCandy(true);
    if (whereCandy) whereCandy.hidden = true;
});

// ==================================================
// DOOR 3 — DISCOVERY THREE
// CHOOSE AN AUTHENTIC RESPONSE
// ==================================================

const conversationPersonalResponse =
    document.querySelector("#conversation-personal-response");

const conversationPersonalResponseRussian =
    document.querySelector("#conversation-personal-response-russian");

const conversationPersonalResponseEnglish =
    document.querySelector("#conversation-personal-response-english");

const conversationPersonalResponseListen =
    document.querySelector("#conversation-personal-response-listen");

document
    .querySelectorAll(".conversation-ability__choice")
    .forEach((button) => {

        button.addEventListener("click", () => {

            document
                .querySelectorAll(".conversation-ability__choice")
                .forEach((choice) => {
                    choice.classList.remove("selected");
                });

            button.classList.add("selected");

            const russian =
                button.dataset.response || "";

            const english =
                button.dataset.meaning || "";

            if (conversationPersonalResponseRussian) {
                conversationPersonalResponseRussian.textContent =
                    russian;
            }

            if (conversationPersonalResponseEnglish) {
                conversationPersonalResponseEnglish.textContent =
                    english;
            }

            if (conversationPersonalResponseListen) {
                conversationPersonalResponseListen.dataset.speak =
                    russian;
            }

            if (conversationPersonalResponse) {
                conversationPersonalResponse.hidden = false;
            }

        });

    });


// ==================================================
// DOOR 3 — DISCOVERY THREE
// ESSENTIAL VERBS + ГОВОРИТЬ GRAMMAR CANDY
// ==================================================

const conversationExploreVerbs3 =
    document.querySelector("#conversation-explore-verbs-3");

const essentialVerbsExplorer =
    document.querySelector("#conversation-essential-verbs");

const essentialVerbInfo =
    document.querySelector("#conversation-essential-verb-info");

const speakCandy =
    document.querySelector("#conversation-speak-candy");

conversationExploreVerbs3?.addEventListener("click", () => {
    if (!essentialVerbsExplorer) return;
    const willShow = essentialVerbsExplorer.hidden;
    essentialVerbsExplorer.hidden = !willShow;
    conversationExploreVerbs3.textContent = willShow ? "Close Explore More" : "🍬 Explore More";
    if (willShow) {
        essentialVerbsExplorer.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
});

const essentialVerbDetails = {
    "быть": { word: "быть", meaning: "to be", example: "быть дома", english: "to be at home", note: "Russian has a verb meaning ‘to be,’ even though present-tense sentences often work differently from English." },
    "есть": { word: "есть", meaning: "to eat", example: "Я ем.", english: "I eat / I am eating.", note: "Use it when talking about eating food." },
    "пить": { word: "пить", meaning: "to drink", example: "Я пью.", english: "I drink / I am drinking.", note: "Use it when talking about drinking something." },
    "делать": { word: "делать", meaning: "to do / to make", example: "Что вы делаете?", english: "What are you doing?", note: "A very useful verb for actions and things people do." },
    "говорить": { word: "говорить", meaning: "to speak / to say", example: "Вы говорите по-русски?", english: "Do you speak Russian?", note: "This is the featured verb in Door 3.", featured: true },
    "понимать": { word: "понимать", meaning: "to understand", example: "Я понимаю.", english: "I understand.", note: "Use it when talking about understanding words, ideas, or people." },
    "хотеть": { word: "хотеть", meaning: "to want", example: "Я хочу...", english: "I want...", note: "A high-value verb for saying what you want." },
    "любить": { word: "любить", meaning: "to like / to love", example: "Я люблю...", english: "I like / love...", note: "Use it for people and things you genuinely like or love." },
    "жить": { word: "жить", meaning: "to live", example: "Я живу в Финиксе.", english: "I live in Phoenix.", note: "You've already met this verb while exploring where someone lives." }
};

document.querySelectorAll("#conversation-essential-verbs .essential-verb-tile").forEach((button) => {
    button.addEventListener("click", () => {
        document.querySelectorAll("#conversation-essential-verbs .essential-verb-tile").forEach((tile) => tile.classList.remove("selected"));
        button.classList.add("selected");
        const detail = essentialVerbDetails[button.dataset.verb];
        if (!detail || !essentialVerbInfo) return;
        essentialVerbInfo.innerHTML = `
            <div class="essential-verb-info__detail">
                <h5 lang="ru">${detail.word}</h5>
                <p class="essential-verb-info__meaning">${detail.meaning}</p>
                <div class="essential-verb-info__example">
                    <strong lang="ru">${detail.example}</strong>
                    <span>${detail.english}</span>
                </div>
                <p class="essential-verb-info__note">${detail.note}</p>
                ${detail.featured ? '<button type="button" class="essential-verb-info__candy-button" id="open-speak-candy">🍬 Unlock the Grammar Candy</button>' : ''}
            </div>`;

        document.querySelector("#open-speak-candy")?.addEventListener("click", () => {
            if (!speakCandy) return;
            speakCandy.hidden = false;
            speakCandy.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
    });
});

const speakPeople = {
    i: { pronoun: "Я", verb: "говорю", en: "I" },
    you: { pronoun: "Вы", verb: "говорите", en: "You" },
    we: { pronoun: "Мы", verb: "говорим", en: "We" },
    they: { pronoun: "Они", verb: "говорят", en: "They" }
};

const speakLanguages = {
    russian: { ru: "по-русски.", en: "Russian" },
    english: { ru: "по-английски.", en: "English" },
    spanish: { ru: "по-испански.", en: "Spanish" }
};

let speakPerson = "i";
let speakLanguage = "russian";

function updateSpeakCandy(animatePattern = false) {
    const person = speakPeople[speakPerson];
    const language = speakLanguages[speakLanguage];
    const pronoun = document.querySelector("#speak-live-pronoun");
    const verb = document.querySelector("#speak-live-verb");
    const languageWord = document.querySelector("#speak-live-language");
    const english = document.querySelector("#speak-live-english");
    const listen = document.querySelector("#speak-live-listen");

    if (pronoun) pronoun.textContent = person.pronoun;
    if (verb) verb.textContent = person.verb;
    if (languageWord) languageWord.textContent = language.ru;
    if (english) english.textContent = `${person.en} speak${speakPerson === "i" || speakPerson === "you" || speakPerson === "we" || speakPerson === "they" ? "" : "s"} ${language.en}.`;

    const russian = `${person.pronoun} ${person.verb} ${language.ru}`;
    if (listen) listen.dataset.speak = russian;

    if (animatePattern) {
        [pronoun, verb].forEach((el) => {
            if (!el) return;
            el.classList.remove("speak-pattern-change");
            void el.offsetWidth;
            el.classList.add("speak-pattern-change");
        });
    }
}

document.querySelectorAll(".speak-person-choice").forEach((button) => {
    button.addEventListener("click", () => {
        speakPerson = button.dataset.person;
        document.querySelectorAll(".speak-person-choice").forEach((b) => b.classList.remove("selected"));
        button.classList.add("selected");
        updateSpeakCandy(true);
    });
});

document.querySelectorAll(".speak-language-choice").forEach((button) => {
    button.addEventListener("click", () => {
        speakLanguage = button.dataset.language;
        document.querySelectorAll(".speak-language-choice").forEach((b) => b.classList.remove("selected"));
        button.classList.add("selected");
        updateSpeakCandy(false);
    });
});

updateSpeakCandy();

document.querySelector("#speak-candy-reset")?.addEventListener("click", () => {
    speakPerson = "i";
    speakLanguage = "russian";
    document.querySelectorAll(".speak-person-choice").forEach((button) => {
        button.classList.toggle("selected", button.dataset.person === "i");
    });
    document.querySelectorAll(".speak-language-choice").forEach((button) => {
        button.classList.toggle("selected", button.dataset.language === "russian");
    });
    updateSpeakCandy(true);
    if (speakCandy) speakCandy.hidden = true;
});


// ==================================================
// DOOR 3 — RESTORE THIS DOOR
// ==================================================

document
    .querySelectorAll("#explore-conversation .explore-reset-room")
    .forEach((button) => {

        button.addEventListener("click", () => {

            [
                "#conversation-prediction-1",
                "#conversation-prediction-2",
                "#conversation-prediction-3"
            ].forEach((selector) => {

                const field =
                    document.querySelector(selector);

                if (field) {
                    field.value = "";
                }

            });


            [
                "#conversation-meaning-1",
                "#conversation-meaning-2",
                "#conversation-meaning-3",
                "#conversation-explore-more-reveal-1",
                "#conversation-grammar-reveal-3",
                "#conversation-personal-response"
            ].forEach((selector) => {

                const panel =
                    document.querySelector(selector);

                if (panel) {
                    panel.hidden = true;
                }

            });


            if (conversationExploreMore1) {
                conversationExploreMore1.textContent =
                    "🍬 Explore More";
            }

            if (whereCandy) whereCandy.hidden = true;
            wherePerson = "i";
            wherePlace = "phoenix";
            document.querySelectorAll(".where-person-choice").forEach((b, i) => b.classList.toggle("selected", i === 0));
            document.querySelectorAll(".where-candy-place").forEach((b, i) => b.classList.toggle("selected", i === 0));
            document.querySelectorAll("#conversation-explore-more-reveal-1 .question-word-tile").forEach((b) => b.classList.remove("selected"));
            if (questionWordInfo) {
                questionWordInfo.innerHTML = '<div class="question-word-info__prompt"><span class="question-word-info__icon">?</span><strong>Select a Question Word</strong><p>You\'ll see what it means, a short example, and how it\'s used.</p></div>';
            }
            updateWhereCandy();

            if (conversationExploreVerbs3) {
                conversationExploreVerbs3.textContent = "🍬 Explore More";
            }
            if (essentialVerbsExplorer) essentialVerbsExplorer.hidden = true;
            if (speakCandy) speakCandy.hidden = true;
            speakPerson = "i";
            speakLanguage = "russian";
            document.querySelectorAll(".speak-person-choice").forEach((b) => b.classList.toggle("selected", b.dataset.person === "i"));
            document.querySelectorAll(".speak-language-choice").forEach((b) => b.classList.toggle("selected", b.dataset.language === "russian"));
            document.querySelectorAll("#conversation-essential-verbs .essential-verb-tile").forEach((b) => b.classList.remove("selected"));
            if (essentialVerbInfo) {
                essentialVerbInfo.innerHTML = '<div class="essential-verb-info__prompt"><span class="essential-verb-info__icon">✦</span><strong>Select an Essential Verb</strong><p>You\'ll see what it means, a short example, and how it\'s used.</p></div>';
            }
            updateSpeakCandy();



            document
                .querySelectorAll(".conversation-ability__choice")
                .forEach((choice) => {
                    choice.classList.remove("selected");
                });


            exploreConversationRoom?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        });

    });

// ==================================================
// EXPLORE — DOOR 4
// THE LANGUAGE LABORATORY — CORE
// ==================================================

const exploreRussianRoom =
    document.querySelector("#explore-russian");

const russianReveal1 =
    document.querySelector("#russian-reveal-1");

const russianReveal2 =
    document.querySelector("#russian-reveal-2");

const russianReveal3 =
    document.querySelector("#russian-reveal-3");

const russianResult1 =
    document.querySelector("#russian-result-1");

const russianResult2 =
    document.querySelector("#russian-result-2");

const russianResult3 =
    document.querySelector("#russian-result-3");

const russianBuildParagraph =
    document.querySelector("#russian-build-paragraph");

const russianParagraphStage =
    document.querySelector("#russian-paragraph-stage");

const russianShowMeaning =
    document.querySelector("#russian-show-meaning");

const russianParagraphMeaning =
    document.querySelector("#russian-paragraph-meaning");

const russianReadingAchievement =
    document.querySelector("#russian-reading-achievement");


// Discovery 1 Grammar Candy uses three choice buttons and one shared display area.
const discovery1GrammarCandy =
    document.querySelector("#discovery-1-grammar-candy");

const discovery1GrammarCandyDisplay =
    document.querySelector("#grammar-candy-display-1");


// Open Door 4 — The Language Laboratory
document
    .querySelector('.explore-door[data-door="russian"]')
    ?.addEventListener("click", () => {

        if (exploreHallway) {
            exploreHallway.hidden = true;
        }

        if (exploreRussianRoom) {
            exploreRussianRoom.hidden = false;

            exploreRussianRoom.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }

    });


// Return from Door 4 to the EXPLORE hallway
document
    .querySelectorAll("#explore-russian .explore-return-hallway")
    .forEach((button) => {

        button.addEventListener("click", () => {

            if (exploreRussianRoom) {
                exploreRussianRoom.hidden = true;
            }

            if (exploreHallway) {
                exploreHallway.hidden = false;

                exploreHallway.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }

        });

    });


// ==================================================
// DOOR 4 — DISCOVERY 1 & 2
// DRAG-AND-DROP THOUGHT ORDERING
// ==================================================

const languageLabOrderingChallenges =
    [...document.querySelectorAll(".language-lab__ordering")];


function shuffleLanguageLabPieces(challenge) {

    const bank =
        challenge?.querySelector('[data-role="bank"]');

    if (!bank) {
        return;
    }

    const pieces =
        [...challenge.querySelectorAll(".language-lab__drag-piece")];

    // Keep shuffling until the starting order is not already the answer.
    const expected =
        (challenge.dataset.answer || "").split("|");

    let shuffled = [...pieces];

    for (let attempt = 0; attempt < 12; attempt++) {
        shuffled = [...pieces].sort(() => Math.random() - 0.5);

        const keys =
            shuffled.map((piece) => piece.dataset.key);

        if (keys.join("|") !== expected.join("|")) {
            break;
        }
    }

    shuffled.forEach((piece) => {
        piece.classList.remove("is-correct", "is-dragging");
        bank.appendChild(piece);
    });
}


function updateLanguageLabPlaceholder(challenge) {

    const sequence =
        challenge?.querySelector('[data-role="sequence"]');

    const placeholder =
        sequence?.querySelector(".language-lab__drop-placeholder");

    if (!sequence || !placeholder) {
        return;
    }

    const hasPieces =
        Boolean(sequence.querySelector(".language-lab__drag-piece"));

    placeholder.hidden = hasPieces;
}


function moveLanguageLabPiece(piece, container, beforePiece = null) {

    if (!piece || !container) {
        return;
    }

    if (beforePiece && beforePiece !== piece) {
        container.insertBefore(piece, beforePiece);
    } else {
        container.appendChild(piece);
    }

    const challenge =
        container.closest(".language-lab__ordering");

    if (challenge) {
        updateLanguageLabPlaceholder(challenge);

        const feedback =
            challenge.querySelector(".language-lab__ordering-feedback");

        if (feedback) {
            feedback.textContent = "";
            feedback.className = "language-lab__ordering-feedback";
        }
    }
}


languageLabOrderingChallenges.forEach((challenge) => {

    const bank =
        challenge.querySelector('[data-role="bank"]');

    const sequence =
        challenge.querySelector('[data-role="sequence"]');

    const checkButton =
        challenge.querySelector(".language-lab__check-order");

    const showButton =
        challenge.querySelector(".language-lab__show-order");

    const feedback =
        challenge.querySelector(".language-lab__ordering-feedback");

    const revealButton =
        challenge.id === "russian-ordering-1"
            ? russianReveal1
            : russianReveal2;

    let draggedPiece = null;

    const pieces =
        [...challenge.querySelectorAll(".language-lab__drag-piece")];

    pieces.forEach((piece) => {

        piece.addEventListener("dragstart", () => {
            draggedPiece = piece;
            piece.classList.add("is-dragging");
        });

        piece.addEventListener("dragend", () => {
            piece.classList.remove("is-dragging");
            draggedPiece = null;
            bank?.classList.remove("is-drag-over");
            sequence?.classList.remove("is-drag-over");
        });

        // Click is a keyboard/mouse fallback: bank -> sequence, sequence -> bank.
        piece.addEventListener("click", () => {

            if (piece.parentElement === bank) {
                moveLanguageLabPiece(piece, sequence);
            } else {
                moveLanguageLabPiece(piece, bank);
            }
        });

    });


    [bank, sequence].forEach((container) => {

        if (!container) {
            return;
        }

        container.addEventListener("dragover", (event) => {
            event.preventDefault();
            container.classList.add("is-drag-over");
        });

        container.addEventListener("dragleave", (event) => {
            if (!container.contains(event.relatedTarget)) {
                container.classList.remove("is-drag-over");
            }
        });

        container.addEventListener("drop", (event) => {
            event.preventDefault();
            container.classList.remove("is-drag-over");

            if (!draggedPiece) {
                return;
            }

            const targetPiece =
                event.target.closest(".language-lab__drag-piece");

            if (targetPiece && targetPiece !== draggedPiece && targetPiece.parentElement === container) {

                const rect =
                    targetPiece.getBoundingClientRect();

                const before =
                    event.clientY < rect.top + rect.height / 2 ||
                    (Math.abs(event.clientY - (rect.top + rect.height / 2)) < rect.height / 3 &&
                        event.clientX < rect.left + rect.width / 2);

                if (before) {
                    moveLanguageLabPiece(draggedPiece, container, targetPiece);
                } else {
                    moveLanguageLabPiece(draggedPiece, container, targetPiece.nextElementSibling);
                }

            } else {
                moveLanguageLabPiece(draggedPiece, container);
            }
        });

    });


    checkButton?.addEventListener("click", () => {

        const expected =
            (challenge.dataset.answer || "").split("|");

        const actual =
            [...sequence.querySelectorAll(".language-lab__drag-piece")]
                .map((piece) => piece.dataset.key);

        const allPlaced =
            actual.length === expected.length;

        const correct =
            allPlaced && expected.every((key, index) => key === actual[index]);

        if (correct) {

            feedback.textContent =
                "You connected the ideas. Now watch what Russian can do with them.";

            feedback.className =
                "language-lab__ordering-feedback good";

            sequence
                .querySelectorAll(".language-lab__drag-piece")
                .forEach((piece) => piece.classList.add("is-correct"));

            checkButton.disabled = true;

            if (showButton) {
                showButton.hidden = true;
            }

            if (revealButton) {
                revealButton.disabled = false;
            }

        } else {

            feedback.textContent = allPlaced
                ? "Not quite — let's try again. Look at the English situation above and check which idea comes next."
                : "Almost there — move every Russian thought into your story, then check the order. Let's try again.";

            feedback.className =
                "language-lab__ordering-feedback bad";

            if (showButton) {
                showButton.hidden = false;
            }
        }

    });


    showButton?.addEventListener("click", () => {

        const expected =
            (challenge.dataset.answer || "").split("|");

        expected.forEach((key) => {
            const piece =
                challenge.querySelector(`.language-lab__drag-piece[data-key="${key}"]`);

            if (piece) {
                sequence.appendChild(piece);
                piece.classList.add("is-correct");
            }
        });

        updateLanguageLabPlaceholder(challenge);

        feedback.textContent =
            "Here is the sequence. Now watch how Russian connects these separate thoughts.";

        feedback.className =
            "language-lab__ordering-feedback good";

        checkButton.disabled = true;
        showButton.hidden = true;

        if (revealButton) {
            revealButton.disabled = false;
        }

    });


    shuffleLanguageLabPieces(challenge);
    updateLanguageLabPlaceholder(challenge);

});


// Reveal each Language Laboratory discovery.
function revealLanguageLabResult(result, button) {

    if (!result) {
        return;
    }

    result.hidden = false;

    if (button) {
        button.disabled = true;
        button.textContent = "Discovery Connected";
    }

    result.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}


russianReveal1?.addEventListener("click", () => {
    revealLanguageLabResult(russianResult1, russianReveal1);
});


russianReveal2?.addEventListener("click", () => {
    revealLanguageLabResult(russianResult2, russianReveal2);
});


russianReveal3?.addEventListener("click", () => {

    revealLanguageLabResult(russianResult3, russianReveal3);

    if (russianBuildParagraph) {
        russianBuildParagraph.hidden = false;
    }
});


// ==================================================
// DOOR 4 — DISCOVERY 1 — GRAMMAR CANDY
// One shared display area; click a Candy again to close it.
// ==================================================

discovery1GrammarCandy
    ?.querySelectorAll(".grammar-candy-choice")
    .forEach((button) => {

        button.addEventListener("click", () => {

            const candyKey = button.dataset.candy;
            const wasActive = button.classList.contains("is-active");

            discovery1GrammarCandy
                .querySelectorAll(".grammar-candy-choice")
                .forEach((choice) => {
                    choice.classList.remove("is-active");
                    choice.setAttribute("aria-pressed", "false");
                });

            discovery1GrammarCandy
                .querySelectorAll("[data-candy-panel]")
                .forEach((panel) => {
                    panel.hidden = true;
                });

            if (wasActive) {
                if (discovery1GrammarCandyDisplay) {
                    discovery1GrammarCandyDisplay.hidden = true;
                }
                return;
            }

            const selectedPanel =
                discovery1GrammarCandy.querySelector(
                    `[data-candy-panel="${candyKey}"]`
                );

            button.classList.add("is-active");
            button.setAttribute("aria-pressed", "true");

            if (selectedPanel) {
                selectedPanel.hidden = false;
            }

            if (discovery1GrammarCandyDisplay) {
                discovery1GrammarCandyDisplay.hidden = false;
            }
        });
    });


// Discovery 1 — collapse whichever Grammar Candy is currently open.
document
    .querySelector("#grammar-candy-collapse-1")
    ?.addEventListener("click", () => {

        discovery1GrammarCandy
            ?.querySelectorAll(".grammar-candy-choice")
            .forEach((choice) => {
                choice.classList.remove("is-active");
                choice.setAttribute("aria-pressed", "false");
            });

        discovery1GrammarCandy
            ?.querySelectorAll("[data-candy-panel]")
            .forEach((panel) => {
                panel.hidden = true;
            });

        if (discovery1GrammarCandyDisplay) {
            discovery1GrammarCandyDisplay.hidden = true;
        }

    });


// Assemble the three discoveries into the final paragraph.
russianBuildParagraph?.addEventListener("click", () => {

    if (!russianParagraphStage) {
        return;
    }

    russianParagraphStage.hidden = false;
    russianBuildParagraph.hidden = true;

    russianParagraphStage.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});


// Reveal the English only after the learner has tried reading the Russian.
russianShowMeaning?.addEventListener("click", () => {

    if (russianParagraphMeaning) {
        russianParagraphMeaning.hidden = false;
    }

    if (russianReadingAchievement) {
        russianReadingAchievement.hidden = false;
    }

    if (russianShowMeaning) {
        russianShowMeaning.disabled = true;
        russianShowMeaning.textContent = "Meaning Revealed";
    }

    russianParagraphMeaning?.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
});


// Restore Door 4 to its original learner state.
document
    .querySelectorAll("#explore-russian .explore-reset-room")
    .forEach((button) => {

        button.addEventListener("click", () => {

            speechSynthesis?.cancel?.();

            // Close Discovery 1 Grammar Candy and clear the selected Candy button.
            discovery1GrammarCandy
                ?.querySelectorAll(".grammar-candy-choice")
                .forEach((choice) => {
                    choice.classList.remove("is-active");
                    choice.setAttribute("aria-pressed", "false");
                });

            discovery1GrammarCandy
                ?.querySelectorAll("[data-candy-panel]")
                .forEach((panel) => {
                    panel.hidden = true;
                });

            if (discovery1GrammarCandyDisplay) {
                discovery1GrammarCandyDisplay.hidden = true;
            }

            [russianResult1, russianResult2, russianResult3].forEach((result) => {
                if (result) {
                    result.hidden = true;
                }
            });

            // Restore both drag-and-drop ordering challenges.
            languageLabOrderingChallenges.forEach((challenge) => {

                const bank =
                    challenge.querySelector('[data-role="bank"]');

                const checkButton =
                    challenge.querySelector(".language-lab__check-order");

                const showButton =
                    challenge.querySelector(".language-lab__show-order");

                const feedback =
                    challenge.querySelector(".language-lab__ordering-feedback");

                challenge
                    .querySelectorAll(".language-lab__drag-piece")
                    .forEach((piece) => {
                        piece.classList.remove("is-correct", "is-dragging");
                        bank?.appendChild(piece);
                    });

                shuffleLanguageLabPieces(challenge);
                updateLanguageLabPlaceholder(challenge);

                if (checkButton) {
                    checkButton.disabled = false;
                }

                if (showButton) {
                    showButton.hidden = true;
                }

                if (feedback) {
                    feedback.textContent = "";
                    feedback.className = "language-lab__ordering-feedback";
                }
            });

            [russianReveal1, russianReveal2, russianReveal3].forEach((revealButton, index) => {
                if (!revealButton) {
                    return;
                }

                // Discovery 1 and 2 must be solved (or shown) before their reveal buttons unlock.
                revealButton.disabled = index < 2;
                revealButton.textContent = [
                    "Connect the Ideas",
                    "Create the Connected Thought",
                    "Explain Why"
                ][index];
            });

            if (russianBuildParagraph) {
                russianBuildParagraph.hidden = true;
            }

            if (russianParagraphStage) {
                russianParagraphStage.hidden = true;
            }

            if (russianParagraphMeaning) {
                russianParagraphMeaning.hidden = true;
            }

            if (russianReadingAchievement) {
                russianReadingAchievement.hidden = true;
            }

            if (russianShowMeaning) {
                russianShowMeaning.disabled = false;
                russianShowMeaning.textContent = "See What It Means";
            }

            exploreRussianRoom?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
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
