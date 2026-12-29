# Self Wallet — Handover for Claude

*Last updated: 29 Dec 2026 · Newest version: **Update 29 · 29 Dec 2026***

> **READ FIRST.** Always start from the live file: `git clone https://github.com/aiashwanimaingi-max/my-wallet` and check `APP_VER`. **Never build on a file or a version number remembered from an older chat.** On 26 Dec a second chat built "Update 15" on top of Update 13 and its upload wiped Updates 14-21 from the live app. If the live number is lower than the one written above, stop and tell the owner: look in the repo history for the newest full version (about 284 KB at Update 29) and build on that. The next version is always the highest number ever used + 1.

Give this file to Claude at the start of a new chat about Self Wallet. Work on Self Wallet in one chat at a time.

---

## 1. What it is

**Self Wallet** is the owner's personal-life manager app. He uses it alone. It covers:
- purchases and expenses
- bills, renewals and subscriptions with due dates
- warranties and receipts
- a monthly budget, with ChatGPT saving tips
- important photos, and "idea" photos seen on the road (to show officials)
- documents and PDFs (ID cards, RC, policies, property papers) with expiry reminders
- AI News in Hindi and English, with web search

**It is a fully separate app.** It must never be joined, linked or merged with the Deepanshu Hero dealership app (`deepanshu-enterprises` / app.deepanshuhero.in), the Deep Honda app or the Keshavv app. No shared code, Firebase, domain or links.

Earlier names were "मेरी तिजोरी" and "My Wallet". The old Claude-artifact version ("मेरी तिजोरी") is abandoned and not used.

---

## 2. Links and accounts

| What | Where |
|---|---|
| Live app | https://aiashwanimaingi-max.github.io/my-wallet/ |
| GitHub repo | `aiashwanimaingi-max/my-wallet` (public), branch `main`, root folder |
| Upload page | https://github.com/aiashwanimaingi-max/my-wallet/upload/main |
| Firebase project | `self-wallet-52b29` (display name "self-wallet"), **Spark (free) plan, never upgrade** |
| Firebase console | https://console.firebase.google.com/project/self-wallet-52b29 |
| Login | Firebase Email/Password, one user: aiashwanimaingi@gmail.com (the password is known only to the owner) |
| AI | The owner's own OpenAI (ChatGPT) API key, entered in the app's ⚙ Settings |

**Repo files:** only `index.html` (about 284 KB at Update 29, the whole app) and `sw.js` (offline service worker, about 1.3 KB).

**Deploying:** the owner uploads the new `index.html` himself through GitHub's web upload page, presses **Commit changes**, waits about 2 minutes, then presses the app's ⟳ button. Claude cannot push: GitHub is not connected to Claude. Claude can only read the public repo, e.g. `git clone https://github.com/aiashwanimaingi-max/my-wallet`.

---

## 3. How to work with the owner (important)

- **Reply in Hindi.** App screens are in **English**. AI News content is Hindi + English (see §6).
- **Money always in ₹**, never dollars.
- Do not address him by name.
- Write "Cash" and "Online" as words in his apps; no 💵 / 📱 icons for them.
- **Every release bumps the version:** `const APP_VER="Update N · DD Mon YYYY"` (plain serial numbers, not v2.x). The number shows in the header under "Self Wallet".
- **Keep existing features and data unchanged** unless he asks. Old data must still load. If you rename stored values, migrate them (see `pvMigrate`).
- **Double-check before saying it's done:** run a JS syntax check, render the page in headless Chrome with the stub DB (§9), and look at screenshots at phone (400px) and desktop widths.
- He is not very technical with GitHub/Firebase clicks. Give **numbered, one-screen-at-a-time steps** with exact button names and direct links. Remind him that the file name must be exactly `index.html` (Downloads often makes it `index (1).html`), and that the Self Wallet file is about 284 KB while the Hero app's is over 2 MB, so he must not mix them up.
- Firebase config, the apiKey included, is public and safe to show. The **OpenAI key and passwords are secret**: never ask for them in chat.

---

## 4. Architecture

