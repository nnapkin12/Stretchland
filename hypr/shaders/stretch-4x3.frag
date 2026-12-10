#version 300 es
// Stretched 4:3 for Sokudo: the left 1920 px of the 2560x1440 monitor, stretched
// across the full width. Catmull-Rom (bicubic) horizontal stretch plus mild
// contrast-adaptive sharpening (CAS-style). Chosen in game on 2026-12-09 over plain
// blending and sharp-bilinear. Cost: 15 texture lookups per pixel, only while stretch is on.
precision highp float;
in vec2 v_texcoord;
uniform sampler2D tex;
layout(location = 0) out vec4 fragColor;

const float SHARPNESS = 0.3; // 0 = mildest, 1 = strongest

vec3 fetchX(float x, float y) {
    return texture(tex, vec2(clamp(x, 0.5, 1919.5) / 2560.0, y)).rgb;
}

vec3 catmullRom(float gx, float y) {
    float p = gx - 0.5;
    float i = floor(p);
    float t = p - i;
    float t2 = t * t, t3 = t2 * t;
    float w0 = -0.5 * t3 + t2 - 0.5 * t;
    float w1 =  1.5 * t3 - 2.5 * t2 + 1.0;
    float w2 = -1.5 * t3 + 2.0 * t2 + 0.5 * t;
    float w3 =  0.5 * t3 - 0.5 * t2;
    float w12 = w1 + w2;
    vec3 c = fetchX(i - 0.5, y) * w0
           + fetchX(i + 0.5 + w2 / w12, y) * w12
           + fetchX(i + 2.5, y) * w3;
    return clamp(c, 0.0, 1.0);
}

void main() {
    // The screen shader runs on every monitor. Only stretch the 2560-wide one.
    if (textureSize(tex, 0).x != 2560) {
        fragColor = texture(tex, v_texcoord);
        return;
    }
    float gx = v_texcoord.x * 1920.0;
    float dy = 1.0 / 1440.0;
    float y  = v_texcoord.y;
    vec3 c = catmullRom(gx, y);
    vec3 l = catmullRom(gx - 1.0, y);
    vec3 r = catmullRom(gx + 1.0, y);
    vec3 u = catmullRom(gx, clamp(y - dy, 0.5 * dy, 1.0 - 0.5 * dy));
    vec3 d = catmullRom(gx, clamp(y + dy, 0.5 * dy, 1.0 - 0.5 * dy));

    vec3 mn = min(c, min(min(l, r), min(u, d)));
    vec3 mx = max(c, max(max(l, r), max(u, d)));
    vec3 amp = sqrt(clamp(min(mn, 1.0 - mx) / max(mx, vec3(1e-5)), 0.0, 1.0));
    vec3 w = amp * (-1.0 / mix(8.0, 5.0, SHARPNESS));
    vec3 col = (c + (l + r + u + d) * w) / (1.0 + 4.0 * w);
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
