# StressSignal Campus

[Open the live app](https://anitasky77.github.io/Smart-App/) · [GitHub repository](https://github.com/AnitaSky77/Smart-App) · [WHO-5 history demo](#save-and-verify-a-who-5-score) · [WHO‑5 FHIR examples](#who-5-fhir-examples)

StressSignal Campus is a SMART on FHIR demo for college students. Students use a stress and sleep check-in to reflect on their day. When preparing for a campus health visit, they use **My record** to review recent results and share a short health summary. The demo uses synthetic records from the SMART Health IT R4 sandbox.

## Launch the live demo

1. Open [StressSignal Campus](https://anitasky77.github.io/Smart-App/). The **Daily check-in** and optional WHO-5 are available immediately.
2. For a quick check-in demo, choose **6 out of 10** for stress, enter **7 hours** of sleep, and select **Save check-in**. The guest check-in stays on the page. To add a score to **Your last 7 days**, sign in first and save from **Daily check-in**.
3. Select **Sign in to view record**. The SMART Health IT **Patient Login** screen preselects **Val Mertz**, a synthetic college-age patient. Select **Login**, then **Approve**. Use **Choose another demo patient** to open the regular sandbox picker.
4. The sandbox returns you to `index.html`. The patient’s name appears above **Daily check-in**. Expand **Patient details** for birth date, age, and gender. Select **Open my record** to review **Recent results** and follow [the sharing steps](#requirement-6-kill-the-clipboard-sharing).
5. Select **Sign out** to return to the welcome screen. If you signed in with an earlier version and the summary fails to load, sign out and sign in again to approve the current read permissions.

The live site is already configured for a **patient standalone launch**. The app supplies the sandbox URL, public client ID, scopes, and redirect URI. Use only the synthetic patients in the sandbox.

## Save and verify a WHO-5 score

Start from the [live app](https://anitasky77.github.io/Smart-App/) in a fresh private window for an empty history. Use the same window throughout this walkthrough.

1. Select **Sign in to view record**. Keep **Val Mertz** selected, then select **Login** and **Approve**. Point to the patient's name above **Daily check-in**.
2. Return to **Check-in** and open **2-week well-being check (WHO-5)**. Pick **More than half of the time** for all five statements and select **View score**. The result shows **60% of the maximum score** and **15 out of 25**.
3. Select **Save score to history**. **WHO-5 history** opens and shows a dated row with both scores. Reload the page and reopen the dropdown to verify the row is still there.
4. Select **Sign out**. The history is hidden. Select **Choose another demo patient**, pick a different synthetic patient, and confirm their name at the top of the page. Expand **WHO-5 history**. The second patient's history says **No saved scores yet**.
5. Sign out and sign back in as the first patient. Open **WHO-5 history** and show the same dated row. After the demo, use **Clear history** to delete the saved scores for the patient currently signed in.

## Requirement 1. Working app and clear purpose

The optional **2-week well-being check (WHO-5)** is available beside the daily check-in flow without SMART sign-in. For a repeatable demonstration, choose **More than half of the time** for all five statements and select **View score**. The app displays **60% of the maximum score** and a **raw score of 15 out of 25**. Choose **Clear well-being answers** to remove the answers and result.

The starter app displayed patient identity after sign-in. The current app lets students check in before signing in to the record. StressSignal Campus adds a daily stress and sleep check-in, a seven-day history for each signed-in demo patient, a recent-results view, and an encrypted summary-sharing workflow. The check-in helps a student reflect on how they feel. The record and sharing features help the student prepare for a visit.

The app runs on GitHub Pages with static HTML, CSS, and JavaScript. [`launch.html`](launch.html) starts sign-in, [`index.html`](index.html) handles the return and renders the dashboard, and [`health.html`](health.html) is a static hosting check.

## Requirement 2. FHIR data retrieval and use

The WHO-5 uses a [FHIR R4 Questionnaire](who-5-questionnaire.json) to render the English statements and answer choices. The app scores the completed **QuestionnaireResponse** in page memory. The response contains no patient identifier. The [synthetic example response](who-5-example-response.json) records a choice scored as three for each statement and links back to the versioned questionnaire. Expand the [FHIR examples](#who-5-fhir-examples) for the technical walkthrough. The clinical summary uses the separate SMART record workflow. The form transcribes the WHO 2024 English edition under [CC BY-NC-SA 3.0 IGO](https://creativecommons.org/licenses/by-nc-sa/3.0/igo/). [WHO publication and scoring guide](https://www.who.int/publications/m/item/WHO-UCN-MSD-MHE-2024.01)

| FHIR R4 resource | Request and use |
| --- | --- |
| `Patient` | `client.patient.read()` reads the authorized patient and supplies the name, gender, and birth date. The dashboard calculates age when the birth date is complete. |
| `Observation` | A search filters by `client.patient.id` and the supported LOINC codes. The app uses the newest matching records to display height, blood pressure, HDL, and LDL. |
| `Condition` | A patient-filtered search supplies the **Problems** section of the summary preview. |
| `AllergyIntolerance` | A patient-filtered search supplies **Allergies and intolerances**. |
| `MedicationRequest` | A patient-filtered search supplies **Medications**. |
| `Immunization` | A patient-filtered search supplies **Immunizations**. |

The four clinical searches run when you select **Preview summary**. These are example read requests. Replace `{id}` with the authorized patient's ID and `{codes}` with the supported LOINC tokens.

```text
GET Patient/{id}
GET Observation?patient={id}&code={codes}
GET Condition?patient={id}&_count=50
GET AllergyIntolerance?patient={id}&_count=50
GET MedicationRequest?patient={id}&_count=50
GET Immunization?patient={id}&_count=50
```

The app checks each returned resource's patient or subject reference against the selected patient. The Observation search uses LOINC `8302-2` for height, `85354-9` for the blood pressure panel, `8480-6` and `8462-4` for systolic and diastolic pressure, `2085-9` for HDL, and `13457-7` for LDL. Read the implementation in [the dashboard code](index.html#L858-L958) and [the summary code](index.html#L1099-L1111).

## Requirement 3. SMART workflow and settings

| Setting | Live demo configuration |
| --- | --- |
| Launch type | Patient standalone. **Sign in to view record** opens `launch.html`. The sandbox launch option `3` starts patient standalone sign-in. The default launch preselects Val Mertz, and **Choose another demo patient** opens the regular picker. The sandbox returns the authorized patient context with the token response. |
| FHIR base URL (`iss`) | `launch.html` constructs a SMART Health IT sandbox URL under `https://launch.smarthealthit.org/v/r4/sim/` that ends in `/fhir`. The SMART client uses the server's SMART configuration to discover the authorization and token endpoints. When the server advertises S256, the library uses PKCE to bind the code exchange to the browser session. |
| Client ID | `my_web_app` identifies this public sandbox app. The access token received after approval authorizes the FHIR requests. The sandbox client uses no embedded secret. |
| Redirect URI | `https://anitasky77.github.io/Smart-App/index.html`. The library resolves the relative `index.html` setting to this full URL. The return URL needs to match the URI allowed by the authorization server. |

The app requests these scopes:

```text
launch/patient openid fhirUser patient/Patient.read patient/Observation.read patient/Condition.read patient/AllergyIntolerance.read patient/MedicationRequest.read patient/Immunization.read
```

`launch/patient` requests patient context, `openid` requests OpenID Connect sign-in, and `fhirUser` requests the identity of the signed-in FHIR user. Each `patient/<Resource>.read` scope requests read access for the selected patient. The resource table above explains how the app uses each permission. The server determines which scopes to grant.

The `fhirclient` 3.0.1 library handles the OAuth flow. [`FHIR.oauth2.authorize()`](launch.html#L30-L45) sends the browser to the sandbox for patient selection and approval. The sandbox redirects to the app with an authorization code. [`FHIR.oauth2.ready()`](index.html#L858-L884) processes the return, exchanges the code for an access token, and resolves to the client used for the Patient read and subsequent FHIR requests. [HL7 SMART App Launch](https://hl7.org/fhir/smart-app-launch/app-launch.html)

## Requirement 4. Accurate and understandable information

- **Recent results** shows units and dates when available. The app selects the newest result for each supported code using `effectiveDateTime`, with `issued` as the fallback. The display rounds quantities to at most one decimal place and preserves the original values in the source resources.
- The blood pressure row uses the newest panel if it contains two usable component values. Otherwise, the app looks for separate systolic and diastolic results and shows both dates when they differ.
- **Not recorded** means the app has no usable value for that row. An empty search or failed request gets its own message. Empty summary sections say **No information available**. An empty allergy section leaves allergy status unknown.
- **Your last 7 days** shows the signed-in demo patient’s browser-saved stress scores and optional sleep hours. Save again to update today’s entry. **No check-in** marks missing days. A saved stress score of zero still displays as zero.
- The WHO-5 uses a two-week recall period and displays both the raw score (0–25) and the percentage of the maximum score (raw score × 4). A score below 50% (raw score below 13) shows a short note about further assessment and campus support. [WHO-5 scoring guide, p. 2](https://cdn.who.int/media/docs/default-source/mental-health/who-5_english-original4da539d6ed4b49389e3afe47cda2326a.pdf?download=true#page=7)

## Requirement 5. Responsible development

- Use a synthetic sandbox patient and made-up check-in values for demonstrations. The app reads FHIR records and performs no writes to the FHIR server.
- The SMART client handles access tokens in the browser session. Sign-out clears the app's session storage. Keep passwords and tokens out of repository files, screenshots, and recordings.
- Guest daily check-ins and individual WHO-5 answers stay in page memory until reload or sign-out. Each signed-in demo patient’s daily history stays in the same browser. **Clear check-in** deletes today’s entry for that patient.
- When you select **Save score to history**, the browser stores the date and raw score for the signed-in synthetic patient and calculates the percentage for display. Saved scores survive reload and sign-out in the same browser. They stay separate from the FHIR record and shared health summary. **Clear history** removes only the signed-in demo patient's saved scores.
- The support section gives students the service names to find in their own campus directory. The demo displays selected results and summary sections for review.

## Requirement 6. Kill the Clipboard sharing

1. Under **My record**, select **Preview summary**. The summary includes patient details and selected observations. Expand **Problems**, **Allergies and intolerances**, **Medications**, or **Immunizations** to review the available entries.
2. Select **Create health link**. The app builds an IPS-style FHIR R4 document Bundle with a `Composition` first, then encrypts the summary in the browser with AES-GCM. The public demo host receives the encrypted document.
3. Select **Open in viewer** or scan the QR code to see the recipient's view. A compatible viewer uses the SMART Health Link to retrieve and decrypt the summary. Anyone with the link or QR code has access until the link expires after one hour.

Sharing an available list of medications or immunizations before an appointment gives the clinic information to reuse during intake. The link includes only the selected sandbox record and clinical sections. Daily check-ins, the seven-day history, and WHO-5 responses and scores stay separate from the shared summary. Sharing is available in the SMART Health IT R4 sandbox. A future improvement would let students choose which summary sections to include.

## WHO-5 source and license

World Health Organization. *The World Health Organization-Five Well-Being Index (WHO-5).* Geneva, World Health Organization, 2024. © World Health Organization 2024. [Original WHO publication](https://www.who.int/publications/m/item/WHO-UCN-MSD-MHE-2024.01)

StressSignal Campus transcribes the 2024 English questionnaire into a FHIR R4 Questionnaire. This adaptation uses the Creative Commons Attribution-NonCommercial-ShareAlike 3.0 IGO license (CC BY-NC-SA 3.0 IGO). The license allows noncommercial sharing and adaptation with attribution to WHO. Shared adaptations must use the same license. [Full license text](https://creativecommons.org/licenses/by-nc-sa/3.0/igo/legalcode)

## WHO-5 FHIR examples

The first file defines the five questions, answer choices, and scores. The second is a synthetic completed response. All five answers are scored as three, which produces **15 out of 25** and **60% of the maximum score**. These examples live in the README for the technical walkthrough.

<details>
<summary>View Questionnaire JSON</summary>

```json
{
  "resourceType": "Questionnaire",
  "id": "who-5",
  "url": "https://anitasky77.github.io/Smart-App/who-5-questionnaire.json",
  "version": "2024",
  "name": "WHO5WellBeingIndex",
  "title": "WHO-5 Well-Being Index",
  "status": "active",
  "language": "en",
  "publisher": "StressSignal Campus",
  "description": "The WHO-5 measures self-reported well-being over the past two weeks. StressSignal Campus represents the 2024 English edition as a FHIR R4 Questionnaire for its student demo.",
  "copyright": "World Health Organization. The World Health Organization-Five Well-Being Index (WHO-5). Geneva: World Health Organization; 2024. © WHO 2024. Transcribed into FHIR R4 under CC BY-NC-SA 3.0 IGO (https://creativecommons.org/licenses/by-nc-sa/3.0/igo/). https://www.who.int/publications/m/item/WHO-UCN-MSD-MHE-2024.01",
  "item": [
    {
      "linkId": "who-5-1",
      "text": "I have felt cheerful and in good spirits",
      "type": "choice",
      "required": true,
      "answerOption": [
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 5 }],
          "valueCoding": { "code": "5", "display": "All of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 4 }],
          "valueCoding": { "code": "4", "display": "Most of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 3 }],
          "valueCoding": { "code": "3", "display": "More than half of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 2 }],
          "valueCoding": { "code": "2", "display": "Less than half of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 1 }],
          "valueCoding": { "code": "1", "display": "Some of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 0 }],
          "valueCoding": { "code": "0", "display": "At no time" }
        }
      ]
    },
    {
      "linkId": "who-5-2",
      "text": "I have felt calm and relaxed",
      "type": "choice",
      "required": true,
      "answerOption": [
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 5 }],
          "valueCoding": { "code": "5", "display": "All of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 4 }],
          "valueCoding": { "code": "4", "display": "Most of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 3 }],
          "valueCoding": { "code": "3", "display": "More than half of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 2 }],
          "valueCoding": { "code": "2", "display": "Less than half of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 1 }],
          "valueCoding": { "code": "1", "display": "Some of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 0 }],
          "valueCoding": { "code": "0", "display": "At no time" }
        }
      ]
    },
    {
      "linkId": "who-5-3",
      "text": "I have felt active and vigorous",
      "type": "choice",
      "required": true,
      "answerOption": [
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 5 }],
          "valueCoding": { "code": "5", "display": "All of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 4 }],
          "valueCoding": { "code": "4", "display": "Most of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 3 }],
          "valueCoding": { "code": "3", "display": "More than half of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 2 }],
          "valueCoding": { "code": "2", "display": "Less than half of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 1 }],
          "valueCoding": { "code": "1", "display": "Some of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 0 }],
          "valueCoding": { "code": "0", "display": "At no time" }
        }
      ]
    },
    {
      "linkId": "who-5-4",
      "text": "I woke up feeling fresh and rested",
      "type": "choice",
      "required": true,
      "answerOption": [
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 5 }],
          "valueCoding": { "code": "5", "display": "All of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 4 }],
          "valueCoding": { "code": "4", "display": "Most of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 3 }],
          "valueCoding": { "code": "3", "display": "More than half of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 2 }],
          "valueCoding": { "code": "2", "display": "Less than half of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 1 }],
          "valueCoding": { "code": "1", "display": "Some of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 0 }],
          "valueCoding": { "code": "0", "display": "At no time" }
        }
      ]
    },
    {
      "linkId": "who-5-5",
      "text": "My daily life has been filled with things that interest me",
      "type": "choice",
      "required": true,
      "answerOption": [
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 5 }],
          "valueCoding": { "code": "5", "display": "All of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 4 }],
          "valueCoding": { "code": "4", "display": "Most of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 3 }],
          "valueCoding": { "code": "3", "display": "More than half of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 2 }],
          "valueCoding": { "code": "2", "display": "Less than half of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 1 }],
          "valueCoding": { "code": "1", "display": "Some of the time" }
        },
        {
          "extension": [{ "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue", "valueDecimal": 0 }],
          "valueCoding": { "code": "0", "display": "At no time" }
        }
      ]
    }
  ]
}
```

</details>

<details>
<summary>View example QuestionnaireResponse JSON</summary>

```json
{
  "resourceType": "QuestionnaireResponse",
  "id": "who-5-example",
  "questionnaire": "https://anitasky77.github.io/Smart-App/who-5-questionnaire.json|2024",
  "status": "completed",
  "item": [
    {
      "linkId": "who-5-1",
      "text": "I have felt cheerful and in good spirits",
      "answer": [
        {
          "valueCoding": {
            "code": "3",
            "display": "More than half of the time",
            "extension": [
              {
                "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue",
                "valueDecimal": 3
              }
            ]
          }
        }
      ]
    },
    {
      "linkId": "who-5-2",
      "text": "I have felt calm and relaxed",
      "answer": [
        {
          "valueCoding": {
            "code": "3",
            "display": "More than half of the time",
            "extension": [
              {
                "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue",
                "valueDecimal": 3
              }
            ]
          }
        }
      ]
    },
    {
      "linkId": "who-5-3",
      "text": "I have felt active and vigorous",
      "answer": [
        {
          "valueCoding": {
            "code": "3",
            "display": "More than half of the time",
            "extension": [
              {
                "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue",
                "valueDecimal": 3
              }
            ]
          }
        }
      ]
    },
    {
      "linkId": "who-5-4",
      "text": "I woke up feeling fresh and rested",
      "answer": [
        {
          "valueCoding": {
            "code": "3",
            "display": "More than half of the time",
            "extension": [
              {
                "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue",
                "valueDecimal": 3
              }
            ]
          }
        }
      ]
    },
    {
      "linkId": "who-5-5",
      "text": "My daily life has been filled with things that interest me",
      "answer": [
        {
          "valueCoding": {
            "code": "3",
            "display": "More than half of the time",
            "extension": [
              {
                "url": "http://hl7.org/fhir/StructureDefinition/ordinalValue",
                "valueDecimal": 3
              }
            ]
          }
        }
      ]
    }
  ]
}
```

</details>

## Open the app for your demo

Use [the live StressSignal Campus app](https://anitasky77.github.io/Smart-App/index.html) for SMART sign-in, the recording, and the submission.

For an optional local preview, run `python3 -m http.server 8765 --bind 127.0.0.1` from the folder containing `index.html`. While the server is running, enter `http://127.0.0.1:8765/index.html` in your browser. Use the live app link above for the full SMART sign-in flow.
