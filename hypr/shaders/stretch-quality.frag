#version 300 es
// Quality stretch: bicubic, plus mild sharpening.
// 15 texture reads per pixel, or 25 if the window is shorter than the monitor.
// stretch.lua fills in these four numbers when stretch turns on. Leave them as they are.
#define TARGET_W 2560 // monitor width
#define TARGET_H 1440 // monitor height
#define SRC_W    1920 // window width
#define SRC_H    1440 // window height
precision highp float;
in vec2 v_texcoord;
uniform sampler2D tex;
layout(location = 0) out vec4 fragColor;

// 0.0 to 1.0. Above about 0.5 you get white halos around edges.
const float SHARPNESS = 0.3;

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

// Catmull-Rom weights for the 4 pixels around a point,
// t of the way from the second pixel to the third.
vec4 weights(float t) {
    float t2 = t * t, t3 = t2 * t;
    return vec4(-0.5 * t3 + t2 - 0.5 * t,
                 1.5 * t3 - 2.5 * t2 + 1.0,
                -1.5 * t3 + 2.0 * t2 + 0.5 * t,
                 0.5 * t3 - 0.5 * t2);
}

#if SRC_H == TARGET_H
// Same height as the monitor: stretch sideways only.
// Catmull-Rom in 3 reads instead of 4.
vec3 stretched(vec2 g) {
    float p = g.x - 0.5;
    float i = floor(p);
    vec4 w = weights(p - i);
    float w12 = w.y + w.z;
    vec3 c = fetch(vec2(i - 0.5, g.y)) * w.x
           + fetch(vec2(i + 0.5 + w.z / w12, g.y)) * w12
           + fetch(vec2(i + 2.5, g.y)) * w.w;
    return clamp(c, 0.0, 1.0);
}
#else
// Shorter than the monitor: stretch both ways.
// Catmull-Rom in 5 reads instead of 16. It skips the four corner reads, which barely count.
vec3 stretched(vec2 g) {
    vec2 p = g - 0.5;
    vec2 i = floor(p);
    vec4 wx = weights(p.x - i.x);
    vec4 wy = weights(p.y - i.y);
    vec2 w0  = vec2(wx.x, wy.x);
    vec2 w12 = vec2(wx.y + wx.z, wy.y + wy.z);
    vec2 w3  = vec2(wx.w, wy.w);
    vec2 p0  = i - 0.5;
    vec2 p12 = i + 0.5 + vec2(wx.z, wy.z) / w12;
    vec2 p3  = i + 2.5;
    float top    = w12.x * w0.y;
    float left   = w0.x  * w12.y;
    float middle = w12.x * w12.y;
    float right  = w3.x  * w12.y;
    float bottom = w12.x * w3.y;
    vec3 c = fetch(vec2(p12.x, p0.y))  * top
           + fetch(vec2(p0.x,  p12.y)) * left
           + fetch(p12)                * middle
           + fetch(vec2(p3.x,  p12.y)) * right
           + fetch(vec2(p12.x, p3.y))  * bottom;
    return clamp(c / (top + left + middle + right + bottom), 0.0, 1.0);
}
#endif

void main() {
    // Screen shaders run on every monitor. Leave the others alone.
    if (textureSize(tex, 0) != ivec2(TARGET_W, TARGET_H)) {
        fragColor = texture(tex, v_texcoord);
        return;
    }
    // Where this screen pixel lands in the window.
    vec2 g = v_texcoord * SRC;

    // Sharpen using the stretched pixel and its four neighbours.
    vec3 c = stretched(g);
    vec3 l = stretched(g - vec2(1.0, 0.0));
    vec3 r = stretched(g + vec2(1.0, 0.0));
    vec3 u = stretched(g - vec2(0.0, 1.0));
    vec3 d = stretched(g + vec2(0.0, 1.0));

    vec3 mn = min(c, min(min(l, r), min(u, d)));
    vec3 mx = max(c, max(max(l, r), max(u, d)));
    vec3 amp = sqrt(clamp(min(mn, 1.0 - mx) / max(mx, vec3(1e-5)), 0.0, 1.0));
    vec3 w = amp * (-1.0 / mix(8.0, 5.0, SHARPNESS));
    vec3 col = (c + (l + r + u + d) * w) / (1.0 + 4.0 * w);
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
