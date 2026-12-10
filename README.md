# Trip Expense

Trip Expense is a React app for recording trip expenses and contributions, and calculating each member's share. It stores records in Firebase Realtime Database and is designed to be deployed as a static site.

## Requirements

- Node.js and npm
- A Firebase project with Realtime Database

## Run locally

```bash
npm install
npm start
```

The development server opens at [http://localhost:3000](http://localhost:3000).

Available scripts:

| Command | Description |
| --- | --- |
| `npm start` | Start the development server |
| `npm test` | Run tests in watch mode |
| `npm run build` | Create the production build in `build/` |

## Project structure

```text
public/                         Static files served by the app
src/
  App.js                        App state, Firebase reads/writes, and trip selection
  index.js                      React entry point
  components/
    authentication/             Passcode keypad
    contribution/               Contribution form
    data/                       Expense, contribution, and report displays
    expence/                    Expense form
    navigations/                Tabs
    Settings/                   Trip/database selector
    UIElements/                 Shared buttons, inputs, and loader
  resource/
    DBMap.json                  Trip definitions and per-trip member rosters
    Members.json                Members available in the contribution form
  utils/
    Constants.js                Expense/contribution/report type constants
    DateFormator.js             Date formatting helper
    URL.js                      Firebase Realtime Database base URL
```

## Add a member

Members are listed globally and in each trip's reporting roster:

1. Add the member to [`src/resource/Members.json`](src/resource/Members.json):

   ```json
   { "name": "Alex", "id": "5" }
   ```

   Use a unique string ID. `"0"` is reserved for the “Select Member” option.
2. Add the same member to the `membersData` array of every applicable trip in [`src/resource/DBMap.json`](src/resource/DBMap.json):

   ```json
   {
     "memberName": "Alex",
     "memberId": "5",
     "ammount": 0.0,
     "type": "rp",
     "credit": 0,
     "debt": 0
   }
   ```

   Keep `memberName` and `memberId` consistent with `Members.json`. The `ammount` spelling is used by the app and should not be changed. Existing expense and contribution records refer to members by ID, so keep IDs stable and do not reuse an ID for a different person.

## Add a trip

Each trip is configured as an entry in [`src/resource/DBMap.json`](src/resource/DBMap.json). Add a unique `dbName` and matching `dbNameShort`, a display `title`, a `status`, and the trip's `membersData` roster. For example:

```json
{
  "title": "Weekend Trip",
  "dbName": "Weekend-Trip.json",
  "dbNameShort": "Weekend-Trip",
  "status": "active",
  "membersData": [
    {
      "memberName": "Alex",
      "memberId": "5",
      "ammount": 0.0,
      "type": "rp",
      "credit": 0,
      "debt": 0
    }
  ]
}
```

Add all trip members to `Members.json` as well. Use `"active"` to show the expense and contribution forms; `"locked"` hides those forms while keeping the trip selectable for viewing. Trip records are stored in Firebase under the path represented by `dbName`; `dbNameShort` is used when deleting a record. Make sure both names point to the same trip.

## Configure Firebase / change the database connection

The app uses Firebase Realtime Database's REST API directly from the browser. The base URL is defined in [`src/utils/URL.js`](src/utils/URL.js):

```js
export const FIREBASE_URL = "https://your-database-url/";
```

Replace the URL with your Realtime Database URL, keeping the trailing slash. The app appends each selected trip's `dbName` for reads and writes. There is no separate API server or database connection environment variable in the current setup.

After changing the URL, run the app locally and verify that the trips load and that you can create a test record before deploying. Keep the `dbName` values in `DBMap.json` aligned with the paths used in your Firebase database.

### Firebase security

This app currently makes unauthenticated database requests. Its keypad passcode is checked in frontend code and is **not** database security; anyone who can access the deployed app can inspect or bypass it. Do not rely on the keypad to protect data or expose private data with permissive Realtime Database rules. For production use with non-public data, add Firebase Authentication and enforce matching access rules before deployment. Back up existing trip data before changing database rules or structure.

## Deploy to Vercel

1. Push the project to a Git provider supported by Vercel.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Use the project root as the **Root Directory**. Vercel should detect Create React App; confirm these settings if prompted:
   - **Build command:** `npm run build`
   - **Output directory:** `build`
   - **Install command:** `npm install`
4. Update `src/utils/URL.js` to the intended Firebase database URL before deploying. The current app does not read the Firebase URL from a Vercel environment variable.
5. Deploy, then open the deployment and verify that the app can read the expected trip data. If you change the Firebase URL or source code, redeploy for the change to take effect.

Vercel can also deploy from the command line with the Vercel CLI: run `npx vercel` for a preview deployment and `npx vercel --prod` for production.
