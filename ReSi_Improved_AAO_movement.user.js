// ==UserScript==
// @name         ReSi_Improved_AAO_movement
// @namespace    Bobelle-ReSi
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Improved AAO movement
// @match        https://rettungssimulator.online/aaoEdit/*
// @match        https://rettungssimulator.online/*
// @match        https://www.rettungssimulator.online.de/*
// @grant        none

// ==/UserScript==
/* global aao $ arraymove */

(function() {
    'use strict';
    const MOVING_STEPS = 135;
    $('.aao-set-order')
        .prepend('<span class="move-more-forward"><i class="fa fa-chevrons-left" style="padding-right:1px;"></i></span>')
        .append('<span class="move-more-backward"><i class="fa fa-chevrons-right"  style="padding-left:1px;"></i></span>')
        .css('width', '100px')
    $(document).on('click', '.move-more-forward', (t) => {
        for(let i = 0; i < MOVING_STEPS; i++){
            $(t.target).parent('span').next().click();
        }
    })
    $(document).on('click', '.move-more-backward', (t) => {
        for(let i = 0; i < MOVING_STEPS; i++){
            $(t.target).parent('span').prev().click();
        }
    });
})();