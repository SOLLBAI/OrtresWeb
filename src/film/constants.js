// Numbers the film's parts share. World units are metres; the tree is about 3.3 m tall.
import * as THREE from 'three/webgpu';

export const MAX_PACKETS = 8;   // task packets drawn at once
export const TRAILS = 12;       // fresh trails left on the disc by finished tasks
export const TRAIL_LEN = 4.2;   // longest fresh trail, in radians
export const ROOT_S = -1.4;     // path coordinate of the root tips (the trunk base is 0)

// the intro, on the clock (seconds after the first frame), not on the scroll
export const SEED_T0 = 0.9;     // the seed starts to fall
export const LAND_T = 2.7;      // the seed touches the ground

// shot 03: where the trunk is cut open, and the rings of the harness on its face
export const SLICE_Y = 0.72;
export const SLICE_R = 0.128;
export const SLICE_B = [0, 0.22, 0.42, 0.6, 0.78, 0.92, 1.0]; // band edges: five layers, then the bark
export const RING_MID = [0.11, 0.32, 0.51, 0.69, 0.85];       // the middle of each layer's band
export const GAL_S = 2.1;      // the rings wind into a galaxy this many times wider than the face
export const GAL_WIND = 3.4;   // with two arms this tight (1 / tan of their pitch)

// shot 04: the tutorial screen the leaves build (half size, 16:9)
export const FW = 1.78, FH = 1.0;
export const FRAME_C = new THREE.Vector3(0, 4.9, 0);

// the traveller
export const WALK_AZ = 1.9;    // radial line it walks (foreground, left of the trunk)
export const WATCH_R = 4.4;    // where it stands and watches from shot 2 to shot 4
export const SIT_R = 0.74;     // where it sits at the end, among the roots
