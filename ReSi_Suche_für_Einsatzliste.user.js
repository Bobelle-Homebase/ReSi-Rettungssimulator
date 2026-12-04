// ==UserScript==
// @name         ReSi_Suche_für_Einsatzliste
// @namespace    Bobelle-ReSi
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Ergänzt die Einsatzliste um eine Suche in der zweiten Spalte.
// @match        https://rettungssimulator.online/missionOverview*
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function () {
    'use strict';

    const subtitle = document.querySelector('.detail-subtitle');
    const header = document.querySelector('.detail-header');

    if (!subtitle || !header) return;

    const style = document.createElement('style');
    style.textContent = '.mission-search-hidden { display: none !important; }';
    document.head.append(style);

    const container = document.createElement('div');
    container.className = 'input-container right';

    const input = document.createElement('input');
    input.type = 'search';
    input.className = 'input-round input-inline nochange';
    input.placeholder = 'Suche …';
    input.autocomplete = 'off';
    input.style.paddingLeft = '10px';
    input.setAttribute('aria-label', 'Einsatzliste durchsuchen');
    container.append(input);
    subtitle.append(container);

    const noResults = document.createElement('h4');
    noResults.className = 'label label-info mission-search-hidden';
    noResults.setAttribute('role', 'status');
    noResults.textContent = 'Keine Einsätze gefunden. Probiere einen anderen Suchbegriff.';
    header.after(noResults);

    function filterMissions() {
        const searchTerm = input.value.trim().toLowerCase();
        let hasMatch = false;

        for (const row of document.querySelectorAll('table tbody tr')) {
            const cell = row.cells[1];
            const cellText = (cell?.textContent ?? '').toLowerCase();
            const matches = cellText.includes(searchTerm);

            row.classList.toggle('mission-search-hidden', !matches);
            if (matches) hasMatch = true;
        }

        noResults.classList.toggle(
            'mission-search-hidden',
            searchTerm === '' || hasMatch
        );
    }

    input.addEventListener('input', filterMissions);
    filterMissions();
})();