- Single `index.html`: inline CSS, then the app script, then the service-worker registration. No build step, plain JS.
- **Firebase JS SDK 12.19.0**, loaded as ES modules from `https://www.gstatic.com/firebasejs/12.19.0/` (`firebase-app.js`, `firebase-auth.js`, `firebase-firestore.js`) by dynamic `import()` in `boot()`.
- Firestore is opened with `initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})})`, which gives the offline cache.
- Firebase config is built in as `FB_DEFAULT` (project `self-wallet-52b29`). `fbCfg()` uses localStorage `mw_fb` if present, otherwise `FB_DEFAULT`. The paste-config setup screen (`setup()`) only appears if the built-in config is removed.
- Global objects: `FB={A,U,F,auth,db}` holds the Firebase modules and instances, and `PV` holds app state (items Map, uid, current tab `PV.sub`, filters and so on).
- **Rendering:** `pvRender()` draws the header area and nav tiles, then `pvRefresh()` fills `#pv_body` using the tab's function. Anything inside an element with class `pvkeep` is protected: while a field there has focus, snapshots only update lists (`pvLists()`), so typing is never interrupted.
- **Writes are fire-and-forget:** `pvSave(o)` updates `PV.items` locally and calls `setDoc` without awaiting it, so the app works offline and syncs later. The header shows "☁ All synced", or "📴 N entries saved on this device…".

