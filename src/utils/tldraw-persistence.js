import { encode as msgpackEncode, decode as msgpackDecode } from '@msgpack/msgpack'

// Defaults for restoration
const COMMON_SHAPE_DEFAULTS = {
    x: 0,
    y: 0,
    rotation: 0,
    isLocked: false,
    opacity: 1,
    meta: {},
};

// Common style props defaults (minimal, safe across shapes)
const STYLE_BASE = {
    color: 'black',
    size: 'm',
    scale: 1,
};

// Text-specific style defaults
const TEXT_STYLE_NOTE = {
    font: 'draw',
    align: 'middle',
    verticalAlign: 'middle',
    labelColor: 'black',
};
const TEXT_STYLE_TEXT = {
    font: 'draw',
};

const WITH_FILL = { fill: 'none' };
const WITH_DASH = { dash: 'draw' };

// Common box props defaults
const SHARED_BOX_DEFAULTS = {
    growY: 0,
    url: "",
};

// Props defaults per shape type
const SHAPE_PROPS_DEFAULTS = {
    image: {
        flipX: false,
        flipY: false,
        url: "",
        crop: null,
    },
    video: {
        // video shape does not support flipX / flipY / crop
        // keep minimal safe defaults only
        // url is allowed; other props are provided by tldraw defaults
        url: "",
    },
    geo: {
        ...STYLE_BASE,
        ...WITH_FILL,
        ...WITH_DASH,
        ...SHARED_BOX_DEFAULTS,
        geo: 'rectangle',
    },
    note: {
        ...STYLE_BASE,
        ...TEXT_STYLE_NOTE,
        ...SHARED_BOX_DEFAULTS,
        // note does not support fill or dash
    },
    text: {
        ...STYLE_BASE,
        ...TEXT_STYLE_TEXT,
        autoSize: true,
    },
    draw: {
        ...STYLE_BASE,
        ...WITH_FILL,
        ...WITH_DASH,
        isComplete: false,
        isClosed: false,
    },
    arrow: {
        ...STYLE_BASE,
        ...WITH_FILL,
        ...WITH_DASH,
        arrowheadStart: 'none',
        arrowheadEnd: 'arrow',
    },
    line: {
        ...STYLE_BASE,
        ...WITH_DASH,
        // line usually does not support fill
    },
    highlight: {
        ...STYLE_BASE,
        // highlight usually does not support fill/dash in the same way
        isComplete: false,
        isPen: false,
    },
};

// Props defaults per asset type
const ASSET_PROPS_DEFAULTS = {
    image: {
        isAnimated: false,
    },
    video: {
        isAnimated: false,
    }
};

/**
 * Compresses the tldraw snapshot by removing ephemeral states and pruning default values.
 *
 * @param {object} snapshot - The full tldraw snapshot
 * @returns {object} - The compressed snapshot suitable for persistence
 */
export function compressSnapshot(snapshot) {
  if (!snapshot) return snapshot;

  // Locate the store object
  let store;
  if (snapshot.document && snapshot.document.store) {
    store = snapshot.document.store;
  } else if (snapshot.store) {
    store = snapshot.store;
  } else {
    const keys = Object.keys(snapshot);
    if (keys.some(k => k.startsWith('shape:') || k.startsWith('asset:'))) {
        store = snapshot;
    } else {
        return snapshot;
    }
  }

  const newStore = {};

  // Define allowed prefixes/keys (Keep only essential records)
  const allowedPrefixes = ['shape:', 'asset:', 'page:', 'binding:'];
  const allowedExactKeys = ['document:document'];

  for (const key in store) {
    if (Object.prototype.hasOwnProperty.call(store, key)) {
      // 1. Filter ephemeral records
      const isAllowed =
        allowedPrefixes.some(prefix => key.startsWith(prefix)) ||
        allowedExactKeys.includes(key);

      if (isAllowed) {
        // 2. Prune fields within the record
        newStore[key] = pruneRecord(store[key]);
      }
    }
  }

  return {
    store: newStore
    // Schema explicitly removed
  };
}

/**
 * Prunes a record by removing fields that match default values.
 *
 * @param {object} record
 * @returns {object}
 */
