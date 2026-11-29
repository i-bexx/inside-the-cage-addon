import { system } from "@minecraft/server";
import { getSanityObjective, getObjectiveScore } from "../scoreboards";
import { PlayerCache } from "../Player/playerCache";
import { renderUnifiedUi } from "./renderUi";
import { isDossierOpen } from "../dossierController";

system.afterEvents.scriptEventReceive.subscribe((event) => {
    if (event.id === "ibexx_itc:update_sanity") {
        slowUiTick(event.sourceEntity);
    }
});

// ----- MAIN FUNCTION -----

export function slowUiTick(player) {
    const cache = PlayerCache.get(player.id);
    if (!cache) return;

    if (isDossierOpen(player)) {
        cache.titleString = "hide_custom_hud";
        renderUnifiedUi(player, cache);
        return;
    }
    let sanityState;
    let uiString;
    
    if (player.hasTag("show_in_round_personal_ui")) {
        sanityState = sanityString(player);
        uiString = `${sanityState}`;
    } else uiString = "sanityUIx"
    
    if (player.hasTag("hasNotification"))
        uiString += "\nnew_notification";

    cache.compassShowing = false; // Hides compass when time is out
    cache.titleString = uiString;
    renderUnifiedUi(player, cache);
}

// ----- HELPER FUNCTION -----

function sanityString(player) {
    const score = getObjectiveScore(getSanityObjective(), player.scoreboardIdentity);
    if (score === undefined) return;

    let stage = 1;
    if (score <= 82 && score >= 66) stage = 2;
    else if (score <= 65 && score >= 49) stage = 3;
    else if (score <= 48 && score >= 32) stage = 4;
    else if (score <= 31 && score >= 15) stage = 5;
    else if (score <= 14 && score >= 1) stage = 6;
    else if (score === 0) stage = 7;

    return `sanityUI${stage}`;
}
