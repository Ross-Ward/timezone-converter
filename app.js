/* FOUNDRY-BUILT · Time Zone Converter — Foundry Tools (web surface).
   Native Intl only — no time-zone database shipped. Converts a wall-clock time in a
   source zone to any number of target zones, DST-aware. */
(function () {
  "use strict";
  const { el } = RW;
  const app = document.getElementById("app");

  const ZONES = (typeof Intl.supportedValuesOf === "function")
    ? Intl.supportedValuesOf("timeZone")
    : ["UTC","Europe/London","Europe/Dublin","Europe/Paris","America/New_York","America/Chicago",
       "America/Los_Angeles","Asia/Tokyo","Asia/Shanghai","Asia/Kolkata","Australia/Sydney"];
  const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  let targets = ["UTC", "America/New_York", "Asia/Tokyo"].filter(z => z !== localZone);

  // ms offset of a zone at a given instant
  function offset(date, tz) {
    const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour12: false,
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(date).reduce((a, x) => (a[x.type] = x.value, a), {});
    const asUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour === "24" ? 0 : p.hour, p.minute, p.second);
    return asUTC - date.getTime();
  }
  // wall-clock components in a zone -> UTC instant (two-pass for DST edges)
  function zonedToInstant(y, mo, d, h, mi, tz) {
    let guess = Date.UTC(y, mo - 1, d, h, mi);
    for (let i = 0; i < 2; i++) guess = Date.UTC(y, mo - 1, d, h, mi) - offset(new Date(guess), tz);
    return new Date(guess);
  }
  const fmt = (date, tz) => new Intl.DateTimeFormat(undefined, { timeZone: tz, dateStyle: "medium", timeStyle: "short" }).format(date);
  function offsetLabel(date, tz) {
    const m = offset(date, tz) / 60000; const sign = m >= 0 ? "+" : "-"; const a = Math.abs(m);
    return `UTC${sign}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
  }

  function zoneSelect(id, value) {
    const s = el("select", { id });
    ZONES.forEach(z => s.append(el("option", { value: z, selected: z === value ? "" : null }, z.replace(/_/g, " "))));
    return s;
  }

  function render() {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    app.replaceChildren(
      el("div.rw-card", null,
        el("div.rw-grid.cols-2", null,
          el("div.rw-field", { style: { margin: 0 } }, el("label.rw-label", null, "Date & time"),
            el("input", { id: "dt", type: "datetime-local", value: local, oninput: run })),
          el("div.rw-field", { style: { margin: 0 } }, el("label.rw-label", null, "Source time zone"),
            zoneSelect("src", localZone))),
        el("div.rw-row", { style: { marginTop: ".5rem" } },
          el("button.rw-btn.ghost", { onclick: () => { const n = new Date(); document.getElementById("dt").value = new Date(n.getTime() - n.getTimezoneOffset() * 60000).toISOString().slice(0, 16); run(); } }, "Now"),
          zoneSelect("addzone", "UTC"),
          el("button.rw-btn", { onclick: addTarget }, "+ Add zone"))),
      el("div.rw-card", { id: "out" }));
    document.getElementById("src").addEventListener("change", run);
    document.getElementById("rw-year").textContent = new Date().getFullYear();
    run();
  }

  function addTarget() {
    const z = document.getElementById("addzone").value;
    if (!targets.includes(z)) targets.push(z);
    run();
  }

  function run() {
    const v = document.getElementById("dt").value;
    const src = document.getElementById("src").value;
    const out = document.getElementById("out");
    if (!v) { out.replaceChildren(el("p.rw-note", null, "Pick a date and time.")); return; }
    const [date, time] = v.split("T");
    const [y, mo, d] = date.split("-").map(Number);
    const [h, mi] = time.split(":").map(Number);
    const instant = zonedToInstant(y, mo, d, h, mi, src);

    out.replaceChildren(
      el("p.rw-note", { style: { marginTop: 0 } }, `Source: ${fmt(instant, src)} (${offsetLabel(instant, src)})`),
      ...targets.map(tz => el("div.rw-row", { style: { justifyContent: "space-between", padding: ".5rem 0", borderTop: "1px solid var(--rw-line)" } },
        el("div", null, el("b", null, tz.replace(/_/g, " ")), el("div.rw-note", null, offsetLabel(instant, tz))),
        el("div", { style: { textAlign: "right" } }, fmt(instant, tz),
          el("button.rw-btn.ghost", { style: { marginLeft: ".5rem", padding: ".2rem .5rem" },
            onclick: () => { targets = targets.filter(t => t !== tz); run(); } }, "✕")))));
  }

  render();
})();