function pruneRecord(record) {
    if (!record) return record;
    const newRecord = { ...record };

    // Prune common top-level fields
    if (newRecord.typeName === 'shape') {
        for (const [field, defaultValue] of Object.entries(COMMON_SHAPE_DEFAULTS)) {
            // Loose equality check for safety (e.g. 0 === 0), but usually strict is better for objects
            if (isEqual(newRecord[field], defaultValue)) {
                delete newRecord[field];
            }
        }
    }

    // Always prune empty meta if it exists (for all types)
    if (isEqual(newRecord.meta, {})) {
        delete newRecord.meta;
    }

    // Prune props
    if (newRecord.props) {
        const props = { ...newRecord.props };
        let changed = false;

        // Sanitize unsupported props for known shapes
        if (newRecord.typeName === 'shape' && newRecord.type === 'video') {
            if ('flipX' in props) { delete props.flipX; changed = true; }
            if ('flipY' in props) { delete props.flipY; changed = true; }
            if ('crop' in props) { delete props.crop; changed = true; }
        }

        // Prune generic empty values from props (false, 0, null, "")
        // We must be careful not to prune required fields that happen to be 0 or "" if we don't restore them.
        // But for "props", defaults are usually specific.

        // Strategy: Only prune props that we KNOW how to restore, OR are universally safe.
        // Given the strict validation, we stick to our DEFAULTS lists.

        let typeDefaults = {};
        if (newRecord.typeName === 'shape' && SHAPE_PROPS_DEFAULTS[newRecord.type]) {
            typeDefaults = SHAPE_PROPS_DEFAULTS[newRecord.type];
        } else if (newRecord.typeName === 'asset' && ASSET_PROPS_DEFAULTS[newRecord.type]) {
            typeDefaults = ASSET_PROPS_DEFAULTS[newRecord.type];
        }

        for (const [propKey, defaultVal] of Object.entries(typeDefaults)) {
            if (isEqual(props[propKey], defaultVal)) {
                delete props[propKey];
                changed = true;
            }
        }

        if (changed) {
            newRecord.props = props;
        }
    }

    return newRecord;
}

/**
 * Helper to check deep equality for primitives and empty objects
 */
function isEqual(a, b) {
    if (a === b) return true;
    if (a === null || b === null) return a === b;
    if (typeof a === 'object' && typeof b === 'object') {
        // Handle empty object comparison {}
        if (Object.keys(a).length === 0 && Object.keys(b).length === 0) return true;
    }
    return false;
}


/**
 * Helper to ensure the snapshot is valid for loading.
 * Injects missing schema and Re-hydrates pruned default values.
 *
 * @param {object} snapshot - The compressed snapshot
 * @param {object} store - The current tldraw store instance (optional)
 * @returns {object} - The snapshot ready for loading
 */
export function restoreSnapshot(snapshot, store) {
    if (!snapshot) return snapshot;

    // 1. Inject Schema
    let snapshotWithSchema = snapshot;
    if (!snapshot.schema && store && store.schema) {
        try {
            if (typeof store.schema.serialize === 'function') {
                snapshotWithSchema = { ...snapshot, schema: store.schema.serialize() };
            } else if (store.schema.schemaVersion) {
                snapshotWithSchema = { ...snapshot, schema: store.schema };
            }
        } catch (e) {
            // ignore
        }
    }

    // 2. Re-hydrate pruned defaults
    if (snapshotWithSchema.store) {
        const restoredStore = {};
        for (const key in snapshotWithSchema.store) {
             restoredStore[key] = hydrateRecord(snapshotWithSchema.store[key]);
        }
        return { ...snapshotWithSchema, store: restoredStore };
    }

    return snapshotWithSchema;
}

/**
 * Re-hydrates a record by adding back default values if missing.
 *
 * @param {object} record
 * @returns {object}
 */
