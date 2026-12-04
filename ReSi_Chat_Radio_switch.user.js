// ==UserScript==
// @name         ReSi_Chat_Radio_switch
// @namespace    Bobelle-LSS
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Tauscht die Fenster Chat mit Funk
// @match        https://rettungssimulator.online/*
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function() {
    document.getElementById('radio').style.gridArea = '2/2/4/3'
    document.getElementById('chat').style.gridArea = '2/3/4/4'
})();