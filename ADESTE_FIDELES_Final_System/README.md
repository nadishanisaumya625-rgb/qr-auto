# ADESTE FIDELES — final deployment package

## QR identifier rule
The system uses the final 3 digits of the numeric suffix:
- `ADESTE FIDELES @E23#5730` → `730`
- `ADESTE FIDELES @E23#0375` → `375`
- Manual input: exactly 3 digits, e.g. `007`.

`E23` is not used as a unique ID. Last-three-digit collisions are possible, so staff must verify identity in person at registration and again at gift handover.

## A. Google Sheet and Apps Script
1. Open your Google Sheet → Extensions → Apps Script.
2. Replace the script with `Code.gs` from this package and save.
3. Apps Script → Project Settings (gear) → Script Properties. Add:
   - `SPREADSHEET_ID` = the ID in your Google Sheet URL between `/d/` and `/edit`.
   - `API_KEY` = a long random secret (32+ random characters).
4. Run `setupSheets()` once and authorize access. It creates/standardizes Participants and Gifts tabs. Header recovery preserves a first data row if a header is missing; it does not delete participant or gift records.
5. If existing sheet rows contain 4-digit codes, first make a full spreadsheet copy. Run `previewLast3Migration()` and inspect Logs. If it reports any collisions, STOP and resolve them manually. Only if no collisions are reported, run `migrateExistingCodesToLast3AfterBackup()`.

## B. Deploy Apps Script
1. Deploy → New deployment → Web app.
2. Execute as: Me.
3. Who has access: Anyone (the Netlify server function calls this endpoint without a Google login; anonymous access may be required).
4. Deploy, authorize, and copy the URL ending `/exec`. Do not use `/dev`.
5. The `/exec` URL is an endpoint address, not an API key.

## C. Deploy the Netlify website + server function (important)

**Do not use Netlify Drop / drag-and-drop static deployment for this project.** A static Drop deployment will publish the HTML but will not deploy the `api.js` serverless function. The scanner page would then call `/.netlify/functions/api` and receive a 404 for every scan.

Deploy the whole project as a Netlify site with Functions enabled. Keep this structure together in the repository or local deployment folder:
- `index.html`
- `netlify.toml`
- `netlify/functions/api.js`

The included `netlify.toml` explicitly sets the publish directory to `.` and the Functions directory to `netlify/functions`.

**Recommended: GitHub import**
1. Create a GitHub repository and upload the complete project folder, including `netlify.toml` and the `netlify/functions` folder.
2. In Netlify, choose **Add new site → Import an existing project** and connect that repository.
3. Use publish directory `.` and leave the build command empty. Confirm the Functions directory is `netlify/functions` if Netlify asks.
4. Deploy the site. Check the Netlify deploy summary / Functions area to confirm the `api` function was deployed before testing scans.

**Alternative: Netlify CLI**
1. Install Node.js, then run `npm install -g netlify-cli` in a terminal.
2. From the project folder (the folder containing `index.html` and `netlify.toml`), run `netlify login` and `netlify init` to link or create the site.
3. Run `netlify deploy --prod`. The CLI reads `netlify.toml` and deploys both the static site and the function.

In Netlify → Site configuration → Environment variables, add:
- `APPS_SCRIPT_URL` = Apps Script `/exec` URL
- `API_KEY` = exactly the same secret stored in Apps Script Script Properties
- `STAFF_PIN` = a separate staff PIN you choose

Save, then trigger a new deploy (environment-variable changes require a fresh deploy to take effect). The API key and staff PIN remain on the server, not in public browser JavaScript. Staff type the PIN into the scanner page.

## D. Is a Google API key required?
No. This design does not call the Google Sheets REST API. Apps Script accesses the sheet using the Google account that deployed the web app. `API_KEY` is a private secret between the Netlify function and your Apps Script; it is not a Google Cloud API key.

## E. Test
Use a copy/test sheet first:
1. Open the Netlify HTTPS URL on your phone and enter the staff PIN.
2. Choose Register Gift. Camera should start and prefer the rear camera.
3. Scan `...#5730`; check the sheet stores `730`.
4. Register it again; duplicate must be rejected.
5. Choose Give Random Gift and scan the same code; one gift should be assigned.
6. Scan again; it must say Already Taken.
7. Test manual `007`; verify leading zero remains.
8. Test with iPhone Safari and Android before event day.
9. Confirm the Netlify function is present and responds at `https://YOUR-SITE.netlify.app/.netlify/functions/api` (a GET request should return a method-not-allowed response, not a Netlify 404).

## Safety notes
- Never put API_KEY or STAFF_PIN in `index.html` or a public repository.
- Restrict Apps Script and Netlify editor access.
- Keep the spreadsheet private.
- The staff PIN is a basic event gate, not full authentication.
- A three-digit code has only 1,000 possible values; it can collide and be guessed. Manual identity verification remains essential.
- Check the Participants and Gifts column order before running this against existing data.
- The Netlify function is a server-side proxy, so the browser does not call Apps Script directly. This also avoids browser CORS issues between the two domains.
- If the website loads but scanning returns a function 404, redeploy from the Git-connected project or Netlify CLI. A static drag-and-drop deployment is not sufficient for this project.