### Firestore rules (published; keep exactly this)
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```
Database: `(default)`, location asia-south1 (Mumbai), production mode, no backups (backups need the paid plan).

### Data model — all under `users/{uid}/`
- `items/{id}` holds every record, with a `kind` field:
  - `expense`: `title, amount, date(YYYY-MM-DD), cat, shop, pay, again(days to rebuy), months(warranty), note, file, fn, ftype, fname, thumb, fromBill?`
  - `bill`: `title, amount, due, cat, btype, freq(months; 0=once), done, lastPaid, note`
  - `warranty`: `title, amount, date, shop, months, note, file…, thumb`
  - `photo`: `title, group, date, place, tags[], note, file, fn, ftype, thumb(data-URL ~360px)`
  - `doc`: `title, dcat, remind(date), tags[], note, file, fn, ftype, fname`
  - special ids: `_settings` (`kind:'settings'`: `budgets{cat:₹}`, `topics`), `_ainews` (`kind:'ainews'`: `items[], launches[], sources[], ts`), `_airead` (`kind:'airead'`: `ids{newsId:1}`)
- `files/{fileId}_{n}` stores file contents as base64 chunks of 900,000 chars `{d,i,n,t}`. Photos are shrunk to 1800px JPEG first. Max file size is 12 MB. **No Firebase Storage is used** (it would need the paid plan).
- `private/ai` holds `{oak, oam}`: the OpenAI key and model, so they follow his login onto every device. They are also cached in localStorage `mw_oak` and `mw_oam`.

Option lists (English): `PV_CATS` (17 expense categories), `PV_PAY` (UPI, Cash, Card, Net banking, Other), `PV_BT` (bill types), `PV_PG` (photo groups incl. "Idea (seen on the road)"), `PV_DC` (document categories). `PV_MIG` maps the old Hindi values to English, and `pvMigrate()` converts old docs once on load.

---

## 5. Screens (nav tiles, in this order)

Header: 👛 Self Wallet · Update N · ☁ Online/📴 Offline · ⟳ refresh (`appRefresh()`: fetches with no cache, then reloads). Below that: + Expense, ⚙ Settings, 📷 Scan a bill.

Nav: square tiles (`PV_SUBS`, class `.pvnav/.pvtile`), 3 per row on phone and 11 on desktop:
1. **Home**: 4 stat boxes (spent this month, bills due in 10 days, warranties ending, document reminders); a big "＋ Add expense" button; 6-month bar chart; upcoming bills; spending by category vs budget; time to buy again; warranties ending in 45 days; documents due in 30 days.
2. **AI News** (see §6)
3. **Expenses**: search, month and category filters, list, Copy CSV.
4. **Bills**: recurring bills with due chips. "Paid" adds an expense and moves the due date forward by `freq` months (or marks it done if one-time).
5. **Warranty**: list with end date and a "Bill" button to open the receipt.
6. **Budget**: per-category monthly limits, plus "Get tips" (ChatGPT advice from the last 3 months).
7. **Photos**: group pills, search, gallery. Tapping opens a full-screen viewer (← → keys, Edit) for showing photos to officials. ChatGPT can auto-fill title, tags and description.
8. **Documents**: PDF/photo plus notes, category, expiry reminder.

**Scan a bill:** the photo is shrunk and sent to ChatGPT vision (`aiRead`), which returns JSON (shop, date, total, category, payment, warrantyMonths, isRecurringBill, dueDate) and prefills the form. A recurring bill with a future due date opens the Bill form. Warranty months above 0 also create a warranty entry on save.

Look: dark theme always, maroon-red header gradient, red gradient buttons, colored stat numbers (yellow, blue, green, orange). It is modeled on the Hero app's Mechanic Log screen at the owner's request. Fonts: Hind, plus Tiro Devanagari Hindi / Georgia for the news masthead.

---

## 6. AI News tab ("AI ख़बर")

- Newspaper-style masthead "AI ख़बर", a language switch **हिंदी | English | दोनों** (localStorage `mw_nlang`, default "both"), and a "ताज़ा ख़बरें लाओ" button.
- The **headlines come first**, numbered and grouped: सबसे बड़ी ख़बरें (`top`) · भारत · नए मॉडल और टूल · नियम और सुरक्षा · कारोबार और रिसर्च. Before them, a "★ आपके काम की सबसे ज़रूरी: #n" box. Tapping a headline expands it (▾/▴) to show the summary, "आपके लिए / For you", पूरी ख़बर ↗, पढ़ ली ✓, आसान भाषा में समझाओ, and ▲ बंद करें.
- Filter chips (सब, अनपढ़ी, categories) and a **search box**: typing filters the stories in the app; Enter or 🔎 खोजें runs a **web search via ChatGPT** (`pvNSearch`), and the answer is shown formatted by `pvFmt` (option cards, link chips with utm parameters stripped, हिंदी/English headings, a सलाह box).
- Also on the tab: "इस हफ़्ते लॉन्च हुए मॉडल", 9 YouTube channel links, and an "Ask ChatGPT" box.
- Story fields are bilingual: `headline_hi/_en, title_hi/_en, summary_hi/_en, why_hi/_en`, plus `cat` (Models/Tools/India/Safety/Policy/Business/Research), `top`, `useful 0-3`, `source, url, date`. Launches use `date, name, note_hi/_en`. `pvNT()` picks the right language and falls back to the other.
- **Built-in starter news** `PV_NSEED` holds the 25 stories from 15–21 Dec 2026 (Hindi only), taken from his separate "AI ख़बर" Claude page backup. `pvNData()` shows whichever is newer: the seed or the Firestore `_ainews`. **To load a new backup:** convert his JSON into this format, replace `PV_NSEED`, set its `ts` and `seedLabel`, and bump the version.
- `pvNews()` uses the OpenAI **Responses API with the `web_search` tool** (`pvWeb`) and asks for JSON with both languages. If his chosen model doesn't support web search, the error tells him to pick another model in ⚙.

---

## 7. AI functions (all use his OpenAI key)

- `pvChat(prompt)`: `/v1/chat/completions`, text only (tips, explain, ask).
- `aiRead(prompt, b64jpeg)`: `/v1/chat/completions` with an image and `response_format: json_object` (bill scan, photo tagging).
- `pvWeb(prompt)`: `/v1/responses` with `tools:[{type:"web_search"}]`; returns `{text, src[]}` with citation URLs (news, search).
- The model defaults to `gpt-6-luna` and can be changed in ⚙ (datalist: gpt-6-luna, gpt-6-sol, gpt-6-astra). Costs are small and paid by him to OpenAI.

Not built: **Gmail bill import** (it would need Google OAuth setup). That feature existed only in the abandoned Claude-artifact version.

---

## 8. Offline

- `sw.js` (cache `mw-v1`): page navigations use the network first with an 8-second timeout, falling back to the cached copy. gstatic Firebase files and cdnjs are cache-first. After one online visit, the app opens offline.
- Firestore's persistent cache keeps data on the device, and writes queue and sync when online. Photos and files saved offline sync later too. AI features need internet.

---

## 9. How Claude tests changes (do this every time)

1. Work on a copy of the live file (`git clone`, then edit `index.html`).
2. Syntax check: extract the main `<script>` and run `node --check`.
3. Headless Chrome (Playwright, `/usr/bin/google-chrome`) on `file://…/index.html` with a **Firebase stub**: set `FB={F:{collection,doc,onSnapshot,setDoc,deleteDoc,getDoc}, db:{}, auth:{currentUser:{uid:'U1',email:'me@x.com'}}}` backed by an in-memory Map, then call `pvBoot();pvRender()`. In the sandbox the real gstatic and Google hosts are blocked, which is expected. Stub `pvWeb`/`pvChat` when testing AI screens.
4. Click through the changed flows and take screenshots at 400px and 1200px widths. Check that there are no page errors.
5. Bump `APP_VER`, send `index.html` (plus a preview image), and give him the numbered upload steps.

