# Color Log update — edit, delete, aligned buttons (v0.9.38)

## Files to drop in (all full-file replacements except the new one)
    functions/api/entries/[id].js   NEW — PUT (update) and DELETE routes
    src/colorlogApi.js              replace — adds updateEntry / deleteEntry
    src/ColorLog.jsx                replace — Edit panel, delete with confirm, actions column
    src/SaveToLog.jsx               replace — form is now a centered popup, button lines up
    src/App.jsx                     replace — Save to log + Copy in one aligned row; VERSION 0.9.38

Keep the folder name exactly `functions/api/entries/` with the file literally named
`[id].js` (square brackets included — that is how Cloudflare Pages marks a dynamic route).

## What changed
- Each log row has an **Edit** link and an **✕**. Edit opens the entry in a form at the top
  of the log; ✕ asks "Delete? yes / no" inline before removing it.
- Edit only changes the fields you see. The color-derived fields (target Lab/CMYK) are left
  as the tool recorded them, so recall keeps working.
- On the correction screen, **Save to log** now sits to the left of **Copy for the job
  ticket** in one row, and the save form opens as a popup instead of pushing the page down.

## Deploy
    cd ~/drawdown
    git add .
    git commit -m "Color Log: edit + delete, aligned buttons, v0.9.38"
    git push

No database changes this time, so nothing to run in Cloudflare. The new PUT/DELETE routes
use the D1 binding and secrets you already set. Footer should read v0.9.38 when it is live.
