#version 300 es
// Performance stretch: bicubic sideways, bilinear up and down, no sharpening.
// 3 texture reads per pixel at any resolution.
// stretch.lua fills in these four numbers when stretch turns on. Leave them as they are.
#define TARGET_W 2560 // monitor width
#define TARGET_H 1440 // monitor height
#define SRC_W    1920 // window width
#define SRC_H    1440 // window height
precision highp float;
in vec2 v_texcoord;
uniform sampler2D tex;
layout(location = 0) out vec4 fragColor;

const vec2 SRC = vec2(SRC_W, SRC_H);
const vec2 TEX = vec2(TARGET_W, TARGET_H);
// The window sits at the left edge of the monitor, centred top to bottom.
const vec2 ORIGIN = vec2(0.0, 0.5 * float(TARGET_H - SRC_H));
// How far to stay inside the window's edges, so nothing outside it gets blended in.
// A shorter window can sit half a pixel off centre, so it keeps a full pixel away.
const vec2 EDGE = vec2(0.5, SRC_H == TARGET_H ? 0.5 : 1.0);

// Read the window at p, measured in window pixels.
// Between two pixels, the GPU blends them for free.
vec3 fetch(vec2 p) {
    return texture(tex, (ORIGIN + clamp(p, EDGE, SRC - EDGE)) / TEX).rgb;
}

void main() {
    // Screen shaders run on every monitor. Leave the others alone.
    if (textureSize(tex, 0) != ivec2(TARGET_W, TARGET_H)) {
        fragColor = texture(tex, v_texcoord);
        return;
    }
    // Where this screen pixel lands in the window.
    vec2 g = v_texcoord * SRC;

    // Sideways: Catmull-Rom in 3 reads instead of 4.
    // Up and down: reading between rows makes the GPU blend them, at no extra cost.
    float p = g.x - 0.5;
    float i = floor(p);
    float t = p - i;
    float t2 = t * t, t3 = t2 * t;
    float w0 = -0.5 * t3 + t2 - 0.5 * t;
    float w1 =  1.5 * t3 - 2.5 * t2 + 1.0;
    float w2 = -1.5 * t3 + 2.0 * t2 + 0.5 * t;
    float w3 =  0.5 * t3 - 0.5 * t2;
    float w12 = w1 + w2;
    vec3 c = fetch(vec2(i - 0.5, g.y)) * w0
           + fetch(vec2(i + 0.5 + w2 / w12, g.y)) * w12
           + fetch(vec2(i + 2.5, g.y)) * w3;
    fragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
