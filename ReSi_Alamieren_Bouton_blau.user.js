// ==UserScript==
// @name         ReSi_Alamieren_Bouton_blau
// @namespace    Bobelle-ReSi
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Färbt den Alamierungsbouton blau
// @match        https://rettungssimulator.online/mission/*
// @match        https://rettungssimulator.online/*
// @match        https://www.rettungssimulator.online.de/*
// @run-at       document-end
// @grant        none
// ==/UserScript==
/* global $ */

(async function() {
    'use strict';

    $(".alarming-submit-close").toggleClass("button-success button-info");

})();

//success