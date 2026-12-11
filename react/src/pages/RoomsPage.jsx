import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import roomsData from "./rooms.json";
import "./RoomsPage.css";

const API_URL = "";

const api = axios.create({ baseURL: API_URL, timeout: 10000 });

const TYPES = { lecture: "Lecture room", lab: "Laboratory", meeting: "Meeting room" };
const STATUSES = { active: "Active", maintenance: "Maintenance", inactive: "Inactive" };

const getBloc = (room) => room.room_number?.split("/")[1] ?? "";

const toForm = (room) => ({
  number: room?.room_number ?? "",
  name: room?.name ?? "",
  floor: room?.floor ?? "",
  capacity: room?.capacity ?? "",
  room_type: room?.room_type ?? "lecture",
  status: room?.status ?? "active",
  notes: room?.notes ?? "",
});

export default function RoomsPage() {
  const [rooms, setRooms] = useState(API_URL ? [] : roomsData);
  const [loading, setLoading] = useState(Boolean(API_URL));
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [bloc, setBloc] = useState("all");
  const [status, setStatus] = useState("all");

  const [selectedId, setSelectedId] = useState(API_URL ? null : roomsData[0]?.id);
  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState(() => toForm(API_URL ? null : roomsData[0]));
  const [saving, setSaving] = useState(false);

  const [qrRoomId, setQrRoomId] = useState(null);
  const [printList, setPrintList] = useState([]);
  const qrBox = useRef(null);
  const editor = useRef(null);

  
  useEffect(() => {
    if (!API_URL) return;
    api
      .get("/rooms")
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : data.data;
        setRooms(list);
        setSelectedId(list[0]?.id ?? null);
        setForm(toForm(list[0]));
      })
      .catch(() => setError("Could not load rooms. Check the API URL."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!printList.length) return;
    const done = () => setPrintList([]);
    window.addEventListener("afterprint", done);
    const timer = setTimeout(() => window.print(), 100);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("afterprint", done);
    };
  }, [printList]);

  const blocs = useMemo(
    () => [...new Set(rooms.map(getBloc))].sort((a, b) => a - b),
    [rooms]
  );

  const filtered = rooms.filter((room) => {
    const text = `${room.room_number} ${room.name}`.toLowerCase();
    return (
      text.includes(search.trim().toLowerCase()) &&
      (bloc === "all" || getBloc(room) === bloc) &&
      (status === "all" || room.status === status)
    );
  });

  const selected = rooms.find((r) => r.id === selectedId);
  const qrRoom = rooms.find((r) => r.id === qrRoomId);

  const scrollToEditor = () =>
    setTimeout(() => editor.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 0);

  const startEdit = (room) => {
    setIsAdding(false);
    setSelectedId(room.id);
    setForm(toForm(room));
    setError("");
    scrollToEditor();
  };

  const startAdd = () => {
    setIsAdding(true);
    setForm(toForm(null));
    setError("");
    scrollToEditor();
  };

  const change = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const saveRoom = async (overrides = {}) => {
    const values = { ...form, ...overrides };
    const room_number = String(values.number).trim();
    const [number, blocNo] = room_number.split("/");
    const capacity = Number(values.capacity);

    if (!/^\d+\/\d+$/.test(room_number) || !Number.isInteger(capacity) || capacity <= 0) {
      setError("Enter a room number like 152/1 and a positive capacity.");
      return;
    }

    const duplicate = rooms.some(
      (r) => r.room_number === room_number && (isAdding || r.id !== selectedId)
    );
    if (duplicate) {
      setError(`Room ${room_number} already exists.`);
      return;
    }

    const prefix = values.room_type === "lab" ? "Lab" : "Salle";
    
    const typedName = values.name.trim();
    const staleName =
      !isAdding && selected.room_number !== room_number && typedName === selected.name;
    const name = typedName && !staleName ? typedName : `${prefix} ${number} (Bloc ${blocNo})`;

    const payload = {
      ...(isAdding ? {} : selected),
      room_number,
      name,
      floor: values.floor,
      capacity,
      room_type: values.room_type,
      status: values.status,
      notes: values.notes.trim(),
      qr_token: isAdding
        ? `QR-ROOM-${blocNo}-${number.padStart(3, "0")}`
        : selected.qr_token,
    };

    setSaving(true);
    setError("");
    try {
      let saved = isAdding ? { ...payload, id: String(Date.now()) } : payload;
      if (API_URL) {
        const { data } = isAdding
          ? await api.post("/rooms", payload)
          : await api.put(`/rooms/${selectedId}`, payload);
        saved = data.data ?? data;
      }
      setRooms((list) =>
        isAdding ? [saved, ...list] : list.map((r) => (r.id === selectedId ? saved : r))
      );
      setSelectedId(saved.id);
      setForm(toForm(saved));
      setIsAdding(false);
    } catch {
      setError("Could not save the room. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = () => {
    const next = form.status === "inactive" ? "active" : "inactive";
    setForm((f) => ({ ...f, status: next }));
    saveRoom({ status: next });
  };

  const downloadQr = () => {
    const canvas = qrBox.current?.querySelector("canvas");
    if (!canvas) return;
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${qrRoom.qr_token}.png`;
    link.click();
  };

  return (
    <div className="rp-layout">
      <div className="rp-main">
        <header className="rp-header">
          <h1>Rooms</h1>
          <div className="rp-header-actions">
            <button
              className="rp-btn"
              disabled={!rooms.length}
              onClick={() => setQrRoomId(selectedId ?? rooms[0].id)}
            >
              <QrIcon /> QR code
            </button>
            <button className="rp-btn rp-btn-primary" onClick={startAdd}>
              Add room
            </button>
          </div>
        </header>

        <div className="rp-filters">
          <input
            className="rp-control rp-search"
            placeholder="Search rooms"
            aria-label="Search rooms"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="rp-control" value={bloc} onChange={(e) => setBloc(e.target.value)}>
            <option value="all">All buildings</option>
            {blocs.map((b) => (
              <option key={b} value={b}>Bloc {b}</option>
            ))}
          </select>
          <select className="rp-control" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            {Object.entries(STATUSES).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>

        <section className="rp-card rp-table-card">
          <div className="rp-table-scroll">
            <table className="rp-table">
              <thead>
                <tr>
                  <th>Room number</th>
                  <th>Name</th>
                  <th>Floor</th>
                  <th>Capacity</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Notes</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((room) => (
                  <tr key={room.id}>
                    <td className="rp-room">{room.room_number}</td>
                    <td>{room.name}</td>
                    <td>{room.floor || "—"}</td>
                    <td>{room.capacity}</td>
                    <td>{TYPES[room.room_type] ?? room.room_type}</td>
                    <td>
                      <span className={`rp-badge ${room.status}`}>
                        {STATUSES[room.status] ?? room.status}
                      </span>
                    </td>
                    <td className="rp-notes" dir="auto">{room.notes || "—"}</td>
                    <td className="rp-actions">
                      <button className="rp-btn" onClick={() => startEdit(room)}>
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
                {!filtered.length && (
                  <tr>
                    <td colSpan="8" className="rp-empty">
                      {loading ? "Loading rooms..." : "No rooms found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {error && <p className="rp-error" role="alert">{error}</p>}

        {(isAdding || selected) && (
          <form
            ref={editor}
            className="rp-card rp-editor"
            onSubmit={(e) => {
              e.preventDefault();
              saveRoom();
            }}
          >
            <h2>{isAdding ? "Add room" : `Edit room ${selected.room_number}`}</h2>

            <div className="rp-grid">
              <label>
                Room number
                <input
                  className="rp-control"
                  placeholder="152/1"
                  value={form.number}
                  onChange={change("number")}
                />
              </label>
              <label>
                Name
                <input
                  className="rp-control"
                  placeholder="Salle 152 (Bloc 1)"
                  value={form.name}
                  onChange={change("name")}
                />
              </label>
              <label>
                Floor
                <input className="rp-control" value={form.floor} onChange={change("floor")} />
              </label>
              <label>
                Capacity
                <input
                  className="rp-control"
                  type="number"
                  min="1"
                  value={form.capacity}
                  onChange={change("capacity")}
                />
              </label>
              <label>
                Type
                <select className="rp-control rp-plain" value={form.room_type} onChange={change("room_type")}>
                  {Object.entries(TYPES).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label>
                Status
                <select className="rp-control rp-plain" value={form.status} onChange={change("status")}>
                  {Object.entries(STATUSES).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className="rp-wide">
                Notes
                <input className="rp-control" dir="auto" value={form.notes} onChange={change("notes")} />
              </label>
            </div>

            <div className="rp-editor-footer">
              <button type="submit" className="rp-btn rp-btn-primary" disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
              </button>
              {!isAdding && (
                <button type="button" className="rp-btn" onClick={toggleActive} disabled={saving}>
                  {form.status === "inactive" ? "Activate" : "Deactivate"}
                </button>
              )}
            </div>
          </form>
        )}
      </div>

      {qrRoom && (
        <div className="rp-overlay" onClick={() => setQrRoomId(null)}>
          <div className="rp-card rp-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>Room QR code</h2>
            <select className="rp-control" value={qrRoomId} onChange={(e) => setQrRoomId(e.target.value)}>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
            <div ref={qrBox} className="rp-qr">
              <QRCodeCanvas value={qrRoom.qr_token} size={440} marginSize={2} />
            </div>
            <code>{qrRoom.qr_token}</code>
            <div className="rp-modal-actions">
              <button className="rp-btn rp-btn-primary" onClick={downloadQr}>Download</button>
              <button className="rp-btn" onClick={() => setPrintList([qrRoom])}>Print</button>
              <button className="rp-btn" onClick={() => setPrintList(rooms)}>Print all</button>
              <button className="rp-btn" onClick={() => setQrRoomId(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {printList.length > 0 &&
        createPortal(
          <div className="rp-print-sheet">
            {printList.map((r) => (
              <div key={r.id} className="rp-print-item">
                <strong>{r.name}</strong>
                <QRCodeSVG value={r.qr_token} size={200} />
                <span>{r.qr_token}</span>
              </div>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}

function QrIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM21 14v.01M21 18v3h-3M14 21v.01" />
    </svg>
  );
}