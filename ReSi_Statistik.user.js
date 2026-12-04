// ==UserScript==
// @name         ReSi_Statistik
// @namespace    Bobelle-ReSi
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Übersicht über Fahrzeuge, Funkstatus, Gebäude und Personal.
// @match        https://rettungssimulator.online/*
// @run-at       document-idle
// @noframes
// @grant        none
// ==/UserScript==
(() => {
  'use strict'
  const number = new Intl.NumberFormat('de-DE')
  const time = new Intl.DateTimeFormat('de-DE', { timeStyle: 'short' })
  const host = document.createElement('div')
  const root = host.attachShadow({ mode: 'open' })
  root.innerHTML = `
    <style>
      :host { all: initial; font: 16px/1.5 system-ui, sans-serif; }
      * { box-sizing: border-box; }
      button { font: inherit; font-weight: 600; cursor: pointer; border: 1px solid var(--line, #414955);
        border-radius: 7px; background: var(--panel, #202630); color: var(--text, #f0f3f6);
        padding: 7px 10px; }
      button:hover { filter: brightness(1.12); }
      button:disabled { opacity: .65; cursor: wait; }
      .primary { background: #b8242e; color: white; border-color: transparent; }
      dialog {
        color-scheme: light dark;
        --bg: light-dark(#f3f5f8, #14181e);
        --panel: light-dark(#fff, #202630);
        --alt: light-dark(#f5f7fa, #252c36);
        --head: light-dark(#e5e9ee, #363f4b);
        --text: light-dark(#202631, #f0f3f6);
        --muted: light-dark(#566372, #afbac7);
        --line: light-dark(#d3dbe5, #414955);
        width: 94vw; height: 94dvh; max-width: none; max-height: none; padding: 0;
        border: 1px solid var(--line); border-radius: 14px; overflow: hidden;
        background: var(--bg); color: var(--text); font: inherit; box-shadow: 0 20px 70px #000b;
      }
      dialog[open] { display: flex; flex-direction: column; }
      dialog::backdrop { background: #10131880; }
      header, .toolbar { display: flex; align-items: center; flex-wrap: wrap;
        gap: 10px; padding: 12px 18px; }
      header { justify-content: space-between; background: linear-gradient(100deg, #b8242e, #751722);
        color: white; }
      h2, h3, p { margin: 0; }
      h2, h3 { font-size: 1.3rem; }
      h3 { margin-bottom: 10px; }
      .toolbar { background: var(--panel); border-bottom: 1px solid var(--line); }
      .tabs { padding: 8px 18px; }
      #vehicle-filters { display: flex; flex-wrap: wrap; gap: 8px; }
      #vehicle-filters { margin-bottom: 12px; }
      #vehicle-filters label { display: grid; gap: 2px; }
      #vehicle-filters select { font: inherit; max-width: 100%; }
      #vehicle-filters[hidden] { display: none; }
      #priority-cards { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
      #earnings-export { margin-bottom: 12px; }
      th button.sort { text-decoration: none; color: inherit; }
      .tabs button[aria-pressed="true"] { background: #b8242e; color: white; border-color: transparent; }
      #extension-filter, #training-controls label, #recruiting-filter, #bottleneck-filter, #earnings-filter { margin: 0 10px 12px 0; }
      #extension-filter select, #training-controls select, #recruiting-filter select, #bottleneck-filter select, #earnings-filter select { font: inherit; padding: 6px; color: var(--text); background: var(--panel);
        border: 1px solid var(--line); border-radius: 7px; }
      #detail-search { font: inherit; color: var(--text); background: var(--panel);
        border: 1px solid var(--line); border-radius: 7px; padding: 7px 10px; margin-bottom: 12px;
        max-width: 100%; }
      #favorites { margin-bottom: 20px; }
      #favorite-list { display: flex; flex-wrap: wrap; gap: 8px; }
      #pin { margin-bottom: 12px; }
      #trend label { display: inline-block; margin: 0 12px 10px 0; }
      #trend select { font: inherit; background: var(--panel); color: var(--text); }
      #trend-chart { display: grid; gap: 4px; }
      .trend-row { display: grid; align-items: center; gap: 8px; grid-template-columns: 6rem 1fr 5rem; }
      .trend-row span:last-child { text-align: right; }
      #back { margin-bottom: 12px; }
      #detail-context { color: var(--muted); margin-bottom: 12px; }
      button.link { padding: 0; background: none; border: none; text-align: left;
        color: light-dark(#a6212e, #ffa0a5); text-decoration: underline; }
      #station-layout { margin-bottom: 12px; }
     #station-layout:not([hidden]), #station-category {
       display: flex; flex-wrap: wrap; align-items: center; gap: 5px;
     }
     #toggle-stations, #station-category button { padding: 4px 8px; font-size: .875rem; }
     #station-category button { background: var(--category-color); color: white; border-color: transparent; }
     #station-category button[aria-pressed="true"] { outline: 2px solid var(--text); outline-offset: 1px; }
     #station-category button[data-category=""] { --category-color: #475569; }
     #station-category button[data-category="Feuerwehr"] { --category-color: #a51d31; }
     #station-category button[data-category="Landespolizei"] { --category-color: #235a94; }
     #station-category button[data-category="Bundespolizei"] { --category-color: #393a86; }
     #station-category button[data-category="Rettungsdienst"] { --category-color: #9a410a; }
     #station-category button[data-category="Wasserrettung"] { --category-color: #0e6b73; }
     #station-category button[data-category="Luftrettung"] { --category-color: #733b86; }
     #station-category button[data-category="THW"] { --category-color: #275365; }
     #station-category button[data-category="SEG"] { --category-color: #872e59; }
     #station-category button[data-category="Schulen"] { --category-color: #61500d; }
     #station-category button[data-category="Krankenhäuser"] { --category-color: #246147; }
     #station-category button[data-category="Sonstige"] { --category-color: #4a6557; }
     #station-layout button[data-layout][aria-pressed="true"] { background: #b8242e; color: white; border-color: transparent; }
      #station-cards:not([hidden]) { display: grid; gap: 12px; align-items: start; margin-top: 12px;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 270px), 1fr)); }
      .station-card { min-width: 0; border: 1px solid var(--line); background: var(--panel);
        border-inline-start: 4px solid var(--station-accent, var(--line));
        border-radius: 11px; padding: 12px; content-visibility: auto; contain-intrinsic-size: auto 140px; }
      .station-card[data-kind="fire"] { --station-accent: light-dark(#aa2130, #ff9ba4); }
      .station-card[data-kind="rescue"] { --station-accent: light-dark(#18704e, #79dfaa); }
      .station-card[data-kind="police"] { --station-accent: light-dark(#205ba3, #91bfff); }
      .station-card[data-kind="technical"] { --station-accent: light-dark(#694199, #ceaaff); }
      .station-card summary { cursor: pointer; overflow-wrap: anywhere; }
      .station-name { color: var(--text); font-weight: 600; }
      .station-meta { display: block; color: var(--muted); font-size: .875rem; }
      .station-type { color: var(--station-accent, var(--muted)); font-weight: 600; }
      .station-details { margin-top: 8px; font-size: .875rem; }
      .station-fleet { list-style: none; margin: 10px 0 0; padding: 0; display: grid; gap: 5px; }
      .station-fleet li { display: flex; align-items: center; gap: 8px; padding: 5px 8px;
        background: var(--alt); border-radius: 7px; font-size: .875rem; overflow-wrap: anywhere; }
      .vehicle-status { display: grid; justify-items: center; flex: none; gap: 2px; }
      .vehicle-crew { color: var(--muted); font-size: .75rem; white-space: nowrap; }
      .vehicle-name { min-width: 0; }
      .station-fleet .assignment { margin-inline-start: auto; color: var(--muted); white-space: nowrap; }
      #detail .tablebox { margin-top: 8px; }
      #detail table { min-width: 620px; }
      #detail td { overflow-wrap: anywhere; }
      #message { color: var(--muted); }
      .body { flex: 1; min-height: 0; overflow: auto; padding: 16px 18px; }
      #cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 175px), 1fr));
        gap: 12px; margin: 0 0 20px; }
      .card, .tablebox { background: var(--panel); border: 1px solid var(--line); border-radius: 11px; }
      .card { padding: 15px; }
      .card strong { display: block; font-size: 29px; }
      .tablebox { overflow-x: auto; }
      table { width: 100%; border-collapse: collapse; }
      th, td { text-align: left; padding: 9px 12px; border-bottom: 1px solid var(--line); }
      th { background: var(--head); }
      tr:nth-child(even) td { background: var(--alt); }
      tbody tr:last-child td { border-bottom: none; }
      .fms { display: inline-block; padding: 2px 8px; border-radius: 999px; font-weight: 650;
        white-space: nowrap; background: #404854; color: white; }
      .fms[data-code="1"], .fms[data-code="2"] { background: #216446; }
      .fms[data-code="3"] { background: #225d9a; }
      .fms[data-code="4"] { background: #654199; }
      .fms[data-code="5"] { background: #f5c661; color: #252017; }
      .fms[data-code="0"], .fms[data-code="6"] { background: #9c303b; }
      .num { width: 1%; text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
      .share { width: 60%; }
      meter { display: block; width: 100%; height: 1.05rem; }
      meter::-webkit-meter-optimum-value { background: #b8242e; }
      meter::-moz-meter-bar { background: #b8242e; }
      @media (max-width: 520px) {
        dialog { width: 96vw; height: 96dvh; }
        header, .toolbar, .body { padding: 10px; }
        h2, h3 { font-size: 1.1rem; }
        #cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
    </style>
    <dialog aria-labelledby="title">
      <header><h2 id="title">📊 ReSi Statistik-Dashboard</h2>
        <form method="dialog"><button>✕ Schließen</button></form>
      </header>
      <div class="toolbar">
        <button id="refresh" class="primary" type="button">Daten aktualisieren</button>
        <p id="message" role="status"></p>
      </div>
      <nav class="toolbar tabs" aria-label="Statistikansichten">
        <button type="button" data-view="overview" aria-pressed="true">Übersicht</button>
        <button type="button" data-view="vehicles" aria-pressed="false">Fahrzeuge</button>
        <button type="button" data-view="changes" aria-pressed="false">Änderungen</button>
        <button type="button" data-view="vehicle-types" aria-pressed="false">Fahrzeugtypen</button>
        <button type="button" data-view="assigned" aria-pressed="false">Im Einsatz</button>
        <button type="button" data-view="centers" aria-pressed="false">Leitstellen</button>
        <button type="button" data-view="stations" aria-pressed="false">Wachen</button>
        <button type="button" data-view="hospitals" aria-pressed="false">Krankenhäuser</button>
        <button type="button" data-view="buildings" aria-pressed="false">Gebäude</button>
        <button type="button" data-view="issues" aria-pressed="false">Handlungsbedarf</button>
        <button type="button" data-view="compare" aria-pressed="false">Wachenvergleich</button>
        <button type="button" data-view="trend" aria-pressed="false">Verlauf</button>
        <button type="button" data-view="extensions" aria-pressed="false">Erweiterungen</button>
        <button type="button" data-view="trailers" aria-pressed="false">Anhängerzuweisung</button>
        <button type="button" data-view="training" aria-pressed="false">Schulen &amp; Ausbildung</button>
        <button type="button" data-view="recruiting" aria-pressed="false">Personalwerbung</button>
        <button type="button" data-view="earnings" aria-pressed="false">Verdienst</button>
        <button type="button" data-view="personnel" aria-pressed="false">Personal</button>
      </nav>
      <div class="body">
        <div id="overview">
          <section id="favorites" aria-labelledby="favorites-title">
            <h3 id="favorites-title">Favoriten</h3>
            <div id="favorite-list"></div>
          </section>
          <div id="cards"></div>
          <div id="priority-cards" role="group" aria-label="Handlungsbedarf"></div>
          <section aria-labelledby="status-title">
            <h3 id="status-title">Fahrzeuge nach Funkstatus</h3>
            <p id="status-empty"></p>
            <div class="tablebox" hidden>
              <table aria-labelledby="status-title">
                <thead><tr><th scope="col">Funkstatus</th><th scope="col" class="share">Anteil</th>
                  <th scope="col" class="num">Anzahl</th></tr></thead>
                <tbody id="status"></tbody>
              </table>
            </div>
          </section>
        </div>
        <section id="detail" aria-labelledby="detail-title" hidden>
          <button id="back" type="button" hidden>← Zurück</button>
          <h3 id="detail-title" tabindex="-1"></h3>
          <p id="detail-context" hidden></p>
          <button id="pin" type="button" aria-pressed="false" hidden></button>
          <div id="trend" hidden>
            <label>Zeitraum <select id="trend-days"><option value="7">7 Tage</option><option value="30">30 Tage</option></select></label>
            <label>Kennzahl <select id="trend-metric"><option value="vehicles">Fahrzeuge</option><option value="personnel">Personal</option><option value="stations">Wachen</option></select></label>
            <p id="trend-note" role="status"></p>
            <div id="trend-chart"></div>
          </div>
          <div id="station-layout" role="group" aria-label="Darstellung der Wachen" hidden>
            <button type="button" data-layout="cards" aria-pressed="true">Karten</button>
            <button type="button" data-layout="table" aria-pressed="false">Tabelle</button>
            <button id="toggle-stations" type="button" hidden>Alle einklappen</button>
            <div id="station-category" role="group" aria-label="Wachenkategorie">
              <button type="button" data-category="" aria-pressed="true">Alle</button>
              <button type="button" data-category="Feuerwehr" aria-pressed="false">Feuerwehr</button>
              <button type="button" data-category="Landespolizei" aria-pressed="false">Landespolizei</button>
              <button type="button" data-category="Bundespolizei" aria-pressed="false">Bundespolizei</button>
              <button type="button" data-category="Rettungsdienst" aria-pressed="false">Rettungsdienst</button>
              <button type="button" data-category="Wasserrettung" aria-pressed="false">Wasserrettung</button>
              <button type="button" data-category="Luftrettung" aria-pressed="false">Luftrettung</button>
              <button type="button" data-category="THW" aria-pressed="false">THW</button>
              <button type="button" data-category="SEG" aria-pressed="false">SEG</button>
              <button type="button" data-category="Schulen" aria-pressed="false">Schulen</button>
              <button type="button" data-category="Krankenhäuser" aria-pressed="false">Krankenhäuser</button>
              <button type="button" data-category="Sonstige" aria-pressed="false">Sonstige</button>
            </div>
          </div>
         <label id="extension-filter" hidden>Ausbaustand
            <select id="extension-state">
              <option value="">Alle</option>
              <option value="open">Weitere Stufen möglich</option>
              <option value="complete">Maximalstufe erreicht</option>
              <option value="unknown">Unbekannt</option>
            </select>
          </label>
          <div id="training-controls" hidden>
            <label>Ansicht
              <select id="training-view">
                <option value="schools">Meine Schulen</option>
                <option value="catalog">Lehrgangskatalog</option>
                <option value="running">Laufende Lehrgänge</option>
              </select>
            </label>
            <label>Schulart
              <select id="training-school">
                <option value="">Alle Schularten</option>
                <option>Feuerwehrschule</option>
                <option>Rettungsdienstschule</option>
                <option>Polizeischule</option>
              </select>
            </label>
          </div>
          <label id="recruiting-filter" hidden>Werbung
            <select id="recruiting-state">
              <option value="inactive">Inaktiv</option>
              <option value="active">Aktiv</option>
              <option value="unknown">Unbekannt</option>
              <option value="">Alle</option>
            </select>
          </label>
          <label id="bottleneck-filter" hidden>Engpass
            <select id="bottleneck-state">
              <option value="">Alle Wachen</option>
              <option value="no-ready">Keine einsatzbereiten Fahrzeuge</option>
              <option value="personnel">Personal fehlt</option>
              <option value="upgrade">Weitere Ausbaustufen möglich</option>
            </select>
          </label>
          <label id="earnings-filter" hidden>Ansicht
            <select id="earnings-view">
              <option value="days">Münzverlauf nach Tagen</option>
              <option value="weeks">Münzverlauf nach Wochen</option>
              <option value="reasons">Nach Buchungsgrund</option>
              <option value="page">Letzte Transaktionsseite</option>
            </select>
          </label>
          <button id="earnings-export" type="button" hidden>Ansicht als CSV exportieren</button>
          <div id="vehicle-filters" hidden>
            <label>Leitstelle <select id="fleet-center"></select></label>
            <label>Fahrzeugtyp <select id="fleet-type"></select></label>
            <label>Funkstatus <select id="fleet-status"></select></label>
          </div>
          <input id="detail-search" type="search" aria-label="Tabelle durchsuchen" placeholder="Tabelle durchsuchen …">
          <p id="detail-result" role="status"></p>
          <div id="station-cards" hidden></div>
          <div class="tablebox" id="detail-table" hidden>
            <table aria-labelledby="detail-title"><thead></thead><tbody></tbody></table>
          </div>
        </section>
      </div>
    </dialog>
  `
  document.body.append(host)
  const dialog = root.querySelector('dialog')
  const refresh = root.querySelector('#refresh')
  const cards = root.querySelector('#cards')
  const status = root.querySelector('#status')
  const statusEmpty = root.querySelector('#status-empty')
  const tableBox = root.querySelector('.tablebox')
  const message = root.querySelector('#message')
  const overview = root.querySelector('#overview')
  const detail = root.querySelector('#detail')
  const detailTitle = root.querySelector('#detail-title')
  const back = root.querySelector('#back')
  const context = root.querySelector('#detail-context')
  let incidentCrew = []
  const hospitalDetails = new Map()
  let gameCourses = null
  let gameTransactions = null
  const fleetKey = 'resi-statistik.fleet-baseline'
  const savedFleet = readStoredList(fleetKey)[0]
  let previousFleet = Number.isFinite(savedFleet?.at) && Array.isArray(savedFleet.fleet) &&
    savedFleet.fleet.every(item => item?.userVehicleID != null) ? savedFleet : null
  let comparedAt
  let fleetChanges = null
  const coinHistoryKey = 'resi-statistik.coin-history'
  let coinHistory = readStoredList(coinHistoryKey).filter(entry =>
    typeof entry?.key === 'string' && typeof entry.day === 'string' &&
    Number.isSafeInteger(entry.count) && entry.count > 0 && (entry.amount === null || Number.isSafeInteger(entry.amount)))
  const bottleneckFilter = root.querySelector('#bottleneck-filter')
  const bottleneckState = root.querySelector('#bottleneck-state')
  const earningsFilter = root.querySelector('#earnings-filter')
  const earningsView = root.querySelector('#earnings-view')
  const earningsExport = root.querySelector('#earnings-export')
  const vehicleFilters = root.querySelector('#vehicle-filters')
  const fleetCenter = root.querySelector('#fleet-center')
  const fleetType = root.querySelector('#fleet-type')
  const fleetStatus = root.querySelector('#fleet-status')
  const fleetFilters = [fleetCenter, fleetType, fleetStatus]
  const priorityCards = root.querySelector('#priority-cards')
  const tableSort = new Map()
  const collator = new Intl.Collator('de-DE', { numeric: true, sensitivity: 'base' })
  const dateTime = new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'short' })
  let earningsRows = []
  let earningsColumns = []
  let fleetAt
  let buildingsAt
  // Dokumentierte Fahrzeug-IDs im ReSi-Wiki. Weitere Typen bleiben über ihre ID unterscheidbar.
  const vehicleTypeNames = new Map([[7, 'HLF 10'], [8, 'HLF 20'], [43, 'RTW'], [67, 'NEF'],
    [69, 'MZF'], [72, 'WLF'], [73, 'WLF-Kran']])
  const trainingControls = root.querySelector('#training-controls')
  const trainingView = root.querySelector('#training-view')
  const trainingSchool = root.querySelector('#training-school')
  const recruitingFilter = root.querySelector('#recruiting-filter')
  const recruitingState = root.querySelector('#recruiting-state')
  // [https://wiki.rettungssimulator.online/index.php/Lehrgänge](https://wiki.rettungssimulator.online/index.php/Lehrgänge)
  const courses = [
    ['Gefahrgut', 'Feuerwehrschule', 4, 'GW-Gefahrgut'],
    ['Tierrettung', 'Feuerwehrschule', 3, 'GW-Tierrettung'],
    ['Messtechnik', 'Feuerwehrschule', 4, 'GW-Messtechnik, CBRN-ErkKW'],
    ['Technische Einsatzleitung', 'Feuerwehrschule', 5, 'ELW 2'],
    ['Dekontamination', 'Feuerwehrschule', 4, 'GW-Dekon P'],
    ['Höhenrettung', 'Feuerwehrschule', 4, 'GW-Höhenrettung'],
    ['Kranführer', 'Feuerwehrschule', 3, 'Feuerwehrkran, Rüstwagen-Kran, WLF-Kran'],
    ['Wechsellader', 'Feuerwehrschule', 3, 'WLF, WLF-Kran'],
    ['Notarzt', 'Rettungsdienstschule', 5, 'NEF'],
    ['Kradfahrer', 'Polizeischule', 2, 'Kraftrad'],
    ['Zivilbeamter', 'Polizeischule', 1, 'Zivilfahrzeuge der Landes- und Bundespolizei'],
    ['Diensthundeführer', 'Polizeischule', 5, 'Diensthundeführerkraftwagen der Landes- und Bundespolizei'],
  ]
  const schoolTypes = new Set(courses.map(([, school]) => school))
  const extensionFilter = root.querySelector('#extension-filter')
  const extensionState = root.querySelector('#extension-state')
  const containerTypes = new Set([74, 75, 76, 77, 78, 79, 80, 81, 85])
  const carrierTypes = new Set([72, 73])
  const search = root.querySelector('#detail-search')
  const result = root.querySelector('#detail-result')
  const stationLayout = root.querySelector('#station-layout')
  const categoryButtons = [...stationLayout.querySelectorAll('[data-category]')]
  let selectedCategory = ''
  for (const button of categoryButtons) {
    button.addEventListener('click', () => {
      selectedCategory = button.dataset.category
      for (const option of categoryButtons) {
        option.setAttribute('aria-pressed', String(option === button))
      }
      renderDetails()
    })
  }
  const toggleStations = root.querySelector('#toggle-stations')
  const collapsedStations = new Set()
  let visibleStationCards = []
  function updateStationToggle() {
    toggleStations.hidden = stationCards.hidden || !visibleStationCards.length
    toggleStations.textContent = visibleStationCards.some(({ card }) => card.open)
      ? 'Alle einklappen' : 'Alle ausklappen'
  }
  toggleStations.addEventListener('click', () => {
    const open = !visibleStationCards.some(({ card }) => card.open)
    for (const { id, card } of visibleStationCards) {
      if (open) collapsedStations.delete(id)
      else collapsedStations.add(id)
      card.open = open
    }
    updateStationToggle()
  })
  const stationCards = root.querySelector('#station-cards')
  let stationDisplay = 'cards'
  const detailTable = root.querySelector('#detail-table')
  const viewButtons = [...root.querySelectorAll('[data-view]')]
  const pin = root.querySelector('#pin')
  const favoriteList = root.querySelector('#favorite-list')
  const trend = root.querySelector('#trend')
  const trendDays = root.querySelector('#trend-days')
  const trendMetric = root.querySelector('#trend-metric')
  const trendChart = root.querySelector('#trend-chart')
  const trendNote = root.querySelector('#trend-note')
  const favoritesKey = 'resi-statistik.favorites'
  const snapshotsKey = 'resi-statistik.snapshots'
  let favorites = readStoredList(favoritesKey).filter(item =>
    ['center', 'station'].includes(item?.kind) && typeof item.id === 'string' && typeof item.name === 'string')
  let snapshots = readStoredList(snapshotsKey).filter(item => /^\d{4}-\d{2}-\d{2}$/.test(item?.day))
  let storageFailed = false
  let activeView = 'overview'
  let centerFilter
  let stationId
  const history = []
  let typesById = new Map()
  let sitesById = new Map()
  let fleetBySite = new Map()
  let vehicles = null
  let buildings = null
  function readStoredList(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key))
      return Array.isArray(value) ? value : []
    } catch {
      return []
    }
  }
  function saveLocal(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      storageFailed = true
    }
  }
  function dayKey(date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')].join('-')
  }
  function recordSnapshot(personnel) {
    const now = new Date()
    const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29)
    const day = dayKey(now)
    const previous = snapshots.find(item => item.day === day)
    snapshots = snapshots.filter(item => item.day >= dayKey(cutoff) && item.day < day)
    snapshots.push({
      day,
      vehicles: vehicles.length,
      personnel: personnel ?? previous?.personnel ?? null,
      stations: buildings.every(site => buildingType(site)?.buildingCategory)
        ? buildings.filter(isStation).length : previous?.stations ?? null,
    })
    saveLocal(snapshotsKey, snapshots)
  }
  function renderTrend() {
    const now = new Date()
    const cutoff = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - Number(trendDays.value) + 1))
    const metric = trendMetric.value
    const points = snapshots.filter(item => item.day >= cutoff && item.day <= dayKey(now) && Number.isFinite(item[metric]))
      .sort((a, b) => a.day.localeCompare(b.day))
    trendChart.replaceChildren()
    trendNote.textContent = (points.length ? `${points.length} gespeicherte Tagesstände` : 'Für diese Kennzahl liegen noch keine Tagesstände vor.') +
      (storageFailed ? ' Der Browserspeicher ist derzeit nicht verfügbar.' : '')
    const max = Math.max(1, ...points.map(item => item[metric]))
    for (const item of points) {
      const row = document.createElement('div')
      row.className = 'trend-row'
      const date = document.createElement('span')
      date.textContent = item.day.split('-').reverse().join('.')
      const bar = document.createElement('meter')
      bar.max = max
      bar.value = item[metric]
      bar.setAttribute('aria-label', date.textContent)
      const count = document.createElement('span')
      count.textContent = numeric(item[metric])
      row.append(date, bar, count)
      trendChart.append(row)
    }
  }
  function favoriteTarget() {
    const site = sitesById.get(stationId)
    if (site && isStation(site)) return { kind: 'station', id: stationId, name: siteName(site) }
    if (activeView === 'stations' && typeof centerFilter?.id === 'string' && stationId === undefined) {
      return { kind: 'center', id: centerFilter.id, name: centerName(centerFilter.id) }
    }
  }
  function renderFavorites() {
    favoriteList.replaceChildren()
    if (!favorites.length) favoriteList.textContent = 'Wachen oder Leitstellen in ihrer Detailansicht anheften.'
    for (const item of favorites) {
      const button = document.createElement('button')
      button.type = 'button'
      const site = sitesById.get(item.id)
      const name = site ? siteName(site) : item.name
      button.textContent = item.kind === 'station' ? `Wache · ${name}` : `Leitstelle · ${name}`
      button.addEventListener('click', () => {
        if (item.kind === 'station') drill('stations', undefined, item.id)
        else drill('stations', { id: item.id })
      })
      favoriteList.append(button)
    }
  }
  pin.addEventListener('click', () => {
    const target = favoriteTarget()
    if (!target) return
    const index = favorites.findIndex(item => item.kind === target.kind && item.id === target.id)
    if (index >= 0) favorites.splice(index, 1)
    else favorites.push(target)
    saveLocal(favoritesKey, favorites)
    renderFavorites()
    renderDetails()
  })
  trendDays.addEventListener('change', renderTrend)
  trendMetric.addEventListener('change', renderTrend)
  renderFavorites()
  function numeric(value) {
    return Number.isFinite(value) ? number.format(value) : '—'
  }
  function siteName(site) {
    return site.userBuildingName || `Gebäude #${site.userBuildingID}`
  }
  function centerId(site) {
    if (!Object.hasOwn(site, 'assignedControlCenterID')) return undefined
    return site.assignedControlCenterID == null ? null : String(site.assignedControlCenterID)
  }
  function centerName(id) {
    if (id === undefined) return 'Zuordnung unbekannt'
    if (id === null) return 'Ohne Leitstelle'
    const site = sitesById.get(id)
    return site ? siteName(site) : `Leitstelle #${id}`
  }
  function buildingType(site) {
    return typesById.get(String(site.buildingType))
  }
  function isHospital(site) {
    const type = buildingType(site)
    if (/^hospital$/i.test(type?.buildingCategory ?? '')) return true
    return /krankenhaus|klinikum/i.test(type?.buildingName || siteName(site))
  }
  function isStation(site) {
    if (isHospital(site)) return false
    const type = buildingType(site)
    if (type?.buildingCategory) return type.buildingCategory === 'department'
    return fleetBySite.has(String(site.userBuildingID)) ||
      site.personalCount > 0 || site.maxNeededPersonalCount > 0 || site.isHiring === true
  }
  function hasPersonnel(site) {
    if (!isStation(site)) return false
    const type = buildingType(site)
    return type?.defaultPersonal > 0 || site.personalCount > 0 ||
      site.maxNeededPersonalCount > 0 || site.isHiring === true
  }
  function shortage(site) {
    if (Number.isFinite(site.personalCount) && Number.isFinite(site.maxNeededPersonalCount)) {
      return Math.max(0, site.maxNeededPersonalCount - site.personalCount)
    }
  }
  function navigate(view, center, station, restore) {
    activeView = view
    centerFilter = center
    stationId = station
    for (const tab of viewButtons) tab.setAttribute('aria-pressed', String(tab.dataset.view === view))
    overview.hidden = view !== 'overview'
    detail.hidden = !overview.hidden
    search.value = restore?.search ?? ''
    bottleneckState.value = restore?.bottleneck ?? ''
    for (const [index, filter] of fleetFilters.entries()) {
      filter.value = restore?.fleet?.[index] ?? ''
    }
    renderDetails()
    if (!detail.hidden) detailTitle.focus()
  }
  function drill(view, center, station) {
    history.push([activeView, centerFilter, stationId, {
      search: search.value, bottleneck: bottleneckState.value, fleet: fleetFilters.map(filter => filter.value),
    }])
    navigate(view, center, station)
  }
  function statusCode(value) {
    return /^\d+$/.test(String(value)) ? Number(value) : null
  }
  function statusBadge(value) {
    const code = statusCode(value)
    const badge = document.createElement('span')
    badge.className = 'fms'
    if (code !== null) badge.dataset.code = String(code)
    badge.textContent = code === null ? 'Unbekannt' : `Status ${code}`
    return badge
  }
  function isAssigned(vehicle) {
    const id = vehicle.userMissionID
    return (typeof id === 'number' || typeof id === 'string') && /^\d*[1-9]\d*$/.test(String(id))
  }
  function readiness(vehicle) {
    const code = statusCode(vehicle.fms)
    if (isAssigned(vehicle) || code === 3 || code === 4) return 'assigned'
    if (code === 1 || code === 2) return 'ready'
    if (code === 6) return 'unavailable'
    return 'other'
  }
  function readinessCounts(fleet) {
    const counts = { ready: 0, assigned: 0, unavailable: 0, other: 0 }
    for (const vehicle of fleet) counts[readiness(vehicle)] += 1
    return counts
  }
  const readinessLabels = { ready: 'Einsatzbereit', assigned: 'Im Einsatz', unavailable: 'Außer Dienst', other: 'Sonstiger Status' }
  function readinessButton(id, kind, count) {
    if (!vehicles || !count) return vehicles ? numeric(count) : '—'
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'link'
    button.textContent = numeric(count)
    button.setAttribute('aria-label', `${centerName(id)} · ${readinessLabels[kind]} · ${count} Fahrzeuge`)
    button.addEventListener('click', () => drill('vehicles', { id, readiness: kind }))
    return button
  }
  function appendRow(container, values, heading = false, action, statusColumn = -1) {
    const row = document.createElement('tr')
    for (const [index, value] of values.entries()) {
      const cell = document.createElement(heading ? 'th' : 'td')
      if (heading) cell.scope = 'col'
      if (index === 0 && action) {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'link'
        button.textContent = value
        button.addEventListener('click', action)
        cell.append(button)
      } else if (value instanceof HTMLElement) {
        cell.append(value)
      } else if (index === statusColumn) {
        cell.append(statusBadge(value))
      } else {
        cell.textContent = value
      }
      row.append(cell)
    }
    container.append(row)
  }
  function stationMatchesBottleneck(site, filter = bottleneckState.value) {
    switch (filter) {
      case 'no-ready':
        return vehicles !== null && !(fleetBySite.get(String(site.userBuildingID)) ?? [])
          .some(vehicle => readiness(vehicle) === 'ready')
      case 'personnel':
        return shortage(site) > 0
      case 'upgrade':
        return upgradeProgress(site.level, buildingType(site)?.maxLevel).state === 'open'
      default:
        return true
    }
  }
  function vehicleCrewLabel(vehicle, observedCrew) {
    const formatCount = value => /^(?:0|[1-9]\d*)$/.test(String(value))
      ? numeric(Number(value)) : '—'
    return `Ist/Soll ${formatCount(observedCrew ?? vehicle.currentPersonal)}/${formatCount(vehicle.maxPersonal)}`
  }
  function stationCategory(site) {
    if (isHospital(site)) return 'Krankenhäuser'
    const classify = label => {
      if (/schule|ausbildungszentrum/i.test(label)) return 'Schulen'
      if (/\bTHW\b|technisches hilfswerk/i.test(label)) return 'THW'
      if (/\bSEG\b|schnell[ -]?einsatz[ -]?gruppe/i.test(label)) return 'SEG'
      if (/wasserrettung|wasserwacht|dlrg/i.test(label)) return 'Wasserrettung'
      if (/luftrettung|hubschrauber|rettungsflug/i.test(label)) return 'Luftrettung'
      if (/bundespolizei|bpol/i.test(label)) return 'Bundespolizei'
      if (/landespolizei|polizeiwache|polizeirevier|polizeiinspektion/i.test(label)) return 'Landespolizei'
      if (/feuerwehr|feuerwache/i.test(label)) return 'Feuerwehr'
      if (/rettungsdienst|rettungswache|notarzt/i.test(label)) return 'Rettungsdienst'
    }
    const type = buildingType(site)?.buildingName ?? ''
    if (/^polizei$/i.test(type.trim())) return classify(siteName(site)) ?? 'Landespolizei'
    return classify(type) ?? classify(siteName(site)) ?? 'Sonstige'
  }
  function matchesStationCategory(site) {
    if (selectedCategory === 'Schulen' || selectedCategory === 'Krankenhäuser') {
      return stationCategory(site) === selectedCategory
    }
    return isStation(site) && (!selectedCategory || stationCategory(site) === selectedCategory)
  }
  function stationKind(type) {
    if (/feuer/i.test(type)) return 'fire'
    if (/polizei/i.test(type)) return 'police'
    if (/rettung|notarzt/i.test(type)) return 'rescue'
    if (/\bthw\b|technisches hilfswerk/i.test(type)) return 'technical'
    return 'other'
  }
  function renderStationCards() {
    const query = search.value.trim().toLocaleLowerCase('de-DE')
    const matchesQuery = parts => parts.some(value => String(value ?? '').toLocaleLowerCase('de-DE').includes(query))
    const stations = (buildings ?? []).filter(site =>
      matchesStationCategory(site) && stationMatchesBottleneck(site) &&
      (!centerFilter || centerId(site) === centerFilter.id)
    ).sort((a, b) => siteName(a).localeCompare(siteName(b), 'de-DE', { numeric: true }))
    const fragment = document.createDocumentFragment()
    const crewByVehicle = matchIncidentCrew(vehicles ?? [], incidentCrew)
    visibleStationCards = []
    let count = 0
    for (const site of stations) {
      const id = String(site.userBuildingID)
      const name = siteName(site)
      const type = buildingType(site)?.buildingName
      const center = centerName(centerId(site))
      const fleet = fleetBySite.get(id) ?? []
      const siteMatches = matchesQuery([name, type, center, site.address])
      const fleetMatches = siteMatches ? fleet : fleet.filter(vehicle => {
        const code = statusCode(vehicle.fms)
        return matchesQuery([vehicle.userVehicleName || `Fahrzeug #${vehicle.userVehicleID}`,
          code === null ? 'Unbekannt' : `Status ${code}`, isAssigned(vehicle) ? `Einsatz ${vehicle.userMissionID}` : ''])
      })
      if (!fleetMatches.length && !siteMatches) continue
      count += 1
      const card = document.createElement('details')
      card.className = 'station-card'
      card.dataset.kind = stationKind(type ?? '')
      card.open = !collapsedStations.has(id)
      visibleStationCards.push({ id, card })
      const summary = document.createElement('summary')
      const heading = document.createElement('span')
      heading.className = 'station-name'
      heading.textContent = name
      const meta = document.createElement('span')
      meta.className = 'station-meta'
      const typeLabel = document.createElement('span')
      typeLabel.className = 'station-type'
      typeLabel.textContent = type || 'Typ unbekannt'
      const details = [center, vehicles ? `${numeric(fleet.length)} Fahrzeuge` : 'Fahrzeugdaten fehlen']
        .filter(Boolean).join(' · ')
      meta.append(typeLabel, ` · ${details}`)
      summary.append(heading, meta)
      card.append(summary)
      const open = document.createElement('button')
      open.type = 'button'
      open.className = 'link station-details'
      open.textContent = isStation(site) ? 'Wachdetails öffnen' : 'Gebäudedetails öffnen'
      open.addEventListener('click', () => drill('stations', centerFilter, id))
      card.append(open)
      const list = document.createElement('ul')
      list.className = 'station-fleet'
      function renderFleet() {
        if (!fleetMatches.length || list.isConnected) return
        for (const vehicle of fleetMatches) {
          const item = document.createElement('li')
          const status = document.createElement('span')
          status.className = 'vehicle-status'
          const crew = document.createElement('small')
          crew.className = 'vehicle-crew'
          crew.textContent = vehicleCrewLabel(vehicle, crewByVehicle.get(String(vehicle.userVehicleID)))
          crew.title = 'Ist: aktuelle Besatzung. Soll: eingestelltes Personallimit. Strich: Wert fehlt.'
          status.append(statusBadge(vehicle.fms), crew)
          const label = document.createElement('span')
          label.className = 'vehicle-name'
          label.textContent = vehicleName(vehicle)
          item.append(status, label)
          if (readiness(vehicle) === 'assigned') {
            const assignment = document.createElement('span')
            assignment.className = 'assignment'
            assignment.textContent = 'Im Einsatz'
            item.append(assignment)
          }
          list.append(item)
        }
        card.append(list)
      }
      if (card.open) renderFleet()
      card.addEventListener('toggle', () => {
        if (!card.isConnected) return
        if (card.open) {
          collapsedStations.delete(id)
          renderFleet()
        } else {
          collapsedStations.add(id)
        }
        updateStationToggle()
      })
      fragment.append(card)
    }
    stationCards.replaceChildren(fragment)
    updateStationToggle()
    context.textContent = incidentCrew.length
      ? 'Ist-Werte aus den beim Öffnen sichtbaren Einsatzlisten.'
      : 'Für Ist-Werte öffne zuerst im Spiel den Einsatz und dann ReSi-Statistik.'
    context.hidden = false
    result.textContent = !buildings
      ? (refresh.disabled ? 'Spieldaten werden geladen …' : 'Wachen konnten nicht geladen werden.')
      : count ? `${numeric(count)} von ${numeric(stations.length)} Wachen`
        : query || selectedCategory ? 'Keine passenden Wachen oder Fahrzeuge.' : 'Keine Wachen vorhanden.'
  }
  function upgradeProgress(level, maximum) {
    if (!Number.isInteger(level) || !Number.isInteger(maximum) || maximum < 1 || level < 0 || level > maximum) {
      return { state: 'unknown', remaining: null, label: 'Unbekannt' }
    }
    const remaining = maximum - level
    return remaining
      ? { state: 'open', remaining, label: 'Weitere Stufen möglich' }
      : { state: 'complete', remaining, label: 'Maximalstufe erreicht' }
  }
  function vehicleName(vehicle) {
    return vehicle.userVehicleName || `Fahrzeug #${vehicle.userVehicleID}`
  }
  function trailerKind(vehicle) {
    const id = Number(vehicle.vehicleID)
    if (containerTypes.has(id)) return 'Abrollbehälter'
    const name = vehicle.userVehicleName ?? ''
    if (/(?:^|[^\p{L}\p{N}])(?:ab[ -]|abroll(?:behälter|container)\b)/iu.test(name)) return 'Abrollbehälter (nach Name)'
    if (/(?:^|[^\p{L}\p{N}])(?:anhänger(?=$|[^\p{L}])|anh[.-])/iu.test(name)) return 'Anhänger (nach Name)'
    return null
  }
  function recruitmentState(site) {
    if (site.isHiring === true) return 'active'
    if (site.isHiring === false) return 'inactive'
    return 'unknown'
  }
  function schoolType(site) {
    const name = buildingType(site)?.buildingName?.trim()
    return schoolTypes.has(name) ? name : null
  }
  function coinAmount(value) {
    const normalized = value.trim().replace(/[−–]/g, '-')
      .replace(/\s*(?:münzen|coins?)$/iu, '').replace(/\s+/g, '')
    if (!/^[+-]?(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(normalized)) return null
    const amount = Number(normalized.replaceAll('.', ''))
    return Number.isSafeInteger(amount) ? amount : null
  }
  function transactionDirection(cells) {
    const signals = cells.flatMap(cell => [cell, ...cell.querySelectorAll('*')])
    const attributes = signals.map(node => ['class', 'data-icon', 'title', 'aria-label']
      .map(attribute => node.getAttribute(attribute) ?? '').join(' ')).join(' ')
    if (/(?:caret|arrow|chevron|angle|triangle)[ -]down|text-danger|ausgabe|abbuchung|[▼▾↓]/i.test(attributes)) return -1
    if (/(?:caret|arrow|chevron|angle|triangle)[ -]up|text-success|einnahme|gutschrift|[▲▴↑]/i.test(attributes)) return 1
    const text = cells.map(cell => cell.textContent).join('')
    if (/[▼▾↓]/.test(text)) return -1
    if (/[▲▴↑]/.test(text)) return 1
    for (const node of signals) {
      for (const property of ['color', 'borderTopColor', 'borderBottomColor', 'backgroundColor']) {
        const value = node.ownerDocument?.defaultView?.getComputedStyle(node)[property] ?? ''
        const parts = value.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/)
        if (!parts) continue
        const [, red, green, blue] = parts.map(Number)
        if (green > red + 35 && green > blue + 25) return 1
        if (red > green + 50 && red > blue + 35) return -1
      }
    }
    return null
  }
  function visibleGameTables(doc) {
    const tables = [...doc.querySelectorAll('table')].filter(table => table.getClientRects().length)
    for (const frame of doc.querySelectorAll('iframe')) {
      if (!frame.getClientRects().length || !frame.contentDocument) continue
      for (const table of visibleGameTables(frame.contentDocument)) tables.push(table)
    }
    return tables
  }
  function normalizeCrewText(value) {
    return value.replace(/\s+/g, ' ').trim()
  }
  function incidentCrewEntry(parts) {
    const values = parts.map(normalizeCrewText).filter(Boolean)
    if (['×', '✕', '✖', 'x'].includes(values.at(-1)?.toLowerCase())) values.pop()
    if (values.length !== 4 || !/^[34]$/.test(values[0]) || !/^\d+$/.test(values[3])) return null
    const count = Number(values[3])
    if (!Number.isSafeInteger(count)) return null
    return { status: Number(values[0]), name: values[1], count }
  }
  function readIncidentCrew(doc) {
    const headings = new Set(['Fahrzeuge auf Anfahrt', 'Fahrzeuge an der Einsatzstelle', 'Fahrzeuge zur Weiteralarmierung'])
    const elements = [...doc.querySelectorAll('h1,h2,h3,h4,h5,h6,header,div,span,th,td,strong,b,label,p')]
      .filter(element => headings.has(normalizeCrewText(element.textContent)) && element.getClientRects().length)
    const titles = elements.filter(element => !elements.some(other => other !== element && element.contains(other)))
    const entries = []
    for (const title of titles) {
      const text = normalizeCrewText(title.textContent)
      if (text === 'Fahrzeuge zur Weiteralarmierung') continue
      const status = text === 'Fahrzeuge auf Anfahrt' ? 3 : 4
      for (let section = title.parentElement; section && section !== doc.body; section = section.parentElement) {
        if (titles.some(other => other !== title && section.contains(other))) break
        const found = []
        for (const row of section.querySelectorAll('tr,[role="row"],li,div')) {
          if (row.contains(title) || !row.getClientRects().length) continue
          const cells = row.cells ? [...row.cells].map(cell => cell.textContent) :
            [...row.children].map(cell => cell.textContent)
          const entry = incidentCrewEntry(cells)
          if (entry?.status === status) found.push(entry)
        }
        if (found.length) {
          entries.push(...found)
          break
        }
      }
    }
    for (const frame of doc.querySelectorAll('iframe')) {
      if (frame.getClientRects().length && frame.contentDocument) entries.push(...readIncidentCrew(frame.contentDocument))
    }
    return entries
  }
  function matchIncidentCrew(fleet, entries) {
    const byName = new Map()
    for (const vehicle of fleet) {
      const name = normalizeCrewText(vehicleName(vehicle))
      byName.set(name, byName.has(name) ? null : vehicle)
    }
    const counts = new Map()
    for (const entry of entries) {
      const vehicle = byName.get(entry.name)
      if (!vehicle || statusCode(vehicle.fms) !== entry.status) continue
      const id = String(vehicle.userVehicleID)
      counts.set(id, !counts.has(id) || counts.get(id) === entry.count ? entry.count : undefined)
    }
    return counts
  }
  function hospitalNameKey(value) {
    return normalizeCrewText(value).toLocaleLowerCase('de-DE')
  }
  function hospitalColumn(label) {
    const key = hospitalNameKey(label).replace(/:$/, '').trim()
    if (/^(?:krankenhaus|krankenhausname|klinik|name des krankenhauses)$/.test(key)) return 'name'
    if (/^(?:fachrichtung(?:en)?|fachabteilungen?|abteilungen)$/.test(key)) return 'specialties'
    if (/^(?:betten gesamt|betten insgesamt|gesamtbetten|bettenanzahl|bettenkapazität|kapazität|anzahl betten)$/.test(key)) return 'total'
    if (/^(?:belegt|belegte betten|betten belegt|bettenbelegung|belegung)$/.test(key)) return 'occupied'
    if (/^(?:frei|freie betten|betten frei|verfügbare betten)$/.test(key)) return 'free'
    if (key === 'betten') return 'beds'
  }
  function parseHospitalDetails(values) {
    const count = value => {
      const text = normalizeCrewText(String(value ?? ''))
      if (!/^\d+(?: betten)?$/i.test(text)) return
      const number = Number.parseInt(text, 10)
      if (Number.isSafeInteger(number)) return number
    }
    const fraction = values.occupied?.match(/^\s*(\d+)\s*(?:\/|von)\s*(\d+)\s*(?:Betten)?\s*$/i)
      ?? values.beds?.match(/^\s*(\d+)\s*(?:\/|von)\s*(\d+)\s*(?:Betten\s*)?belegt\.?$/i)
    let total = count(values.total) ?? count(fraction?.[2]) ?? count(values.beds)
    let occupied = count(values.occupied) ?? count(fraction?.[1])
    let free = count(values.free)
    if (total === undefined && occupied !== undefined && free !== undefined) total = occupied + free
    if (total !== undefined && (occupied > total || free > total ||
        (occupied !== undefined && free !== undefined && occupied + free !== total))) {
      occupied = undefined
      free = undefined
    }
    if (total !== undefined && occupied === undefined && free !== undefined) occupied = total - free
    if (total !== undefined && free === undefined && occupied !== undefined) free = total - occupied
    const specialties = normalizeCrewText(values.specialties ?? '') || undefined
    return { total, occupied, free, specialties }
  }
  function captureHospitals() {
    const at = Date.now()
    const save = values => {
      if (!values.name) return
      const details = parseHospitalDetails(values)
      if (Object.values(details).every(value => value === undefined)) return
      hospitalDetails.set(hospitalNameKey(values.name), { ...details, at })
    }
    for (const table of visibleGameTables(document)) {
      const header = table.tHead?.rows[0] ?? table.rows[0]
      if (!header) continue
      const keys = [...header.cells].map(cell => hospitalColumn(cell.textContent))
      if (keys.includes('name') && keys.some(key => key && key !== 'name')) {
        for (const row of table.rows) {
          if (row === header || row.closest('thead, tfoot') || row.cells.length !== keys.length) continue
          save(Object.fromEntries(keys.flatMap((key, index) => key ? [[key, row.cells[index].innerText.trim()]] : [])))
        }
        continue
      }
      const section = table.closest('dialog, [role="dialog"], .modal, section, article') ?? table.ownerDocument.body
      const heading = section.querySelector('.modal-title, h1, h2, h3, h4')
      if (!heading) continue
      const values = { name: heading.textContent.trim() }
      for (const row of table.rows) {
        const key = row.cells.length === 2 && hospitalColumn(row.cells[0].textContent)
        if (key && key !== 'name') values[key] = row.cells[1].innerText.trim()
      }
      save(values)
    }
  }
  function transactionDay(date) {
    const match = date.match(/\b(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})\b/)
    if (!match) return null
    const [, day, month, shortYear] = match
    const year = Number(shortYear.length === 2 ? `20${shortYear}` : shortYear)
    const parsed = new Date(year, Number(month) - 1, Number(day))
    return parsed.getFullYear() === year && parsed.getMonth() === Number(month) - 1 &&
      parsed.getDate() === Number(day) ? dayKey(parsed) : null
  }
  function mergeCoinPage(history, records) {
    const page = new Map()
    for (const row of records) {
      const day = transactionDay(row.date)
      if (!day) continue
      const key = row.id ? JSON.stringify(['id', row.id]) :
        JSON.stringify([row.date, row.reason, row.amount, row.displayedValue])
      const entry = page.get(key) ?? { key, day, reason: row.reason, amount: row.amount, count: 0 }
      entry.count += 1
      page.set(key, entry)
    }
    const merged = new Map(history.map(item => [item.key, item]))
    for (const [key, item] of page) {
      const previous = merged.get(key)
      merged.set(key, { ...item, count: Math.max(item.count, previous?.count ?? 0),
        amount: item.amount ?? previous?.amount ?? null })
    }
    return [...merged.values()]
  }
  function weekStart(day) {
    const date = new Date(`${day}T00:00:00`)
    date.setDate(date.getDate() - (date.getDay() + 6) % 7)
    return dayKey(date)
  }
  function coinReason(entry) {
    if (entry.reason) return entry.reason
    try {
      const [date, reason] = JSON.parse(entry.key)
      if (date !== 'id' && typeof reason === 'string') return reason
    } catch {
      // Older stored records may have no usable transaction description.
    }
    return 'Unbekannt'
  }
  function coinGroups(history, groupBy) {
    const days = new Map()
    for (const entry of history) {
      const key = groupBy(entry)
      const day = days.get(key) ?? { earned: 0, spent: 0, unknown: 0, count: 0 }
      day.count += entry.count
      if (entry.amount === null) day.unknown += entry.count
      else if (entry.amount >= 0) day.earned += entry.amount * entry.count
      else day.spent -= entry.amount * entry.count
      days.set(key, day)
    }
    return [...days].sort(([a], [b]) => b.localeCompare(a))
  }
  function fleetSnapshot(fleet) {
    return fleet.map(vehicle => {
      const site = sitesById.get(String(vehicle.userBuildingID))
      return {
        userVehicleID: vehicle.userVehicleID,
        userVehicleName: vehicleName(vehicle),
        userBuildingID: vehicle.userBuildingID,
        stationName: site ? siteName(site) : undefined,
        fms: statusCode(vehicle.fms),
        userMissionID: isAssigned(vehicle) ? String(vehicle.userMissionID) : null,
      }
    })
  }
  function compareFleet(before, after) {
    const oldById = new Map(before.map(vehicle => [String(vehicle.userVehicleID), vehicle]))
    const changes = []
    for (const vehicle of after) {
      const id = String(vehicle.userVehicleID)
      const old = oldById.get(id)
      oldById.delete(id)
      const kinds = []
      if (!old) kinds.push('Zugang')
      else {
        if (String(old.userBuildingID ?? '') !== String(vehicle.userBuildingID ?? '')) kinds.push('Wachwechsel')
        if (old.fms !== vehicle.fms) kinds.push('Funkstatus')
        if (old.userMissionID !== vehicle.userMissionID) kinds.push('Einsatz')
      }
      if (kinds.length) changes.push({ old, vehicle, kinds })
    }
    for (const old of oldById.values()) changes.push({ old, kinds: ['Abgang'] })
    return changes
  }
  function vehicleStationLabel(vehicle) {
    if (vehicle?.userBuildingID == null) return '—'
    const site = sitesById.get(String(vehicle.userBuildingID))
    return vehicle.stationName ?? (site ? siteName(site) : `Gebäude #${vehicle.userBuildingID}`)
  }
  function typeKey(vehicle) {
    return vehicle.vehicleID == null || vehicle.vehicleID === '' ? '' : String(vehicle.vehicleID)
  }
  function typeLabel(vehicle) {
    const id = typeKey(vehicle)
    return vehicle.vehicleTypeName || vehicle.vehicleName || vehicleTypeNames.get(Number(id)) ||
      (id ? `Typ #${id}` : 'Typ unbekannt')
  }
  function vehicleCenter(vehicle) {
    const site = sitesById.get(String(vehicle.userBuildingID))
    return site ? centerId(site) : undefined
  }
  function captureGameTables() {
    let capturedCourses = null
    for (const table of visibleGameTables(document)) {
      const header = table.tHead?.rows[0] ?? table.rows[0]
      if (!header) continue
      const labels = [...header.cells].flatMap(cell =>
        Array.from({ length: cell.colSpan || 1 }, () => cell.textContent.trim().toLocaleLowerCase('de-DE')))
      const find = pattern => labels.findIndex(label => pattern.test(label))
      const data = [...table.rows].filter(row => row !== header &&
        !row.closest('thead, tfoot') && row.cells.length === labels.length)
      const value = (row, index) => row.cells[index]?.textContent.trim() || '—'
      const course = find(/lehrgang|kurs|ausbildung/)
      const state = find(/^(?:status|lehrgangsstatus|kursstatus)$/)
      const ends = find(/restlaufzeit|verbleibend|endet|^ende$|endzeit/)
      if (course >= 0 && state >= 0 && ends >= 0) {
        const school = find(/schule/)
        const station = find(/^(?:wache|heimatwache|stammwache|herkunftswache)$/)
        capturedCourses ??= []
        const running = data.filter(row => /^(?:läuft|laufend(?:er lehrgang)?|in bearbeitung|gestartet|aktiv)$/i.test(value(row, state)))
          .map(row => [value(row, course), value(row, school), value(row, ends), value(row, state), value(row, station)])
        for (const row of running) capturedCourses.push(row)
      }
      const date = find(/datum|zeitpunkt|uhrzeit|^zeit$/)
      const reason = find(/grund|beschreibung|buchung|vorgang|transaktion|^typ$|^art$/)
      const amount = labels.reduce((index, label, column) =>
        /münzen|betrag|^wert$/.test(label) ? column : index, -1)
      if (amount < 0 || date < 0 || reason < 0) continue
      const exactLayout = labels[amount] === 'wert' && labels[reason] === 'transaktion' && labels[date] === 'zeitpunkt'
      const section = table.closest('[role="dialog"], dialog, section, .modal')
      const heading = `${table.caption?.textContent ?? ''} ${section?.querySelector('h1, h2, h3, h4, .modal-title')?.textContent ?? ''}`
      const isCoinTable = /münzen/i.test(labels[amount]) || /münzen/i.test(heading) || (exactLayout && data.some(row =>
        row.cells[amount].querySelector('[class*="coin" i], [data-icon*="coin" i], [title*="münzen" i], [aria-label*="münzen" i]')))
      let selectedCoins = false
      if (exactLayout && !isCoinTable) {
        for (let parent = table.parentElement, depth = 0; parent && depth < 4; parent = parent.parentElement, depth += 1) {
          const options = [...parent.querySelectorAll('button, a, [role="button"], label, span')]
          const coins = options.find(option => option.textContent.trim() === 'Münzen')
          const marks = options.find(option => option.textContent.trim() === 'Marken')
          if (!coins || !marks) continue
          const active = option => {
            const target = option.closest('button, a, [role="button"], label') ?? option
            return target.matches('.active, .selected, .btn-success, [aria-pressed="true"], [aria-selected="true"], [data-state="active"]') ||
              transactionDirection([target]) === 1
          }
          selectedCoins = active(coins) && !active(marks)
          break
        }
      }
      if ((!isCoinTable && !selectedCoins) || /marken/i.test(labels[amount])) continue
      const records = data.flatMap(row => {
        const raw = value(row, amount)
        const parsed = coinAmount(raw)
        if (parsed === null) return []
        const sign = /^[+−–-]/.test(raw) ? Math.sign(parsed) :
          transactionDirection([...row.cells].slice(0, amount + 1))
        const amountValue = sign === null && parsed !== 0 ? null : Math.abs(parsed) * (sign ?? 0)
        return [{ id: row.getAttribute('data-transaction-id'), date: row.cells[date].innerText?.replace(/\s+/g, ' ').trim() || value(row, date),
          reason: value(row, reason), amount: amountValue, displayedValue: Math.abs(parsed) }]
      })
      if (records.length || !data.length) {
        gameTransactions = records
        coinHistory = mergeCoinPage(coinHistory, records)
        saveLocal(coinHistoryKey, coinHistory)
      }
    }
    if (capturedCourses) gameCourses = capturedCourses
  }
  function setFilterOptions(select, label, options) {
    const selected = select.value
    select.replaceChildren(new Option(label, ''), ...[...options]
      .sort((a, b) => collator.compare(a[1], b[1]))
      .map(([key, text]) => new Option(text, key)))
    if (options.has(selected)) select.value = selected
  }
  function fleetCenterKey(id) {
    return JSON.stringify(id === undefined ? false : id)
  }
  function refreshVehicleFilters() {
    const fleet = vehicles ?? []
    setFilterOptions(fleetCenter, 'Alle Leitstellen', new Map(fleet.map(vehicle => {
      const id = vehicleCenter(vehicle)
      return [fleetCenterKey(id), centerName(id)]
    })))
    setFilterOptions(fleetType, 'Alle Fahrzeugtypen',
      new Map(fleet.map(vehicle => [JSON.stringify(typeKey(vehicle)), typeLabel(vehicle)])))
    setFilterOptions(fleetStatus, 'Alle Funkstatus', new Map(fleet.map(vehicle => {
      const code = statusCode(vehicle.fms)
      return [JSON.stringify(code ?? null), statusBadge(code).textContent]
    })))
  }
  function courseNamesByStation() {
    const sitesByName = new Map()
    for (const site of buildings ?? []) {
      if (!isStation(site)) continue
      const name = siteName(site).trim().toLocaleLowerCase('de-DE')
      sitesByName.set(name, sitesByName.has(name) ? null : String(site.userBuildingID))
    }
    const names = new Map()
    for (const [course, , , , station] of gameCourses ?? []) {
      const id = sitesByName.get(station.toLocaleLowerCase('de-DE'))
      if (id == null || station === '—') continue
      if (!names.has(id)) names.set(id, new Set())
      names.get(id).add(course)
    }
    return names
  }
  function sortValue(value) {
    const text = value instanceof HTMLElement ? value.textContent : String(value ?? '—')
    if (text === '—' || text === '') return null
    const day = transactionDay(text)
    if (day && /^\d{1,2}\.\d{1,2}\.\d{2,4}\b/.test(text)) {
      return day + text.replace(/^\S+/, '')
    }
    if (/^[+−-]?\d+(?:\.\d{3})*(?:,\d+)?$/.test(text)) {
      return Number(text.replaceAll('.', '').replace(',', '.').replace('−', '-'))
    }
    return text
  }
  function renderDetails(focusColumn) {
    if (detail.hidden) return
    const activeButton = viewButtons.find(button => button.dataset.view === activeView)
    detailTitle.textContent = activeButton.textContent
    back.hidden = history.length === 0
    context.hidden = true
    context.textContent = ''
    const target = favoriteTarget()
    pin.hidden = !target
    if (target) {
      const pinned = favorites.some(item => item.kind === target.kind && item.id === target.id)
      pin.setAttribute('aria-pressed', String(pinned))
      pin.textContent = pinned ? '★ Favorit entfernen' : '☆ Als Favorit anheften'
    }
    trainingControls.hidden = activeView !== 'training'
    trainingSchool.disabled = trainingView.value === 'running'
    recruitingFilter.hidden = activeView !== 'recruiting'
    extensionFilter.hidden = activeView !== 'extensions' || stationId !== undefined
    const stationList = activeView === 'stations' && stationId === undefined
    bottleneckFilter.hidden = !stationList && activeView !== 'compare'
    earningsFilter.hidden = activeView !== 'earnings'
    earningsExport.hidden = earningsFilter.hidden
    vehicleFilters.hidden = stationId !== undefined || !['vehicles', 'assigned'].includes(activeView)
    if (!bottleneckFilter.hidden && bottleneckState.value === 'no-ready' && !vehicles) {
      context.textContent = 'Der Fahrzeugbestand ist gerade nicht verfügbar.'
      context.hidden = false
    }
    const showCards = stationList && stationDisplay === 'cards'
    stationLayout.hidden = !stationList

    stationCards.hidden = !showCards
    if (!showCards) updateStationToggle()
    trend.hidden = activeView !== 'trend'
    search.hidden = !trend.hidden
    result.hidden = !trend.hidden
    if (!trend.hidden) {
      detailTable.hidden = true
      renderTrend()
      return
    }
    search.placeholder = showCards ? 'Wachen oder Fahrzeuge suchen …' : 'Tabelle durchsuchen …'
    search.setAttribute('aria-label', search.placeholder.replace(' …', ''))
    if (showCards) {
      if (centerFilter) detailTitle.textContent = `Wachen · ${centerName(centerFilter.id)}`
      detailTable.hidden = true
      renderStationCards()
      return
    }
    let columns
    let rows
    const actions = new Map()
    const deficits = new Map()
    if (stationId !== undefined) {
      const site = sitesById.get(stationId)
      columns = ['Stationiertes Fahrzeug', 'Funkstatus', 'Einsatz-ID', 'Mindestbesatzung', 'Maximalbesatzung']
      if (site) {
        detailTitle.textContent = siteName(site)
        context.textContent = [
          centerName(centerId(site)), site.address, `Ausbaustufe ${numeric(site.level)}`,
          `Personal ${numeric(site.personalCount)} / ${numeric(site.maxNeededPersonalCount)}`,
          `Fehlendes Personal ${numeric(shortage(site))}`,
        ].filter(Boolean).join(' · ')
        context.hidden = false
      }
      rows = site && vehicles ? (fleetBySite.get(stationId) ?? []).map(vehicle => [
        vehicle.userVehicleName || `Fahrzeug #${vehicle.userVehicleID}`, statusCode(vehicle.fms),
        isAssigned(vehicle) ? vehicle.userMissionID : '—', numeric(vehicle.minPersonal), numeric(vehicle.maxPersonal),
      ]) : null
    } else if (activeView === 'centers') {
      context.textContent = 'Einsatzbereit bei Status 1 oder 2, im Einsatz bei Einsatzzuordnung oder Status 3 oder 4, außer Dienst bei Status 6 ohne Einsatzzuordnung.'
      context.hidden = false
      columns = ['Leitstelle', 'Zugeordnete Gebäude', 'Fahrzeuge', 'Personal', ...Object.values(readinessLabels)]
      const groups = new Map()
      for (const site of buildings ?? []) {
        const id = centerId(site)
        const group = groups.get(id) ?? { buildings: 0, fleet: [], personnel: 0, complete: true }
        group.buildings += 1
        for (const vehicle of fleetBySite.get(String(site.userBuildingID)) ?? []) group.fleet.push(vehicle)
        group.personnel += Number.isFinite(site.personalCount) ? site.personalCount : 0
        group.complete &&= Number.isFinite(site.personalCount)
        groups.set(id, group)
      }
      for (const vehicle of vehicles ?? []) {
        if (sitesById.has(String(vehicle.userBuildingID))) continue
        const group = groups.get(undefined) ?? { buildings: 0, fleet: [], personnel: 0, complete: true }
        group.fleet.push(vehicle)
        groups.set(undefined, group)
      }
      rows = buildings && [...groups].map(([id, group]) => {
        const row = [centerName(id), numeric(group.buildings), vehicles ? numeric(group.fleet.length) : '—',
          group.complete ? numeric(group.personnel) : '—',
          ...Object.entries(readinessCounts(group.fleet)).map(([kind, count]) => readinessButton(id, kind, count))]
        actions.set(row, () => drill('stations', { id }))
        return row
      })
    } else if (activeView === 'hospitals') {
      columns = ['Krankenhaus', 'Leitstelle', 'Fachrichtungen', 'Betten gesamt', 'Belegt', 'Frei', 'Erfasst']
      const hospitals = buildings?.filter(isHospital)
      const names = new Map()
      for (const site of hospitals ?? []) {
        const name = hospitalNameKey(siteName(site))
        names.set(name, (names.get(name) ?? 0) + 1)
      }
      rows = hospitals?.map(site => {
        const name = hospitalNameKey(siteName(site))
        const data = names.get(name) === 1 ? hospitalDetails.get(name) : undefined
        return [siteName(site), centerName(centerId(site)), data?.specialties ?? '—',
          numeric(data?.total), numeric(data?.occupied), numeric(data?.free),
          data ? dateTime.format(data.at) : '—']
      })
      context.textContent = 'Öffne eine Krankenhausübersicht oder Krankenhausdetails im Spiel und danach ReSi-Statistik. Die Statistik übernimmt beschriftete Werte aus sichtbaren Tabellen und zeigt den Zeitpunkt der Erfassung.'
      context.hidden = false
    } else if (activeView === 'changes') {
      columns = ['Fahrzeug', 'Änderung', 'Wache vorher', 'Wache jetzt', 'Status vorher', 'Funkstatus', 'Einsatz vorher', 'Einsatz jetzt']
      rows = (fleetChanges ?? []).map(({ old, vehicle, kinds }) => {
        const row = [vehicleName(vehicle ?? old), kinds.join(', '), vehicleStationLabel(old),
          vehicleStationLabel(vehicle), numeric(old?.fms), vehicle?.fms, old?.userMissionID ?? '—',
          vehicle?.userMissionID ?? '—']
        const id = String((vehicle ?? old).userBuildingID)
        if (sitesById.has(id)) actions.set(row, () => drill('stations', undefined, id))
        return row
      })
      context.textContent = fleetChanges === null
        ? 'Der erste erfolgreich geladene Fahrzeugstand dient als Ausgangspunkt für den nächsten Abruf.'
        : `Vergleich mit dem Fahrzeugstand vom ${dateTime.format(comparedAt)}. ${fleetChanges.length ? '' : 'Keine Änderungen.'}`
      context.hidden = false
    } else if (activeView === 'vehicle-types') {
      columns = ['Fahrzeugtyp', 'Leitstelle', 'Gesamt', ...Object.values(readinessLabels)]
      const groups = new Map()
      for (const vehicle of vehicles ?? []) {
        const id = vehicleCenter(vehicle)
        const type = typeKey(vehicle)
        const key = JSON.stringify([id === undefined ? 'unknown' : id === null ? 'unassigned' : 'assigned', id, type])
        const group = groups.get(key) ?? { id, type, name: typeLabel(vehicle), fleet: [] }
        group.fleet.push(vehicle)
        groups.set(key, group)
      }
      rows = vehicles && [...groups.values()].map(group => {
        const counts = readinessCounts(group.fleet)
        const row = [group.name, centerName(group.id), numeric(group.fleet.length), ...Object.values(counts).map(numeric)]
        actions.set(row, () => drill('vehicles', { id: group.id, vehicleType: group.type, vehicleTypeLabel: group.name }))
        return row
      })
    } else if (activeView === 'earnings' && earningsView.value !== 'page') {
      const view = earningsView.value
      const byReason = view === 'reasons'
      const weekly = view === 'weeks'
      columns = [byReason ? 'Buchungsgrund' : weekly ? 'Woche ab Montag' : 'Tag',
        'Einnahmen', 'Ausgaben', 'Saldo', 'Buchungen', 'Richtung unbekannt']
      const groups = coinGroups(coinHistory, byReason ? coinReason : entry => weekly ? weekStart(entry.day) : entry.day)
      if (byReason) groups.sort(([a, x], [b, y]) => y.count - x.count || collator.compare(a, b))
      const dateLabel = day => day.split('-').reverse().join('.')
      rows = groups.map(([key, entry]) => [byReason ? key : dateLabel(key), numeric(entry.earned),
        numeric(entry.spent), numeric(entry.earned - entry.spent), numeric(entry.count), numeric(entry.unknown)])
      const days = coinGroups(coinHistory, entry => entry.day)
      const period = days.length ? `Erfasst: ${dateLabel(days.at(-1)[0])} bis ${dateLabel(days[0][0])} (${numeric(days.length)} Tage mit Buchungen). `
        : 'Bisher keine datierten Buchungen erfasst. '
      context.textContent = period + 'Öffne im Spiel Transaktionen → Münzen und danach das Dashboard, um die sichtbare Seite zu übernehmen. Der erfasste Zeitraum kann Lücken enthalten. Buchungen mit unbekannter Richtung zählen als Buchung, ihr Betrag bleibt offen.' +
        (storageFailed ? ' Der Browserspeicher ist derzeit nicht verfügbar.' : '')
      context.hidden = false
    } else if (activeView === 'earnings') {
      columns = ['Datum', 'Buchung', 'Münzen']
      rows = gameTransactions?.map(item => [item.date, item.reason, item.amount === null
        ? `${numeric(item.displayedValue)} (Richtung unbekannt)` : `${item.amount > 0 ? '+' : ''}${numeric(item.amount)}`])
      if (gameTransactions) {
        const earned = gameTransactions.reduce((sum, item) => sum + Math.max(0, item.amount), 0)
        const spent = gameTransactions.reduce((sum, item) => sum + Math.max(0, -item.amount), 0)
        const unknown = gameTransactions.filter(item => item.amount === null).length
        context.textContent = `Zuletzt übernommene Transaktionsseite · Einnahmen ${numeric(earned)} · Ausgaben ${numeric(spent)} · Saldo ${numeric(earned - spent)} Münzen` +
          (unknown ? ` · ${numeric(unknown)} ohne erkannte Richtung nicht summiert` : '')
      } else {
        context.textContent = 'Öffne im Spiel Transaktionen, wähle Münzen und öffne bei sichtbarer Tabelle das Dashboard.'
      }
      context.hidden = false
    } else if (activeView === 'training') {
      const schoolFilter = trainingSchool.value
      if (trainingView.value === 'running') {
        columns = ['Lehrgang', 'Schule', 'Ende / Restlaufzeit', 'Status', 'Wache']
        rows = gameCourses ?? undefined
        context.textContent = gameCourses
          ? 'Laufende Lehrgänge aus der zuletzt geöffneten Kursübersicht.'
          : 'Öffne im Spiel die Kursübersicht und dann das Dashboard. Die Tabelle braucht Lehrgang, Status und Ende oder Restlaufzeit.'
      } else if (trainingView.value === 'catalog') {
        columns = ['Lehrgang', 'Schulart', 'Dauer', 'Fahrzeugbeispiele']
        rows = courses.filter(([, school]) => !schoolFilter || school === schoolFilter).map(
          ([course, school, days, examples]) => [course, school, `${days} ${days === 1 ? 'Tag' : 'Tage'}`, examples])
        context.textContent = 'Die Lehrgänge starten zur nächsten vollen Stunde. Entsprechende Abrollbehälter können dieselbe Ausbildung voraussetzen.'
      } else {
        columns = ['Schule', 'Schulart', 'Adresse', 'Leitstelle', 'Ausbaustufe']
        rows = buildings?.flatMap(site => {
          const type = schoolType(site)
          if (!type || (schoolFilter && type !== schoolFilter)) return []
          const row = [siteName(site), type, site.address || '—', centerName(centerId(site)), numeric(site.level)]
          actions.set(row, () => drill('buildings', undefined, String(site.userBuildingID)))
          return [row]
        })
        context.textContent = buildings?.some(site => !buildingType(site))
          ? 'Für Gebäude ohne Typdaten lässt sich die Schulart nicht bestimmen. Der Lehrgangskatalog ist verfügbar.'
          : 'Die Übersicht zeigt deine Schulgebäude. Kursbelegung und freie Plätze sind hier nicht verfügbar.'
      }
      context.hidden = false
    } else if (activeView === 'recruiting') {
      columns = ['Wache', 'Leitstelle', 'Personalbestand', 'Personalbedarf', 'Fehlendes Personal', 'Werbung', 'Laufende Lehrgänge']
      const coursesByStation = courseNamesByStation()
      const labels = { active: 'Aktiv', inactive: 'Inaktiv', unknown: 'Unbekannt' }
      const selected = recruitingState.value
      rows = buildings?.flatMap(site => {
        const missing = shortage(site)
        if (!hasPersonnel(site) || !(missing > 0)) return []
        const state = recruitmentState(site)
        if (selected && state !== selected) return []
        const row = [siteName(site), centerName(centerId(site)), numeric(site.personalCount),
          numeric(site.maxNeededPersonalCount), numeric(missing), labels[state],
          [...(coursesByStation.get(String(site.userBuildingID)) ?? [])].join(', ') || '—']
        deficits.set(row, missing)
        actions.set(row, () => drill('stations', undefined, String(site.userBuildingID)))
        return [row]
      })
      context.textContent = 'Lehrgänge erscheinen bei eindeutiger Wachzuordnung aus der übernommenen Kursübersicht. Lade dazu die sichtbare Kursübersicht ins Dashboard.'
      context.hidden = false
    } else if (activeView === 'extensions') {
      columns = ['Gebäude', 'Leitstelle', 'Typ', 'Ausbaustufe', 'Maximalstufe', 'Weitere Stufen', 'Ausbaustand']
      context.textContent = 'Die Spiel-API zeigt die Ausbaustufe. Laufende Bauarbeiten und einzelne Erweiterungen sind darüber nicht ersichtlich.'
      context.hidden = false
      rows = buildings?.flatMap(site => {
        const type = buildingType(site)
        const progress = upgradeProgress(site.level, type?.maxLevel)
        if (extensionState.value && extensionState.value !== progress.state) return []
        const id = String(site.userBuildingID)
        const row = [siteName(site), centerName(centerId(site)), type?.buildingName || '—',
          numeric(site.level), numeric(type?.maxLevel), numeric(progress.remaining), progress.label]
        actions.set(row, () => drill(isStation(site) ? 'stations' : 'buildings', undefined, id))
        return [row]
      })
    } else if (activeView === 'trailers') {
      columns = ['Anhänger / Abrollbehälter', 'Wache', 'Typ', 'Mögliche WLF an der Wache', 'Feste Zuordnung']
      context.textContent = 'Die Spiel-API verrät keine festen Zuordnungen. Die angezeigten WLF sind mögliche Träger für Abrollbehälter. Feste Zuordnungen legst du im Spiel fest.'
      context.hidden = false
      rows = vehicles?.flatMap(vehicle => {
        const kind = trailerKind(vehicle)
        if (!kind) return []
        const id = vehicle.userBuildingID == null ? undefined : String(vehicle.userBuildingID)
        const site = sitesById.get(id)
        const carriers = (fleetBySite.get(id) ?? []).filter(candidate => carrierTypes.has(Number(candidate.vehicleID)))
        const candidates = !kind.startsWith('Abrollbehälter') || !id
          ? '—'
          : carriers.map(vehicleName).join(', ') || 'Keine WLF gefunden'
        const row = [vehicleName(vehicle), site ? siteName(site) : id ? `Gebäude #${id}` : '—',
          kind, candidates, 'Unbekannt']
        if (site) actions.set(row, () => drill(isStation(site) ? 'stations' : 'buildings', undefined, id))
        return [row]
      })
    } else if (activeView === 'compare') {
      columns = ['Wache', 'Leitstelle', 'Personal', 'Fehlendes Personal', 'Einsatzbereit', 'Im Einsatz', 'Fahrzeuge gesamt']
      rows = buildings?.filter(site => isStation(site) && stationMatchesBottleneck(site)).map(site => {
        const id = String(site.userBuildingID)
        const fleet = fleetBySite.get(id) ?? []
        const counts = readinessCounts(fleet)
        const row = [siteName(site), centerName(centerId(site)), numeric(site.personalCount),
          numeric(shortage(site)), vehicles ? numeric(counts.ready) : '—',
          vehicles ? numeric(counts.assigned) : '—', vehicles ? numeric(fleet.length) : '—']
        actions.set(row, () => drill('stations', undefined, id))
        return row
      })
    } else if (activeView === 'issues') {
      columns = ['Gebäude', 'Auffälligkeit']
      rows = buildings?.flatMap(site => {
        const id = String(site.userBuildingID)
        const issues = []
        const missing = shortage(site)
        if (hasPersonnel(site) && missing > 0) issues.push(`${numeric(missing)} ${missing === 1 ? 'Person fehlt' : 'Personen fehlen'}`)
        if (vehicles && isStation(site) && !fleetBySite.has(id)) issues.push('Keine Fahrzeuge stationiert')
        if (centerId(site) === null) issues.push('Keine Leitstelle zugeordnet')
        return issues.map(issue => {
          const row = [siteName(site), issue]
          actions.set(row, () => drill(isStation(site) ? 'stations' : 'buildings', undefined, id))
          return row
        })
      })
      context.textContent = vehicles
        ? 'Eine fehlende Leitstellenzuordnung kann beabsichtigt sein.'
        : 'Der Fahrzeugbestand ist gerade nicht verfügbar.'
      context.hidden = false
    } else if (activeView === 'vehicles' || activeView === 'assigned') {
      const assignedOnly = activeView === 'assigned'
      if (assignedOnly) {
        context.textContent = 'Fahrzeuge mit Einsatzzuordnung oder Funkstatus 3 oder 4.'
        context.hidden = false
      }
      columns = ['Fahrzeug', 'Gebäude', 'Funkstatus', 'Einsatz-ID', 'Mindestbesatzung', 'Maximalbesatzung']
      if (centerFilter?.readiness) {
        detailTitle.textContent = `${centerName(centerFilter.id)} · ${readinessLabels[centerFilter.readiness]}`
      }
      if (centerFilter?.vehicleType !== undefined) {
        detailTitle.textContent = `${centerFilter.vehicleTypeLabel} · ${centerName(centerFilter.id)}`
      }
      rows = vehicles?.filter(vehicle => {
        if (fleetCenter.value && fleetCenter.value !== fleetCenterKey(vehicleCenter(vehicle))) return false
        if (fleetType.value && fleetType.value !== JSON.stringify(typeKey(vehicle))) return false
        if (fleetStatus.value && fleetStatus.value !== JSON.stringify(statusCode(vehicle.fms) ?? null)) return false
        if (assignedOnly) return readiness(vehicle) === 'assigned'
        if (centerFilter?.vehicleType !== undefined) {
          return vehicleCenter(vehicle) === centerFilter.id && typeKey(vehicle) === centerFilter.vehicleType
        }
        return !centerFilter?.readiness ||
          (vehicleCenter(vehicle) === centerFilter.id && readiness(vehicle) === centerFilter.readiness)
      }).map(vehicle => [
        vehicle.userVehicleName || `Fahrzeug #${vehicle.userVehicleID}`,
        sitesById.get(String(vehicle.userBuildingID))?.userBuildingName || (vehicle.userBuildingID == null ? '—' : `#${vehicle.userBuildingID}`),
        statusCode(vehicle.fms),
        isAssigned(vehicle) ? vehicle.userMissionID : '—',
        numeric(vehicle.minPersonal),
        numeric(vehicle.maxPersonal),
      ])
    } else if (activeView === 'stations' || activeView === 'buildings') {
      const showStations = activeView === 'stations'
      const buildingCategory = selectedCategory === 'Schulen' || selectedCategory === 'Krankenhäuser'
    columns = [showStations && !buildingCategory ? 'Wache' : 'Gebäude', 'Typ', 'Adresse', 'Ausbaustufe', 'Leitstelle']
      if (showStations) columns.push('Fahrzeuge')
      if (centerFilter) detailTitle.textContent = `Wachen · ${centerName(centerFilter.id)}`
      rows = buildings?.filter(site =>
        (showStations ? matchesStationCategory(site) && stationMatchesBottleneck(site) : !isStation(site)) &&
          (!centerFilter || centerId(site) === centerFilter.id)
      ).map(site => {
        const id = String(site.userBuildingID)
        const row = [siteName(site), buildingType(site)?.buildingName || '—', site.address || '—',
          numeric(site.level), centerName(centerId(site))]
        if (showStations) row.push(vehicles ? numeric(fleetBySite.get(id)?.length ?? 0) : '—')
        actions.set(row, () => drill(showStations ? 'stations' : 'buildings', centerFilter, id))
        return row
      })
      if (buildings && buildings.some(site => !buildingType(site)?.buildingCategory)) {
        context.textContent = 'Bei fehlendem Gebäudetyp nutzt die Liste Fahrzeug- und Personaldaten zur Zuordnung.'
        context.hidden = false
      }
    } else {
      columns = ['Gebäude', 'Personalbestand', 'Personalbedarf', 'Fehlendes Personal', 'Werbung']
      rows = buildings?.filter(hasPersonnel).map(site => [
        site.userBuildingName || `Gebäude #${site.userBuildingID}`,
        numeric(site.personalCount),
        numeric(site.maxNeededPersonalCount),
        numeric(shortage(site)),
        typeof site.isHiring === 'boolean' ? (site.isHiring ? 'Aktiv' : 'Inaktiv') : '—',
      ])
    }
    const query = search.value.trim().toLocaleLowerCase('de-DE')
    const matches = (rows ?? []).filter(row => row.some(value => String((value instanceof HTMLElement ? value.textContent : value) ?? 'Unbekannt').toLocaleLowerCase('de-DE').includes(query)))
    const sortKey = JSON.stringify([activeView, columns])
    const sort = tableSort.get(sortKey) ?? (activeView === 'compare' ? { index: 3, direction: -1 } : null)
    if (sort) {
      matches.sort((a, b) => {
        const x = sortValue(a[sort.index])
        const y = sortValue(b[sort.index])
        if (x === null || y === null) return Number(x === null) - Number(y === null)
        const order = typeof x === typeof y
          ? typeof x === 'number' ? x - y : collator.compare(x, y)
          : typeof x === 'number' ? -1 : 1
        return order * sort.direction
      })
    } else if (activeView !== 'earnings') {
      matches.sort((a, b) => ((deficits.get(b) ?? 0) - (deficits.get(a) ?? 0)) || collator.compare(a[0], b[0]))
    }
    if (activeView === 'earnings') {
      earningsColumns = columns
      earningsRows = matches
      earningsExport.disabled = !matches.length
    }
    detailTable.hidden = !matches.length
    if (!rows) {
      const needsGameTable = activeView === 'earnings' || (activeView === 'training' && trainingView.value === 'running')
      result.textContent = needsGameTable ? 'Noch keine passende Spieltabelle übernommen.'
        : refresh.disabled ? 'Spieldaten werden geladen …' : 'Daten konnten nicht geladen werden.'
    } else if (!matches.length) {
      result.textContent = query || (!vehicleFilters.hidden && fleetFilters.some(filter => filter.value)) ||
        (stationList && selectedCategory) || (!bottleneckFilter.hidden && bottleneckState.value) || (!extensionFilter.hidden && extensionState.value) ||
        (!trainingControls.hidden && !trainingSchool.disabled && trainingSchool.value) || (!recruitingFilter.hidden && recruitingState.value)
        ? 'Keine passenden Einträge.' : 'Keine Einträge vorhanden.'
    } else {
      result.textContent = `${number.format(matches.length)} von ${number.format(rows.length)} Einträgen`
    }
    const head = detailTable.querySelector('thead')
    const body = detailTable.querySelector('tbody')
    head.replaceChildren()
    body.replaceChildren()
    appendRow(head, columns, true)
    for (const [index, cell] of [...head.rows[0].cells].entries()) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'link sort'
      const selected = sort?.index === index
      if (selected) cell.setAttribute('aria-sort', sort.direction === 1 ? 'ascending' : 'descending')
      button.textContent = columns[index] + (selected ? sort.direction === 1 ? ' ↑' : ' ↓' : '')
      button.addEventListener('click', () => {
        tableSort.set(sortKey, { index, direction: selected ? -sort.direction : 1 })
        renderDetails(index)
      })
      cell.replaceChildren(button)
      if (focusColumn === index) button.focus()
    }
    const statusColumn = columns.indexOf('Funkstatus')
    for (const row of matches) appendRow(body, row, false, actions.get(row), statusColumn)
  }
  function csvCell(value) {
    const text = String(value ?? '')
    const numericText = /^[+−-]?\d+(?:\.\d{3})*(?:,\d+)?$/.test(text)
    const safe = !numericText && /^(?:\s*[=+@-]|[\t\r\n])/.test(text) ? "'" + text : text
    return '"' + safe.replaceAll('"', '""') + '"'
  }
  earningsExport.addEventListener('click', () => {
    const csv = [earningsColumns, ...earningsRows].map(row => row.map(csvCell).join(';')).join('\r\n')
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `resi-verdienst-${earningsView.value}-${dayKey(new Date())}.csv`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  })
  for (const button of viewButtons) {
    button.addEventListener('click', () => {
      history.length = 0
      navigate(button.dataset.view)
    })
  }
  back.addEventListener('click', () => navigate(...history.pop()))
  for (const button of stationLayout.querySelectorAll('[data-layout]')) {
    button.addEventListener('click', () => {
      stationDisplay = button.dataset.layout
      for (const option of stationLayout.querySelectorAll('[data-layout]')) {
        option.setAttribute('aria-pressed', String(option === button))
      }
      renderDetails()
    })
  }
  search.addEventListener('input', renderDetails)
  for (const filter of [extensionState, trainingView, trainingSchool, recruitingState, bottleneckState, earningsView, ...fleetFilters]) {
    filter.addEventListener('change', renderDetails)
  }
  async function loadList(path, id) {
    const response = await fetch(path, {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
    })
    if (response.redirected || [401, 403].includes(response.status)) {
      throw new Error('Spielanmeldung erforderlich')
    }
    if (!response.ok) {
      const error = new Error(`HTTP ${response.status}`)
      error.status = response.status
      throw error
    }
    const data = await response.json()
    if (!Array.isArray(data) || data.some(item => item?.[id] == null)) {
      throw new Error('Unerwartetes Datenformat')
    }
    return data
  }
  async function loadBuildings() {
    try {
      return await loadList('/api/userBuildings/', 'userBuildingID')
    } catch (error) {
      if (![404, 405].includes(error.status) && !(error instanceof SyntaxError)) throw error
      return loadList('/api/userDepartments/', 'userBuildingID')
    }
  }
  function addCard(label, value) {
    const card = document.createElement('div')
    card.className = 'card'
    const count = document.createElement('strong')
    count.textContent = value == null ? '—' : number.format(value)
    card.append(label, count)
    cards.append(card)
  }
  function renderStatus(vehicles) {
    status.replaceChildren()
    tableBox.hidden = !vehicles?.length
    statusEmpty.hidden = !tableBox.hidden
    if (tableBox.hidden) {
      statusEmpty.textContent = vehicles ? 'Keine Fahrzeuge vorhanden.' : 'Funkstatus nicht verfügbar.'
      return
    }
    const groups = new Map()
    for (const vehicle of vehicles) {
      const code = statusCode(vehicle.fms) ?? Infinity
      groups.set(code, (groups.get(code) ?? 0) + 1)
    }
    for (const [code, count] of [...groups].sort(([a], [b]) => a - b)) {
      const row = document.createElement('tr')
      const label = document.createElement('td')
      label.append(statusBadge(code))
      const bar = document.createElement('meter')
      bar.max = vehicles.length
      bar.value = count
      bar.setAttribute('aria-label', label.textContent)
      const share = document.createElement('td')
      share.append(bar)
      const value = document.createElement('td')
      value.className = 'num'
      value.textContent = number.format(count)
      row.append(label, share, value)
      status.append(row)
    }
  }
  function renderPriorities() {
    priorityCards.replaceChildren()
    const stations = buildings?.filter(isStation)
    const missing = stations?.filter(site => hasPersonnel(site) && stationMatchesBottleneck(site, 'personnel'))
      .reduce((sum, site) => sum + shortage(site), 0)
    const noReady = vehicles && stations
      ? stations.filter(site => stationMatchesBottleneck(site, 'no-ready')).length : null
    for (const [value, label, filter] of [
      [noReady, 'Wachen ohne einsatzbereites Fahrzeug', 'no-ready'],
      [missing, 'offene Personalstellen', 'personnel'],
    ]) {
      if (value == null) continue
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = `${numeric(value)} ${label}`
      button.addEventListener('click', () => {
        history.push(['overview'])
        navigate('compare', undefined, undefined, { bottleneck: filter })
      })
      priorityCards.append(button)
    }
  }
  async function update() {
    if (refresh.disabled) return
    refresh.disabled = true
    try {
      await refreshData()
    } finally {
      refresh.disabled = false
      renderFavorites()
      renderDetails()
    }
  }
  async function refreshData() {
    message.textContent = 'Spieldaten werden geladen …'
    renderDetails()
    const [fleet, sites, types] = await Promise.allSettled([
      loadList('/api/userVehicles/', 'userVehicleID'),
      loadBuildings(),
      loadList('/api/buildings/', 'buildingID'),
    ])
    if (types.status === 'fulfilled' && types.value) {
      typesById = new Map(types.value.map(type => [String(type.buildingID), type]))
    }
    const now = Date.now()
    if (fleet.status === 'fulfilled') {
      vehicles = fleet.value
      fleetAt = now
    }
    if (sites.status === 'fulfilled') {
      buildings = sites.value
      buildingsAt = now
    }
    sitesById = new Map((buildings ?? []).map(site => [String(site.userBuildingID), site]))
    fleetBySite = new Map()
    for (const vehicle of vehicles ?? []) {
      if (vehicle.userBuildingID == null) continue
      const id = String(vehicle.userBuildingID)
      if (!fleetBySite.has(id)) fleetBySite.set(id, [])
      fleetBySite.get(id).push(vehicle)
    }
    if (fleet.status === 'fulfilled') {
      const current = fleetSnapshot(vehicles)
      comparedAt = previousFleet?.at
      fleetChanges = previousFleet ? compareFleet(previousFleet.fleet, current) : null
      previousFleet = { at: fleetAt, fleet: current }
      saveLocal(fleetKey, [previousFleet])
    }
    const personnelSites = buildings?.filter(hasPersonnel)
    const personnel = personnelSites?.every(site => Number.isInteger(site.personalCount))
      ? personnelSites.reduce((sum, site) => sum + site.personalCount, 0)
      : null
    cards.replaceChildren()
    addCard('Fahrzeuge', vehicles?.length)
    addCard('Im Einsatz', vehicles?.filter(vehicle => readiness(vehicle) === 'assigned').length)
    addCard('Gebäude', buildings?.length)
    addCard('Personal', personnel)
    renderStatus(vehicles)
    refreshVehicleFilters()
    renderPriorities()
    if (fleet.status === 'fulfilled' && sites.status === 'fulfilled') {
      recordSnapshot(typesById.size ? personnel : null)
    }
    const sourceStatus = (label, response, at) => response.status === 'fulfilled'
      ? `${label}: Stand ${time.format(at)} Uhr`
      : at == null ? `${label}: Laden fehlgeschlagen`
        : `${label}: letzter Stand ${dateTime.format(at)} (Aktualisierung fehlgeschlagen)`
    message.textContent = [
      sourceStatus('Fahrzeuge', fleet, fleetAt),
      sourceStatus('Gebäude', sites, buildingsAt),
      types.status === 'rejected' ? 'Gebäudetypen konnten nicht geladen werden' : '',
      storageFailed ? 'Lokales Speichern fehlgeschlagen' : '',
    ].filter(Boolean).join(' · ')
  }
  const launcherHost = document.createElement('span')
  launcherHost.id = 'resi-statistik-menu'
  const launcherRoot = launcherHost.attachShadow({ mode: 'open' })
  launcherRoot.innerHTML = `
    <style>
      :host { display: inline-flex; align-self: center; vertical-align: middle; margin-inline: 3px; }
      :host([data-floating]) { position: fixed; top: 18px; right: 100px; z-index: 10000; }
      button { display: inline-grid; place-items: center; box-sizing: border-box;
        width: 28px; height: 28px; padding: 0; border: 0; border-radius: 5px;
        background: transparent; color: inherit; cursor: pointer; }
      button:hover { background: color-mix(in srgb, currentColor 12%, transparent); }
      .bars { display: flex; align-items: end; gap: 2px; height: 15px; }
      .bars i { display: block; width: 3px; background: currentColor; border-radius: 1px; }
      .bars i:nth-child(1) { height: 6px; }
      .bars i:nth-child(2) { height: 10px; }
      .bars i:nth-child(3) { height: 15px; }
    </style>
    <button type="button" title="ReSi-Statistik" aria-label="ReSi-Statistik öffnen" aria-haspopup="dialog">
      <span class="bars" aria-hidden="true"><i></i><i></i><i></i></span>
    </button>
  `
  function nearTop(element) {
    const rect = element.getBoundingClientRect()
    return rect.width > 0 && rect.height > 0 && rect.top >= 0 && rect.bottom <= 120
  }
  function mountLauncher() {
    const accountSelector = '[data-username], [id*="username" i], [class*="username" i]'
    const namedAccount = [...document.querySelectorAll(accountSelector)].find(element =>
      element.textContent.trim() && !element.closest('form') && nearTop(element))
    const player = namedAccount ?? [...document.querySelectorAll('a, button, span, div, li')].find(element => {
      const ownText = [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE)
        .map(node => node.textContent).join('').trim()
      return ownText.toLocaleLowerCase('de-DE') === 'bobelle' && nearTop(element)
    })
    if (player) {
      const anchor = player.closest('a, button, [role="button"]') || player
      const item = anchor.parentElement?.matches('li') ? anchor.parentElement : anchor
      if (item.parentElement?.matches('ul, ol')) {
        let wrapper = launcherHost.parentElement
        if (!wrapper?.matches('[data-resi-menu-item]')) {
          wrapper = document.createElement('li')
          wrapper.dataset.resiMenuItem = ''
          wrapper.style.listStyle = 'none'
          wrapper.style.alignSelf = 'center'
          wrapper.append(launcherHost)
        }
        if (item.nextElementSibling !== wrapper) item.after(wrapper)
      } else if (item.nextElementSibling !== launcherHost) {
        const oldWrapper = launcherHost.parentElement?.closest('[data-resi-menu-item]')
        item.after(launcherHost)
        oldWrapper?.remove()
      }
      launcherHost.removeAttribute('data-floating')
      return
    }
    if (!launcherHost.isConnected) {
      launcherHost.dataset.floating = ''
      document.body.append(launcherHost)
    }
  }
  mountLauncher()
  let mountPending = false
  const observer = new MutationObserver(() => {
    if (mountPending) return
    mountPending = true
    requestAnimationFrame(() => {
      mountPending = false
      mountLauncher()
    })
  })
  observer.observe(document.body, { childList: true, subtree: true, characterData: true })
  window.addEventListener('resize', mountLauncher)
  function captureVisibleData() {
    captureGameTables()
    captureHospitals()
    incidentCrew = readIncidentCrew(document)
  }
  launcherRoot.querySelector('button').addEventListener('click', () => {
    captureVisibleData()
    dialog.showModal()
    if (refresh.disabled) renderDetails()
    else update()
  })
  refresh.addEventListener('click', () => {
    captureVisibleData()
    update()
  })
})()