function hydrateRecord(record) {
    if (!record) return record;
    const newRecord = { ...record };

    // Hydrate common shape defaults
    if (newRecord.typeName === 'shape') {
        for (const [field, defaultValue] of Object.entries(COMMON_SHAPE_DEFAULTS)) {
            if (newRecord[field] === undefined) {
                newRecord[field] = defaultValue;
            }
        }
    }

    // Hydrate meta (for all types)
    if (newRecord.meta === undefined) {
        newRecord.meta = {};
    }

    // Hydrate props
    if (newRecord.props) {
        // We need to mutate props, so clone it
        const props = { ...newRecord.props };
        let changed = false;

        // Sanitize unsupported props for known shapes
        if (newRecord.typeName === 'shape' && newRecord.type === 'video') {
            if ('flipX' in props) { delete props.flipX; changed = true; }
            if ('flipY' in props) { delete props.flipY; changed = true; }
            if ('crop' in props) { delete props.crop; changed = true; }
        }

        if (
            newRecord.typeName === 'shape' &&
            newRecord.type === 'image' &&
            props.crop &&
            props.crop.isCircle === null
        ) {
            props.crop = { ...props.crop, isCircle: false };
            changed = true;
        }

        let typeDefaults = {};
        if (newRecord.typeName === 'shape' && SHAPE_PROPS_DEFAULTS[newRecord.type]) {
            typeDefaults = SHAPE_PROPS_DEFAULTS[newRecord.type];
        } else if (newRecord.typeName === 'asset' && ASSET_PROPS_DEFAULTS[newRecord.type]) {
            typeDefaults = ASSET_PROPS_DEFAULTS[newRecord.type];
        }

        for (const [propKey, defaultVal] of Object.entries(typeDefaults)) {
            if (props[propKey] === undefined) {
                props[propKey] = defaultVal;
                changed = true;
            }
        }

        if (changed) {
            newRecord.props = props;
        }
    }

    return newRecord;
}

function encodeUtf8(text) {
    return new TextEncoder().encode(text)
}

function decodeUtf8(bytes) {
    return new TextDecoder().decode(bytes)
}

function bytesToBase64(bytes) {
    if (typeof btoa === 'function') {
        let binary = ''
        const chunkSize = 0x8000
        for (let i = 0; i < bytes.length; i += chunkSize) {
            binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
        }
        return btoa(binary)
    }
    if (typeof Buffer !== 'undefined') {
        return Buffer.from(bytes).toString('base64')
    }
    return ''
}

function base64ToBytes(base64) {
    if (!base64) return new Uint8Array()
    if (typeof atob === 'function') {
        const binary = atob(base64)
        const len = binary.length
        const bytes = new Uint8Array(len)
        for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i)
        return bytes
    }
    if (typeof Buffer !== 'undefined') {
        return new Uint8Array(Buffer.from(base64, 'base64'))
    }
    return new Uint8Array()
}

async function tryCompress(bytes, format) {
    if (typeof CompressionStream !== 'function') return null
    try {
        const cs = new CompressionStream(format)
        const writer = cs.writable.getWriter()
        writer.write(bytes)
        writer.close()
        const compressed = await new Response(cs.readable).arrayBuffer()
        return new Uint8Array(compressed)
    } catch {
        return null
    }
}

async function tryDecompress(bytes, format) {
    if (typeof DecompressionStream !== 'function') return null
    try {
        const ds = new DecompressionStream(format)
        const writer = ds.writable.getWriter()
        writer.write(bytes)
        writer.close()
        const decompressed = await new Response(ds.readable).arrayBuffer()
        return new Uint8Array(decompressed)
    } catch {
        return null
    }
}

async function compressBytes(bytes) {
    const br = await tryCompress(bytes, 'br')
    if (br) return { z: 'br', bytes: br }
    const gz = await tryCompress(bytes, 'gzip')
    if (gz) return { z: 'gz', bytes: gz }
    return { z: '', bytes }
}

async function decompressBytes(bytes, z) {
    if (!z) return bytes
    const format = z === 'br' ? 'br' : z === 'gz' ? 'gzip' : ''
    if (!format) return bytes
    const out = await tryDecompress(bytes, format)
    return out || bytes
}

export async function packSnapshotForStorage(snapshot) {
    if (!snapshot) return snapshot
    if (snapshot && snapshot.r === 2 && typeof snapshot.d === 'string') return snapshot
    let c = 'm'
    let bytes
    try {
        bytes = msgpackEncode(snapshot)
    } catch {
        c = 'j'
        bytes = encodeUtf8(JSON.stringify(snapshot))
    }
    const { z, bytes: zBytes } = await compressBytes(bytes)
    return { r: 2, c, z, d: bytesToBase64(zBytes) }
}

export async function unpackSnapshotFromStorage(maybePacked) {
    if (!maybePacked) return maybePacked
    if (!(maybePacked && maybePacked.r === 2 && typeof maybePacked.d === 'string')) return maybePacked
    const c = maybePacked.c || 'm'
    const z = maybePacked.z || ''
    const raw = base64ToBytes(maybePacked.d)
    const bytes = await decompressBytes(raw, z)
    if (c === 'j') {
        const json = decodeUtf8(bytes)
        return JSON.parse(json)
    }
    return msgpackDecode(bytes)
}