Gotcha: strings in single quotes must not contain apostrophes ("you'll", "ChatGPT's"). This broke a build once.

---

## 10. Version history

| Update | Date | Change |
|---|---|---|
| 1 | 19 Dec | First standalone app (Hindi UI), Firebase paste-config + login, offline sw.js |
| 2 | 19 Dec | Firebase config built in (no paste screen) |
| 3 | 19 Dec | Dark Hero-style look, home stat boxes, big "＋ Add expense" |
| 4 | 19 Dec | Whole app in English; Hindi data migrated |
| 5 | 19 Dec | Newspaper-style AI News |
| 6 | 19 Dec | Headlines-first grouped news + starter news |
| 7 | 19 Dec | ⟳ Refresh button + version shown in header |
| 8 | 19 Dec | AI News in Hindi |
| 9 | 19 Dec | Hindi / English / both switch, bilingual news |
| 10 | 19 Dec | Search box does ChatGPT web search |
| 11 | 20 Dec | Square nav tiles, AI News 2nd; clean formatted answers |
| 12 | 21 Dec | 25 stories from the 21 Dec "AI ख़बर" backup as starter news |
| 13 | 21 Dec | "▲ बंद करें" on open stories, ▾/▴ arrows |
| 14 | 24 Dec | New Apps tile: app cards, demo video in an overlay player, test Gmail, ChatGPT finds new apps |
| 15 | 25 Dec | Safety layer: in-app questions (`uiAsk`), Undo, Deleted items, double-entry warnings, field-level saving for two devices, Check my entries |
| 16 | 25 Dec | Cash account (opening + in - out = closing), New Apps labels in English |
| 17 | 25 Dec | Credit card bills (PDF/photo), Pay & Pension |
| 18 | 26 Dec | Long ChatGPT jobs run in the background and are polled |
| 19 | 26 Dec | Real reason shown when ChatGPT fails, Test ChatGPT button |
| 20 | 26 Dec | My newspapers |
| 21 | 26 Dec | My links |
| 22 | 26 Dec | Links tile (from the other chat) merged in; dead Revenue links replaced; Finance links removed at the owner's request |
| 23 | 27 Dec | Calendar, copy to Google Calendar |
| 24 | 27 Dec | Audit fixes: Backup, money fixes, better number hiding, scan asks first, App lock, clean Log out |
| 25 | 28 Dec | Second audit fixes: entries changed on two devices, cash count, PIN box, more number hiding, lock after 5 idle minutes |
| 26 | 28 Dec | Tithi, Hindu month and Vikrami samvat in the Calendar (built on Update 25; Update 25 was not uploaded separately when 26 was made) |
| 27 | 28 Dec | Not used: dropped by the owner before upload |
| 28 | 29 Dec | Nakshatra in the Calendar day box and in `tithi.ics` |
| 29 | 29 Dec | Cancel button on the PIN screen |

---

## 11. Open ideas / not done yet

- English versions of the 25 starter stories (they are Hindi only now; "Refresh" fetches bilingual ones).
- Optional: rename the "AI News" tile to "AI ख़बर".
- Optional: daily automatic AI news (would need a scheduled task, or a "fetch on open if older than 24h" behavior).
- Gmail bill import (needs Google OAuth).
- Phone install: Safari → Share → Add to Home Screen.
- Separate warning, not for this app: the Hero repo `deepanshu-enterprises` is public and contains personal photos `IMG_9710/9797/9895.HEIC`. The owner was told he may want to delete them.

---

## 12. Added in Updates 14-22 (overrides older sections where they differ)

