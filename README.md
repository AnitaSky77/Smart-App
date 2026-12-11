# StressSignal Campus

StressSignal Campus is a SMART on FHIR demo for college students. Students use a stress and sleep check-in to reflect on their day. When preparing for a campus health visit, they use **My record** to review recent results and share a short health summary. The demo uses synthetic records from the SMART Health IT R4 sandbox.

## Launch the live demo

1. Open [StressSignal Campus](https://anitasky77.github.io/Smart-App/) and select **Sign in**.
2. On the SMART Health IT **Patient Login** screen, leave the preselected synthetic patient or choose another test patient. Select **Login**, then select **Approve** on the authorization screen.
3. The sandbox returns you to `index.html`. A successful launch shows **Daily check-in**, **Weekly stress trend**, and **My record** with the selected patient's details. Look under **Recent results** for the supported results and any missing values.
4. Try a check-in with a stress score from 0 to 10 and optional sleep hours. Select **Save check-in** to see the confirmation. Under **My record**, select **Preview summary** to load the clinical sections. Follow [the sharing steps](#requirement-6-kill-the-clipboard-sharing) to try the viewer.
5. Select **Sign out** to return to the welcome screen. If you used an earlier version and the summary cannot load, sign out and sign in again to approve the current read permissions.

The live site is already configured for a **patient standalone launch**. The app supplies the sandbox URL, public client ID, scopes, and redirect URI. Use only the synthetic patients in the sandbox.

## Requirement 1. Working app and clear purpose

The starter app displayed patient identity after sign-in. StressSignal Campus adds a daily stress and sleep check-in, an explicitly labeled fictional weekly chart, a recent-results view, and an encrypted summary-sharing workflow. The check-in helps a student reflect on how they feel. The record and sharing features help the student prepare for a visit.

The app runs on GitHub Pages with static HTML, CSS, and JavaScript. [`launch.html`](launch.html) starts sign-in, [`index.html`](index.html) handles the return and renders the dashboard, and [`health.html`](health.html) is a static hosting check.

## Requirement 2. FHIR data retrieval and use

| FHIR R4 resource | Request and use |
| --- | --- |
| `Patient` | `client.patient.read()` reads the authorized patient and supplies the name, gender, and birth date. The dashboard calculates age when the birth date is complete. |
| `Observation` | A search filters by `client.patient.id` and the supported LOINC codes. The app uses the newest matching records to display height, blood pressure, HDL, and LDL. |
| `Condition` | A patient-filtered search supplies the **Problems** section of the summary preview. |
| `AllergyIntolerance` | A patient-filtered search supplies **Allergies and intolerances**. |
| `MedicationRequest` | A patient-filtered search supplies **Medications**. |
| `Immunization` | A patient-filtered search supplies **Immunizations**. |

The four clinical searches run when you select **Preview summary**. The app checks each returned resource's patient or subject reference against the selected patient. The Observation search uses LOINC `8302-2` for height, `85354-9` for the blood pressure panel, `8480-6` and `8462-4` for systolic and diastolic pressure, `2085-9` for HDL, and `13457-7` for LDL. Read the implementation in [the dashboard code](index.html#L618-L717) and [the summary code](index.html#L846-L927).

## Requirement 3. SMART workflow and settings

| Setting | Live demo configuration |
| --- | --- |
| Launch type | Patient standalone. **Sign in** opens `launch.html`. The sandbox launch option `3` opens the patient picker. The sandbox returns the authorized patient context with the token response. |
| FHIR base URL (`iss`) | `launch.html` constructs a SMART Health IT sandbox URL under `https://launch.smarthealthit.org/v/r4/sim/` that ends in `/fhir`. The SMART client uses this base URL to discover authorization and token endpoints through the server's SMART configuration. |
| Client ID | `my_web_app` identifies this public sandbox app. The access token received after approval authorizes the FHIR requests. The sandbox client uses no embedded secret. |
| Redirect URI | `https://anitasky77.github.io/Smart-App/index.html`. The library resolves the relative `index.html` setting to this full URL. The return URL needs to match the URI allowed by the authorization server. |

The app requests these scopes:

```text
launch/patient openid fhirUser patient/Patient.read patient/Observation.read patient/Condition.read patient/AllergyIntolerance.read patient/MedicationRequest.read patient/Immunization.read
```

`launch/patient` requests patient context, `openid` requests OpenID Connect sign-in, and `fhirUser` requests the identity of the signed-in FHIR user. Each `patient/<Resource>.read` scope requests read access for the selected patient. The resource table above explains how the app uses each permission. The server determines which scopes to grant.

The `fhirclient` 3.0.1 library handles the OAuth flow. [`FHIR.oauth2.authorize()`](launch.html#L28-L43) sends the browser to the sandbox for patient selection and approval. The sandbox redirects to the app with an authorization code. [`FHIR.oauth2.ready()`](index.html#L618-L646) processes the return, exchanges the code for an access token, and resolves to the client used for the Patient read and subsequent FHIR requests. [HL7 SMART App Launch](https://hl7.org/fhir/smart-app-launch/app-launch.html)

## Requirement 4. Accurate and understandable information

- **Recent results** shows units and dates when available. The app selects the newest result for each supported code using `effectiveDateTime`, with `issued` as the fallback. The display rounds quantities to at most one decimal place and preserves the original values in the source resources.
- The blood pressure row uses the newest panel if it contains two usable component values. Otherwise, the app looks for separate systolic and diastolic results and shows both dates when they differ.
- **Not recorded** means the app has no usable value for that row. An empty search or failed request gets its own message. Empty summary sections say **No information available**. An empty allergy section leaves allergy status unknown.
- The chart is labeled **Demo data** and contains seven fictional student self-reports. Today's check-in stays separate from the chart and the FHIR record.

## Requirement 5. Responsible development

- Use a synthetic sandbox patient and made-up check-in values for demonstrations. The app reads FHIR records and performs no writes to the FHIR server.
- The SMART client handles access tokens in the browser session. Sign-out clears the app's session storage. Keep passwords and tokens out of repository files, screenshots, and recordings.
- The check-in stays in memory for the current page visit. Reloading or signing out clears the entry. Campus support links are pending. The demo displays selected results and summary sections for review.

## Requirement 6. Kill the Clipboard sharing

1. Under **My record**, select **Preview summary**. Review the patient details, selected observations, and available problems, allergies, medications, and immunizations.
2. Select **Create health link**. The app builds an IPS-style FHIR R4 document Bundle with a `Composition` first, then encrypts the summary in the browser with AES-GCM. The public demo host receives the encrypted document.
3. Select **Open in viewer** or scan the QR code to see the recipient's view. A compatible viewer uses the SMART Health Link to retrieve and decrypt the summary. Anyone with the link or QR code has access until the link expires after one hour.

Sharing an available list of medications or immunizations before an appointment gives the clinic information to reuse during intake. The link includes only the selected sandbox record and clinical sections. The wellness check-in and fictional chart stay on the dashboard. Sharing is available in the SMART Health IT R4 sandbox. A future improvement would let students choose which summary sections to include.
