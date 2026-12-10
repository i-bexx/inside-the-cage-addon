import { world, system } from "@minecraft/server";
import { decidePasswords } from "./RoundBegin/passwordManager";

// =============================================================================
// CONFIGURATION
// =============================================================================

let dimension;

const CONFIG = {
    TAGS: {
        HOST: "host",
        MENU: "in_menu",
        CUTSCENE: "cutscene"
    },
    IDS: {
        NEW_GAME: "ibexx_itc:new_game",
        CONTINUE: "ibexx_itc:continue",
        SKIP_ITEM: "ibexx_itc:skip_cutscene",
        DOOR: "ibexx_itc:door",
        DOSSIER_ITEM: "ibexx_itc:case_dossier"
    },
    COORDS: {
        SPAWN_POINT: "-183 68 -97",
        TRUCK_INTERIOR: "-186 53 -82",
        AIR_FILL_AREA: "-180 68 -92 -180 71 -84"
    },
    TIMESTAMPS: { 
        INTRO: 40,
        TRUCK_INTERIOR: 60,
        ENGINE_START: 1260,
        DRIVING: 1330,
        CONTAINER_NOISE: 1950,
        CLOSE_LID: 1980,
        ARRIVAL: 2080
    }
};

// =============================================================================
// STATE MANAGEMENT & VARIABLES
// =============================================================================

// Timers are now named descriptively. 
// Note: We keep the 'scene' prefix so the skip logic knows what to clear.
const ACTIVE_TIMERS = {
    sceneIntro: undefined, 
    sceneTruck: undefined, 
    sceneEngine: undefined, 
    sceneDriving: undefined, 
    sceneNoise: undefined, 
    sceneLid: undefined, 
    sceneArrival: undefined,
    
    menuLoop: undefined,
    skipLoop: undefined
};

// Cache for Menu Entities
const MENU_ENTITIES = {
    newGame: undefined,
    continue: undefined
};

// Menu Selection State
const MENU_STATE = new Proxy({ onNewGame: false, onContinue: false }, {
    set(target, key, value) {
        if (target[key] === value) return true;

        target[key] = value;

        const entity = (key === "onNewGame") ? MENU_ENTITIES.newGame : MENU_ENTITIES.continue;
        
        if (entity && entity?.isValid) {
            value ? (entity.triggerEvent("selected"), dimension.runCommand("playsound ibexx_itc:click_choosing @a")) 
                  : entity.triggerEvent("default");
        }
        return true;
    }
});

let ownerPlayer = undefined;

// =============================================================================
// COMMAND LISTS
// =============================================================================

const COMMANDS = {
    NEW_GAME_INIT: [
        `tag @a add ${CONFIG.TAGS.CUTSCENE}`,
        "scoreboard players add world new_game 1",
        "scoreboard players operation @a new_game = world new_game",
        "scoreboard players set @a coin_amount 0",
        "xp -10L @a"
    ],
    SCENE_INTRO: [
        `event entity @a[tag=${CONFIG.TAGS.CUTSCENE}] new_game_started`,
        `playsound ibexx_itc:new_game_started @a[tag=${CONFIG.TAGS.CUTSCENE}]`
    ],
    SCENE_TRUCK: [
        `event entity @a[tag=${CONFIG.TAGS.CUTSCENE}] new_game_started_text`,
        `tp @a[tag=${CONFIG.TAGS.CUTSCENE}] ${CONFIG.COORDS.TRUCK_INTERIOR}`,
        `give @a[tag=${CONFIG.TAGS.CUTSCENE}] ${CONFIG.IDS.SKIP_ITEM} 1 0 {"minecraft:item_lock": {"mode": "lock_in_inventory"}}`
    ],
    SCENE_ARRIVAL: [
        `tp @a[tag=${CONFIG.TAGS.CUTSCENE}] ${CONFIG.COORDS.SPAWN_POINT}`,
        `event entity @a[tag=${CONFIG.TAGS.CUTSCENE}] normal_event`,
        `tag @a remove ${CONFIG.TAGS.CUTSCENE}`,
        `fill ${CONFIG.COORDS.AIR_FILL_AREA} air`,
        `event entity @e[type=${CONFIG.IDS.DOOR}] "door_0_event"`,
        `replaceitem entity @a slot.inventory 8 ${CONFIG.IDS.DOSSIER_ITEM} 1 0 {"minecraft:item_lock": {"mode": "lock_in_inventory"}}`
    ],
    SKIP_CLEANUP: [
        `tp @a[tag=${CONFIG.TAGS.CUTSCENE}] ${CONFIG.COORDS.SPAWN_POINT}`,
        `event entity @a[tag=${CONFIG.TAGS.CUTSCENE}] normal_event`,
        `stopsound @a[tag=${CONFIG.TAGS.CUTSCENE}]`,
        `tag @a remove ${CONFIG.TAGS.CUTSCENE}`,
        `fill ${CONFIG.COORDS.AIR_FILL_AREA} air`,
        `event entity @e[type=${CONFIG.IDS.DOOR}] "door_0_event"`,
        `clear @a ${CONFIG.IDS.SKIP_ITEM}`,
        `replaceitem entity @a slot.inventory 8 ${CONFIG.IDS.DOSSIER_ITEM} 1 0 {"minecraft:item_lock": {"mode": "lock_in_inventory"}}`
    ]
};

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