- **Tiles:** Home, Calendar, AI News, New Apps, Expenses, Bills, Warranty, Budget, Photos, Documents, Links. Expenses has tabs Expenses / Cash / Pay & Pension; Bills has tabs Bills / Credit cards.
- **New item kinds** in `users/{uid}/items`: `app`, `trash` (`was` = the original record, `delAt`), `cash` (`dir` in/out/count), `ccbill` (`bank,last4,date,due,amount,min,paid,paidOn,txns[]`), `income` (`itype,month,date,gross,ded,amount,lines[]`), `paper` (newspapers; `grp:'link'` = My links). Special id `_cash` (`open,start`). `_settings` also has `testMail`.
- **Saving:** always use `pvSave` / `pvPatch`; they write only changed fields. Never `setDoc` a whole existing record. Delete through `pvAskDel` / `pvDel` (moves to trash). A bill payment uses the fixed id `pay_{bill}_{due}`; a card purchase added to expenses uses `cc_{bill}_{n}`.
- **Never use `alert` or `confirm`;** use `uiSay`, `uiAsk`, `uiUndo`.
- **A credit card payment is not an expense;** the purchases are. Refunds: see Update 24.
- **PDF reading:** pdf.js 3.11.174 from jsDelivr with integrity hashes. Card, account, PAN and phone numbers are masked before text goes to OpenAI. The PDF password is never saved.
- **ChatGPT:** `aiJob()` starts a background Responses job and polls it. When OpenAI refuses a key, the browser cannot read the answer (no CORS header), so `aiWhy()` checks `/v1/models` to find the real reason.
- **Links page:** list `PV_LINKS`. The Revenue department rebuilt its website in 2026; old `/circulars/`, `/notifications/` and `/document-category/` addresses are dead. `yamunanagar.gov.in` has a bad certificate; use `yamunanagar.nic.in`.
- **Haryana transfer alerts** do not come from this app. A scheduled task in the owner's Claude account, "Haryana Transfer Posting Alert", checks the Chief Secretary list at 08:17, 13:17, 18:17 and 22:17 India time.


## Update 23 · 27 Dec 2026: Calendar
- New tab Calendar; new item kind `date` (title, date, time, rep ''/y/m, rem, note). Bills, card bills, warranties, document reminders and subscriptions also show there (`calItems`).
- Auto copy to Google Calendar without Claude: `calSync` POSTs the list to the owner's own Google Apps Script web app (code text comes from `calCode()`), which writes only in a calendar named "Self Wallet". Link and random key are in Firestore `users/{uid}/private/cal`; they are secret, never put them in the file or in chat.
- One way only: app to Google. Changes made in Google Calendar do not come back.
- It sends when the app is open and online; never from the offline copy.


## Update 24 · 27 Dec 2026: fixes from the audit
- **Backup** (`bkMake`, `bkRestore`, ⚙ Settings → 💾 Backup): one `.txt` file, one JSON object per line: a head line, `{i:item}`, `{f:"fileId_n",d:chunk}`, and `{end:count}`. Never contains `private/*` (keys). Restore adds only missing ids and never changes an existing entry; a cut or foreign file is refused. `_settings.lastBackup` drives the Home reminder (30 days).
- **Bills:** "Paid" opens a small form (`billpay`: amount, date, paid by). `dom` on a bill remembers the real day of the month, so 31 Jan → 28 Feb → 31 Mar.
- **Cards:** each payment is a key in the map `pays:{id:{a,d}}` (written with `pvPatch`); `paid` is only the older total. Always read with `ccPaid(b)`. `ccTxns` also matches bills paid by Card and purchases of a deleted or re-entered statement. A refund is an `expense` with `refund:1` and a **minus** amount, made only when the owner presses "Take off expenses".
- **Money** shows paise everywhere (`pvRs` = `pvR2`).
- **`pvMask`** works line by line; test it with integer columns too, so that slip amounts are not hidden.
- **Scan a bill** asks before the photo goes to OpenAI.
- **App lock:** PIN per device (localStorage `mw_pin`, PBKDF2), locks on opening and after 2 minutes away. It hides the screen, it does not encrypt. Forgot PIN = `wipe()` and log in again.
- **Log out** (`wipe`) removes the offline copy from the device; it warns when entries are not synced.
- **Checked on 27 Dec by screenshot:** live Firestore rules are exactly those in section 4; only one user exists; plan is Spark. The owner was asked to turn off "Enable create (sign-up)" and "Enable delete" in Authentication → Settings → User actions; the saved result was not seen.
- **Still open from the audit:** same web address as the Keshavv app (`aiashwanimaingi-max.github.io`), old file pieces stay after a document file is replaced, no CSP, thumbnails load with the main list.


