// ==UserScript==
// @name         ReSi_Event_Platzhalter_ausblenden
// @namespace    Bobelle-ReSi
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Blendet das Event-Logo und den Event-Text im Funkbereich aus
// @match        https://rettungssimulator.online/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // Liste der Event-Texte im Funkbereich (kann bei Bedarf erweitert werden)
    const eventTexts = [
        'Frohe Weihnachten',
        'Frohe Ostern',
        'Happy Halloween',
        'Frohes Neues'
    ];

    function hideRadioEventBlock() {
        // 1. Tannenbaum-Icon ausblenden
        document.querySelectorAll('path[d^="M0 487.1C0 500.9"]').forEach(path => {
            const svg = path.closest('svg');
            if (svg) {
                svg.style.setProperty('display', 'none', 'important');
            }
        });

        // 2. Exakten Textknoten im Funkbereich finden und sein Element ausblenden
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
        let node;
        while ((node = walker.nextNode())) {
            const text = node.nodeValue.trim();
            if (eventTexts.some(evt => text.includes(evt))) {
                const el = node.parentElement;
                if (el && el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE') {
                    el.style.setProperty('display', 'none', 'important');
                }
            }
        }
    }

    const observer = new MutationObserver(hideRadioEventBlock);
    observer.observe(document.body, { childList: true, subtree: true });
    hideRadioEventBlock();
})();