function runCommandList(list) {
    for (const cmd of list) dimension.runCommand(cmd);
}

system.run(() => {
    const finder = system.runInterval(() => {
        ownerPlayer = world.getPlayers({ tags: [CONFIG.TAGS.HOST] })[0];
				
        MENU_ENTITIES.newGame = dimension.getEntities({ type: CONFIG.IDS.NEW_GAME })[0];
        MENU_ENTITIES.continue = dimension.getEntities({ type: CONFIG.IDS.CONTINUE })[0];

        if (ownerPlayer && MENU_ENTITIES.newGame && MENU_ENTITIES.continue) system.clearRun(finder);
    }, 10);
});

// =============================================================================
// MAIN LOGIC
// =============================================================================

export function isLookingAtMenuEntity() {
    if (ACTIVE_TIMERS.menuLoop !== undefined) return;

    ACTIVE_TIMERS.menuLoop = system.runInterval(() => {
			const isMenuReady = ownerPlayer?.getDynamicProperty("menu_ready");

			if (!ownerPlayer || !isMenuReady) return;

			const raycastResult = ownerPlayer.getEntitiesFromViewDirection({ maxDistance: 6, ignoreBlockCollision: true })[0];
			const targetID = raycastResult?.entity?.id;

			MENU_STATE.onNewGame = (targetID !== undefined && targetID === MENU_ENTITIES.newGame?.id);
			MENU_STATE.onContinue = (targetID !== undefined && targetID === MENU_ENTITIES.continue?.id);
    }, 2);
}

export function skipCutscene(player) {
    world.setDynamicProperty("skip_cutscene_limit", world.getDynamicProperty("skip_cutscene_limit") + 1);
    player.runCommand(`clear @s ${CONFIG.IDS.SKIP_ITEM}`);
}

world.afterEvents.playerInteractWithEntity.subscribe(({ player, target }) => {
    const isNewGame = (target.typeId === CONFIG.IDS.NEW_GAME);
    const isContinue = (target.typeId === CONFIG.IDS.CONTINUE);

    if (!isNewGame && !isContinue) return;

    if (!ownerPlayer || !player.hasTag("host")) {
			 player.runCommand("playsound note.bass @s");
			return; 
		}
		const isMenuReady = player.getDynamicProperty("menu_ready");

    if (!isMenuReady) {
			const isMenuButton = [CONFIG.IDS.NEW_GAME, CONFIG.IDS.CONTINUE].includes(target.typeId);

			if (isMenuButton) {
					player.runCommand(`title @s actionbar §c§l§6Menu Loading...`);
					player.runCommand("playsound note.bass @s");
			}
			return;
    }
		const doesHaveTag = player.hasTag(CONFIG.TAGS.MENU);
		
    if (!doesHaveTag) return;

    player.runCommand("playsound ibexx_itc:click_chose @s");
    player.runCommand(`tag @s remove ${CONFIG.TAGS.MENU}`);
    
    dimension.runCommand("tag @a add in_lobby");

    if (ACTIVE_TIMERS.menuLoop == undefined) return;
    system.clearRun(ACTIVE_TIMERS.menuLoop);
    ACTIVE_TIMERS.menuLoop = undefined;

    system.runTimeout(() => {
        MENU_ENTITIES.newGame.triggerEvent("default");
        MENU_ENTITIES.continue.triggerEvent("default");
    }, 60);

    if (isNewGame) {
        runCommandList(COMMANDS.NEW_GAME_INIT);
        
        const cutscenePlayers = world.getPlayers({ tags: [CONFIG.TAGS.CUTSCENE] });

        startAllCutscenes(cutscenePlayers);
    } else if (isContinue) {
        dimension.runCommand(`tp @a ${CONFIG.COORDS.SPAWN_POINT}`);
        dimension.runCommand(`fill ${CONFIG.COORDS.AIR_FILL_AREA} air`);
        dimension.runCommand(`event entity @e[type=${CONFIG.IDS.DOOR}] "door_0_event"`);
        dimension.runCommand(`replaceitem entity @a slot.inventory 8 ${CONFIG.IDS.DOSSIER_ITEM} 1 0 {"minecraft:item_lock": {"mode": "lock_in_inventory"}}`);

        world.setDynamicProperty("in_menu", false);
        decidePasswords();
    }
});