## Update 25 · 28 Dec 2026: fixes from the second audit
- **Entry deleted on one device, changed on another:** the cloud then holds the changed fields plus `was`. `pvTorn` puts the original back when reading, `pvMend` saves it once and tells the owner. If the entry was "deleted forever", nothing can be put back and an entry without a name may appear; "Check my entries" shows it.
- **Cash count:** new counts have `abs:1`; the balance becomes the counted cash. Older counts keep their saved `diff`. Every expense has `ts0` (when it was first made) so that editing it does not move it past a count.
- **Secret boxes** (PIN, ChatGPT key, PDF password) are `type="text" class="sec"`, so that iPhone does not offer to save them as the login password. Only the login form may use `type="password"`.
- **`pvMask`** also hides spaced and short account numbers next to A/c, account, loan or खाता, Hindi digits, GST, spaced PAN, dotted card numbers, landlines and birth dates. Names and addresses are not hidden.
- **App lock** also after 5 minutes without a touch, except while a demo video is open.
- **Not checked:** a real iPhone, a real Google Calendar, the saved Firebase sign-up setting.
- **Full audit:** when the owner says "ऑडिट कंप्लीटली" for Self Wallet, do the complete audit again.
- **Still open:** same web address as the Keshavv app (his decision), old file pieces after replacing a file, no CSP, `sw.js` deletes offline copies of other apps on the same address, thumbnails load with the main list.


## Update 26 · 28 Dec 2026: Vikrami calendar
- In the Calendar tab, functions `pn…`. Everything is worked out on the device (Meeus formulas for sun and moon); no internet, no ChatGPT, nothing new stored except `_settings.tithi` ('off' hides it).
- **Rules:** tithi at sunrise in Yamunanagar (30.13 N, 77.28 E); times in India time; months change after purnima (North India); samvat changes on Chaitra shukla 1; an extra (अधिक) month is handled, and an extra Chaitra belongs to the old samvat. Shown for 1950 to 2060.
- A tithi that falls between two sunrises has no sunrise of its own; it is shown as a second line on the day it begins (example: पूर्णिमा on 23 Dec 2026).
- **Checked:** all 40,543 days of 1950 to 2060 against Swiss Ephemeris (tithi times within 1.5 minutes; 10 days differ because the tithi changes within 3 minutes of sunrise; months all the same), and some dates of 2027 and 2029 against published panchangs. Sankranti times can be 20 minutes off, so they say "About".
- **Not included on purpose:** fasts and festivals. Their day often follows other rules (evening, midnight, noon), so do not derive them from the sunrise tithi. Possible next step: reminders by tithi. Tithis are not sent to Google Calendar.


## Tithi calendar file (28 Dec 2026)
- **`tithi.ics`** in the repo is a calendar for Apple Calendar (`https://aiashwanimaingi-max.github.io/my-wallet/tithi.ics`): one entry a day with the time the tithi ends and the next one begins, up to 31 Dec 2031. It is made with the same `pn…` functions as the app; make a new one before it runs out. Keep the UIDs (`t<date>-<n>@tithi.self-wallet`), so that entries are updated, not doubled. It holds no wallet data.
- **Update 27** (agnihotra times and ida/pingala) was dropped by the owner before upload. Do not add it unless he asks again.


## Update 28 · 29 Dec 2026: nakshatra
- `pnNak(d)` = the nakshatra at sunrise in Yamunanagar with its begin and end; `pnDayN(d)` also gives one that begins and ends before the next sunrise. Shown in the day box, not in the month grid (no room). Also in the title and details of `tithi.ics`.
- Checked against Swiss Ephemeris (Lahiri) for all 40,543 days of 1950 to 2060: times within 1 minute, 19 days differ because the change is within 5 minutes of sunrise.
- Built on the live Update 26. Update 27 stays unused.


## Update 29 · 29 Dec 2026: Cancel on the PIN screen
- Cancel never opens the wallet. After "Forgot PIN?" it takes that step back; otherwise it goes to the page before (`history.back()`), and if there is none it says that the wallet stays locked.
- The PIN screen is no longer a `<form>` and its box has `autocomplete="one-time-code"`, because Safari still showed its password key in the box. Not confirmed on a real Mac or iPhone.
- Built on Update 28, which was not yet live when 29 was made; 29 holds everything from 28.
