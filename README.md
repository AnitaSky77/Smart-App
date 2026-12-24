# StressSignal Campus

[Open the live app](https://anitasky77.github.io/Smart-App/) · [WHO-5 history demo](#save-and-verify-a-who-5-score) · [WHO-5 FHIR examples](#who-5-fhir-examples)

StressSignal Campus is a SMART on FHIR demo that helps college students track their well-being, recognize when a conversation with campus health or counseling might help, and prepare for a visit. The demo uses synthetic records from the SMART Health IT R4 sandbox.

## Launch the live demo

1. Open [StressSignal Campus](https://anitasky77.github.io/Smart-App/) and select **Sign in to view record**. The app starts a patient standalone launch in the SMART Health IT R4 sandbox with its required settings already configured.
2. Keep the synthetic patient **Val Mertz** selected, then choose **Login → Approve**.
3. On return, Val’s name appears above **Daily check-in**. Select **Open my record** to see **Recent results** and [preview or share the summary](#requirement-6-kill-the-clipboard-sharing).

## Save and verify a WHO-5 score

For an empty history, begin in a fresh private window. Use the same window throughout the walkthrough.

1. [Sign in as Val](#launch-the-live-demo) and open **2-week well-being check (WHO-5)**. Select **More than half of the time** for all five statements, then choose **View score**.
2. Select **Save score to history**. Confirm that **WHO-5 history** shows a dated row with **60% of the maximum score** and **15 out of 25**. The row stays after reload.
3. Sign out and select **Choose another demo patient**. Sign in as a different synthetic patient and open **WHO-5 history**. In this fresh window, the second patient’s history says **No saved scores yet**.
4. Sign back in as Val and reopen **WHO-5 history** to see the original row. **Clear history** removes saved scores for the patient currently signed in.

## Requirement 1. Working app and clear purpose

**Who it’s for.** College students who want to check in on their well-being and are unsure when or where to reach out for support.

**The problem.** Mental health is a global concern. WHO estimates that nearly one in seven people worldwide lived with a mental disorder in 2023. A review of college-student studies found that students often try to handle concerns on their own or are unsure where to get help. [WHO global estimates](https://www.who.int/news-room/fact-sheets/detail/mental-disorders) · [College student help-seeking review](https://pmc.ncbi.nlm.nih.gov/articles/PMC12447698/)

During my undergraduate studies, I researched depression, anxiety, and stress among 516 undergraduate management students in Kathmandu, Nepal. In that study, 43% of participants scored above the normal range for stress. That finding helped shape StressSignal Campus. I wanted students to have a simple way to check in on their well-being and find campus support when they’re unsure where to turn. [Read the published study](https://doi.org/10.38207/JCMPHR/2022/AUG03060382)

**What the app provides**

- **Check in.** Log daily stress and optional sleep hours. After signing in as a demo patient, review saved entries under **Your last 7 days**.
- **Find support.** Complete the optional WHO-5 to reflect on the past two weeks. A score below WHO’s suggested threshold prompts students to consider campus health or counseling. The app shows how to find these services at any score. [WHO-5 scoring guide](https://cdn.who.int/media/docs/default-source/mental-health/who-5_english-original4da539d6ed4b49389e3afe47cda2326a.pdf?download=true#page=7)
- **Prepare for a visit.** Review recent results from the synthetic patient’s FHIR record and share a short health summary using a SMART Health Link or QR code.

**What I added.** The [starter app](https://github.com/samoanGuy7/Smart-App/blob/main/README.md) displayed patient identity after SMART sign-in. I added the well-being check-ins and history, guidance on reaching out for support, recent FHIR results, and summary sharing.

## Requirement 2. FHIR data retrieval and use

The WHO-5 form uses a bundled [FHIR R4 Questionnaire](who-5-questionnaire.json). The browser builds and scores a **QuestionnaireResponse** in memory without a patient identifier. The clinical data below comes from the SMART Health IT R4 sandbox. [WHO-5 FHIR examples](#who-5-fhir-examples)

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

The app checks each returned resource's patient or subject reference against the selected patient. The Observation search uses LOINC `8302-2` for height, `85354-9` for the blood pressure panel, `8480-6` and `8462-4` for systolic and diastolic pressure, `2085-9` for HDL, and `13457-7` for LDL. Read the implementation in [the dashboard code](index.html#L867-L967) and [the summary code](index.html#L1108-L1120).

## Requirement 3. SMART workflow and settings

| Setting | Live demo configuration |
| --- | --- |
| Launch type | Patient standalone. **Sign in to view record** opens `launch.html` with sandbox launch option `3`. The token response identifies the authorized patient. |
| FHIR base URL (`iss`) | `launch.html` constructs a SMART Health IT sandbox URL under `https://launch.smarthealthit.org/v/r4/sim/` that ends in `/fhir`. The SMART client uses the server's SMART configuration to discover the authorization and token endpoints. When the server advertises S256, the library uses PKCE to bind the code exchange to the browser session. |
| Client ID | `my_web_app` identifies this public sandbox app. The access token received after approval authorizes the FHIR requests. The sandbox client uses no embedded secret. |
| Redirect URI | `https://anitasky77.github.io/Smart-App/index.html`. The library resolves the relative `index.html` setting to this full URL. The return URL needs to match the URI allowed by the authorization server. |

The app requests these scopes:

```text
launch/patient openid fhirUser patient/Patient.read patient/Observation.read patient/Condition.read patient/AllergyIntolerance.read patient/MedicationRequest.read patient/Immunization.read
```

`launch/patient` requests patient context, `openid` requests OpenID Connect sign-in, and `fhirUser` requests the identity of the signed-in FHIR user. Each `patient/<Resource>.read` scope requests read access for the selected patient. The resource table above explains how the app uses each permission. The server determines which scopes to grant.

The `fhirclient` 3.0.1 library handles the OAuth flow. [`FHIR.oauth2.authorize()`](launch.html#L30-L45) sends the browser to the sandbox for patient selection and approval. The sandbox redirects to the app with an authorization code. [`FHIR.oauth2.ready()`](index.html#L867-L893) processes the return, exchanges the code for an access token, and resolves to the client used for the Patient read and subsequent FHIR requests. [HL7 SMART App Launch](https://hl7.org/fhir/smart-app-launch/app-launch.html)

## Requirement 4. Accurate and understandable information

- **Recent results** shows units and dates when available. The app selects the newest result for each supported code using `effectiveDateTime`, with `issued` as the fallback. The display rounds quantities to at most one decimal place and preserves the original values in the source resources.
- Blood pressure uses a panel when both values are usable, with separate systolic and diastolic results as a fallback.
- **Not recorded** means the app has no usable value for that row. An empty search or failed request gets its own message. Empty summary sections say **No information available**. An empty allergy section leaves allergy status unknown.
- **Your last 7 days** shows the signed-in demo patient’s browser-saved stress scores and optional sleep hours. Save again to update today’s entry. **No check-in** marks missing days. A saved stress score of zero still displays as zero.
- The WHO-5 uses a two-week recall period and displays both the raw score (0–25) and the percentage of the maximum score (raw score × 4). A score below 50% (raw score below 13) shows a short note about further assessment and campus support. [WHO-5 scoring guide, p. 2](https://cdn.who.int/media/docs/default-source/mental-health/who-5_english-original4da539d6ed4b49389e3afe47cda2326a.pdf?download=true#page=7)

## Requirement 5. Responsible development

- Use a synthetic sandbox patient and made-up check-in values for demonstrations. The app reads FHIR records and performs no writes to the FHIR server.
- The SMART client handles access tokens in the browser session. Sign-out clears the app's session storage. Keep passwords and tokens out of repository files, screenshots, and recordings.
- Guest check-ins and individual WHO-5 answers stay in memory for the current visit. Saved daily check-ins and WHO-5 scores stay in the same browser for each synthetic patient after reload or sign-out. **Clear check-in** deletes today’s entry for the signed-in patient.
- The app displays selected clinical data from one sandbox. Other sources may hold additional records.

## Requirement 6. Kill the Clipboard sharing

1. Under **My record**, select **Preview summary**. The summary includes patient details and selected observations. Expand **Problems**, **Allergies and intolerances**, **Medications**, or **Immunizations** to review the available entries.
2. Select **Create health link**. The app builds an IPS-style FHIR R4 document Bundle with a `Composition` first, then encrypts the summary in the browser with AES-GCM. The public demo host receives the encrypted document.
3. Select **Open in viewer** or scan the QR code to see the recipient's view. A compatible viewer uses the SMART Health Link to retrieve and decrypt the summary. Anyone with the link or QR code has access until the link expires after one hour.

Sharing an available medication or immunization list gives the clinic information to reuse at intake. Daily check-ins and WHO-5 data stay separate from the shared summary. A future improvement would let students choose which sections to share.

## WHO-5 source and license

World Health Organization. *The World Health Organization-Five Well-Being Index (WHO-5).* Geneva, World Health Organization, 2024. © World Health Organization 2024. [Original WHO publication](https://www.who.int/publications/m/item/WHO-UCN-MSD-MHE-2024.01)

StressSignal Campus transcribes the 2024 English questionnaire into a FHIR R4 Questionnaire. This adaptation uses the Creative Commons Attribution-NonCommercial-ShareAlike 3.0 IGO license (CC BY-NC-SA 3.0 IGO). The license allows noncommercial sharing and adaptation with attribution to WHO. Shared adaptations must use the same license. [Full license text](https://creativecommons.org/licenses/by-nc-sa/3.0/igo/legalcode)

## WHO-5 FHIR examples

Expand the form and a [synthetic completed response](who-5-example-response.json). Match the first item’s `linkId` in both examples to see how the response connects to the question.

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

