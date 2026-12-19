# Personal Expense Tracker (SpendWise)

A static, browser-only expense tracker built with HTML, CSS and vanilla JavaScript.

## Run
1. Create a folder named `expense-tracker` in VS Code.
2. Put index.html, style.css, script.js and README.md in it. The HTML links to the CSS and JS using relative paths.
3. Install the Live Server extension in VS Code. Right-click index.html and choose Open with Live Server.
4. No Node.js, npm, database or backend is required.

## Test
- Start with the fictional sample records. Add an income and an expense; check the cards, charts and history.
- Try zero, negative and missing amounts; the form should reject them.
- Edit and delete a record, including canceling the deletion confirmation.
- Search by title; filter by type, category and date; sort by amount or date; reset filters.
- Change currency and theme, then refresh. Currency changes display only, not exchange rates.
- Download CSV and open it in a spreadsheet. Clear all records after confirmation and refresh.
- Resize the browser to check the mobile layout.
- Press F12, open Console, and look for red errors. Click the error to locate the file and line.

## Publish on GitHub Pages
1. Sign in to GitHub and create a repository (for example, personal-expense-tracker).
2. Upload all four files to the repository root and commit them.
3. Open Settings > Pages. Under Build and deployment, choose Deploy from a branch.
4. Select the main branch and / (root), then Save.
5. Wait for deployment and open the URL shown in Pages. Use the same origin and browser to retain local data.

## How it works
- `transactions` is an array of objects. Each object has an ID, title, type, amount, category, date and description.
- `render()` calculates totals and updates the dashboard and charts.
- `renderHistory()` displays the filtered, sorted transaction list.
- `filter()` selects matching records; `map()` updates records; `find()` locates an ID; `reduce()` sums amounts; `sort()` orders results; `push()` adds a record.
- `JSON.stringify()` converts data to text for LocalStorage; `JSON.parse()` restores it.
- Balance = income - expenses. Percentage spent = expenses / income * 100 (when income is positive).
- Amounts are summed in integer cents to reduce floating-point rounding issues.
- Event listeners respond to form submissions, button clicks and filter changes.

## Storage and privacy
Records and preferences are stored in this browser's LocalStorage, not in an online account. Clearing browser data removes them. CSV export is a backup of the transaction history, not an import feature. Do not enter sensitive banking credentials.
