"use strict";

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
    const definition = await fetch("./who-5-questionnaire.json");
    if (!definition.ok) throw new Error("Questionnaire unavailable");
    questionnaire = await definition.json();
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
