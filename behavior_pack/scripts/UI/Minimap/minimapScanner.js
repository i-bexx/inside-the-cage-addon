import { MAT_VOID, MAT_WATER, MAT_DEEP_WATER, materialGlyph, matchBlockMaterial } from "./minimapPalette";

export const TERRAIN_SIZE = 48;
export const WORLD_SPAN = 64; // 32 blocks North, South, East, West (full 64x64 square)
export const STEP = WORLD_SPAN / TERRAIN_SIZE;

const HALF = TERRAIN_SIZE / 2;
const CACHE_EXPIRE_TICKS = 160;
const MAX_CACHED_CELLS = 6000;

// Precompute full 48x48 square cells sorted outward from center for load priority (no circle cutoff)
const GRID_48 = (() => {
    const cells = [];
    for (let j = -HALF; j < HALF; j++) {
        for (let i = -HALF; i < HALF; i++) {
            const di = i - Math.sign(i + 0.5);
            const dj = j - Math.sign(j + 0.5);
            const innerRow = (j === -1 || j === 0 ? j : dj) + HALF;
            const innerCol = (i === -1 || i === 0 ? i : di) + HALF;
            cells.push({
                i,
                j,
                dist: Math.hypot(i + 0.5, j + 0.5),
                idx: (j + HALF) * TERRAIN_SIZE + (i + HALF),
                nearIdx: innerRow * TERRAIN_SIZE + innerCol
            });
        }
    }
    return cells.sort((a, b) => a.dist - b.dist);
})();

function sampleSurfaceBlock(dimension, x, z) {
    let block = dimension.getTopmostBlock({ x, z });
    if (!block) return null;
    if (block.isAir || block.typeId === "minecraft:air") {
        block = dimension.getBlock({ x, y: block.y - 1, z });
    }
    if (!block) return null;

    // Bedrock's getTopmostBlock skips liquids (water/lava) and returns the solid riverbed/floor underneath
    const above = dimension.getBlock({ x, y: block.y + 1, z });
    if (above && (above.isLiquid || /water|lava|kelp|seagrass|bubble_column/.test(above.typeId))) {
        const high = Math.min(319, Math.max(block.y + 32, 66));
        let liquidHit = dimension.getBlockFromRay(
            { x: x + 0.5, y: high + 0.5, z: z + 0.5 },
            { x: 0, y: -1, z: 0 },
            { maxDistance: high - block.y, includeLiquidBlocks: true, includePassableBlocks: true }
        )?.block;

        if (liquidHit && /:(barrier|light_block)/.test(liquidHit.typeId) && liquidHit.y > block.y + 1) {
            liquidHit = dimension.getBlockFromRay(
                { x: x + 0.5, y: liquidHit.y - 0.5, z: z + 0.5 },
                { x: 0, y: -1, z: 0 },
                { maxDistance: liquidHit.y - 1 - block.y, includeLiquidBlocks: true, includePassableBlocks: true }
            )?.block;
        }

        if (liquidHit && (liquidHit.isLiquid || /water|lava|kelp|seagrass|bubble_column|leaves/.test(liquidHit.typeId))) {
            return liquidHit;
        }
        return above;
    }

    if (block.isWaterlogged) {
        return block;
    }

    if (/:(snow_layer|carpet|moss_carpet|pale_moss_carpet|vine|glow_lichen)$/.test(block.typeId)) {
        const under = dimension.getBlock({ x, y: block.y - 1, z });
        if (under && !under.isAir) block = under;
    }

    // Bedrock's getTopmostBlock also skips transparent leaves; raycast downward to catch tree canopies
    if (/:(grass|short_grass|tall_grass|fern|dirt|coarse_dirt|rooted_dirt|dirt_path|grass_path|podzol|mud|mycelium|moss_block|pale_moss_block|sand)|_log$|_wood$/.test(block.typeId)) {
        const high = Math.min(319, block.y + 32);
        if (high > block.y + 1) {
            let hit = dimension.getBlockFromRay(
                { x: x + 0.5, y: high + 0.5, z: z + 0.5 },
                { x: 0, y: -1, z: 0 },
                { maxDistance: high - block.y, includeLiquidBlocks: false, includePassableBlocks: true }
            )?.block;

            if (hit && /:(barrier|light_block)/.test(hit.typeId) && hit.y > block.y + 1) {
                hit = dimension.getBlockFromRay(
                    { x: x + 0.5, y: hit.y - 0.5, z: z + 0.5 },
                    { x: 0, y: -1, z: 0 },
                    { maxDistance: hit.y - 1 - block.y, includeLiquidBlocks: false, includePassableBlocks: true }
                )?.block;
            }

            if (hit && /leaves/.test(hit.typeId)) {
                return hit;
            }
        }
    }

    return block;
}