// =============================================================================
// CUTSCENE SYSTEM
// =============================================================================

function startAllCutscenes(players) {
    playSceneIntro(players);
    playSceneTruckInterior();
    playSceneEngineStart();
    playSceneDriving();
    playSceneContainerNoise();
    playSceneCloseLid();
    playSceneArrival();
}

function startSkipSystem(playersInCutscene) {
    if (ACTIVE_TIMERS.skipLoop !== undefined) return;

    ACTIVE_TIMERS.skipLoop = system.runInterval(() => {
        const playerCount = world.getDynamicProperty("skip_cutscene_limit");
        const playerLimit = playersInCutscene.length;
				
        dimension.runCommand(`title @a actionbar Skip the cutscene: ${playerCount}/${playerLimit}`);
        
        if (playerCount > 0 && playerLimit === playerCount) {
            for (const key in ACTIVE_TIMERS) {
                if (key.startsWith('scene') && ACTIVE_TIMERS[key] !== undefined) system.clearRun(ACTIVE_TIMERS[key]);
            }
            runCommandList(COMMANDS.SKIP_CLEANUP);

            world.setDynamicProperty("in_menu", false);
            decidePasswords();
            resetTimerVariables();

            if (ACTIVE_TIMERS.skipLoop == undefined) return;
            system.clearRun(ACTIVE_TIMERS.skipLoop);
            ACTIVE_TIMERS.skipLoop = undefined;
        }
    }, 15);
}

// --- SCENE FUNCTIONS ---

function playSceneIntro(players) {
    if (ACTIVE_TIMERS.sceneIntro !== undefined) return;

    ACTIVE_TIMERS.sceneIntro = system.runTimeout(() => {
        runCommandList(COMMANDS.SCENE_INTRO);
        startSkipSystem(players);
    }, CONFIG.TIMESTAMPS.INTRO);
}

function playSceneTruckInterior() {
    if (ACTIVE_TIMERS.sceneTruck !== undefined) return;

    ACTIVE_TIMERS.sceneTruck = system.runTimeout(() => {
        runCommandList(COMMANDS.SCENE_TRUCK);
    }, CONFIG.TIMESTAMPS.TRUCK_INTERIOR);
}

function playSceneEngineStart() {
    if (ACTIVE_TIMERS.sceneEngine !== undefined) return;

    ACTIVE_TIMERS.sceneEngine = system.runTimeout(() => {
        dimension.runCommand(`playsound ibexx_itc:engine_start @a[tag=${CONFIG.TAGS.CUTSCENE}]`);
    }, CONFIG.TIMESTAMPS.ENGINE_START);
}

function playSceneDriving() {
    if (ACTIVE_TIMERS.sceneDriving !== undefined) return;

    ACTIVE_TIMERS.sceneDriving = system.runTimeout(() => {
        dimension.runCommand(`playsound ibexx_itc:driving @a[tag=${CONFIG.TAGS.CUTSCENE}]`);
    }, CONFIG.TIMESTAMPS.DRIVING);
}

function playSceneContainerNoise() {
    if (ACTIVE_TIMERS.sceneNoise !== undefined) return;

    ACTIVE_TIMERS.sceneNoise = system.runTimeout(() => {
        dimension.runCommand(`playsound ibexx_itc:truck_container @a[tag=${CONFIG.TAGS.CUTSCENE}]`);
    }, CONFIG.TIMESTAMPS.CONTAINER_NOISE);
}

function playSceneCloseLid() {
    if (ACTIVE_TIMERS.sceneLid !== undefined) return;

    ACTIVE_TIMERS.sceneLid = system.runTimeout(() => {
        dimension.runCommand(`playsound ibexx_itc:close_lid @a[tag=${CONFIG.TAGS.CUTSCENE}]`);
        dimension.runCommand(`clear @a[tag=${CONFIG.TAGS.CUTSCENE}] ${CONFIG.IDS.SKIP_ITEM}`);
    }, CONFIG.TIMESTAMPS.CLOSE_LID);
}

function playSceneArrival() {
    if (ACTIVE_TIMERS.sceneArrival !== undefined) return;

    ACTIVE_TIMERS.sceneArrival = system.runTimeout(() => {
        runCommandList(COMMANDS.SCENE_ARRIVAL);

        world.setDynamicProperty("in_menu", false);
        decidePasswords();
        resetTimerVariables();
    }, CONFIG.TIMESTAMPS.ARRIVAL);
}

function resetTimerVariables() {
    for (const key of Object.keys(ACTIVE_TIMERS)) {
        if (ACTIVE_TIMERS[key] == undefined) continue;
        system.clearRun(ACTIVE_TIMERS[key]);
        ACTIVE_TIMERS[key] = undefined;
    }
}

export function setGlobalVariables() { dimension = world.getDimension("overworld"); }