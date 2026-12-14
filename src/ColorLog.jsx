import { useEffect, useState } from "react";
import { login, logout, listEntries, updateEntry, deleteEntry, EXPORT_URL } from "./colorlogApi.js";

function targetText(r) {
  if (r.target_pantone) return r.target_pantone;
  if (r.target_cmyk) return "CMYK " + r.target_cmyk;
  if (r.target_lab) return "Lab " + r.target_lab;
  return "";
}
function when(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString() + " " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// Edit-form field order (3-column grid; Note spans full width).
// "correction" holds the final CMYK build. target_lab/cmyk/mode are not editable
// so recall math (if re-added later) stays consistent.
const EDIT_FIELDS = [
  ["client", "Client"], ["job_name", "Job name"], ["operator", "Operator"],
  ["target_pantone", "Target label"], ["printer", "Printer"], ["material", "Material (required)"],
  ["press", "Press"], ["ink_set", "Ink set"], ["achieved_de", "Achieved ΔE"],
  ["correction", "Final CMYK"], ["note", "Note"],
];

export default function ColorLog() {
  const [authed, setAuthed] = useState(null);
  const [pass, setPass] = useState("");
  const [authErr, setAuthErr] = useState("");

  const [filters, setFilters] = useState({ client: "", material: "", q: "" });
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);

  const [editing, setEditing] = useState(null);
  const [ef, setEf] = useState({});
  const [editErr, setEditErr] = useState("");
  const [confirmId, setConfirmId] = useState(null);

  async function load(params = filters) {
    setLoading(true);
    const res = await listEntries(params);
    setLoading(false);
    if (res.status === 401) { setAuthed(false); return; }
    setAuthed(true);
    setEntries(res.data?.entries || []);
  }

  useEffect(() => { load({}); }, []);

  const doLogin = async () => {
    setAuthErr("");
    const res = await login(pass);
    if (res.ok) { setPass(""); load({}); }
    else setAuthErr("That passphrase was not accepted.");
  };
  const doLogout = async () => { await logout(); setAuthed(false); setEntries([]); };
  const applyFilters = () => load(filters);

  const startEdit = (r) => {
    setEditErr("");
    const seed = {};
    EDIT_FIELDS.forEach(([k]) => { seed[k] = r[k] == null ? "" : r[k]; });
    setEf(seed);
    setEditing(r);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const saveEdit = async () => {
    if (!String(ef.material).trim()) { setEditErr("Material is required."); return; }
    const res = await updateEntry(editing.id, ef);
    if (res.ok) { setEditing(null); load(filters); }
    else setEditErr("Update failed.");
  };
  const doDelete = async (id) => {
    const res = await deleteEntry(id);
    setConfirmId(null);
    if (res.ok) load(filters);
  };

  if (authed === null) return <div className="clpage"><p className="aboutp">Loading…</p></div>;

  if (authed === false) {
    return (
      <div className="clpage">
        <Style />
        <h2 className="abouthead">Color Log</h2>
        <p className="aboutp">Shop sign-in. One passphrase for the shop; it keeps you signed in on this device.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", maxWidth: 420 }}>
          <input className="numin" style={{ flex: 1, minWidth: 220, width: "auto" }} type="password"
            placeholder="Shop passphrase" value={pass}
            onChange={(e) => setPass(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && doLogin()} />
          <button className="ticketbtn" style={{ marginTop: 0 }} onClick={doLogin}>Sign in</button>
        </div>
        {authErr && <p className="aboutp" style={{ color: "#8A2B00", marginTop: 10 }}>{authErr}</p>}
      </div>
    );
  }

  return (
    <div className="clpage">
      <Style />
      <div className="clhead">
        <h2 className="abouthead" style={{ margin: 0 }}>Color Log</h2>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <a className="navlink" href={EXPORT_URL}>Export CSV</a>
          <button className="navlink" onClick={doLogout}>Sign out</button>
        </div>
      </div>

      {editing && (
        <div className="panel" style={{ marginBottom: 18 }}>
          <div className="phead"><div className="ptitle">Edit entry</div>
            <div className="psub">{when(editing.created)}</div></div>
          <div className="cl-ef">
            {EDIT_FIELDS.map(([k, lbl]) => (
              <div key={k} className={k === "note" ? "full" : ""}>
                <label>{lbl}</label>
                {k === "achieved_de"
                  ? <input className="cl-in" type="number" step="0.1" value={ef[k]} onChange={(e) => setEf({ ...ef, [k]: e.target.value })} />
                  : <input className="cl-in" value={ef[k]} onChange={(e) => setEf({ ...ef, [k]: e.target.value })} />}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 14, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <button className="ticketbtn" style={{ marginTop: 0 }} onClick={saveEdit}>Save changes</button>
            <button className="navlink" onClick={() => setEditing(null)}>Cancel</button>
            {editErr && <span style={{ color: "#8A2B00", fontSize: 13 }}>{editErr}</span>}
          </div>
        </div>
      )}

      <div className="clbar">
        <input className="numin clwide" placeholder="Client" value={filters.client}
          onChange={(e) => setFilters({ ...filters, client: e.target.value })} />
        <input className="numin clwide" placeholder="Material" value={filters.material}
          onChange={(e) => setFilters({ ...filters, material: e.target.value })} />
        <input className="numin clwide" placeholder="Search job / target / op / note" value={filters.q}
          onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && applyFilters()} />
        <button className="ticketbtn" style={{ marginTop: 0 }} onClick={applyFilters}>Filter</button>
        <button className="navlink" onClick={() => { setFilters({ client: "", material: "", q: "" }); load({}); }}>Clear</button>
      </div>

      <div className="cltablewrap">
        <table className="cltable">
          <thead>
            <tr>
              <th>Date</th><th>Client</th><th>Job</th><th>Material</th><th>Target</th>
              <th>Final CMYK</th><th>Op</th><th>Printer</th><th></th>
            </tr>
          </thead>
          <tbody>
            {entries.map((r) => (
              <tr key={r.id}>
                <td>{when(r.created)}</td>
                <td>{r.client}</td>
                <td>{r.job_name}</td>
                <td>{r.material}</td>
                <td>{targetText(r)}</td>
                <td className="mono">{r.correction}</td>
                <td>{r.operator}</td>
                <td>{r.printer}</td>
                <td className="clactions">
                  {confirmId === r.id ? (
                    <span className="clconfirm">
                      Delete? <button className="cllink" onClick={() => doDelete(r.id)}>yes</button>
                      {" / "}<button className="cllink" onClick={() => setConfirmId(null)}>no</button>
                    </span>
                  ) : (
                    <>
                      <button className="cllink" onClick={() => startEdit(r)}>Edit</button>
                      <button className="clx" aria-label="Delete entry" onClick={() => setConfirmId(r.id)}>✕</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {!entries.length && !loading && (
              <tr><td colSpan={9} style={{ color: "#777", padding: "14px 8px" }}>No entries yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Style() {
  return (
    <style>{`
      .clpage { margin-top: 8px; }
      .clhead { display: flex; justify-content: space-between; align-items: center; margin: 18px 0 14px; flex-wrap: wrap; gap: 10px; }
      .clbar { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 14px; }
      .clwide { width: auto; flex: 1 1 150px; min-width: 120px; }
      .cltablewrap { overflow-x: auto; border: 1px solid #DDD9CF; border-radius: 3px; background: #fff; }
      .cltable { border-collapse: collapse; width: 100%; font-size: 13px; }
      .cltable th { text-align: left; font-weight: 700; background: #EFEEE8; padding: 8px 10px; white-space: nowrap; border-bottom: 1px solid #DDD9CF; }
      .cltable td { padding: 7px 10px; border-bottom: 1px solid #EEE; vertical-align: top; }
      .cltable tr:last-child td { border-bottom: 0; }
      .clactions { white-space: nowrap; }
      .cllink { font-family: 'Archivo', sans-serif; font-weight: 600; font-size: 12.5px; background: none; border: 0; padding: 2px 4px; cursor: pointer; color: #0A72B5; text-decoration: underline; text-underline-offset: 2px; }
      .clx { background: none; border: 0; cursor: pointer; font-size: 14px; color: #8A2B00; padding: 2px 6px; margin-left: 4px; }
      .clconfirm { font-size: 12.5px; color: #8A2B00; white-space: nowrap; }
      .cl-ef { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px 12px; }
      .cl-ef .full { grid-column: 1 / -1; }
      .cl-ef label { font-size: 12.5px; font-weight: 600; color: #555; display: block; margin-bottom: 3px; }
      .cl-in { width: 100%; box-sizing: border-box; font-family: 'IBM Plex Mono', monospace; font-size: 14px; padding: 7px 8px; border: 1.5px solid #000; border-radius: 3px; background: #fff; }
      @media (max-width: 540px) { .cl-ef { grid-template-columns: 1fr; } }
    `}</style>
  );
}