function sampleColumn(dimension, x, py, z) {
    try {
        const block = sampleSurfaceBlock(dimension, x, z);
        if (!block) return { mat: MAT_VOID, y: py };

        if (block.isWaterlogged || /water|kelp|seagrass|bubble_column/.test(block.typeId)) {
            const deepCheck = dimension.getBlock({ x, y: block.y - 4, z });
            const isDeep = deepCheck && (deepCheck.isWaterlogged || /water|kelp|seagrass|bubble_column/.test(deepCheck.typeId));
            return { mat: isDeep ? MAT_DEEP_WATER : MAT_WATER, y: block.y };
        }

        return { mat: matchBlockMaterial(block.typeId), y: block.y };
    } catch {
        return { mat: MAT_VOID, y: py };
    }
}

export function scanTerrainGrid(player, playerMapData, playerCount, now) {
    const dimension = player.dimension;
    const loc = player.location;
    const py = Math.floor(loc.y);

    const layerKey = dimension.id;

    if (playerMapData.layerKey !== layerKey) {
        playerMapData.scannedBlocks.clear();
        playerMapData.layerKey = layerKey;
    }

    const scannedBlocks = playerMapData.scannedBlocks;
    const cx = Math.round(loc.x / STEP);
    const cz = Math.round(loc.z / STEP);

    let budget = Math.max(32, Math.floor(144 / Math.max(1, playerCount)));
    const groundMat = new Array(TERRAIN_SIZE * TERRAIN_SIZE).fill(-1);
    const groundShade = new Array(TERRAIN_SIZE * TERRAIN_SIZE).fill(0);
    const visible = [];
    const expired = [];

    for (let k = 0; k < GRID_48.length; k++) {
        const cell = GRID_48[k];
        const gx = cx + cell.i;
        const gz = cz + cell.j;
        const key = `${gx},${gz}`;
        const worldX = Math.floor(gx * STEP);
        const worldZ = Math.floor(gz * STEP);

        let entry = scannedBlocks.get(key);
        if (!entry && budget > 0) {
            const sampled = sampleColumn(dimension, worldX, py, worldZ);
            entry = { mat: sampled.mat, y: sampled.y, time: now, seen: now };
            scannedBlocks.set(key, entry);
            budget--;
        }

        if (!entry) continue;
        entry.seen = now;
        visible.push({ entry, idx: cell.idx, gx, gz, worldX, worldZ });

        if (now - entry.time > CACHE_EXPIRE_TICKS) {
            expired.push({ entry, worldX, worldZ });
        }
    }

    for (let k = 0; k < expired.length && budget > 0; k++) {
        const item = expired[k];
        const sampled = sampleColumn(dimension, item.worldX, py, item.worldZ);
        item.entry.mat = sampled.mat;
        item.entry.y = sampled.y;
        item.entry.time = now;
        budget--;
    }

    if (scannedBlocks.size > MAX_CACHED_CELLS) {
        for (const [key, entry] of scannedBlocks) {
            if (now - entry.seen > 20) scannedBlocks.delete(key);
        }
    }

    for (let k = 0; k < visible.length; k++) {
        const { entry, idx, gx, gz, worldX, worldZ } = visible[k];
        const north = scannedBlocks.get(`${gx},${gz - 1}`);
        const west = scannedBlocks.get(`${gx - 1},${gz}`);
        const diff = 2 * entry.y - (north ? north.y : entry.y) - (west ? west.y : entry.y);

        let shade = 0;
        if (diff > 0) shade = 1;
        else if (diff < 0) shade = 2;
        else if (((worldX * 31 ^ worldZ * 73) & 3) === 3) shade = 3;

        groundMat[idx] = entry.mat;
        groundShade[idx] = shade;
    }

    // Fill any not-yet-scanned outer cells from nearest inner neighbor so map loads smoothly without holes
    for (let k = 0; k < GRID_48.length; k++) {
        const cell = GRID_48[k];
        if (groundMat[cell.idx] !== -1) continue;
        const nearMat = groundMat[cell.nearIdx];
        groundMat[cell.idx] = nearMat === -1 ? MAT_VOID : nearMat;
        groundShade[cell.idx] = groundShade[cell.nearIdx];
    }

    const rows = new Array(TERRAIN_SIZE);
    for (let r = 0; r < TERRAIN_SIZE; r++) {
        let rowStr = "";
        const rowOffset = r * TERRAIN_SIZE;
        for (let c = 0; c < TERRAIN_SIZE; c++) {
            const idx = rowOffset + c;
            rowStr += materialGlyph(groundMat[idx], groundShade[idx]);
        }
        rows[r] = rowStr;
    }

    return rows.join("\n");
}
