"use strict";

// Display the signed-in demo patient's saved scores from this browser.
function initializeWho5History() {
  const panel = document.getElementById("who5-history");
  const list = document.getElementById("who5-history-list");
  const empty = document.getElementById("who5-history-empty");
  const status = document.getElementById("who5-history-status");
  const save = document.getElementById("who5-save-history");
  const clear = document.getElementById("who5-clear-history");
  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
  let key = null;
  let score = null;

  // Read only valid dates and WHO-5 raw scores from the current patient's history.
  function read() {
    const entries = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(entries) ? entries.filter(entry =>
      entry && typeof entry.date === "string" && Number.isFinite(Date.parse(entry.date)) &&
      Number.isInteger(entry.raw) && entry.raw >= 0 && entry.raw <= 25
    ) : [];
  }

  // Put the newest scores first and show both scales beside each date.
  function render(entries) {
    list.replaceChildren();
    for (const entry of entries) {
      const row = document.createElement("li");
      const date = document.createElement("time");
      date.dateTime = entry.date;
      date.textContent = dateFormat.format(new Date(entry.date));
      row.append(date, " · " + (entry.raw * 4) + "% of the maximum score · " + entry.raw + " out of 25");
      list.append(row);
    }
    empty.hidden = entries.length > 0;
    list.hidden = entries.length === 0;
    clear.disabled = entries.length === 0;
  }

  // The sandbox's patient picker changes the launch URL, not the source of the FHIR record.
  function historyServerUrl(serverUrl) {
    const url = serverUrl.replace(/\/$/, "");
    const match = url.match(/^(https:\/\/launch\.smarthealthit\.org\/v\/r4\/sim\/)([A-Za-z0-9_-]+)(\/fhir)$/);
    if (!match) return url;
    try {
      const options = JSON.parse(atob(match[2].replace(/-/g, "+").replace(/_/g, "/")));
      if (!Array.isArray(options) || options[0] !== 3 || typeof options[1] !== "string") return url;
      options[1] = "";
      const encoded = btoa(JSON.stringify(options)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
      return match[1] + encoded + match[3];
    } catch {
      return url;
    }
  }

  // Hide the old history on sign-out, or open the matching patient's history.
  function setPatient(serverUrl, patientId) {
    key = serverUrl && patientId
      ? "stresssignal:who5:" + JSON.stringify([historyServerUrl(serverUrl), patientId])
      : null;
    panel.hidden = !key;
    panel.open = false;
    status.textContent = "";
    render([]);
    showScore(null);
    if (!key) return;
    try {
      render(read());
    } catch {
      empty.hidden = true;
      status.textContent = "Saved scores are unavailable in this browser.";
    }
  }

  // Offer to save only the result currently displayed for a signed-in demo patient.
  function showScore(raw) {
    score = raw;
    save.hidden = !key || raw === null;
    save.disabled = false;
  }

  save.addEventListener("click", function () {
    if (!key || score === null || save.disabled) return;
    try {
      const entries = [{ date: new Date().toISOString(), raw: score }, ...read()];
      localStorage.setItem(key, JSON.stringify(entries));
      render(entries);
      panel.open = true;
      save.disabled = true;
      status.textContent = "Score saved to WHO-5 history.";
    } catch {
      status.textContent = "This browser couldn’t save your score.";
    }
  });

  clear.addEventListener("click", function () {
    if (!key) return;
    try {
      localStorage.removeItem(key);
      render([]);
      save.disabled = false;
      panel.querySelector("summary").focus();
      status.textContent = "WHO-5 history cleared for this demo patient.";
    } catch {
      status.textContent = "This browser couldn’t clear your history.";
    }
  });

  // Recheck the SMART session when returning to a page from browser history.
  window.addEventListener("pagehide", () => setPatient(null));
  window.addEventListener("pageshow", event => {
    if (event.persisted) location.reload();
  });
  return { setPatient, showScore };
}

const who5History = initializeWho5History();

async function initializeWellbeingCheck() {
  const form = document.getElementById("who5-form");
  const items = document.getElementById("who5-items");
  const status = document.getElementById("who5-status");
  const result = document.getElementById("who5-result");
  const score = document.getElementById("who5-score");
  const rawScore = document.getElementById("who5-raw-score");
  const followUp = document.getElementById("who5-follow-up");

  let questionnaire;
  try {
    // Read the preview's embedded Questionnaire so opening index.html from disk still works.
    const embedded = document.getElementById("who5-questionnaire-data");
    if (embedded) {
      questionnaire = JSON.parse(embedded.textContent);
    } else {
      const definition = await fetch("./who-5-questionnaire.json");
      if (!definition.ok) throw new Error("Questionnaire unavailable");
      questionnaire = await definition.json();
    }
  } catch {
    status.textContent = "The well-being check could not load. Reload this page to try again.";
    return;
  }

  for (const [index, item] of questionnaire.item.entries()) {
    const field = document.createElement("div");
    const label = document.createElement("label");
    label.className = "field-label";
    label.htmlFor = item.linkId;
    label.textContent = (index + 1) + ". " + item.text;

    const input = document.createElement("select");
    input.id = item.linkId;
    input.name = item.linkId;
    input.required = item.required;
    input.add(new Option("Choose a response", ""));
    for (const {valueCoding} of item.answerOption) {
      input.add(new Option(valueCoding.display, valueCoding.code));
    }
    field.append(label, input);
    items.append(field);
  }

  function clearResult() {
    result.hidden = true;
    score.textContent = "";
    rawScore.textContent = "";
    followUp.hidden = true;
    who5History.showScore(null);
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const formData = new FormData(form);
    const selected = questionnaire.item.map(item =>
      item.answerOption.find(option => option.valueCoding.code === formData.get(item.linkId))
    );
    if (selected.some(option => option === undefined)) {
      status.textContent = "Choose an answer for all five statements.";
      return;
    }

    const response = {
      resourceType: "QuestionnaireResponse",
      questionnaire: questionnaire.url + "|" + questionnaire.version,
      status: "completed",
      authored: new Date().toISOString(),
      item: questionnaire.item.map((item, index) => ({
        linkId: item.linkId,
        text: item.text,
        answer: [{
          valueCoding: {
            ...selected[index].valueCoding,
            extension: selected[index].extension
          }
        }]
      }))
    };

    // Score the in-memory FHIR response using the ordinal value on each answer.
    const raw = response.item.reduce((sum, item) =>
      sum + item.answer[0].valueCoding.extension[0].valueDecimal, 0);
    const percentage = raw * 4;
    score.textContent = percentage + "% of the maximum score";
    rawScore.textContent = raw + " out of 25";
    followUp.hidden = percentage >= 50;
    result.hidden = false;
    who5History.showScore(raw);
    status.textContent = "Well-being score is ready.";
    score.focus();
  });

  form.addEventListener("change", function () {
    if (result.hidden) return;
    clearResult();
    status.textContent = "Answers changed. Choose View score to recalculate.";
  });

  form.addEventListener("reset", function () {
    clearResult();
    status.textContent = "Well-being answers cleared.";
    items.querySelector("select").focus();
  });

  status.textContent = "";
  form.hidden = false;
}

initializeWellbeingCheck();
