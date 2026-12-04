// ==UserScript==
// @name         ReSi_Helle_Map_im_DarkMode
// @namespace    Bobelle-ReSi
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Helle Map im DarkMode
// @match        https://rettungssimulator.online
// @match        https://rettungssimulator.online/
// @match        https://rettungssimulator.online/?map
// @grant        GM_addStyle
// @match        https://rettungssimulator.online/
// @match        https://rettungssimulator.online/*
// @grant        none

// ==/UserScript==

GM_addStyle("body.dark .leaflet-tile, body.dark .maplibregl-map {filter: none !important;-webkit-filter: none !important;}");
//GM_addStyle("body.dark .leaflet-tile {filter: none !important;-webkit-filter: none !important;}");