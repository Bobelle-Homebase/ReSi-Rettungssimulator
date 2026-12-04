// ==UserScript==
// @name         ReSi_AAO-Vorschlag
// @namespace    Bobelle-ReSi
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Fahrzeugvorschläge für den geöffneten Einsatz.
// @match        https://rettungssimulator.online/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(() => {
 'use strict'
 const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim()
 const key = value => clean(value).toLocaleLowerCase('de-DE').replace(/[‐‑–—]/g, '-')
 const visible = element => element.getClientRects().length > 0
 const normalize = value => key(value).replace(/[^\p{L}\d]/gu, '')
 const groups = {
   löschfahrzeug: ['LF', 'LF 8', 'LF 8/6', 'LF 10', 'LF 10/6', 'LF 16', 'LF 16/12', 'LF 16-TS', 'LF 20', 'LF 20/16',
     'LF 24', 'LF 10 KatS', 'StLF 20/25', 'HLF', 'HLF 10', 'HLF 20', 'HLF 20/16', 'LF 20 KatS', 'TSF', 'TSF-W', 'MLF', 'KLF', 'Löschfahrzeug'],
   drehleiter: ['DLK', 'DLK 23', 'DLK 23/12', 'DLA(K) 23/12', 'DLAK 23/12', 'DLAK42', 'DLK 18/12', 'DLK 42', 'TMF', 'Drehleiter'],
   rüstwagen: ['RW', 'Rüstwagen', 'RW-K', 'RW-Kran'],
   funkstreifenwagen: ['FuStW', 'Funkstreifenwagen'],
   polizeimotorrad: ['Polizeimotorrad', 'Polizei-Motorrad'],
   rettungswagen: ['RTW', 'Rettungswagen', 'Rettungstransportwagen'],
   notarzteinsatzfahrzeug: ['NEF', 'Notarzteinsatzfahrzeug'],
   einsatzleitwagen1: ['ELW 1', 'Einsatzleitwagen 1'],
   einsatzleitwagen2: ['ELW 2', 'Einsatzleitwagen 2'],
   feuerwehrkran: ['FwK', 'Feuerwehrkran'],
 }
 const singular = {
   rtw: 'rettungswagen', rettungstransportwagen: 'rettungswagen', nef: 'notarzteinsatzfahrzeug',
   löschfahrzeuge: 'löschfahrzeug', drehleitern: 'drehleiter', polizeimotorräder: 'polizeimotorrad',
   notarzteinsatzfahrzeuge: 'notarzteinsatzfahrzeug', rüstwagen: 'rüstwagen', feuerwehrkräne: 'feuerwehrkran',
   tanklöschfahrzeuge: 'tanklöschfahrzeug', tlf: 'tanklöschfahrzeug', wasserrettungsfahrzeuge: 'wasserrettungsfahrzeug',
 }
 const patrolClasses = new Map([
   ['zivilfahrzeug', [/^(?:lp|bp)/, /^zpkw$/]],
   ['zivilfahrzeuge', [/^(?:lp|bp)/, /^zpkw$/]],
   ['zivilstreifenwagen', [/^(?:lp|bp)/, /^zpkw$/]],
   ['zivilpkw', [/^(?:lp|bp)/, /^zpkw$/]],
   ['zpkw', [/^(?:lp|bp)/, /^zpkw$/]],
   ['polizeimotorrad', [/^lp/, /^krad$/]],
   ['polizeimotorräder', [/^lp/, /^krad$/]],
   ['polizeikrad', [/^lp/, /^krad$/]],
   ['kraftrad', [/^lp/, /^krad$/]],
   ['krad', [/^lp/, /^krad$/]],
   ['kraftradpolizei', [/^lp/, /^krad$/]],
   ['beliebigestreife', [/^(?:lp|bp)/, /./]],
   ['polizei', [/^(?:lp|bp)/, /./]],
   ['beliebigestreifeohnehund', [/^(?:lp|bp)/, /^(?:fustwt?|zpkw|krad)$/]],
   ['beliebigerfunkstreifenwagen', [/^(?:lp|bp)/, /^fustwt?$/]],
   ['beliebigerdiensthundeführerkraftwagen', [/^(?:lp|bp)/, /^dhufükw$/]],
   ['beliebigeszivilfahrzeug', [/^(?:lp|bp)/, /^zpkw$/]],
 ])
 for (const [force, prefix] of [['landespolizei', 'lp'], ['bundespolizei', 'bp']]) {
   const branch = new RegExp('^' + prefix)
   patrolClasses.set(force + 'streife', [branch, /./])
   patrolClasses.set(force + 'streifeohnehund', [branch, /^(?:fustwt?|zpkw|krad)$/])
   patrolClasses.set(force + 'funkstreifenwagen', [branch, /^fustwt?$/])
   patrolClasses.set(force + 'diensthundeführerkraftwagen', [branch, /^dhufükw$/])
   patrolClasses.set(force + 'zivilfahrzeug', [branch, /^zpkw$/])
 }
 patrolClasses.set('landespolizeikraftrad', [/^lp/, /^krad$/])
 function policeVehicle(type) {
   const code = normalize(type)
   const short = code.match(/^(lp|bp)(fustwt?|zpkw|dhufükw|krad)$/)
   if (short && !(short[1] === 'bp' && short[2] === 'krad')) return short.slice(1)
   const long = code.match(/^(funkstreifenwagentransporter|funkstreifenwagen|zivilfahrzeug|diensthundeführerkraftwagen|kraftrad)(landespolizei|bundespolizei|lpol|bpol)$/)
   if (!long) return
   const force = /^(?:landespolizei|lpol)$/.test(long[2]) ? 'lp' : 'bp'
   const model = { funkstreifenwagentransporter: 'fustwt', funkstreifenwagen: 'fustw',
     zivilfahrzeug: 'zpkw', diensthundeführerkraftwagen: 'dhufükw', kraftrad: 'krad' }[long[1]]
   if (force === 'bp' && model === 'krad') return
   return [force, model]
 }
 const specialTypes = [
   ['MTF Drohne', 'MTF-Drohne', 'Mannschaftstransportfahrzeug Drohne'],
   ['MTW-Tr UL', 'MTW Tr UL', 'Mannschaftstransportwagen Trupp Unbemannte Luftfahrtsysteme'],
   ['ELW Drohne', 'ELW 1 Drohne', 'ELW (Drohne)', 'Einsatzleitwagen 1 (Drohne)'],
   ['ELW 2 Drohne', 'ELW2 Drohne', 'ELW 2 (Drohne)', 'Einsatzleitwagen 2 (Drohne)'],
   ['GW-UAS (SEG)', 'SEG GW-UAS', 'Gerätewagen Drohne (SEG)'],
   ['GW-Bt', 'Gerätewagen Betreuung'],
   ['Bt-Kombi', 'Betreuungskombi'],
   ['Bt LKW', 'Betreuungs-Lastkraftwagen'],
   ['FKH', 'Anhänger Feldkochherd', 'Feldkochherd'],
   ['GefKw', 'Gefangenenkraftwagen'],
   ['WaWe 10', 'Wasserwerfer', 'Wasserwerfer 10'],
   ['DHuFüKw', 'Diensthundeführerkraftwagen', 'Diensthundefahrzeug'],
   ['FüKW (Polizei)', 'Führungskraftwagen (Polizei)'],
   ['MEK-ZF', 'MEK-Zivilfahrzeug', 'Zivilfahrzeug (MEK)'],
   ['MEK-MTF', 'MEK-Mannschaftstransportfahrzeug', 'Mannschaftstransportfahrzeug (MEK)'],
   ['SEK-ZF', 'SEK-Zivilfahrzeug', 'Zivilfahrzeug (SEK)'],
   ['SEK-MTF', 'SEK-Mannschaftstransportfahrzeug', 'Mannschaftstransportfahrzeug (SEK)'],
   ["GKW", "Gerätekraftwagen", "Gerätekraftwagen (GKW)"],
   ["MzGW (FGr N)", "Mehrzweckgerätewagen (FGr N)", "Mehrzweckgerätewagen Fachgruppe Notversorgung"],
   ["MTW-TZ", "Mannschaftstransportwagen Technischer Zug"],
   ["LKW K 9", "LKW K9"],
   ["LKW 7 Lkr 19 tm", "LKW 7 Lkr 19tm"],
   ["BRmG R", "Bergungsräumgerät Radlader", "Radlader"],
   ["MLW 5", "Mannschaftslastwagen 5"],
   ["FüKW (THW)", "Führungskraftwagen (THW)", "Führungskraftwagen"],
   ["MTW-OV", "Mannschaftstransportwagen Ortsverband"],
   ["GW-Taucher", "Gerätewagen Taucher", "Gerätewagen-Taucher"],
   ["GW-Wasserrettung", "Gerätewagen Wasserrettung", "Gerätewagen-Wasserrettung"],
   ["Tauchkraftwagen", "Tauch-KW"],
   ["MzB", "Mehrzweckboot"],
   ["Anh MzB", "Anhänger Mehrzweckboot"],
   ["Anh SchlB", "Anhänger Schlauchboot"],
   ["Anh MzAB", "Anhänger Mehrzweckarbeitsboot"],
   ["GW-San", "Gerätewagen Sanität", "Gerätewagen-Sanität"],
   ["KTW Typ B", "KTW-B", "Krankentransportwagen Typ B"],
   ["ELW 1 (SEG)", "ELW SEG", "SEG-ELW", "ELW 1 SEG", "Einsatzleitwagen 1 (SEG)", "Einsatzleitwagen 1 SEG"],
   ["GW-UAS", "Gerätewagen Drohne", "Gerätewagen UAS"],
   ["RTH", "Rettungshubschrauber", "Rettungstransporthubschrauber"],
   ["RTH Winde", "RTH mit Winde", "Rettungshubschrauber mit Winde", "Rettungstransporthubschrauber mit Winde"],
   ["Polizeihubschrauber Winde", "Polizeihubschrauber mit Winde", "Polizeihubschrauber mit verbauter Winde"],
   ['Bahnrettungsfahrzeug', 'Bahnrettungs-Fahrzeug', 'Fahrzeug (Bahnrettung)'],
   ['Rettungszug', 'Tunnelrettungszug', 'Rettungszug (Bahnrettung)'],
   ['ITH', 'Intensivtransporthubschrauber'],
   ["Seenotrettungsboot", "SRB"],
   ["Seenotrettungskreuzer", "SRK"],
   ["Hubschrauber (Seenotrettung)", "Seenotrettungshubschrauber", "Hubschrauber Seenotrettung"],
   ["ITW", "Intensivtransportwagen"],
   ["NAW", "Notarztwagen", "Notarzteinsatzwagen"],
   ["GRTW", "Großraumrettungswagen", "Großraumrettungstransportwagen"],
   ["FLF", "Flugfeldlöschfahrzeug"],
   ["Rettungstreppe", "Rettungstreppenfahrzeug"],
   ["AB-Rüst", "AB Rüstmaterial", "Abrollbehälter Rüstmaterial", "Abrollcontainer Rüstmaterial"],
   ["AB-Tank", "Abrollbehälter Tank", "Abrollcontainer Tank"],
   ["AB-Schlauch", "Abrollbehälter Schlauch", "Abrollcontainer Schlauch"],
   ["AB-Gefahrgut", "AB-G", "Abrollbehälter Gefahrgut", "Abrollcontainer Gefahrgut"],
   ["AB-Atemschutz", "AB-A", "Abrollbehälter Atemschutz", "Abrollcontainer Atemschutz"],
   ["AB-Einsatzleitung", "AB-EL", "Abrollbehälter Einsatzleitung"],
   ["GW-Höhenrettung", "GW-H", "Gerätewagen Höhenrettung"],
   ['Bergrettungsfahrzeug', 'Bergrettungs-Fahrzeug', 'Fahrzeug (Bergrettung)'],
   ["GW-Messtechnik", "GW-Mess", "Gerätewagen Messtechnik"],
   ["GW-Gefahrgut", "GW-G", "Gerätewagen Gefahrgut"],
   ["GW-Atemschutz", "GW-A", "Gerätewagen Atemschutz"],
   ["ÖWSF", "Ölspurwaschsaugfahrzeug"],
   ["KEF", "Kleineinsatzfahrzeug"],
   ["KdoW", "Kommandowagen"]
 ]
 const specialTypeKeys = new Map(specialTypes.flatMap(aliases =>
   aliases.map(alias => [normalize(alias), normalize(aliases[0])])))
 const supportedCapabilities = [
   {
     labels: ['Höhenrettung', 'Höhenrettungsfahrzeug', 'Höhenrettungsfahrzeuge'],
     types: ['GW-Höhenrettung'],
   },
   {
     labels: ['Wasserrettung', 'Wasserrettungsfahrzeug', 'Wasserrettungsfahrzeuge'],
     types: ['GW-Wasserrettung', 'GW-Taucher', 'Tauchkraftwagen'],
   },
   {
     labels: ['Bergrettung', 'Bergrettungsfahrzeug', 'Bergrettungsfahrzeuge'],
     types: ['Bergrettungsfahrzeug'],
   },
   {
     labels: ['Seenotrettung', 'Seenotrettungsfahrzeug', 'Seenotrettungsfahrzeuge'],
     types: ['Seenotrettungsboot', 'Seenotrettungskreuzer', 'Hubschrauber (Seenotrettung)'],
   },
   {
     labels: ['Bahnrettung', 'Bahnrettungsfahrzeug', 'Bahnrettungsfahrzeuge'],
     types: ['Bahnrettungsfahrzeug', 'Rettungszug'],
   },
   {
     labels: ['Luftrettung', 'Luftrettungsfahrzeug', 'Luftrettungsfahrzeuge'],
     types: ['RTH', 'RTH Winde', 'ITH'],
   },
   {
     labels: ['Drohne', 'Drohnen', 'Drohneneinheit', 'Drohneneinheiten', 'Drohneneinheiten (FW, THW, SEG)', 'Drohnenfahrzeuge', 'Drohnenfahrzeug'],
     types: ['MTW-Tr UL', 'MTF Drohne', 'GW-UAS', 'Gerätewagen Drohne', 'ELW Drohne', 'ELW 2 Drohne', 'GW-UAS (SEG)'],
   },
   {
     labels: ['SEG-Drohne', 'Drohne (SEG)', 'Drohneneinheit (SEG)', 'SEG-Drohnenfahrzeug'],
     types: ['GW-UAS', 'Gerätewagen Drohne', 'GW-UAS (SEG)'],
   },
 ]
 const capabilityTypes = new Map(supportedCapabilities.flatMap(({ labels, types }) => {
   const allowed = new Set(types.map(type => specialTypeKeys.get(normalize(type)) ?? normalize(type)))
   return labels.map(label => [normalize(label), allowed])
 }))
 const mappingKey = 'aao-vorschlag.type-mappings.v1'
 let typeMappings = new Map()
 try {
   const saved = JSON.parse(localStorage.getItem(mappingKey))
   if (Array.isArray(saved)) {
     for (const item of saved) {
       if (Array.isArray(item) && typeof item[0] === 'string' && Array.isArray(item[1])) {
         typeMappings.set(item[0], new Set(item[1].filter(value => typeof value === 'string')))
       }
     }
   }
 } catch {
   // Mapping remains available for this page when browser storage is unavailable.
 }
 function typeIdentity(vehicle) {
   if (vehicle.typeId !== undefined && /^\d+$/.test(String(vehicle.typeId))) return 'id:' + vehicle.typeId
   const name = normalize(vehicle.type)
   return name ? 'name:' + (specialTypeKeys.get(name) ?? name) : ''
 }
 function compatibleVehicle(need, vehicle) {
   const name = normalize(need.label)
   const option = typeIdentity(vehicle)
   return Boolean(option && typeMappings.get(name)?.has(option)) || accepts(need.label, vehicle.type)
 }
 function saveTypeMappings() {
   try {
     localStorage.setItem(mappingKey, JSON.stringify([...typeMappings].map(([label, ids]) => [label, [...ids]])))
     return true
   } catch {
     return false
   }
 }
 function matchesSpecial(need, type) {
   const normalizedNeed = normalize(need)
   const knownType = specialTypeKeys.get(type) ?? type
   const capability = capabilityTypes.get(normalizedNeed)
   if (capability) return capability.has(knownType)
   const unit = normalizedNeed.match(/^(mek|sek)fahrzeuge?$/)?.[1]
   if (unit) return knownType === unit + 'zf' || knownType === unit + 'mtf'
   const wanted = specialTypeKeys.get(normalizedNeed)
   if (!wanted) return normalizedNeed === type ? true : undefined
   return knownType === wanted
 }
 function accepts(label, type) {
   const result = normalize(type)
   if (!result) return false
   const typeCode = result.replace(/^hilfeleistungslöschgruppenfahrzeug(?=\d)/, 'hlf')
     .replace(/^löschgruppenfahrzeug(?=\d)/, 'lf')
     .replace(/^tanklöschfahrzeug(?=\d)/, 'tlf')
     .replace(/^trockentanklöschfahrzeug(?=\d)/, 'trotlf')
     .replace(/^drehleiter(?=\d)/, 'dlk')
   return clean(label).split(/\s+(?:oder|bzw\.)\s+|,(?![^()]*\))\s*/i).some(option => {
     const patrol = patrolClasses.get(normalize(option))
     if (patrol) {
       const vehicle = policeVehicle(type)
       return Boolean(vehicle && patrol[0].test(vehicle[0]) && patrol[1].test(vehicle[1]))
     }
     const special = matchesSpecial(option, result)
     if (special !== undefined) return special
     // Preserve qualifiers that designate a different vehicle variant.
     if (/\([^)]*(?:seg|thw|bergrettung|seenotrettung|winde|fgr|polizei)[^)]*\)/i.test(option)) return false
     const plain = option.replace(/\s+\([^)]*\)$/, '')
     const code = normalize(plain)
     if (/^\(h\)lf$/i.test(plain)) return /^(?:h?lf)(?:\d|$)/.test(typeCode)
     if (code === typeCode || normalize(option) === result) return true
     const canonical = code === 'lf' ? 'löschfahrzeug' : singular[code] ?? code
     if (['tanklöschfahrzeug', 'löschfahrzeug'].includes(canonical) && /^(?:tro)?tlf(?:\d|$)/.test(typeCode)) return true
     if (canonical === 'hlf') return /^hlf\d/.test(typeCode)
     return (groups[canonical] ?? []).some(alias => normalize(alias) === typeCode)
   })
 }
 function requirement(label, count) {
   const name = clean(label).replace(/^benötigte[rsn]?:?\s*/i, '')
   const raw = clean(count)
   if (!name || !/^\d+$/.test(raw)) return null
   const quantity = Number(raw)
   return quantity > 0 && quantity <= 300 ? {
     label: name, quantity, requiresCoupling: name.split(/\s+(?:oder|bzw\.)\s+|,(?![^()]*\))\s*/i).every(isCoupledType),
   } : null
 }
 function isCoupledType(type) {
   return /^(?:ab(?:roll|[\s-])|anh(?:änger|[\s-])|fkh$)/i.test(type)
 }
 function recommend(needs, vehicles) {
   const ordered = [...vehicles].sort((a, b) => Number(b.committed) - Number(a.committed) ||
     (a.distance ?? Infinity) - (b.distance ?? Infinity) || a.order - b.order)
   const results = needs.map(need => ({
     ...need,
     candidates: ordered.filter(vehicle => !need.requiresCoupling && !isCoupledType(vehicle.type) && compatibleVehicle(need, vehicle)),
     allocated: [],
   }))
   const owner = new Map()
   function fill(slot, seen) {
     for (const vehicle of slot.result.candidates) {
       if (seen.has(vehicle.id)) continue
       seen.add(vehicle.id)
       if (!owner.has(vehicle.id) || fill(owner.get(vehicle.id), seen)) {
         owner.set(vehicle.id, slot)
         return true
       }
     }
     return false
   }
   for (const result of [...results].sort((a,b) => a.candidates.length - b.candidates.length)) {
     for (let i = 0; i < result.quantity; i += 1) {
       if (!fill({ result }, new Set())) break
     }
   }
   for (const vehicle of ordered) owner.get(vehicle.id)?.result.allocated.push(vehicle)
   return results
 }
 async function read(url, format = 'text') {
   const response = await fetch(url, { credentials: 'same-origin', cache: 'no-cache', signal: AbortSignal.timeout(10000) })
   if (!response.ok || response.redirected) throw new Error('Spieldaten konnten nicht geladen werden.')
   return response[format]()
 }
 const knownTypes = new Map(Object.entries({
   1: 'LF 10', 2: 'LF 20', 3: 'LF 20 KatS', 4: 'LF 16-TS', 5: 'LF 16/12', 6: 'LF 24', 7: 'HLF 10', 8: 'HLF 20',
   9: 'TLF 2000', 10: 'TLF 3000', 11: 'TLF 4000', 12: 'TLF 8/8', 13: 'TLF 8/18',
   14: 'TLF 16/24-Tr', 15: 'TLF 16/25', 16: 'TLF 16/45', 17: 'TLF 20/40', 18: 'TLF 20/40-SL',
   19: 'TLF 24/50', 20: 'TroTLF 16', 35: 'TLF 3000-St', 36: 'TLF 4000-St', 37: 'TLF 6000',
   38: 'TLF 9000', 44: 'GW-Gefahrgut', 60: 'GW-Atemschutz', 65: 'TLF 3000-Gr', 66: 'TLF 4000-Gr',
   57: 'LP-ZPKW', 58: 'BP-ZPKW', 82: 'LP-DHuFüKW',
   74: 'AB-A', 75: 'AB-G', 76: 'AB-Dekon P', 77: 'AB-Tank', 78: 'AB-Rüst',
   79: 'AB-Öl', 80: 'AB-EL', 81: 'AB-Schlauch', 85: 'AB-A/S',
   21: 'KLF', 22: 'MLF', 23: 'StLF 20/25', 24: 'TSF', 25: 'TSF-W', 26: 'LF 8', 27: 'LF 8/6',
   28: 'LF 16', 29: 'LF 20/16', 30: 'LF 10 KatS', 33: 'DLK 23/12', 39: 'RW', 40: 'DLK 18/12',
   41: 'DLK 42', 42: 'TMF', 43: 'RTW', 67: 'NEF', 69: 'MZF', 72: 'WLF', 73: 'WLF-Kran',
 }))
 const medicalHeading = /^(?:rettungsdienst(?:einsatz|[\s-]+einsatz)?|patienten(?:übersicht|liste|versorgung)?|krankentransport)\s*:?\s*$/i
 function patientCount(text) {
   const match = text.match(/^(?:anzahl\s+(?:der\s+)?)?patient(?:en|enzahl)\s*(?:[:·]\s*(\d+)|\((\d+)\)|(\d+))$/i) ??
     text.match(/^(\d+)\s+patient(?:en)?$/i)
   if (match) return Number(match.slice(1).find(value => value !== undefined))
 }
 const seasonIcons = new Map([
   ['Ostern', '🐣'],
   ['Halloween', '🎃'],
   ['Weihnachten (real)', '🎄'],
   ['Weihnachten (fiktiv)', '🎄'],
   ['Winter', '❄️'],
   ['Silvester', '🎆'],
   ['Sommer', '☀️'],
 ])
 const seasonalMissions = new Map([
   ["Ostern", ["Osterhase steckt im Bau fest", "Brand in Hasenbau", "Brand in Ostereierlager", "Osterei nicht gefunden"]],
   ["Halloween", ["Brennender Kürbis", "Brennende Vogelscheuche", "Brennendes Geisterschloss", "Brennende Hexenhütte", "Fledermaus in Wohnung", "Zombie Biss", "Brennendes Kürbisfeld", "Verletzte Hexe", "Brennender Besen", "Hexenkessel umgeschüttet", "Unerlaubte Geisterbeschwörung", "Zombieaufstand", "Süßigkeiten Schock", "Störung der Totenruhe"]],
   ["Weihnachten (fiktiv)", ["Weihnachtsmann sitzt in Schornstein fest", "Geschenke verloren", "Brennendes Geschenk", "Brand in Geschenkefabrik", "Geschenkediebstahl", "Verletzter Weihnachtself"]],
   ["Winter", ["Eiszapfen drohen zu fallen", "Schwan im Eis", "Person von Eiszapfen getroffen", "Person in Eis eingebrochen", "Verkehrsunfall mit Räumfahrzeug", "Fermenter droht Einzustürzen", "Hohe Schneelast auf Dach", "Fahrzeugbergung", "Gestürzte Person durch Glatteis", "Unterkühlung"]],
   ["Weihnachten (real)", ["Brennender Weihnachtsbaum", "Unruhe auf Weihnachtsmarkt"]],
   ["Silvester", ["Brennende Silvesterabfälle"]],
   ["Sommer", ["Klimaanlage in Zug ausgefallen", "Gefahr durch Wespennest", "Brennendes Schilf", "Tier in Auto eingeschlossen"]],
 ].flatMap(([season, names]) => names.map(name => [key(name), season])))
 let seasonCatalogRequested = false
 async function loadSeasonCatalog() {
   if (seasonCatalogRequested) return
   seasonCatalogRequested = true
   try {
     const catalog = new DOMParser().parseFromString(await read('/missionOverview'), 'text/html')
     for (const table of catalog.querySelectorAll('table')) {
       const header = [...table.rows].find(row => [...row.cells].some(cell => key(cell.textContent) === 'einsatzname'))
       if (!header) continue
       const columns = [...header.cells].map(cell => key(cell.textContent))
       const nameIndex = columns.indexOf('einsatzname')
       const eventIndex = columns.indexOf('event')
       if (eventIndex < 0) continue
       for (const row of table.rows) {
         if (row === header) continue
         const name = key(row.cells[nameIndex]?.textContent)
         const event = clean(row.cells[eventIndex]?.textContent)
         if (!name || !event) continue
         if (/^[-–—]+$/.test(event)) seasonalMissions.delete(name)
         else seasonalMissions.set(name, event)
       }
     }
     if (active) showMissionSeason(active.anchor)
   } catch {
     // The bundled mission names are also available offline.
   }
 }
 function missionSeason(anchor) {
   const dialog = anchor.closest('dialog, [role="dialog"], .modal')
   const selector = 'h1,h2,h3,h4,h5,h6,[role="heading"],.modal-title,.mission-title,[data-mission-name]'
   for (let section = anchor.parentElement; section && section !== document.body; section = section.parentElement) {
     const titles = [...section.querySelectorAll(selector)].filter(visible)
       .map(heading => heading.getAttribute('data-mission-name') || heading.textContent)
     if (section === dialog) titles.push(dialog.getAttribute('aria-label'))
     const matches = new Set(titles.map(title => key(title).replace(/^(?:einsatz\s*:\s*|[^\p{L}\p{N}]+\s*)/u, ''))
       .filter(title => seasonalMissions.has(title)))
     if (matches.size === 1) return seasonalMissions.get(matches.values().next().value)
     if (matches.size > 1 || section === dialog) return
   }
   return seasonalMissions.get(key(document.title.replace(/\s+[-–|]\s+Rettungssimulator(?: Online)?$/i, '')))
 }
 function showMissionSeason(anchor) {
   const season = anchor && missionSeason(anchor)
   const badge = root.querySelector('#mission-season')
   const label = season ? (seasonIcons.get(season) ?? '🏷️') + ' Event · ' + season : ''
   if (badge.textContent === label) return
   badge.hidden = !label
   badge.textContent = label
 }
 const followUpHeading = /^(?:(?:aktuelle[n]?|offene[n]?)\s+)?(?:(?:fahrzeug[-\s]?)?nachforderung(?:en)?|nachgeforderte fahrzeuge|fehlende fahrzeuge)(?:\s*\(\d+\))?(?:\s*:\s*(.*)|\s*)$/i

 function parseFollowUpLine(text) {
   const prefix = text.match(/^(\d+)\s*(?:[×x]\s*|\s+)(\p{L}.+)$/iu)
   const suffix = text.match(/^([^:]+?)\s*(?:[×x:]\s*(\d+)|\((\d+)\))$/i)
   return prefix ? requirement(prefix[2], prefix[1]) :
     suffix ? requirement(suffix[1], suffix[2] ?? suffix[3]) : null
 }
 const missionHeadingSelector = 'h1,h2,h3,h4,h5,header,strong,b,div,span,td,th,p'
 function findMission() {
   const candidates = document.querySelectorAll(missionHeadingSelector + ', h6, dt, legend')
   let secondary
   for (const anchor of candidates) {
     const label = clean(anchor.textContent)
     const minimum = /^mindestens benötigte fahrzeuge\s*:?$/i.test(label)
     if ((!minimum && !followUpHeading.test(label) && !medicalHeading.test(label) && patientCount(label) === undefined) || !visible(anchor)) continue
     if ([...anchor.children].some(child => clean(child.textContent) === label && child.tagName !== 'BR')) continue
     if (minimum) return { anchor, id: location.href, minimum: true }
     const section = anchor.closest('dialog, [role="dialog"], .modal') ?? document
     if (followUpHeading.test(label) || nativeAlarmControl(section)) {
       secondary ??= { anchor, id: location.href, minimum: false }
     }
   }
   return secondary
 }
 function resiRequirements(anchor, followUp = false) {
   for (let section = anchor.parentElement; section && section !== document.body; section = section.parentElement) {
     const headings = [...section.querySelectorAll(missionHeadingSelector + ', h6, dt, legend')]
     const boundary = headings.find(node => !node.contains(anchor) && (anchor.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) &&
       visible(node) && (followUpHeading.test(clean(node.textContent)) ||
         /^(?:zusatzinformationen|fahrzeuge auf anfahrt|fahrzeuge an der einsatzstelle|mindestens benötigte fahrzeuge|patienten|fahrzeuge(?: auswählen)?)\s*:?$/i.test(clean(node.textContent))))
     const needs = []
     const rows = followUp ? 'tr,[role="row"],li,div,p,span,dd,dt,td,th' : 'tr,[role="row"],li,div'
     for (const row of section.querySelectorAll(rows)) {
       if (row.contains(anchor) || anchor.contains(row) ||
           !(anchor.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING) ||
           (boundary && (row.contains(boundary) || !(row.compareDocumentPosition(boundary) & Node.DOCUMENT_POSITION_FOLLOWING))) ||
           !visible(row)) continue
       const parts = [...(row.cells ?? row.children)].map(cell => clean(cell.textContent)).filter(Boolean)
       const text = clean(row.textContent)
       const line = text.match(/^(\d+)\s+([^0-9].+)$/)
       let need = parts.length === 2 ? requirement(parts[1], parts[0]) :
         parts.length === 0 && line ? requirement(line[2], line[1]) : null
       if (followUp) {
         const previous = row.previousElementSibling
         need = (row.tagName === 'DD' && previous?.tagName === 'DT' && visible(previous) &&
           !followUpHeading.test(clean(previous.textContent)) && requirement(previous.textContent, text)) ||
           parseFollowUpLine(text) || need || (parts.length === 2 && requirement(parts[0], parts[1]))
       }
       if (need) needs.push(need)
     }
     if (needs.length) {
       const unique = new Map(needs.map(need => [key(need.label) + ':' + need.quantity, need]))
       return [...unique.values()]
     }
     if (boundary || (followUp && section.matches('dialog, [role="dialog"], .modal'))) break
   }
   return []
 }
 function currentFollowUp(anchor) {
   if (!anchor) return []
   const scope = anchor.closest('dialog, [role="dialog"], .modal') ?? document
   const headings = new Set([anchor, ...scope.querySelectorAll(missionHeadingSelector + ', h6, dt, legend')])
   for (const heading of headings) {
     const match = clean(heading.textContent).match(followUpHeading)
     if (!match || !visible(heading) ||
         [...heading.children].some(child => followUpHeading.test(clean(child.textContent)))) continue
     if (match[1]) {
       const inline = match[1].split(/[,;]\s*(?=\d)|;\s*/).map(parseFollowUpLine)
       if (inline.every(Boolean)) return inline
       continue
     }
     const needs = resiRequirements(heading, true)
     if (needs.length) return needs
   }
   return []
 }
 function visibleResiTypes(fleet, scope) {
   const byName = new Map()
   for (const vehicle of fleet) {
     const name = key(vehicle.userVehicleName)
     if (name) byName.set(name, byName.has(name) ? null : vehicle)
   }
   const types = new Map()
   for (const row of scope.querySelectorAll('tr,[role="row"],li,div')) {
     const cells = [...(row.cells ?? row.children)]
     if (cells.length < 2 || cells.length > 8 || !visible(row)) continue
     const values = cells.map(cell => clean(cell.textContent))
     for (const [i, label] of values.entries()) {
       const vehicle = byName.get(key(label))
       if (!vehicle) continue
       const type = values[i + 1]
       if (type && !/^\d|status|s\s*\d/i.test(type) && type.length < 55) {
         types.set(String(vehicle.userVehicleID), type)
       }
     }
   }
   const possible = fleet.map(vehicle => ({
     id: String(vehicle.userVehicleID),
     name: vehicle.userVehicleName,
     uniqueName: byName.get(key(vehicle.userVehicleName)) === vehicle,
   }))
   const namesById = new Map(possible.map(vehicle => [vehicle.id, vehicle.name]))
   for (const [id, option] of nativeVehicleControls(possible, scope)) {
     const type = clean(option?.target.textContent)
     const vehicleName = namesById.get(id)
     if (type && key(type) !== key(vehicleName)) types.set(id, type)
   }
   return types
 }
 const selectionSelector = 'input[type="checkbox"], [role="checkbox"][aria-checked], [role="switch"][aria-checked], ' +
   '[role="option"][aria-selected], [role="row"][aria-selected], button[type="button"][aria-pressed], [data-vehicle-select][aria-selected]'
 const vehicleRowSelector = 'tr, [role="row"], [role="option"], li, [data-user-vehicle-id], [data-uservehicleid], [data-vehicle-id]'
 const vehicleIdAttributes = ['data-user-vehicle-id', 'data-uservehicleid', 'uservehicleid', 'user-vehicle-id', 'data-vehicle-id']
 const nativeVehicleRows = '.choose-vehicle .mission-vehicles-list .mission-vehicle.vehicle'
 function nativeVehicleControls(suggestions, scope) {
   const ids = new Set(suggestions.map(vehicle => vehicle.id))
   const names = new Map(suggestions.filter(vehicle => vehicle.uniqueName).map(vehicle => [key(vehicle.name), vehicle.id]))
   const found = new Map()
   for (const row of scope.querySelectorAll(nativeVehicleRows)) {
     if (!visible(row) || row.matches('[aria-disabled="true"], .disabled')) continue
     const target = row.querySelector('.vehicle-shortname')
     if (!target || !visible(target) || target.closest('a[href], button, input')) continue
     const status = clean(row.getAttribute('fms') ?? row.getAttribute('data-fms'))
     if (status && !/^[12]$/.test(status)) continue
     const explicit = vehicleIdAttributes.map(attribute => clean(row.getAttribute(attribute))).filter(id => /^\d+$/.test(id))
     const idFromMarkup = row.id?.match(/^(?:(?:mission|user)[-_]?)?vehicle[-_]?(\d+)$/i)?.[1]
     if (idFromMarkup) explicit.push(idFromMarkup)
     const explicitIds = new Set(explicit)
     if (explicitIds.size > 1) continue
     const nameIds = new Set()
     for (const node of [row, ...row.querySelectorAll('div, span, [title], [aria-label]')]) {
       for (const text of [node.textContent, node.getAttribute('title'), node.getAttribute('aria-label')]) {
         const id = names.get(key(text))
         if (id) nameIds.add(id)
       }
     }
     const id = explicitIds.size === 1 ? [...explicitIds][0] : nameIds.size === 1 ? [...nameIds][0] : undefined
     if (!ids.has(id)) continue
     const checked = () => {
       for (const node of [row, target]) {
         for (const name of ['aria-selected', 'aria-checked', 'aria-pressed']) {
           const value = node.getAttribute(name)
           if (value === 'true' || value === 'false') return value === 'true'
         }
       }
     }
     found.set(id, found.has(id) ? null : { element: row, target, checked, nativeRow: true })
   }
   return found
 }
 function selectionControls(suggestions, scope) {
   const ids = new Set(suggestions.map(vehicle => vehicle.id))
   const names = new Map(suggestions.filter(vehicle => vehicle.uniqueName).map(vehicle => [key(vehicle.name), vehicle.id]))
   const found = new Map()
   for (const element of scope.querySelectorAll(selectionSelector)) {
     if (element.matches(':disabled, [aria-disabled="true"], a, input[type="submit"]') ||
         element.closest('.mission-aao, [data-resi-aao-tile]')) continue
     if (/^(?:alarmieren|zurückalarmieren|entlassen|transportieren)\b/i.test(clean(element.textContent))) continue
     const input = element.matches('input[type="checkbox"]')
     const labels = input ? [...(element.labels ?? [])] : []
     const target = visible(element) ? element : labels.find(visible)
     if (!target) continue
     const row = element.closest(vehicleRowSelector) ?? target.closest(vehicleRowSelector)
     const status = clean(element.getAttribute('fms') ?? row?.getAttribute('data-fms'))
     if (status && !/^[12]$/.test(status)) continue
     const explicitIds = new Set()
     for (const source of [element, row].filter(Boolean)) {
       for (const attribute of vehicleIdAttributes) {
         const id = clean(source.getAttribute(attribute))
         if (/^\d+$/.test(id)) explicitIds.add(id)
       }
     }
     if (input && /vehicle|fahrzeug/i.test(element.name) && /^\d+$/.test(element.value)) explicitIds.add(element.value)
     for (const link of row?.querySelectorAll('a[href]') ?? []) {
       const url = new URL(link.href, location.href)
       const match = url.origin === location.origin && url.pathname.match(/^\/(?:userVehicle|vehicle|fahrzeug)\/(\d+)\/?$/i)
       if (match) explicitIds.add(match[1])
     }
     if (explicitIds.size > 1) continue
     const textParts = [...labels, target, ...(row?.cells ?? row?.children ?? [])]
     const nameIds = new Set(textParts.map(part => names.get(key(part.textContent))).filter(Boolean))
     const id = explicitIds.size === 1 ? [...explicitIds][0] : nameIds.size === 1 ? [...nameIds][0] : undefined
     if (!ids.has(id)) continue
     const attribute = ['aria-checked', 'aria-selected', 'aria-pressed'].find(name => element.hasAttribute(name))
     const checked = input ? () => element.checked : () => element.getAttribute(attribute) === 'true'
     const existing = found.get(id)
     if (existing?.element === element) continue
     if (existing && existing.input !== input) {
       if (!input) continue
     } else if (found.has(id)) {
       found.set(id, null)
       continue
     }
     found.set(id, { element, target, checked, input })
   }
   for (const [id, option] of nativeVehicleControls(suggestions, scope)) {
     if (option && (!found.get(id) || found.get(id).element.closest(nativeVehicleRows) === option.element)) {
       found.set(id, option)
     }
   }
   return found
 }
 function parseDoctorProbability(value) {
   const match = key(value).match(/^(?:(?:notarzt|nef)(?:\s*-?\s*(?:anforderungs|nachforderungs))?\s*-?\s*wahrscheinlichkeit|wahrscheinlichkeit\s+(?:für\s+(?:einen\s+)?(?:notarzt|nef)|(?:einer|für eine)\s+notarztanforderung))\s*:?\s*(\d{1,3}(?:[.,]\d+)?)\s*%$/)
   if (!match) return undefined
   const percent = Number(match[1].replace(',', '.'))
   return percent <= 100 ? percent : undefined
 }
 function doctorProbability(anchor) {
   const scope = anchor.closest('dialog, [role="dialog"], .modal')
   for (let section = anchor.parentElement; section && section !== document.body; section = section.parentElement) {
     const values = new Set()
     for (const row of section.querySelectorAll('tr, [role="row"], li, p, div, span, dd')) {
       if (!visible(row) || row.children.length > 4) continue
       const parts = [...(row.cells ?? row.children)].map(cell => clean(cell.textContent))
       const precedingLabel = row.tagName === 'DD' && row.previousElementSibling?.tagName === 'DT'
         ? row.previousElementSibling.textContent + ' ' : ''
       const value = parseDoctorProbability(precedingLabel + clean(row.textContent)) ??
         parseDoctorProbability(parts.join(' '))
       if (value !== undefined) values.add(value)
     }
     if (values.size) return values.size === 1 ? [...values][0] : undefined
     if (section === scope) break
   }
 }
 function medicalRequirements(anchor) {
   const section = anchor.closest('dialog, [role="dialog"], .modal') ?? anchor.parentElement?.parentElement
   if (!section) return []
   const selector = 'h1,h2,h3,h4,h5,header,tr,[role="row"],li,p,div,span,strong,b,td,th,dt,dd'
   let patients
   let transport = false
   let medical = false
   let doctors = 0
   for (const row of [anchor, ...section.querySelectorAll(selector)]) {
     if (!visible(row)) continue
     const text = clean(row.textContent)
     const cells = [...(row.cells ?? row.children)].map(cell => clean(cell.textContent)).filter(Boolean)
     const precedingLabel = row.tagName === 'DD' && row.previousElementSibling?.tagName === 'DT'
       ? clean(row.previousElementSibling.textContent) + ' ' : ''
     const line = precedingLabel + (cells.length === 2 ? cells.join(' ') : text)
     const count = patientCount(text) ?? patientCount(line)
     if (count !== undefined && count <= 300) patients = Math.max(patients ?? 0, count)
     if (medicalHeading.test(text)) {
       transport ||= /^krankentransport/i.test(text)
       medical = true
     }
     const doctor = line.match(/^(?:notarzt|nef)\s+(?:wird\s+)?benötigt\s*:?\s*(ja|\d+)$/i)
     if (doctor) {
       const quantity = /^ja$/i.test(doctor[1]) ? 1 : Number(doctor[1])
       if (quantity <= 300) doctors = Math.max(doctors, quantity)
     }
   }
   const ambulances = transport ? Math.max(1, patients ?? 0) : patients ?? Number(medical)
   return [
     ...(ambulances ? [{ label: 'RTW', quantity: ambulances }] : []),
     ...(doctors ? [{ label: 'NEF', quantity: doctors }] : []),
   ]
 }
 function mergeMedicalNeeds(minimum, medical) {
   const needs = minimum.map(need => ({ ...need }))
   for (const need of medical) {
     const previous = needs.find(item => !/\boder\b/i.test(item.label) && accepts(item.label, need.label))
     if (previous) previous.quantity = Math.max(previous.quantity, need.quantity)
     else needs.push(need)
   }
   return needs
 }
 async function getData({ anchor, minimum }, percent) {
   const medical = medicalRequirements(anchor)
   const reserve = percent >= 20 ? [{ label: 'RTW', quantity: 1 }, { label: 'NEF', quantity: 1 }] : []
   const needs = mergeMedicalNeeds(minimum ? resiRequirements(anchor) : [], [...medical, ...reserve])
   if (!needs.length && !currentFollowUp(anchor).length) return { needs, note: 'Öffne die Mindestanforderungen oder die Patientenübersicht im Einsatz.' }
   const fleet = await read('/api/userVehicles/', 'json')
   if (!Array.isArray(fleet)) throw new Error('Die ReSi-Fahrzeugliste konnte nicht gelesen werden.')
   const scope = anchor.closest('dialog, [role="dialog"], .modal') ?? document
   const visibleTypes = visibleResiTypes(fleet, scope)
   const nameCounts = new Map()
   for (const vehicle of fleet) {
     const name = key(vehicle.userVehicleName)
     nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1)
   }
   const available = fleet.filter(vehicle =>
     [1, 2].includes(Number(vehicle.fms)) && !/^[1-9]\d*$/.test(String(vehicle.userMissionID)))
   const vehicles = available.flatMap((vehicle, order) => {
     const id = String(vehicle.userVehicleID)
     const apiType = [vehicle.vehicleTypeName, vehicle.vehicleType]
       .filter(value => typeof value === 'string')
       .map(clean)
       .find(value => value && !/^\d+$/.test(value))
     const type = apiType || knownTypes.get(String(vehicle.vehicleID)) || visibleTypes.get(id)
     if (!/^\d+$/.test(id)) return []
     return [{ id, name: clean(vehicle.userVehicleName) || `Fahrzeug #${id}`, type, typeId: vehicle.vehicleID, committed: false, order,
       uniqueName: Boolean(clean(vehicle.userVehicleName)) && nameCounts.get(key(vehicle.userVehicleName)) === 1 }]
   })
   const unknown = vehicles.filter(vehicle => !vehicle.type).length
   const nativeControls = nativeVehicleControls(vehicles, scope)
   for (const vehicle of vehicles) {
     const row = nativeControls.get(vehicle.id)?.element
     if (!row) continue
     vehicle.order -= vehicles.length
     const distanceLabel = row.querySelector('.vehicle-distance, [data-distance-km]')
     const distanceKm = clean(row.dataset.distanceKm ?? distanceLabel?.dataset.distanceKm)
     const distanceText = clean(distanceLabel?.textContent)
     const amount = distanceKm || distanceText.match(/^(\d+(?:[.,]\d+)?)\s*km$/i)?.[1]
     if (/^\d+(?:[.,]\d+)?$/.test(amount ?? '')) {
       const distance = Number(amount.replace(',', '.'))
       if (Number.isFinite(distance)) vehicle.distance = distance
     }
   }
   return { needs, vehicles, shortNote: vehicles.length + ' verfügbar (Status 1/2)', note: `Vorschlag anhand der sichtbaren Einsatzangaben · ${vehicles.length} eigene Fahrzeuge in Status 1/2.`
     + (unknown ? ` ${unknown} weitere ohne erkennbare Typdaten.` : '')
     + ' Lehrgänge und bereits alarmierte Fahrzeuge bitte im Spiel prüfen.' }
 }
 const host = document.createElement('aside')
 const root = host.attachShadow({ mode: 'open' })
 root.innerHTML = `
   <style>
     :host { position: fixed; z-index: 2147483000; inset: auto 12px 12px auto; font: 14px/1.45 system-ui, sans-serif; color-scheme: light; }
     :host([hidden]), [hidden] { display: none; }
     button { font: inherit; cursor: pointer; padding: 5px 10px; }
     section { width: min(510px, calc(100vw - 16px)); max-height: 55vh; overflow: auto; background: #f1f3f5; color: #20252a;
       border: 1px solid GrayText; border-radius: 10px; box-shadow: 0 4px 24px #0005; margin-bottom: 7px; box-sizing: border-box; padding: 12px; }
     .actions { display: flex; gap: 6px; align-items: center; flex-wrap: nowrap; }
     .actions button { white-space: nowrap; border: 1px solid #aab2bb; border-radius: 5px; background: #fff; color: #20252a; padding: 5px 7px; font-size: 13px; }
     #apply { background: #197340; border-color: #197340; color: #fff; font-weight: 650; }
     #apply:disabled { background: #cde5d6; color: #365749; border-color: #b4cdbf; cursor: default; }
     .medical-icon { color: #a52431; font-size: 12px; }
     #status { font-size: 12px; color: #46535d; }
     #title { cursor: grab; touch-action: none; user-select: none; }
     #mission-season { margin: 0 0 6px; font-weight: 700; }
     #title.dragging { cursor: grabbing; }
     @media (max-width: 470px) {
       header { align-items: flex-start; flex-direction: column; }
       .actions { width: 100%; }
       .actions button { font-size: 12px; white-space: normal; }
     }
     header { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
     h2 { font-size: 1.15em; margin: 0; }
     p { margin: 5px 0; }
     ol, ul { padding-inline-start: 20px; }
     .gap { font-weight: 700; }
   </style>
   <section hidden aria-labelledby="title">
     <header><h2 id="title" title="Ziehen zum Verschieben">AAO-Vorschlag</h2><div class="actions">
       <button id="apply" type="button" disabled>Fahrzeuge übernehmen</button>
       <button id="refresh" type="button">Neu berechnen</button>
       <button id="close" type="button" aria-label="AAO-Vorschlag schließen">×</button>
     </div></header>
     <p id="mission-season" hidden></p>
     <p id="status" role="status"></p><p id="doctor-probability" hidden><span class="medical-icon" aria-hidden="true">✚</span> <span id="doctor-probability-value"></span></p><div id="follow-up" hidden><h3>Aktuelle Nachforderung</h3><ul></ul><button id="apply-follow-up" type="button" disabled>Nachforderung übernehmen</button><ul id="follow-up-suggestions"></ul><div id="follow-up-missing" hidden><h4>Fehlende Fahrzeuge</h4><ul></ul></div></div>
     <div id="minimum-missing" hidden><h3>Fehlende Fahrzeuge für den Grundbedarf</h3><ul></ul></div>
     <ol id="results"></ol>
     <details id="diagnostic"><summary>Übernahme prüfen</summary>
       <button id="record-check" type="button">Test starten</button>
       <p id="diagnostic-status" role="status">Vergleicht die Skript-Übernahme mit einem Klick auf ein einzelnes Fahrzeug in der ReSi-Fahrzeugliste.</p>
       <textarea id="diagnostic-report" aria-label="Diagnosebericht" readonly hidden rows="8" style="width:100%;box-sizing:border-box"></textarea>
       <button id="copy-check" type="button" hidden>Bericht kopieren</button>
     </details>
     <details id="vehicle-types" hidden><summary>Erkannte Fahrzeugtypen</summary><p></p></details>
   </section>
 `
 host.hidden = true
 document.body.append(host)
 const panel = root.querySelector('section')
 const refresh = root.querySelector('#refresh')
 const apply = root.querySelector('#apply')
 const applyFollowUp = root.querySelector('#apply-follow-up')
 let applying = false
 const status = root.querySelector('#status')
 const output = root.querySelector('#results')
 const minimumMissing = root.querySelector('#minimum-missing')
 const doctorProbabilityLine = root.querySelector('#doctor-probability')
 let shownDoctorProbability
 function showDoctorProbability(percent) {
   shownDoctorProbability = percent
   doctorProbabilityLine.hidden = percent === undefined
   doctorProbabilityLine.querySelector('#doctor-probability-value').textContent = percent === undefined ? '' :
     'Notarztwahrscheinlichkeit · ' + percent.toLocaleString('de-DE') + ' %'
 }
 const check = root.querySelector('#diagnostic')
 const checkStatus = root.querySelector('#diagnostic-status')
 const reportBox = root.querySelector('#diagnostic-report')
 const copyCheck = root.querySelector('#copy-check')
 let diagnosis
 const detectedTypes = root.querySelector('#vehicle-types')
 let active
 let run = 0
 let suggestions = []
 const positionKey = 'aao-vorschlag.window-position'
 const titleHandle = root.querySelector('#title')
 let position
 try {
   const saved = JSON.parse(localStorage.getItem(positionKey))
   if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) position = saved
 } catch {
   // The window remains movable without local storage.
 }
 function placeButton() {
   if (!position || host.hidden) return
   const width = document.documentElement.clientWidth
   const height = document.documentElement.clientHeight
   const x = Math.max(0, Math.min(position.x, width - host.offsetWidth))
   const y = Math.max(0, Math.min(position.y, height - host.offsetHeight))
   host.style.inset = y + 'px auto auto ' + x + 'px'
 }
 let drag
 for (const handle of [titleHandle]) {
   handle.addEventListener('pointerdown', event => {
     if (!event.isPrimary || event.button !== 0) return
     const box = host.getBoundingClientRect()
     drag = { handle, id: event.pointerId, x: event.clientX, y: event.clientY, left: box.left, top: box.top, moved: false }
     handle.setPointerCapture(event.pointerId)
   })
   handle.addEventListener('pointermove', event => {
     if (!drag || event.pointerId !== drag.id) return
     const dx = event.clientX - drag.x
     const dy = event.clientY - drag.y
     if (!drag.moved && Math.hypot(dx, dy) < 5) return
     drag.moved = true
     handle.classList.add('dragging')
     position = { x: drag.left + dx, y: drag.top + dy }
     placeButton()
   })
 }
 function endDrag(event) {
   if (!drag || event.pointerId !== drag.id) return
   if (drag.moved) {
     drag.handle.classList.remove('dragging')
     try {
       const box = host.getBoundingClientRect()
       position = { x: box.left, y: box.top }
       localStorage.setItem(positionKey, JSON.stringify(position))
     } catch {
       // The position remains active until the page is closed.
     }
   }
   drag = undefined
 }
 window.addEventListener('pointerup', endDrag)
 window.addEventListener('pointercancel', endDrag)
 window.addEventListener('resize', placeButton)
 new ResizeObserver(placeButton).observe(host)
 function displayType(vehicle) {
   if (vehicle.type) return vehicle.type
   return typeIdentity(vehicle).startsWith('id:') ? 'Typ #' + vehicle.typeId : 'Typ unbekannt'
 }
 function mappingEditor(result, vehicles) {
   const label = normalize(result.label)
   const configured = typeMappings.get(label)
   if (result.requiresCoupling || (result.allocated.length >= result.quantity && !configured?.size)) return null
   const types = new Map()
   for (const vehicle of vehicles) {
     const id = typeIdentity(vehicle)
     if (id && !vehicle.coupled && !isCoupledType(vehicle.type)) types.set(id, displayType(vehicle))
   }
   for (const id of configured ?? []) {
     if (!types.has(id)) types.set(id, id.startsWith('id:') ? 'Typ #' + id.slice(3) : id.slice(5))
   }
   if (!types.size) return null
   const details = document.createElement('details')
   const summary = document.createElement('summary')
   summary.textContent = configured?.size ? 'Eigene Typzuordnung bearbeiten' : 'Fahrzeugtyp zuordnen'
   const select = document.createElement('select')
   select.setAttribute('aria-label', 'Passender Fahrzeugtyp für ' + result.label)
   select.append(new Option('Typ auswählen', ''))
   for (const [id, name] of [...types].sort((a, b) => a[1].localeCompare(b[1], 'de-DE'))) {
     const suffix = id.startsWith('id:') && !name.startsWith('Typ #') ? ' · #' + id.slice(3) : ''
     select.append(new Option(name + suffix + (configured?.has(id) ? ' ✓' : ''), id))
   }
   const save = document.createElement('button')
   save.type = 'button'
   save.textContent = 'Zuordnung speichern'
   save.disabled = true
   select.addEventListener('change', () => {
     save.disabled = !select.value
     save.textContent = configured?.has(select.value) ? 'Zuordnung entfernen' : 'Zuordnung speichern'
   })
   save.addEventListener('click', () => {
     if (!types.has(select.value)) return
     const current = new Set(typeMappings.get(label))
     if (current.has(select.value)) current.delete(select.value)
     else current.add(select.value)
     if (current.size) typeMappings.set(label, current)
     else typeMappings.delete(label)
     const stored = saveTypeMappings()
     update().then(() => {
       if (!stored) status.textContent += ' · Zuordnung nur für diese Seite gespeichert.'
     })
   })
   details.append(summary, select, save)
   return details
 }
 function setOpen(open) {
   panel.hidden = !open
   placeButton()
 }
 async function update() {
   if (!active) return
   const percent = doctorProbability(active.anchor)
   showDoctorProbability(percent)
   const id = ++run
   followUpVehicles = undefined
   showFollowUp(active.anchor)
   output.replaceChildren()
   minimumMissing.hidden = true
   minimumMissing.querySelector('ul').replaceChildren()
   detectedTypes.hidden = true
   suggestions = []
   apply.disabled = true
   refresh.disabled = true
   status.title = ''
   status.textContent = 'Einsatz und Fahrzeuge werden geprüft …'
   try {
     const { needs, vehicles, note, shortNote } = await getData(active, percent)
     if (id !== run) return
     followUpVehicles = vehicles
     showFollowUp(active.anchor)
     if (!needs.length) {
       status.textContent = shortNote ?? ('Keine eindeutige Fahrzeuganforderung erkannt. ' + note)
       return
     }
     const counts = new Map()
     for (const vehicle of vehicles) {
       const label = displayType(vehicle)
       counts.set(label, (counts.get(label) ?? 0) + 1)
     }
     detectedTypes.hidden = !counts.size
     detectedTypes.querySelector('p').textContent = [...counts].sort(([a], [b]) => a.localeCompare(b, 'de-DE'))
       .map(([type, count]) => `${count} × ${type}`).join(', ')
     status.textContent = shortNote ?? note
     status.title = note
     const results = recommend(needs, vehicles)
     const missing = missingVehicleLines(results)
     minimumMissing.hidden = !missing.length
     renderFollowUpList(minimumMissing.querySelector('ul'), missing)
     suggestions = results.flatMap(result => result.allocated.filter(vehicle => !vehicle.committed))
     apply.disabled = !suggestions.length
     for (const result of results) {
       const item = document.createElement('li')
       const heading = document.createElement('strong')
       heading.textContent = `${result.quantity} × ${result.label}`
       item.append(heading)
       const list = document.createElement('ul')
       for (const vehicle of result.allocated) {
         const row = document.createElement('li')
         const distance = vehicle.distance === undefined ? '' : ` · ${vehicle.distance.toLocaleString('de-DE')} km`
         row.textContent = [vehicle.name, displayType(vehicle), vehicle.committed ? 'bereits ausgewählt oder beim Einsatz' : 'Vorschlag'].join(' · ') + distance
         list.append(row)
       }
       if (list.childElementCount) item.append(list)
       if (result.allocated.length < result.quantity) {
         const missing = document.createElement('p')
         missing.className = 'gap'
         const remaining = result.quantity - result.allocated.length
         missing.textContent = result.requiresCoupling
           ? 'Passendes Träger- oder Zugfahrzeug im Spiel prüfen und zusammen auswählen.'
           : result.candidates.length
           ? `${remaining} offen. ${result.candidates.length} passende Fahrzeuge erkannt, gegebenenfalls für andere Anforderungen eingeplant.`
           : `${remaining} offen. Kein passender Typ unter den erkannten Fahrzeugen in Status 1/2.`
         item.append(missing)
       }
       const editor = mappingEditor(result, vehicles)
       if (editor) item.append(editor)
       output.append(item)
     }
   } catch (error) {
     if (id === run) status.textContent = error.message
   } finally {
     if (id === run) {
       refresh.disabled = false
       placeButton()
     }
   }
 }
 const followUpPanel = root.querySelector('#follow-up')
 const followUpList = followUpPanel.querySelector('ul')
 const followUpSuggestions = root.querySelector('#follow-up-suggestions')
 const followUpMissing = root.querySelector('#follow-up-missing')
 let followUpVehicles
 let shownFollowUp = ''
 let shownMissing = ''
 function missingVehicleLines(results) {
   return results.filter(result => result.allocated.length < result.quantity).map(result => {
     const line = (result.quantity - result.allocated.length) + ' × ' + result.label
     return result.requiresCoupling ? line + ' · Zug- oder Trägerfahrzeug in ReSi prüfen' : line
   })
 }

 function showFollowUp(anchor) {
   const needs = currentFollowUp(anchor)
   const lines = needs.map(({ label, quantity }) => quantity + ' × ' + label)
   const signature = JSON.stringify(lines)
   const changed = signature !== shownFollowUp
   if (changed) {
     shownFollowUp = signature
     followUpPanel.hidden = !lines.length
     renderFollowUpList(followUpList, lines)
   }
   const results = followUpVehicles ? recommend(needs, followUpVehicles) : []
   const names = results.flatMap(result => result.allocated.map(vehicle => result.label + ' · ' + vehicle.name))
   if (JSON.stringify(names) !== followUpSuggestions.dataset.signature) {
     followUpSuggestions.dataset.signature = JSON.stringify(names)
     renderFollowUpList(followUpSuggestions, names)
   }
   applyFollowUp.disabled = applying || !names.length
   const missingLines = missingVehicleLines(results)
   const missingSignature = JSON.stringify(missingLines)
   if (missingSignature !== shownMissing) {
     shownMissing = missingSignature
     followUpMissing.hidden = !missingLines.length
     renderFollowUpList(followUpMissing.querySelector('ul'), missingLines)
   }
   return changed
 }
 function renderFollowUpList(list, lines) {
   list.replaceChildren(...lines.map(line => {
     const item = document.createElement('li')
     item.textContent = line
     return item
   }))
 }
 function detect() {
   const context = findMission()
   showMissionSeason(context?.anchor)
   if (context) loadSeasonCatalog()
   if (context?.anchor === active?.anchor && context?.id === active?.id) {
     const followUpChanged = showFollowUp(context?.anchor)
     if (active && !panel.hidden && (followUpChanged || doctorProbability(active.anchor) !== shownDoctorProbability)) update()
     return
   }
   run += 1
   active = context
   followUpVehicles = undefined
   showFollowUp(active?.anchor)
   diagnosis = undefined
   reportBox.hidden = true
   copyCheck.hidden = true
   checkStatus.textContent = 'Vergleicht die Skript-Übernahme mit einem Klick auf ein einzelnes Fahrzeug in der ReSi-Fahrzeugliste.'
   host.hidden = !active
   placeButton()
   refresh.disabled = false
   setOpen(Boolean(active))
   if (active) update()
 }
 root.querySelector('#close').addEventListener('click', () => setOpen(false))
 refresh.addEventListener('click', update)
 function nativeAlarmControl(scope) {
   const controls = [...scope.querySelectorAll('button, input[type="submit"], [role="button"], a')]
     .filter(control => /^(?:jetzt\s+)?alarmieren(?:\s|[:(]|$)/i.test(clean(control.value || control.textContent)) && visible(control))
   const plain = controls.find(control => !/schließen|schliessen/i.test(clean(control.value || control.textContent)))
   return plain ?? controls[0]
 }
 function revealAlarmControl(control) {
   setOpen(false)
   if (!control) return
   control.scrollIntoView({ block: 'nearest', inline: 'nearest' })
   control.focus({ preventScroll: true })
 }
 function describeControl(element) {
   if (!element?.tagName) return null
   const attributes = {}
   for (const name of ['role', 'type', 'aria-checked', 'aria-selected', 'aria-pressed', 'aria-disabled', 'fms']) {
     const value = element.getAttribute(name)
     if (value !== null && /^[\w-]{1,24}$/.test(value)) attributes[name] = value
   }
   return {
     tag: element.tagName.toLowerCase(),
     classes: [...element.classList].slice(0, 10).map(name => name.replace(/\d+/g, '#')),
     dataAttributes: element.getAttributeNames().filter(name => name.startsWith('data-')).slice(0, 15),
     attributes,
   }
 }
 function alarmSnapshot(scope) {
   const alarm = nativeAlarmControl(scope)
   if (!alarm) return { found: false }
   const label = clean(alarm.value || alarm.textContent)
   const numbers = label.match(/\b\d+\b/g)
   return {
     found: true,
     blocked: alarm.matches(':disabled, [aria-disabled="true"], .disabled'),
     count: numbers ? Number(numbers.at(-1)) : null,
   }
 }
 function printDiagnosis() {
   if (!diagnosis) return
   const { anchor, scope, ...report } = diagnosis
   reportBox.value = JSON.stringify({ version: '1.0.6', ...report }, null, 2)
   reportBox.hidden = false
   copyCheck.hidden = false
 }
 root.querySelector('#record-check').addEventListener('click', () => {
   const context = findMission()
   if (!context) return
   const scope = context.anchor.closest('dialog, [role="dialog"], .modal') ?? document
   diagnosis = { anchor: context.anchor, scope, start: alarmSnapshot(scope), suggested: suggestions.length }
   reportBox.hidden = true
   copyCheck.hidden = true
   checkStatus.textContent = suggestions.length
     ? 'Klicke auf „Fahrzeuge übernehmen“. Wähle dann in der ReSi-Ansicht nach Fahrzeugen eine einzelne Zeile mit Funkrufnamen.'
     : 'Wähle in der ReSi-Ansicht nach Fahrzeugen eine einzelne Zeile mit Funkrufnamen.'
 })
 document.addEventListener('click', event => {
   if (!diagnosis || diagnosis.manual || !event.isTrusted || event.composedPath().includes(host)) return
   const target = event.target
   if (!(target instanceof Element) || !diagnosis.scope.contains(target)) return
   if (target.closest('.mission-aao, .mission-aao-container, [data-resi-aao-tile]')) {
     diagnosis.aaoTileIgnored = true
     checkStatus.textContent = 'AAO-Kachel erkannt. Wechsle in die Ansicht nach Fahrzeugen und klicke dort auf eine einzelne Zeile mit Funkrufnamen.'
     return
   }
   if (target.closest('input[type="submit"]') ||
       /^(?:jetzt\s+)?(?:alarmieren|zurückalarmieren)\b/i.test(clean(target.closest('button,[role="button"]')?.textContent))) return
   const current = diagnosis
   const before = alarmSnapshot(current.scope)
   const path = event.composedPath().filter(item => item?.tagName).slice(0, 10).map(describeControl)
   const panelCandidate = target.closest('.choose-vehicle, .vehicle-list, .mission-vehicles')
   setTimeout(() => {
     if (diagnosis !== current || diagnosis.manual) return
     const after = alarmSnapshot(current.scope)
     const changed = before.blocked !== after.blocked || before.count !== after.count
     const row = target.closest('.mission-vehicle.vehicle, tr, [role="row"], [role="option"], [data-user-vehicle-id], [data-vehicle-select], li')
     if (!changed && !(panelCandidate && row)) return
     current.manual = { before, after, path, row: describeControl(row), panel: describeControl(panelCandidate) }
     printDiagnosis()
     check.open = true
     setOpen(true)
     checkStatus.textContent = 'Test erfasst. Kopiere den Bericht und füge ihn hier im Chat ein.'
   }, 250)
 }, true)
 copyCheck.addEventListener('click', async () => {
   reportBox.select()
   try {
     await navigator.clipboard.writeText(reportBox.value)
     checkStatus.textContent = 'Bericht kopiert. Füge ihn hier im Chat ein.'
   } catch {
     checkStatus.textContent = 'Der Bericht ist markiert. Kopiere ihn mit Strg+C.'
   }
 })
 async function waitForSelection(scope, option, count) {
   for (let attempt = 0; attempt < 12; attempt += 1) {
     const current = alarmSnapshot(scope)
     if (current.found && (current.count ?? 0) !== count) return (current.count ?? 0) - count
     if (!option.nativeRow && option.checked()) return 1
     await new Promise(resolve => setTimeout(resolve, 40))
   }
   return 0
 }
 async function applyVehicles(followUp) {
   if (applying) return
   const context = findMission()
   if (!context || context.anchor !== active?.anchor || context.id !== active?.id) {
     detect()
     return
   }
   const scope = context.anchor.closest('dialog, [role="dialog"], .modal') ?? document
   const currentRun = run
   const record = diagnosis?.anchor === context.anchor ? diagnosis : null
   const before = record ? alarmSnapshot(scope) : null
   applying = true
   apply.disabled = true
   applyFollowUp.disabled = true
   refresh.disabled = true
   try {
     const { needs, vehicles: available = [] } = await getData(context, doctorProbability(context.anchor))
     if (run !== currentRun) return
     const currentNeeds = followUp ? currentFollowUp(context.anchor) : needs
     const results = recommend(currentNeeds, available)
     const vehicles = results.flatMap(result => result.allocated)
     const open = results.reduce((total, result) => total + result.quantity - result.allocated.length, 0)
     followUpVehicles = available
     showFollowUp(context.anchor)
     const pending = []
     let selected = 0
     let alreadySelected = 0
     for (const vehicle of vehicles) {
       if (run !== currentRun) return
       const option = selectionControls([vehicle], scope).get(vehicle.id)
       if (!option?.target.isConnected || option.element.matches(':disabled, [aria-disabled="true"]')) continue
       if (option.checked() === true) {
         alreadySelected += 1
         continue
       }
       const snapshot = alarmSnapshot(scope)
       if (option.nativeRow && !snapshot.found) continue
       const count = snapshot.count ?? 0
       pending.push({ option })
       option.target.click()
       const delta = await waitForSelection(scope, option, count)
       if (run !== currentRun) return
       if (delta > 0) selected += 1
       if (delta < 0 && option.nativeRow) {
         const restore = selectionControls([vehicle], scope).get(vehicle.id)
         if (!restore?.target.isConnected) continue
         restore.target.click()
         if (await waitForSelection(scope, restore, count + delta) === -delta) alreadySelected += 1
       }
     }
     if (run !== currentRun) return
     const missing = vehicles.length - selected - alreadySelected
     const alarm = nativeAlarmControl(scope)
     const marked = selected + alreadySelected
     if (record && diagnosis === record) {
       record.script = {
         before, after: alarmSnapshot(scope), selected, alreadySelected, missing,
         controls: pending.slice(0, 3).map(({ option }) => describeControl(option.target)),
       }
       printDiagnosis()
       checkStatus.textContent = 'Skript-Klick erfasst. Klicke jetzt in der ReSi-Ansicht nach Fahrzeugen auf eine Zeile mit Funkrufnamen.'
     }
     const alarmBlocked = alarm?.matches(':disabled, [aria-disabled="true"], .disabled')
     status.textContent = [selected + ' neu markiert', alreadySelected + ' bereits markiert',
       open ? open + ' Fahrzeugbedarf offen' : '',
       missing ? missing + ' ohne bestätigte Auswahl. Öffne die ReSi-Fahrzeugliste und versuche es erneut.' : '',
       marked && alarmBlocked ? 'ReSi hält „Alarmieren“ noch gesperrt. Prüfe die Auswahl direkt in der Fahrzeugliste.' : '',
     ].filter(Boolean).join(' · ')
     if (!record && marked && !alarmBlocked && (!missing || alarm)) revealAlarmControl(alarm)
   } catch (error) {
     if (run === currentRun) status.textContent = error.message
   } finally {
     applying = false
     if (active) {
       if (run === currentRun) {
         apply.disabled = !suggestions.length
         refresh.disabled = false
       }
       showFollowUp(active.anchor)
     }
   }
 }
 apply.addEventListener('click', () => applyVehicles(false))
 applyFollowUp.addEventListener('click', () => applyVehicles(true))
 let scheduled
 const observer = new MutationObserver(() => {
   if (scheduled) return
   scheduled = setTimeout(() => {
     scheduled = undefined
     detect()
   }, 150)
 })
 observer.observe(document.body, { childList: true, subtree: true, attributes: true,
   attributeFilter: ['hidden', 'class', 'style'], characterData: true })
 window.addEventListener('popstate', detect)
 detect()
})()