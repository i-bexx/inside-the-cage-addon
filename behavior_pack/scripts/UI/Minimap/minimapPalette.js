export const GLYPH_BASE = 0xe600;
export const PLAYER_GLYPH = 120;
export const TRANSPARENT_GLYPH = 127;

export const MAT_VOID = 0;
export const MAT_WATER = 2;
export const MAT_DEEP_WATER = 3;
export const MAT_STONE = 16;

// Ordered regex -> material ID (0..27). Each material occupies 4 glyph slots: (mat * 4 + shade)
const BLOCK_PALETTE = [
    [/campfire|lantern|torch|glowstone|shroomlight|froglight|sea_lantern/, 23],
    [/lava|magma|:fire$|soul_fire$/, 1],
    [/water|kelp|seagrass|bubble_column/, 2],
    [/_ice$|:ice$|snow|quartz|white_wool|white_concrete/, 4],
    [/spruce_leaves/, 8],
    [/birch_leaves|azalea_leaves/, 9],
    [/dark_oak_leaves|jungle_leaves|mangrove_leaves/, 10],
    [/cherry_leaves|pink_petals|pink_wool/, 11],
    [/leaves|vine|lily_pad|waterlily/, 7],
    [/grass_block|:grass$|tall_grass|fern|moss/, 6],
    [/path|podzol|farmland|hay_block|wheat|carrots|potatoes|beetroot/, 13],
    [/sandstone|:sand$|:red_sand$|end_stone|birch_planks/, 5],
    [/dark_oak|spruce_planks|spruce_log|spruce_stairs|spruce_slab|mangrove_wood/, 15],
    [/plank|wood|log|stripped_|door|trapdoor|fence|gate|chest|barrel|crafting|bookshelf|stairs|slab/, 14],
    [/iron_bars|iron_block|iron_door|iron_trapdoor|chain|anvil|cauldron|diorite|calcite/, 19],
    [/gold_block|:bell$|yellow_wool|yellow_concrete|sponge/, 27],
    [/nether|crimson|red_brick|red_wool|red_concrete|redstone_block|tnt/, 21],
    [/warped|prismarine|oxidized|cyan_/, 22],
    [/bricks$|brick_stairs|brick_slab|terracotta|granite|copper/, 20],
    [/obsidian|deepslate|blackstone|basalt|sculk|bedrock|coal_block|gray_concrete|black_/, 18],
    [/cobblestone|stone_brick|mossy_/, 17],
    [/clay|light_gray_/, 26],
    [/stone|gravel|ore$|andesite|tuff|concrete/, 16],
    [/dirt|mud|rooted|mycelium/, 12]
];

export function glyph(id) {
    return String.fromCharCode(GLYPH_BASE + id);
}

export function materialGlyph(matId, shade) {
    return glyph(matId * 4 + shade);
}

export function matchBlockMaterial(typeId) {
    for (let i = 0; i < BLOCK_PALETTE.length; i++) {
        if (BLOCK_PALETTE[i][0].test(typeId)) {
            return BLOCK_PALETTE[i][1];
        }
    }
    return MAT_STONE;
}
