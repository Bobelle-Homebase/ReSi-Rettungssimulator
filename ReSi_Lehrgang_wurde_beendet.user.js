// ==UserScript==
// @name         ReSi_Lehrgang_wurde_beendet
// @namespace    Bobelle-LSS
// @author       Design by Bobelle™
// @version      1.0.0
// @description  Zeigt an das ein Lehrgang beendet wurde
// @match        https://rettungssimulator.online/missionNew/*
// @match        https://rettungssimulator.online/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';
    socket.on('courseStatus', (status) => {
        if (status.userCoursestatus > 3) noticeModal('Lehrgang fertig', 'Soeben wurde ein Lehrgang beendet!')
    })
})();