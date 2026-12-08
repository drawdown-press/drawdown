import { useState } from "react";
import { saveEntry } from "./colorlogApi.js";

// Save-to-log trigger button + centered popup form for the correction screen.
// The button stays in flow (so it lines up next to Copy for the job ticket);
// the form is a fixed overlay, so it never pushes the page down.
export default function SaveToLog({ reading }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null); // ok | auth | err | nomat
  const [f, setF] = useState(() => ({
    operator: (typeof localStorage !== "undefined" && localStorage.getItem("cl_operator")) || "",
    client: "",
    job_name: "",
    job_number: "",
    material: reading.material_suggest || "",
    ink_set: "",
    press: reading.press_suggest || "",
    measurement_condition: "",
    target_pantone: "",
    achieved_de: reading.achieved_de || "",
    note: "",
  }));

  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async () => {
    if (!f.material.trim()) { setStatus("nomat"); return; }
    setSaving(true); setStatus(null);
    const entry = {
      ...f,
      achieved_de: f.achieved_de === "" ? null : Number(f.achieved_de),
      target_mode: reading.target_mode,
      target_cmyk: reading.target_cmyk,
      target_lab: reading.target_lab,
      correction: reading.correction,
    };
    const res = await saveEntry(entry);
    setSaving(false);
    if (res.ok) {
      try { localStorage.setItem("cl_operator", f.operator || ""); } catch { /* ignore */ }
      setStatus("ok");
      setTimeout(() => { setOpen(false); setStatus(null); }, 1000);
    } else if (res.status === 401) {
      setStatus("auth");
    } else {
      setStatus("err");
    }
  };

  return (
    <>
      <button className="ticketbtn" style={{ marginTop: 0 }} onClick={() => setOpen(true)}>
        Save to log
      </button>

      {open && (
        <div className="cl-overlay" onClick={() => { setOpen(false); setStatus(null); }}>
          <style>{`
            .cl-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); display: flex; align-items: flex-start; justify-content: center; padding: 40px 16px; z-index: 1000; overflow: auto; }
            .cl-card { background: #F6F5F1; border: 1px solid #DDD9CF; border-radius: 4px; padding: 18px; width: 100%; max-width: 540px; box-shadow: 0 10px 40px rgba(0,0,0,0.25); }
            .cl-form { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px 12px; }
            .cl-form label { font-size: 12.5px; font-weight: 600; color: #555; display: block; margin-bottom: 3px; }
            .cl-form .full { grid-column: 1 / -1; }
            .cl-in { width: 100%; box-sizing: border-box; font-family: 'IBM Plex Mono', monospace; font-size: 14px; padding: 7px 8px; border: 1.5px solid #000; border-radius: 3px; background: #fff; }
            .cl-auto { font-family: 'IBM Plex Mono', monospace; font-size: 12px; color: #555; background: #F1EFE9; border: 1px solid #E0DDD4; border-radius: 3px; padding: 8px 10px; margin: 2px 0 12px; line-height: 1.5; }
            .cl-msg { font-size: 13px; } .cl-msg.ok { color: #0A72B5; } .cl-msg.err, .cl-msg.nomat, .cl-msg.auth { color: #8A2B00; }
            @media (max-width: 540px) { .cl-form { grid-template-columns: 1fr; } }
          `}</style>
          <div className="cl-card" onClick={(e) => e.stopPropagation()}>
            <div className="phead"><div className="ptitle">Save this reading</div></div>

            <div className="cl-auto">
              Target Lab {reading.target_lab}
              {reading.target_cmyk ? ` · CMYK ${reading.target_cmyk}` : ""}<br />
              Correction {reading.correction}
            </div>

            <div className="cl-form">
              <div><label>Operator (initials)</label><input className="cl-in" value={f.operator} onChange={set("operator")} /></div>
              <div><label>Press</label><input className="cl-in" value={f.press} onChange={set("press")} /></div>
              <div className="full"><label>Material / substrate (required)</label><input className="cl-in" value={f.material} onChange={set("material")} placeholder="e.g. 3M IJ180, uncoated #80" /></div>
              <div><label>Client</label><input className="cl-in" value={f.client} onChange={set("client")} /></div>
              <div><label>Ink set</label><input className="cl-in" value={f.ink_set} onChange={set("ink_set")} /></div>
              <div><label>Job name</label><input className="cl-in" value={f.job_name} onChange={set("job_name")} /></div>
              <div><label>Job number</label><input className="cl-in" value={f.job_number} onChange={set("job_number")} /></div>
              <div><label>Target label (Pantone, optional)</label><input className="cl-in" value={f.target_pantone} onChange={set("target_pantone")} placeholder="e.g. PMS 185 C" /></div>
              <div>
                <label>Measurement condition</label>
                <select className="cl-in" value={f.measurement_condition} onChange={set("measurement_condition")}>
                  <option value="">(none)</option><option>M0</option><option>M1</option><option>M2</option>
                </select>
              </div>
              <div><label>Achieved ΔE</label><input className="cl-in" type="number" step="0.1" value={f.achieved_de} onChange={set("achieved_de")} /></div>
              <div className="full"><label>Note</label><input className="cl-in" value={f.note} onChange={set("note")} /></div>
            </div>

            <div style={{ marginTop: 14, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <button className="ticketbtn" style={{ marginTop: 0 }} onClick={submit} disabled={saving}>
                {saving ? "Saving..." : status === "ok" ? "Saved" : "Save entry"}
              </button>
              <button className="navlink" onClick={() => { setOpen(false); setStatus(null); }}>Cancel</button>
              {status === "nomat" && <span className="cl-msg nomat">Material is required.</span>}
              {status === "auth" && <span className="cl-msg auth">Not logged in. Open the Color Log tab and sign in first.</span>}
              {status === "err" && <span className="cl-msg err">Save failed. Try again.</span>}
              {status === "ok" && <span className="cl-msg ok">Logged.</span>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
