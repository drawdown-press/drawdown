# Color Log — frontend integration (v1 slice)

New files, plus four surgical edits to `src/App.jsx`. No rewrite.

## Drop these in
    functions/api/recall.js     both recall axes (reuses your deltaE00)
    lib/color.js                deltaE00 + parseLab for the worker
    src/colorlogApi.js          fetch client
    src/SaveToLog.jsx           "Save to log" button + form for the correction screen
    src/ColorLog.jsx            the Color Log page (login, list, filter, recall, CSV)

`functions/` and `lib/` merge with the backend zip from before. Make sure the D1 database,
schema, and the SHOP_PASSPHRASE / SESSION_SECRET secrets are already set (see that README).

## Edit 1 — imports (top of App.jsx, after the React import)
BEFORE:
    import { useEffect, useMemo, useState } from "react";
AFTER:
    import { useEffect, useMemo, useState } from "react";
    import ColorLog from "./ColorLog.jsx";
    import SaveToLog from "./SaveToLog.jsx";

## Edit 2 — nav button (in the markrow, right after the "How to use" button)
BEFORE:
              <button className="navlink" onClick={() => setPage(page === "about" ? "app" : "about")}>
                {page === "about" ? "Back to the tool" : "How to use"}
              </button>
AFTER:
              <button className="navlink" onClick={() => setPage(page === "about" ? "app" : "about")}>
                {page === "about" ? "Back to the tool" : "How to use"}
              </button>
              {isPro && (
                <button className="navlink" onClick={() => setPage(page === "log" ? "app" : "log")}>
                  {page === "log" ? "Back to the tool" : "Color Log"}
                </button>
              )}

## Edit 3 — page branch (the top-level page switch)
BEFORE:
        {page === "about" ? (
          <About />
        ) : (
AFTER:
        {page === "about" ? (
          <About />
        ) : page === "log" ? (
          <ColorLog />
        ) : (

## Edit 4 — Save button (end of the correction <section>, after the job-ticket button div)
BEFORE:
            ) : (
              <button className="ticketbtn" disabled>Copy for the job ticket · Pro</button>
            )}
          </div>
        </section>
AFTER:
            ) : (
              <button className="ticketbtn" disabled>Copy for the job ticket · Pro</button>
            )}
          </div>
          {isPro && (
            <SaveToLog
              reading={{
                target_mode: targetMode,
                target_cmyk: targetMode === "cmyk" ? targetCmyk.join(",") : null,
                target_lab: out.tLab.map((n) => n.toFixed(2)).join(","),
                correction: CHANNELS.map((c, i) => {
                  const v = out.rec[i];
                  const s = Math.abs(v) < 0.05 ? "0" : v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1);
                  return `${c.key}${s}`;
                }).join(", "),
                achieved_de: out.dE.toFixed(2),
                press_suggest: isPro ? activeProfile.name : `generic ${stock}`,
                material_suggest: (MATERIALS.find((m) => material.join() === m.lab.join()) || {}).name || "",
              }}
            />
          )}
        </section>

## Seeing it during development
The Color Log nav and Save button are gated behind `isPro`. Until the real entitlement
exists, flip the constant near the top of App.jsx to see it on your own machines:

    const TIER = "shop";   // was "free"

That is your existing license-gate mechanism. When the Stripe/Lemon Squeezy entitlement
lands, that same `isPro` check becomes the paid gate with nothing else to change here.

## Notes / deliberately deferred
- Achieved ΔE is prefilled with the current on-screen ΔE and is editable, so you log the
  verified number once the match passes, not the opening gap.
- Recall lives in the Color Log tab for now. Surfacing it live on the correction screen as
  you enter a target is the obvious next step, and the endpoint already supports it.
- No edit/delete of entries yet, and no pagination (the list caps at 200 newest). Both are
  easy adds once you have real volume.
- The app has no Pantone input, so the Pantone name is a free "Target label" field in the
  save form. The color math still keys off the Lab the tool computed.
