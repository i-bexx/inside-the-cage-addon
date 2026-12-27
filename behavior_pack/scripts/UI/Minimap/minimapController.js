import { world, system } from "@minecraft/server";
import { playerMinimapVisibleMap } from "../../RoundBegin/soulController";
import { PLAYER_GLYPH, TRANSPARENT_GLYPH, glyph } from "./minimapPalette";
import { WORLD_SPAN, scanTerrainGrid } from "./minimapScanner";

const PLAYERS_GRID_SIZE = 17;
const PLAYERS_HALF = Math.floor(PLAYERS_GRID_SIZE / 2); // 8
const PLAYERS_CENTER_IDX = PLAYERS_HALF * PLAYERS_GRID_SIZE + PLAYERS_HALF; // 144
const SCAN_INTERVAL_TICKS = 5;

const playerMinimapDataMap = new Map();

function getOrCreateMinimapData(playerId) {
    let data = playerMinimapDataMap.get(playerId);
    if (!data) {
        data = {
            layerKey: "",
            lastScanTick: -SCAN_INTERVAL_TICKS,
            lastMinimapString: "",
            scannedBlocks: new Map()
        };
        playerMinimapDataMap.set(playerId, data);
    }
    return data;
}

function buildPlayersGrid(player, allPlayers) {
    const totalCells = PLAYERS_GRID_SIZE * PLAYERS_GRID_SIZE;
    const emptyChar = glyph(TRANSPARENT_GLYPH);
    const playerChar = glyph(PLAYER_GLYPH);
    const cells = new Array(totalCells).fill(emptyChar);

    const pLoc = player.location;
    const pDimId = player.dimension.id;

    for (let i = 0; i < allPlayers.length; i++) {
        const other = allPlayers[i];
        if (!other?.isValid || other.dimension.id !== pDimId) continue;
        if (Math.abs(other.location.y - pLoc.y) > 14) continue;

        const dx = Math.round(((other.location.x - pLoc.x) / WORLD_SPAN) * PLAYERS_GRID_SIZE);
        const dz = Math.round(((other.location.z - pLoc.z) / WORLD_SPAN) * PLAYERS_GRID_SIZE);

        // Full square boundary check (no circular clipping)
        if (Math.max(Math.abs(dx), Math.abs(dz)) > PLAYERS_HALF) continue;

        const idx = PLAYERS_CENTER_IDX + dz * PLAYERS_GRID_SIZE + dx;
        cells[idx] = playerChar;
    }

    const rows = new Array(PLAYERS_GRID_SIZE);
    for (let r = 0; r < PLAYERS_GRID_SIZE; r++) {
        const start = r * PLAYERS_GRID_SIZE;
        rows[r] = cells.slice(start, start + PLAYERS_GRID_SIZE).join("");
    }
    return rows.join("\n");
}

export function getMinimapString(player) {
    if (!playerMinimapVisibleMap.has(player.id)) {
        playerMinimapVisibleMap.set(player.id, true);
    }

    if (!playerMinimapVisibleMap.get(player.id)) {
        return "\nx_";
    }

    const now = system.currentTick;
    const playerMapData = getOrCreateMinimapData(player.id);

    if (playerMapData.lastMinimapString && now - playerMapData.lastScanTick < SCAN_INTERVAL_TICKS) {
        return playerMapData.lastMinimapString;
    }

    const allPlayers = world.getAllPlayers();
    const terrainStr = scanTerrainGrid(player, playerMapData, allPlayers.length, now);
    const playersStr = buildPlayersGrid(player, allPlayers);

    playerMapData.lastScanTick = now;
    playerMapData.lastMinimapString = `\ny_\n${terrainStr}\n${playersStr}`;
    return playerMapData.lastMinimapString;
}

export function clearMinimapData(playerId) {
    playerMinimapDataMap.delete(playerId);
}

export function clearAllMinimapData() {
    playerMinimapDataMap.clear();
}
