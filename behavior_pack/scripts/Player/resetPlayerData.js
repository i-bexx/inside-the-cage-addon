import { system } from "@minecraft/server";

import { sleep } from "../utils";
import { resetPlayerDynamicPropertyData, resetPlayerProperties, commandsToResetPlayerData, clearPlayerMaps, setPlayerMaps, stopFunctionsInMaps } from "../resetStats";
import { checkVoteOnPlayerDeath } from "../voteManager";
import { closeDossier } from "../dossierController";

// ==========================================
// CONFIGURATION
// ==========================================

const CONFIG = {
		COMMANDS: {
			TELEPORT: "tp @s -186 53 -82 0",
			CLEAR_INVENTORY: "clear @s",
			STOPSOUND: "stopsound @s",
			STOP_SHAKING: "camerashake stop @s"
		},
		SOUNDS: {
			PLAYSOUND_GAME_OVER: "ibexx_itc:game_over",
            PLAYSOUND_STATIC: "ibexx_itc:static3"
		},
		EVENTS: {
			STATIC: "static_true_event1",
			GAME_OVER: "game_over_event"
		},
		TAGS_TO_REMOVE: {
				IN_GAME: "in_game",
				HAS_NOTIFICATION: "hasNotification"
		},
		TAG_ELIMINATED: "eliminated",
}

// ==========================================
// LOGIC
// ==========================================

export async function game_over(player) {
    if (player == undefined) return;

    checkVoteOnPlayerDeath(player);

	player.addTag(CONFIG.TAG_ELIMINATED);
    for (const tag of Object.values(CONFIG.TAGS_TO_REMOVE)) player.removeTag(tag);

    stopFunctionsInMaps(player.id);
    clearPlayerMaps(player.id);
    setPlayerMaps(player.id);
    resetPlayerDynamicPropertyData(player);
    resetPlayerProperties(player);

    closeDossier(player, true);

    for (const cmd of Object.values(CONFIG.COMMANDS)) player.runCommand(cmd);
    const soundLoop = staticSoundLoop(player);

    player.triggerEvent(CONFIG.EVENTS.STATIC);
    await sleep(1);

    player.playSound(CONFIG.SOUNDS.PLAYSOUND_STATIC, {volume: 0.3});
    player.playSound(CONFIG.SOUNDS.PLAYSOUND_GAME_OVER, {volume: 0.8});

    await sleep(40);

    player.triggerEvent(CONFIG.EVENTS.GAME_OVER);
    await sleep(400);

    system.clearRun(soundLoop);
    if (!player || !player?.isValid) return;
    player.removeTag(CONFIG.TAG_ELIMINATED);

    if (player.hasTag("starting_game") || player.hasTag("waiting_for_start") || player.hasTag("in_game")) return;

    commandsToResetPlayerData(player);
}

function staticSoundLoop(player) {
    const soundLoop = system.runInterval(() => {
        player.playSound(CONFIG.SOUNDS.PLAYSOUND_GAME_OVER, {volume: 0.8});
        player.playSound(CONFIG.SOUNDS.PLAYSOUND_STATIC, {volume: 0.3});
    }, 100);
    return soundLoop;
}